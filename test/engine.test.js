import test from 'node:test';
import assert from 'node:assert/strict';
import { createEngine, newRound, traits } from '../src/domain/rules/engine.js';
import { createInvestigation } from '../src/domain/investigation.js';
import { checks, keys } from '../src/domain/catalog.js';
import { incenseWindows } from '../src/domain/rules/timeline.js';
import { observationCases } from './fixtures/observations.js';

const names = engine => engine.read('candidates').map(g => g.name);
const event = (id, at, kind = 'hunt', extra = {}) => ({
  id, at, kind, enabled: kind === 'hunt', trigger: 'natural', confirmed: kind === 'incense',
  sanity: null, end: null, note: '', sighting: '', ...extra,
});

// Table indépendante du catalogue applicatif, vérifiée sur le wiki Evidence.
const evidence = {
  Aswang:'dfw', Banshee:'dou', Cauchemar:'osw', Dayan:'eos', Deildegast:'dew',
  Démon:'fuw', Deogen:'dsw', Djinn:'efu', Esprit:'esw', Fantôme:'dsu',
  Gallu:'esu', Goryo:'deu', Hantu:'fou', Kormos:'osu', 'Les Jumeaux':'efs',
  'Le Mimic':'fsu', Moroï:'fsw', Myling:'euw', Obake:'eou', Obambo:'duw',
  Ombre:'efw', Oni:'def', Onryo:'fos', Poltergeist:'suw', Raiju:'deo',
  Revenant:'fow', Spectre:'des', Thayé:'dow', Yokaï:'dos', Yurei:'dfo',
};
const forced = { Deogen:'s', Moroï:'s', Goryo:'d', Obake:'u', Hantu:'f' };

test('les 30 entités et tous les sous-ensembles de preuves aux quatre quotas', () => {
  for (let n = 0; n <= 3; n++) {
    const s = newRound();
    s.options.limit = String(n);
    const pool = createEngine(s).read('evidencePool');
    assert.deepEqual(pool.map(g => g.name).sort(), Object.keys(evidence).sort());
    for (const { name, options } of pool) {
      const expected = [...evidence[name]].reduce((sets, k) => [...sets, ...sets.map(v => v+k)], [''])
        .filter(v => v.length === n && (!n || !forced[name] || v.includes(forced[name])))
        .map(v => [...v, ...(name === 'Le Mimic' ? ['o'] : [])].sort().join('')).sort();
      assert.deepEqual(options.map(v => v.sort().join('')).sort(), expected, name);
    }
  }
});

test('parité des 81 observations, des actions sur les preuves et du classement avec le site', () => {
  for (const mode of ['Professionnel','Cauchemar','Démence','Personnalisée']) {
    const s = newRound(mode);
    s.observations = { tele:true, oddUV:true, move:true };
    s.exclusions = { Obake:true };
    const e = createEngine(s);
    const r = createInvestigation({
      val: k => s.options[k], checked: k => s.options[k], seen: new Set(Object.keys(s.observations)),
      dismissedGhosts: new Set(['Obake']), match: { events: [] }, states: {},
    });
    const pool = r.activePicks();
    assert.deepEqual(names(e), pool.map(g => g.name));
    for (const x of checks) {
      const key = 'observation.' + x.id;
      assert.equal(e.read(key+'.visible').value, !r.scopeFor(x,pool).reason, key);
      assert.equal(e.read(key+'.enabled'), !!s.observations[x.id] || r.canMark(x,pool), key);
      assert.equal(e.read(key+'.active'), !!s.observations[x.id] && r.usable(x.id), key);
    }
    for (const k of keys) assert.deepEqual(e.read('evidenceActions')[k], {
      ...r.proofActions(+s.options.limit, k), selected: 0,
    });
    const result = r.matchFilterPool(pool);
    assert.deepEqual(e.read('ranking').map(g => g.score), pool.map(g => r.rank(g,result).score).sort((a,b) => b-a));
  }
});

test('les choix masqués, suspendus ou incompatibles restent récupérables', () => {
  const s = newRound();
  s.options.limit = '0';
  s.proof = { o:1, u:-2 };
  s.observations = { oddUV:true, tele:true };
  const e = createEngine(s);
  assert.deepEqual(names(e), ['Le Mimic']);
  assert.deepEqual(e.read('proofs').paused, { u:-1 });
  assert.equal(e.read('observation.oddUV.active'), false);
  assert.equal(e.read('observation.oddUV.checked'), true);
  assert.equal(e.read('observation.oddUV.enabled'), true);
  const updated = e.preferences({ scope:'picked', hideExpert:true });
  assert.ok(!updated.includes('ranking'));
  assert.equal(e.read('observation.tele.visible').value, false);
  assert.deepEqual(e.snapshot(), s);
  s.options.limit = '3';
  e.replace(s);
  assert.equal(e.read('activeProof').u, -1);
  assert.equal(e.read('observation.oddUV.active'), false);
  delete s.proof.u;
  e.replace(s);
  assert.equal(e.read('observation.oddUV.active'), true);
});

test('pièce forcée, déplacement spontané, contrat amical et outils indisponibles', () => {
  const s = newRound();
  Object.assign(s.options, { friendly:'Oui', curse:'0', moon:true });
  s.rooms.change = 'paw';
  s.rooms.book = [{id:1, name:'Hall', checks:['mirror','hunt'], temps:[]}];
  const e = createEngine(s);
  assert.equal(e.read('roomOrder').ranked[0].paused, 2);
  assert.equal(e.read('speedFactor'), 1.15);
  assert.equal(e.read('reward').value, 0);
  assert.ok(e.read('contract').disabled.includes('grace'));
  assert.ok(names(e).includes('Goryo'));
  s.rooms.change = 'unknown';
  s.observations.move = true;
  e.replace(s);
  assert.equal(e.read('ghost.Goryo').eliminatedBy, 'roomPool');
  s.options.room = 'Aucune';
  e.replace(s);
  assert.ok(names(e).includes('Goryo'));
});

test('encens confirmé, bornes inclusives, non-cumul, conflits et chasse maudite', () => {
  const s = newRound();
  s.journal[1] = event(1,0,'incense');
  const e = createEngine(s);
  for (const [at,count] of [[59,30],[60,2],[89,2],[90,29],[179,29],[180,30]]) {
    s.journal[2] = event(2,at);
    e.replace(s);
    assert.equal(names(e).length,count, 'à ' + at);
    assert.equal(e.read('timeline').conflict,at < 60);
    if (count === 2) assert.deepEqual(names(e),['Démon','Le Mimic']);
  }
  s.journal[2] = event(2,30,'incense');
  s.journal[3] = event(3,90);
  e.replace(s);
  assert.deepEqual(e.read('timeline').tests[0].blocked, ['spirit']);
  s.journal[3].trigger = 'cursed';
  assert.deepEqual(incenseWindows(Object.values(s.journal)), []);
  e.replace(s);
  assert.equal(names(e).length,30);
});

test('WebSocket fusion par clé, conflits, rejet de manche, horloge et isolation locale', () => {
  const initial = newRound(), host = createEngine(initial,5), peer = createEngine(initial,5);
  const a = host.snapshot(), b = peer.snapshot();
  a.proof.e = 1;
  b.proof.e = -1;
  b.observations.near = true;
  host.replace(a);
  peer.replace(b);
  const delta = peer.diff(initial);
  assert.ok(host.merge(delta,4).conflict);
  assert.deepEqual(host.snapshot(),a);
  assert.ok(host.merge(delta,5).conflict);
  assert.deepEqual(host.snapshot().proof,{ e:1 });
  assert.ok(host.snapshot().observations.near);
  peer.replace(host.snapshot());
  peer.preferences({ scope:'all', skip:['sex'] });
  assert.deepEqual(host.read('ranking'),peer.read('ranking'));
  const next = host.snapshot();
  next.clock.since = 12345;
  assert.deepEqual(host.replace(next),[]);
  assert.equal(host.snapshot().clock.since,12345);
  assert.ok(host.merge([['proof','e',1,99]],5).conflict);
  assert.deepEqual(host.snapshot(),next);
  next.options.limit = '7';
  assert.throws(() => host.replace(next), /invalide/);
  peer.replace(newRound(),6);
  assert.deepEqual(peer.read('local').skip,[]);
  assert.equal(peer.read('local').scope,'all');
});

test('WebSocket la suppression distante de la chasse active libère le chrono', () => {
  const s = newRound();
  s.journal[4] = event(4,10);
  s.clock.active = 4;
  const e = createEngine(s);
  assert.equal(e.merge([['journal','4',s.journal[4],null]]).conflict,false);
  assert.equal(e.snapshot().clock.active,null);
  assert.equal(e.read('timeline').active,0);
});

test('les 8 748 combinaisons quota × preuves ternaires respectent les options autorisées', () => {
  const rules = createInvestigation({});
  for (let quota = 0; quota <= 3; quota++) {
    const options = rules.solve(quota, {});
    for (let mask = 0; mask < 3 ** keys.length; mask++) {
      const state = Object.fromEntries(keys.map((k,i) => [k, Math.floor(mask / 3**i) % 3 - 1]));
      const expected = options.filter(g => g.options.some(set =>
        keys.every(k => state[k] === 0 || state[k] === (set.includes(k) ? 1 : -1))));
      assert.deepEqual(rules.solve(quota,state).map(g => g.name), expected.map(g => g.name));
    }
  }
});

test('chasses maudites, durée persistante, délai de grâce et récupération', () => {
  const s = newRound();
  s.journal[1] = event(1,10,'hunt',{ trigger:'cursed', end:40 });
  s.journal[2] = event(2,60);
  const e = createEngine(s);
  assert.deepEqual(names(e), ['Démon','Le Mimic']);
  const [first, second] = e.read('huntConditions');
  assert.equal(first.grace, 1);
  assert.equal(second.grace, 3);
  assert.equal(second.duration.small, 50);
  assert.equal(second.aggressiveObambo.small, 40);
  s.journal[2].at = 59;
  e.replace(s);
  assert.ok(e.read('diagnosis').incompatibleJournal);
  s.journal[2].at = 65;
  e.replace(s);
  assert.equal(names(e).length, 30);
});

test('mesures facultatives et bornes des modèles de vitesse', () => {
  assert.deepEqual(traits(), {});
  assert.deepEqual(traits({age:10}).Thayé, {speed:1,threshold:15});
  assert.equal(traits({movedObjects:13}).Deildegast.speed,1.7);
  assert.equal(traits({movedObjects:27}).Deildegast.speed,0.4);
  assert.deepEqual([59,60,179,180,300].map(sinceDoor => traits({sinceDoor}).Obambo.aggressive),
    [false,true,true,false,true]);
  assert.deepEqual(traits({temperature:9}).Hantu.speeds,[2.3,2.1]);
  assert.deepEqual(traits({temperature:-1}).Hantu.speeds,[2.7]);
  assert.equal(traits({sanity:0}).Moroï.speed,2.25);
  assert.throws(() => traits({age:11}),RangeError);
});

test('la Banshee utilise sa cible en coop et le diagnostic reste indépendant de la langue', async () => {
  const s = newRound();
  const observation = {
    phase:'base', pace:'', speed:null, gear:'', power:'', los:'', talk:'',
    lit:'', sprinting:'', flame:'', players:[45,95,100], target:45, during:null, temp:null,
  };
  s.journal[1] = event(1,45,'hunt',{sanity:80,observation});
  const e = createEngine(s);
  assert.ok(names(e).includes('Banshee'));
  observation.target = 95;
  e.replace(s);
  assert.equal(e.read('ghost.Banshee').eliminatedBy,'timeline');
  const { setTranslator } = await import('../src/domain/messages.js');
  setTranslator(() => { throw Error('traduction appelée'); }, () => ',');
  try {
    const other = createEngine(s);
    assert.deepEqual(other.read('ranking'),e.read('ranking'));
    assert.deepEqual(other.read('scopes'),e.read('scopes'));
  } finally {
    setTranslator(key => key, () => ',');
  }
});

test('le format WebSocket conserve la pause et les orbes bonus du Mimic', () => {
  const s = newRound();
  s.options.limit = '0';
  s.proof = { o:1, e:2, d:-2 };
  const e = createEngine(s);
  assert.deepEqual(e.read('progress'), { count:0, limit:0, bonus:true });
  assert.equal(e.read('evidence.e.paused'),1);
  assert.equal(e.read('evidence.d.paused'),-1);
  assert.deepEqual(e.snapshot().proof,s.proof);
  assert.equal(e.read('diagnosis').unique,'Le Mimic');
});

test('chaque observation respecte les candidats et scores de référence ainsi que le modèle du site', () => {
  const s = newRound();
  const e = createEngine(s);
  const cases = observationCases(Object.keys(evidence));
  assert.deepEqual(checks.map(x => x.id).sort(), Object.keys(cases).sort());
  for (const { id } of checks) {
    s.observations = { [id]:true };
    e.replace(s);
    const expected = cases[id];
    assert.deepEqual(names(e).sort(), [...expected.candidates].sort(), id + ' / candidats');
    const ranking = e.read('ranking');
    assert.deepEqual(ranking.map(g => g.name).sort(), names(e).sort(), id + ' / classement');
    const scores = Object.fromEntries(ranking.filter(g => g.score !== 0).map(g => [g.name, g.score]));
    assert.deepEqual(scores, expected.scores, id + ' / scores');
    assert.equal(e.read('observation.' + id + '.active'), true, id);
    const r = createInvestigation({
      val: k => s.options[k], checked: k => s.options[k], seen: new Set([id]),
      dismissedGhosts: new Set(), match: { events: [] }, states: {},
    });
    assert.deepEqual(names(e), r.activePicks().map(g => g.name), id);
    assert.equal(e.read('observation.' + id + '.active'), r.usable(id), id);
  }
});

test('les mêmes entrées produisent les mêmes résultats sur deux pairs et après recalcul complet', () => {
  const s = newRound('Cauchemar');
  const first = createEngine(s);
  s.observations = { breath:true, tele:true };
  s.proof = { s:1, u:1, o:1 };
  first.replace(s);
  const second = createEngine({ ...s, proof:{o:1,u:1,s:1}, observations:{tele:true,breath:true} });
  for (const { id } of first.describe()) {
    assert.deepEqual(first.read(id), second.read(id), id);
  }
  assert.deepEqual(names(first), ['Le Mimic']);
  const trace = first.explain('observation.Goryo.visible');
  assert.ok(trace.some(node => node.id === 'proof'));
  assert.ok(!trace.some(node => node.id === 'clock'));
  assert.deepEqual(first.replace(s),[]);
});
