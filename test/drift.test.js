import test from 'node:test';
import assert from 'node:assert/strict';
import { isDeepStrictEqual } from 'node:util';
import { createEngine, newRound, factEvent } from '../src/domain/rules/engine.js';

const names = engine => engine.read('candidates').map(g => g.name).sort();

test('audit coop, crucifix et ouverture saisis par des pairs distincts puis corrigés', () => {
  const s = newRound();
  s.journal[1] = event(1, 32, 'hunt');
  const host = createEngine(s), guest = createEngine(s);
  host.recordFact(2, 0, { type: 'door' }, 1);
  guest.recordFact(3, 10, { type: 'protection', item: 'crucifix' }, 2);
  const a = host.diff(s), b = guest.diff(s);
  assert.equal(host.merge(JSON.parse(JSON.stringify(b))).conflict, false);
  assert.equal(guest.merge(JSON.parse(JSON.stringify(a))).conflict, false);
  compareNodes(host, guest, 'convergence des profils');
  assert.deepEqual(names(host), ['Démon']);
  const before = guest.snapshot();
  const after = guest.snapshot();
  delete after.journal[2];
  guest.replace(after);
  host.merge(guest.diff(before));
  assert.deepEqual(names(host), ['Démon', 'Le Mimic']);
  compareNodes(host, createEngine(after), 'suppression de l’ouverture');
});

test('rejeu de faits rétroactifs, convergence WebSocket, annulation et changement de manche', () => {
  const start = newRound();
  start.journal[1] = { ...event(1, 80, 'hunt'), end: 100, sanity: 55 };
  const entries = [
    factEvent(30, 80, { type: 'scene', players: [{ player: 1, moving: true, distance: 3 }], complete: true }, 2),
    factEvent(10, 0, { type: 'door' }, 1),
    factEvent(20, 70, { type: 'age', level: 8 }, 3),
  ];
  const edits = entries.map(entry => {
    const guest = createEngine(start);
    guest.recordFact(entry.id, entry.at, entry.fact, entry.author);
    return JSON.parse(JSON.stringify(guest.diff(start)));
  });
  const expected = structuredClone(start);
  for (const entry of entries) expected.journal[entry.id] = entry;
  const reference = createEngine(expected);
  assert.equal(reference.read('ghost.Thayé').possible, false);
  assert.equal(reference.read('ghost.Obambo').possible, true);
  for (const order of [[0,1,2],[0,2,1],[1,0,2],[1,2,0],[2,0,1],[2,1,0]]) {
    const host = createEngine(start);
    for (const i of order) {
      assert.equal(host.merge(edits[i]).conflict, false);
      assert.deepEqual(host.merge(edits[i]).evaluated, []);
      compareNodes(host, createEngine(host.snapshot()), 'ajout ' + i);
    }
    compareNodes(host, reference, 'ordre ' + order);
    const correction = host.snapshot();
    correction.journal[10].at = 40;
    host.replace(correction);
    assert.equal(host.read('ghost.Obambo').possible, false);
    assert.equal(host.merge(edits[1]).conflict, true);
    compareNodes(host, createEngine(correction), 'correction conservée');
    const undo = createEngine(start).diff(correction);
    assert.equal(host.merge(undo).conflict, false);
    compareNodes(host, createEngine(start), 'annulation');
    host.replace(newRound(), 1);
    assert.equal(host.merge(edits[2], 0).conflict, true);
    compareNodes(host, createEngine(newRound(), 1), 'nouvelle manche');
  }
});
const event = (id, at, kind) => ({
  id, at, kind, end: null, enabled: kind === 'hunt', trigger: 'natural',
  confirmed: kind === 'incense', note: '', sanity: null, sighting: '',
});

function compareNodes(actual, expected, step) {
  const ids = engine => engine.describe().map(n => n.id).sort();
  assert.deepEqual(ids(actual), ids(expected), step);
  for (const id of ids(expected)) {
    assert.deepEqual(actual.read(id), expected.read(id), step + ' / ' + id);
  }
}

test('la perte de deux prérequis indépendants suspend une observation jusqu’au rétablissement des deux', () => {
  const s = newRound();
  const e = createEngine(s);
  s.observations.drain = true;
  for (const [monitor, breaker, active] of [
    ['Oui', 'Allumé', true], ['Non', 'Allumé', false], ['Non', 'Cassé', false],
    ['Oui', 'Cassé', false], ['Oui', 'Éteint', true],
  ]) {
    Object.assign(s.options, { monitor, breaker });
    e.replace(s);
    const step = monitor + ' / ' + breaker;
    assert.equal(e.read('observation.drain.checked'), true, step);
    assert.equal(e.read('observation.drain.enabled'), true, step);
    assert.equal(e.read('observation.drain.active'), active, step);
    assert.equal(e.read('observation.drain.visible').value, active, step);
    if (active) assert.deepEqual(names(e), ['Djinn', 'Le Mimic'], step);
    else assert.equal(names(e).length, 30, step);
  }
});

test('la combinaison de signatures, du sexe et des orbes respecte les limites du Mimic', () => {
  const s = newRound();
  const e = createEngine(s);
  s.observations = { Banshee: true, shape: true };
  e.replace(s);
  assert.deepEqual(names(e), ['Le Mimic']);
  for (const invalidate of [
    state => { state.options.sex = 'm'; },
    state => { state.proof.o = -1; },
    state => { state.observations.Goryo = true; },
  ]) {
    const changed = structuredClone(s);
    invalidate(changed);
    e.replace(changed);
    assert.deepEqual(names(e), []);
    assert.equal(e.read('diagnosis').incompatibleSigns, true);
    e.replace(s);
    assert.deepEqual(names(e), ['Le Mimic']);
  }
});

test('le classement cumule les indices secondaires à 35 % avec un plafond de quatre points', () => {
  const s = newRound();
  const e = createEngine(s);
  for (const [id, score] of [['roam', 3], ['stalk', 7.05], ['focus', 12.15], ['sing', 13]]) {
    s.observations[id] = true;
    e.replace(s);
    assert.equal(names(e).length, 30);
    const [leader] = e.read('ranking');
    assert.equal(leader.name, 'Banshee');
    assert.ok(Math.abs(leader.score - score) < 1e-12, id + ' / score obtenu ' + leader.score);
  }
});

test('les mises à jour successives et leurs annulations concordent avec un calcul à neuf', () => {
  const engine = createEngine();
  const s = newRound();
  const local = { scope: 'live', hideExpert: false, skip: [] };
  const history = [];
  const steps = [
    ['indices', () => { s.observations = { move: true, tele: true }; }],
    ['pièce', () => { s.rooms.book = [{ id: 1, name: 'Hall', checks: ['orb'], temps: [2, 1] }]; }],
    ['preuve', () => { s.proof.u = 1; }],
    ['exclusion', () => { s.exclusions.Obake = true; }],
    ['filtre local', () => { local.hideExpert = true; local.skip = ['sex']; }],
    ['encens', () => { s.journal[1] = event(1, 10, 'incense'); }],
    ['chasse', () => { s.journal[2] = event(2, 80, 'hunt'); s.clock.active = 2; }],
    ['correction horaire', () => { s.journal[2].at = 100; }],
    ['pause', () => { s.options.limit = '0'; }],
    ['orbes', () => { s.proof.o = 1; }],
    ['contrat amical', () => { s.options.friendly = 'Oui'; }],
    ['sélection locale', () => { local.scope = 'picked'; }],
    ['fin de chasse', () => { s.clock.active = null; s.journal[2].end = 115; }],
  ];
  function check(label, state, preferences) {
    engine.replace(state);
    if (!isDeepStrictEqual(engine.read('local'), preferences)) engine.preferences(preferences);
    const fresh = createEngine(state);
    fresh.preferences(preferences);
    compareNodes(engine, fresh, label);
    assert.deepEqual(engine.replace(state), [], label);
  }
  for (const [label, change] of steps) {
    history.push([label, structuredClone(s), structuredClone(local)]);
    change();
    check(label, s, local);
  }
  for (const [label, state, prefs] of history.reverse()) check('annulation ' + label, state, prefs);
});

test('WebSocket à quatre joueurs, les six ordres de livraison et les doublons convergent', () => {
  const initial = newRound();
  const expected = newRound();
  expected.observations.breath = true;
  expected.proof.o = 1;
  expected.exclusions.Deogen = true;
  expected.journal[1] = event(1, 15, 'incense');
  expected.journal[2] = event(2, 80, 'hunt');
  const reference = createEngine(expected, 3);
  assert.deepEqual(names(reference), ['Le Mimic']);
  const edits = [
    { observations: expected.observations },
    { proof: expected.proof, exclusions: expected.exclusions },
    { journal: expected.journal },
  ].map(patch => {
    const guest = createEngine({ ...initial, ...patch }, 3);
    guest.preferences({ hideExpert: true, skip: ['sex'] });
    return JSON.parse(JSON.stringify(guest.diff(initial)));
  });
  for (const order of ['012', '021', '102', '120', '201', '210']) {
    const host = createEngine(initial, 3);
    for (const index of order) {
      assert.equal(host.merge(edits[index], 3).conflict, false, order);
      assert.deepEqual(host.merge(edits[index], 3), { conflict: false, evaluated: [] }, order);
    }
    assert.deepEqual(host.snapshot(), expected, order);
    compareNodes(host, reference, order);
    host.replace(initial, 4);
    for (const edit of edits) assert.equal(host.merge(edit, 3).conflict, true);
    compareNodes(host, createEngine(initial, 4), 'nouvelle manche ' + order);
  }
});
