import { tr as translate } from './messages.ts';
import { data } from './catalog.ts';
const onoff = ['Oui', 'Non'],
  levels = ['Faible', 'Moyenne', 'Élevée'],
  none = ['Aucune', ...levels],
  pct = (a) => a.map((x) => x + ' %'),
  seconds = (a) => a.map((x) => x + ' s');
const groups: [string, [string, string, string[]][]][] = [
  [
    'Joueur',
    [
      ['startSan', 'Santé mentale initiale', pct([100, 75, 50, 25, 0])],
      ['drain', 'Perte de santé mentale', pct([0, 50, 100, 150, 200])],
      ['meds', 'Restauration par médicament', pct([0, 5, 10, 20, 25, 30, 35, 40, 45, 50, 75, 100])],
      ['run', 'Sprint', ['Activé', 'Désactivé', 'Illimité']],
      ['player', 'Vitesse du joueur', pct([50, 75, 100, 125, 150])],
      ['light', 'Lampes torches', onoff],
      ['keep', 'Conserver les objets après la mort', onoff],
    ],
  ],
  [
    'Entité',
    [
      ['chosen', 'Entité choisie (gain ×0)', ['Aléatoire', ...data.map((d) => d[0])]],
      ['friendly', 'Entité amicale', onoff],
      ['roam', 'Fréquence des déplacements', levels],
      ['room', 'Changement de pièce favorite', none],
      ['inter', 'Interactions', levels],
      ['event', 'Manifestations', levels],
      ['duration', 'Durée des chasses', levels],
      ['grace', 'Délai de grâce', seconds([0, 1, 2, 3, 4, 5])],
      ['extend', 'Prolongation après une mort', none],
      ['uvChance', 'Probabilité des empreintes', pct([25, 50, 75, 100])],
      ['uvTime', 'Durée des empreintes', [...seconds([15, 30, 60, 90, 120, 180]), 'Illimitée']],
    ],
  ],
  [
    'Contrat',
    [
      ['setup', 'Temps de préparation', seconds([0, 30, 60, 120, 180, 240, 300])],
      [
        'weather',
        'Météo',
        [
          'Aléatoire',
          'Ciel dégagé',
          'Pluie fine',
          'Pluie forte',
          'Neige',
          'Vent',
          'Brouillard',
          'Lever de soleil',
        ],
      ],
      ['doors', 'Portes ouvertes au départ', none],
      ['hiding', 'Cachettes disponibles', [...none, 'Très élevée']],
      ['breaker', 'Disjoncteur au départ', ['Allumé', 'Éteint', 'Cassé']],
      ['fusemap', 'Disjoncteur sur la carte', onoff],
      ['monitor', 'Écran de santé mentale actif', onoff],
      ['activity', 'Écran d’activité actif', onoff],
      ['curse', 'Nombre d’objets maudits', Array.from({ length: 8 }, (_, i) => String(i))],
      ...Array.from({ length: 7 }, (_, i): [string, string, string[]] => [
        'item' + (i + 1),
        'Objet maudit ' + (i + 1),
        [
          'Aléatoire',
          'Cartes de tarot',
          'Planche Ouija',
          'Miroir hanté',
          'Boîte à musique',
          'Cercle d’invocation',
          'Poupée vaudou',
          'Patte de singe',
        ],
      ]),
    ],
  ],
];
const settings = groups.flatMap((g) => g[1]),
  storeKey = 'phasmo.fr.profiles.v1';
// Barème personnalisé. Les valeurs additives sont en centièmes de multiplicateur.
function rewardFor(p, tr = translate) {
  const rows = [],
    missing = [],
    zero = [],
    num = (k) => parseInt(p[k], 10),
    v = (k) => p[k],
    n = num('limit'),
    san = num('startSan'),
    med = num('meds'),
    sp = num('player'),
    gs = num('factor'),
    gr = num('grace'),
    fast = sp > gs,
    sprint = v('run') === 'Activé',
    broken = v('breaker') === 'Cassé',
    qty = num('curse'),
    setup = num('setup');
  let base = 100,
    scale = 1;
  function add(k, points = 0, why = '', ratio = 1) {
    if (v(k) === '' || v(k) == null || !Number.isFinite(points)) {
      missing.push(k);
      rows.push({ k, pending: true });
      return;
    }
    rows.push({ k, points, why, ratio });
    base += points;
    scale *= ratio;
  }
  function forced(k, show, why, points = 0) {
    base += points;
    rows.push({ k, show, points, why, ratio: 1 });
  }
  function off(k, why) {
    zero.push(why);
    add(k, 0, tr('contracts.gain_nul'));
  }
  const index = (k) => settings.find((t) => t[0] === k)[2].indexOf(v(k));
  function pick(k, a) {
    add(k, a[index(k)] ?? NaN);
  }
  const alt = (k, test, a, b, why) => add(k, test ? b : a, test ? why : '');
  const threshold = { 0: 25, 25: 20, 50: 10, 75: 5 };
  alt(
    'startSan',
    med >= threshold[san],
    100 - san,
    { 0: 15, 25: 9, 50: 6, 75: 3 }[san],
    tr('contracts.sante_recuperable'),
  );
  alt(
    'meds',
    (med <= 5 && san === 100) || ([10, 20].includes(med) && san >= 75),
    { 0: 50, 5: 40, 10: 30, 20: 20, 25: 15, 30: 10, 35: 5, 40: 0, 45: -100, 50: -300, 75: -500, 100: -1000 }[
      med
    ],
    { 0: 25, 5: 22, 10: 20, 20: 17 }[med],
    tr('contracts.sante_initiale_elevee'),
  );
  if (num('drain') === 0) off('drain', tr('contracts.perte_de_sante_mentale_a_0'));
  else add('drain', Math.max(0, num('drain') - 100) * 0.6, '', num('drain') === 50 ? 0.5 : 1);
  if (v('run') === 'Illimité') off('run', tr('contracts.sprint_illimite'));
  else if (v('run') === 'Désactivé') alt('run', fast || gr >= 3, 150, 50, tr('contracts.vitesse_ou_grace'));
  else add('run');
  if (sp < 100)
    alt(
      'player',
      sprint || gr >= (sp === 50 ? 3 : 2),
      sp === 50 ? 100 : 50,
      sp === 50 ? 50 : 20,
      tr('contracts.sprint_ou_grace'),
    );
  else add('player', 0, '', sp === 125 ? 0.75 : sp === 150 ? 0.5 : 1);
  if (v('light') === 'Non') alt('light', !broken, 45, 10, tr('contracts.disjoncteur_fonctionnel'));
  else add('light');
  if (v('keep') === 'Oui') off('keep', tr('contracts.perte_des_objets_desactivee'));
  else add('keep');
  if (v('chosen') && v('chosen') !== 'Aléatoire') off('chosen', tr('contracts.entite_imposee'));
  else add('chosen');
  if (gs > 100)
    alt(
      'factor',
      sprint || gr >= (gs === 150 ? 3 : 2),
      gs === 150 ? 100 : 50,
      gs === 150 ? 50 : 25,
      tr('contracts.sprint_ou_grace'),
    );
  else add('factor', 0, '', gs === 50 ? 0.5 : gs === 75 ? 0.75 : 1);
  pick('roam', [-20, 0, 10]);
  let room = index('room') * 10;
  alt('room', room >= 20 && v('roam') !== 'Élevée', room, room / 2, tr('contracts.deplacements_limites'));
  pick('inter', [20, 10, 0]);
  pick('event', [0, -10, -20]);
  if (v('friendly') === 'Oui') off('friendly', tr('contracts.entite_amicale'));
  else add('friendly');
  if (v('friendly') !== 'Oui') {
    alt(
      'grace',
      fast,
      [125, 75, 30, 20, 10, 0][gr],
      [95, 0, -10, -20, -25, -30][gr],
      tr('contracts.joueur_plus_rapide'),
    );
    pick('duration', [0, 10, 20]);
    forced('extend', v('extend') || tr('contracts.non_renseigne'), tr('contracts.sans_effet_sur_le_gain'));
  }
  add('limit', [400, 200, 50, 0][n]);
  if (n === 0) {
    forced('uvChance', '100 %', tr('contracts.impose_a_zero_preuve'));
    forced('uvTime', '120 s', tr('contracts.impose_a_zero_preuve'));
  } else {
    pick('uvChance', [10, 6, 3, 0]);
    pick('uvTime', [10, 7, 5, 2, 0, -150, -300]);
  }
  const cap = { 0: 1500, 30: 260, 60: 230, 120: 200, 180: 160, 240: 130, 300: 100 }[setup] ?? 1500;
  pick('setup', [30, 30, 25, 25, 10, 10, 0]);
  pick('weather', [0, -10, 2, 5, 2, 2, 2, -10]);
  pick('doors', [0, 5, 10, 20]);
  if (index('hiding') === 0)
    alt(
      'hiding',
      fast || index('duration') === 0,
      50,
      20,
      tr('contracts.chasse_courte_ou_joueur_plus_rapide'),
    );
  else pick('hiding', [50, 20, 10, 5, 0]);
  for (let k of ['monitor', 'activity']) add(k, v(k) === 'Non' ? 5 : 0);
  if (broken) {
    alt('breaker', v('light') !== 'Non', 50, 15, tr('contracts.lampes_activees'));
    forced('fusemap', 'Off', tr('contracts.disjoncteur_casse'), 5);
  } else {
    add('breaker', v('breaker') === 'Éteint' ? 10 : 0);
    add('fusemap', v('fusemap') === 'Non' ? 5 : 0);
  }
  add('curse', qty === 0 ? 30 : 100 * (1 - qty));
  for (let i = 1; i <= qty; i++) {
    const k = 'item' + i;
    if (qty === 7) forced(k, v(k) || tr('contracts.tous'), tr('contracts.sept_objets'));
    else pick(k, [0, -100, -200, -200, -200, -200, -100, -500]);
  }
  const cut = n === 3 ? 400 : n === 2 ? 500 : Infinity,
    adjusted = base > cut ? cut + (base - cut) / 2 : base,
    raw = adjusted * scale;
  const value = zero.length ? 0 : missing.length ? null : Math.floor(Math.min(cap, Math.max(0, raw)));
  return { rows, missing, zero, base, adjusted, scale, cut, cap, raw, value };
}
export { settings, groups, storeKey, rewardFor };

export const presetList = {
  startSan: [0, 0, 0, 0, 1],
  meds: [7, 6, 5, 4, 3],
  drain: [2, 3, 4, 4, 4],
  run: 0,
  player: 2,
  light: 0,
  keep: 1,
  friendly: 1,
  roam: [1, 1, 2, 2, 2],
  room: [0, 0, 1, 2, 3],
  inter: [2, 1, 0, 0, 0],
  event: [0, 1, 1, 2, 2],
  duration: [0, 1, 2, 2, 2],
  grace: [5, 4, 3, 2, 2],
  extend: [0, 0, 0, 1, 1],
  uvChance: 3,
  uvTime: [4, 4, 4, 4, 2],
  setup: [6, 3, 0, 0, 0],
  weather: 0,
  doors: [0, 1, 2, 3, 3],
  hiding: [4, 3, 2, 1, 1],
  breaker: [0, 1, 1, 1, 1],
  fusemap: [0, 0, 0, 1, 1],
  monitor: [0, 0, 0, 1, 1],
  activity: [0, 0, 0, 1, 1],
  curse: [1, 1, 1, 1, 0],
  chosen: 0,
};
