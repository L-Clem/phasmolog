import { tr as translate } from './messages.js';
import { speeds } from './catalog.js';
import { matchTime } from './journal.js';

// Les vitesses du catalogue correspondent au contrat à 100 %.
export function compareHunts(hunts, factor, monitor, tr = translate) {
  const trends = new Map();
  const samples = hunts.flatMap(({ hunt, health }) => {
    const o = hunt.observation;
    if (o.phase !== 'base' || o.pace !== 'exact') return [];
    return [{ ...o, at: hunt.at, v: o.speed / factor, sanity: monitor ? o.during ?? hunt.sanity ?? health?.avg ?? null : null }];
  });
  const near = (a, b) => Math.abs(a - b) <= 0.09 + Number.EPSILON;
  const pairs = samples.slice(1).map((b, i) => [samples[i], b]).filter(([a,b]) => a.at < b.at);
  for (const [a,b] of pairs) {
    const [slow, fast] = a.v < b.v ? [a,b] : [b,a];
    if (fast.v - slow.v < 0.15) continue;
    const add = (name, reason) => trends.set(name, matchTime(a.at) + ' → ' + matchTime(b.at) + ' · ' + reason);
    if (near(slow.v, 1.5) && near(fast.v, 1.9))
      add('Les Jumeaux', tr('hunts.deux_vitesses_proches_des_jumeaux'));
    if (slow.gear === 'off' && fast.gear === 'on' && near(slow.v, 1.7) && near(fast.v, 2.5))
      add('Raiju', tr('hunts.plus_rapide_pres_des_appareils'));
    if (slow.temp !== null && fast.temp !== null && slow.temp - fast.temp >= 2 &&
        slow.v >= 1.3 && fast.v <= 2.8)
      add('Hantu', tr('hunts.plus_rapide_sur_le_trajet_froid'));
    if (slow.sanity !== null && fast.sanity !== null && slow.sanity - fast.sanity >= 5 &&
        near(slow.v, moroiSpeed(slow.sanity)) && near(fast.v, moroiSpeed(fast.sanity)))
      add('Moroï', tr('hunts.la_vitesse_augmente_quand_la_sante'));
    if (a.los && b.los && a.los !== b.los && a.gear === b.gear && a.power === b.power &&
        a.gear && a.power)
      add('Le Mimic', tr('hunts.vitesse_et_acceleration_differentes'));
  }
  if (pairs.length >= 2 && pairs.every(([a,b]) => a.v - b.v >= 0.12 && a.v <= 2.85 && b.v >= 0.9))
    trends.set('Thayé', tr('hunts.ralentissement_progressif', { count: samples.length }));

  function allows(name) {
    if (!pairs.length || name === 'Le Mimic') return true;
    const bases = speeds[name] ?? [1.7];
    // Deux écarts confirmés sont nécessaires. Garder les vitesses variables.
    return bases.length !== 1 || new Set(samples.filter(s => !near(s.v, bases[0])).map(s => s.at)).size < 2;
  }
  return { trends, allows };
}

// Paliers publiés, indexés par tranche de 5 % de santé moyenne.
const moroiSteps = [2.25, 2.164, 2.081, 1.998, 1.915, 1.832, 1.749, 1.66, 1.583, 1.5];
export const moroiSpeed = x => moroiSteps[Math.min(9, Math.floor(Math.max(0, x) / 5))];

// Chez les Jumeaux le décalage de ±0,2 est ajouté après accélération.
export function chaseMaximum(name, base) {
  return name === 'Les Jumeaux' ? base + 1.7 * 0.65 : base * 1.65;
}
