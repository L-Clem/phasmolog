const { test } = Deno;
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { createEngine, newRound, factEvent, traits } from '../src/domain/rules/engine.ts';
import { speeds, fixed, ranges } from '../src/domain/catalog.ts';
import { chaseMaximum } from '../src/domain/hunts.ts';

// Référentiel indépendant. Les maxima incluent les pouvoirs et la cible connue.
// Une paire avec "range" indique les extrémités, pas deux vitesses discrètes.
const profiles: Record<string, [number, number[]?, string?, boolean?]> = {
  Aswang: [50,[1.53]], Banshee: [50], Cauchemar: [60],
  Dayan: [65,[1.2,1.7,2.25]], Deildegast: [50,[0.4,3],'range',true], Démon: [100],
  Deogen: [40,[0.4,3],'range',true], Djinn: [50,[1.7,2.5]], Esprit: [50], Fantôme: [50],
  Gallu: [60,[1.36,1.7,1.955]], Goryo: [50], Hantu: [50,[1.4,2.7],'range',true],
  Kormos: [70,[1.7,2.21]], 'Les Jumeaux': [50,[1.5,1.9]], 'Le Mimic': [100,null],
  Moroï: [50,[1.5,2.25],'range'], Myling: [50], Obake: [50], Obambo: [65,[1.445,1.955]],
  Ombre: [35], Oni: [50], Onryo: [100], Poltergeist: [50], Raiju: [65,[1.7,2.5]],
  Revenant: [50,[1,3],null,true], Spectre: [50], Thayé: [75,[1,2.75],'range',true],
  Yokaï: [80], Yurei: [50],
};

function hunt(at, sanity = null, observation = {}) {
  return { kind: 'hunt', id: 100, at, end: at+10, enabled: true, confirmed: false, note: '',
    sighting: '', trigger: 'natural', sanity, observation: {
      phase: 'any', pace: '', speed: null, target: null, during: null, temp: null, players: [],
      power: '', gear: '', los: '', lit: '', sprinting: '', talk: '', flame: '', ...observation,
    } };
}
const fact = (id, at, type, fields = {}) => factEvent(id, at, { type, ...fields });
const burn = (id, at) => fact(id, at, 'protection', { item: 'crucifix' });
const possible = (e, name) => e.read('ghost.' + name).possible;
function session(...events) {
  const s = newRound();
  for (const event of events) s.journal[event.id] = event;
  return createEngine(s);
}

test('audit des 30 profils, vitesses à 100 %, accélération et seuils avec marge de deux points', () => {
  const e = createEngine();
  const s = e.snapshot();
  assert.deepEqual(e.read('candidates').map(g => g.name).sort(), Object.keys(profiles).sort());
  for (const [name, [,base = [1.7],range,noLos = false]] of Object.entries(profiles)) {
    if (base === null) continue;
    assert.deepEqual(speeds[name] ?? [1.7], base, name);
    assert.equal(ranges.includes(name), range === 'range', name);
    assert.equal(fixed.includes(name), noLos, name);
  }
  for (const sanity of [37,38,42,43,52,53,62,63,67,68,72,73,77,78,82,83,100]) {
    s.journal[100] = hunt(10, sanity, { target: sanity });
    e.replace(s);
    for (const [name,[maximum]] of Object.entries(profiles))
      assert.equal(possible(e, name), sanity <= maximum + 2, name + ' à ' + sanity);
  }
});

test('le DAT répertorie chaque fiche, ses preuves et les cinq preuves forcées', () => {
  const html = readFileSync(new URL('../docs/architecture/DAT-moteur.html', import.meta.url), 'utf8');
  const rows = [...html.matchAll(/<td><a href="https:\/\/phasmophobia\.wattle\.wiki\/wiki\/([^"]+)">([^<]+)<\/a><br><code>([^<]+)<\/code>/g)];
  const pool = createEngine().read('evidencePool');
  assert.equal(rows.length, 30);
  assert.equal(new Set(rows.map(row => row[1])).size, 30);
  for (const { name, code, force } of pool) {
    const row = rows.find(row => row[2] === name);
    assert.ok(row, name);
    const sorted = [...code].sort().map(k => k.toUpperCase() + (k === force ? '*' : '')).join('');
    assert.equal(row[3], sorted + (name === 'Le Mimic' ? ' + O' : ''), name);
  }
});

test('santé contextualisée et Banshee sans mesure de moyenne', () => {
  for (const [name, field, value, cap] of [
    ['Cauchemar','lit','yes',40], ['Kormos','sprinting','no',50],
    ['Yokaï','talk','no',50], ['Raiju','gear','off',50],
  ] as const) {
    for (const delta of [2,3])
      assert.equal(possible(session(hunt(5, cap + delta, { [field]: value })), name), delta === 2, name);
  }
  assert.equal(possible(session(hunt(5, null, { players: [80,90] })), 'Banshee'), false);
  assert.equal(possible(session(hunt(5, null, { players: [30,90], target: 90 })), 'Banshee'), false);
  const roster = fact(1, 0, 'roster', { players: [1,2,3] });
  const dead = fact(2, 1, 'player', { player: 3, status: 'dead' });
  assert.equal(possible(session(roster, dead, hunt(5, 77)), 'Banshee'), true);
  assert.equal(possible(session(roster, dead, hunt(5, 78)), 'Banshee'), false);
  assert.equal(possible(session(hunt(5, 78)), 'Banshee'), true);
});

test('paliers Moroï, accélération additive des Jumeaux et score de poursuite', () => {
  const steps = [2.25,2.164,2.081,1.998,1.915,1.832,1.749,1.66,1.583,1.5];
  for (let i = 0; i < steps.length; i++) {
    for (const sanity of [5*i,5*i+4.99]) assert.equal(traits({ sanity }).Moroï.speed, steps[i]);
  }
  assert.equal(chaseMaximum('Les Jumeaux', 1.5), 2.605);
  assert.equal(chaseMaximum('Les Jumeaux', 1.9), 3.005);
  const score = speed => session(hunt(30, null, { phase: 'chase', pace: 'exact', speed }))
    .read('ranking').find(g => g.name === 'Les Jumeaux').score;
  assert.equal(score(3.005) - score(3.11), 4);
});

test('crucifix, récupération, exception maudite et attente Onryo', () => {
  for (const t of [19,20,24,25]) {
    const e = session(burn(1, 10), hunt(t + 10));
    assert.equal(e.read('diagnosis').incompatibleJournal, t < 20);
    assert.equal(e.read('timeline').criteria[0].spacing, t);
    if (t >= 20) assert.equal(e.read('candidates').length, t < 25 ? 2 : 30);
  }
  assert.equal(session(burn(1, 10), { ...hunt(11), trigger: 'cursed' }).read('candidates').length, 30);
  const e = session(burn(1, 10), ...[1,2,3].map(id => fact(id+1, 10+id, 'blowout')),
    fact(5, 34, 'flameAttempt'), fact(6, 35, 'flameAttempt'));
  assert.equal(e.replayAt(34).ghostStates.current.Onryo.pending, true);
  assert.equal(e.read('ghostStates').current.Onryo.outcome, 'attempt');
});

test('Gallu, encens en chasse et échéance de la dernière cécité hors chasse', () => {
  const incense = (id, at) => ({ id, at, kind: 'incense', end: null, enabled: false, confirmed: true,
    sanity: null, trigger: 'unknown', note: '', sighting: '' });
  const e = session(fact(1, 0, 'gallu', { state: 'normal' }), hunt(1), incense(2, 3), incense(3, 100));
  const mode = at => e.replayAt(at).ghostStates.current.Gallu.mode;
  assert.equal(mode(7), 'normal');
  assert.equal(mode(8), 'enraged');
  assert.equal(mode(11), 'weakened');
  assert.equal(mode(104), 'weakened');
  assert.equal(mode(105), 'normal');
  assert.equal(session(hunt(10), incense(101, 10)).read('diagnosis').incompatibleJournal, true);
});

test('la cible antérieure de la Banshee ne suit pas une nouvelle imitation', () => {
  const events = [
    fact(1, 0, 'target', { player: 1 }), fact(2, 60, 'imitation', { ghost: 'Banshee' }),
    fact(3, 70, 'player', { player: 1, status: 'alive', sanity: 95 }),
  ];
  const e = session(...events, hunt(70, 60));
  assert.equal(possible(e, 'Banshee'), false);
  assert.equal(possible(e, 'Le Mimic'), true);
  assert.equal(possible(session(...events, hunt(70, 60, { target: 95 })), 'Le Mimic'), false);
});

test('Mimic, modèle au moment de la fumigation et expiration de la certitude', () => {
  const door = fact(1, 0, 'door');
  const copy = fact(2, 60, 'imitation', { ghost: 'Esprit' });
  const incense = { ...hunt(61), id: 3, end: null, enabled: false, confirmed: true, kind: 'incense' };
  delete incense.observation;
  assert.equal(possible(session(door, hunt(59, 90)), 'Le Mimic'), false);
  assert.equal(possible(session(door, hunt(60, 90)), 'Le Mimic'), true);
  assert.equal(possible(session(copy, hunt(89, 90)), 'Le Mimic'), false);
  assert.equal(possible(session(copy, hunt(90, 90)), 'Le Mimic'), true);
  const change = fact(4, 91, 'imitation', { ghost: 'Démon' });
  for (const t of [179,180])
    assert.equal(possible(session(door, copy, incense, change, hunt(61+t)), 'Le Mimic'), t === 180);
  assert.equal(possible(session(door, { ...incense, at: 20 }, hunt(80)), 'Le Mimic'), false);
  assert.equal(possible(session(incense, hunt(121)), 'Le Mimic'), true);
});
