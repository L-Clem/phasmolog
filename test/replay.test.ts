const { test } = Deno;
import assert from 'node:assert/strict';
import { createEngine, factEvent, newRound } from '../src/domain/rules/engine.ts';
import { matchValidEvent } from '../src/domain/journal.ts';

const hunt = (id, at, end, extra = {}) => ({
  id, at, end, kind: 'hunt', enabled: true, confirmed: false, trigger: 'natural',
  note: '', sanity: null, sighting: '', ...extra,
});
function round(...events) {
  const snapshot = newRound();
  for (const event of events) snapshot.journal[event.id] = event;
  return snapshot;
}
const current = (engine, at) => engine.replayAt(at).ghostStates.current;
const possible = (e, name) => e.read('ghost.' + name).possible;
const fact = (id, at, type, fields = {}) => factEvent(id, at, { type, ...fields });
const player = (id, at, player, status, sanity?: number) => fact(id, at, 'player', { player, status, sanity });

test('cible Banshee, ordre de connexion connu, décès, départ et mesures contemporaines', () => {
  const s = round(fact(1, 0, 'roster', { players: [4,2,1,3] }),
    player(2, 0, 1, 'alive'), player(3, 0, 2, 'alive'), player(4, 0, 4, 'alive'),
    fact(5, 1, 'target', { player: 1 }), player(6, 2, 1, 'dead'),
    player(7, 5, 4, 'disconnected'), player(8, 8, 2, 'alive', 53), hunt(9, 8, 30));
  const e = createEngine(s);
  for (const [at, target] of [[1,1],[2,null],[3,null],[4,4],[5,null],[7,2]])
    assert.equal(current(e, at).Banshee.target, target);
  assert.equal(possible(e, 'Banshee'), false);
  assert.equal(possible(e, 'Ombre'), true);
  s.journal[8].at--;
  e.replace(s);
  assert.equal(possible(e, 'Banshee'), true);
  delete s.journal[1];
  e.replace(s);
  assert.equal(e.read('playerState').target, null);
});

test('scène complète, distances directes et trajet, positions périmées, partielles ou concurrentes', () => {
  const scene = fact(20, 10, 'scene', { ghostRoom: 2, complete: true, target: 2, device: 8, power: true,
    players: [{ player: 1, distance: 0, room: 1 }, { player: 2, distance: 10, path: 5, moving: false, room: 2, visible: true }] });
  const s = round(scene, player(2, 9, 1, 'dead'), fact(21, 10, 'map', { size: 'medium' }), hunt(3, 10, 25));
  const e = createEngine(s);
  const context = () => e.read('huntConditions')[0].context;
  assert.deepEqual(context(), { Dayan: { speed: 1.2, threshold: 45 }, Raiju: { speed: 2.5, threshold: 65 },
    Ombre: { blocked: true }, Deogen: { speed: 2.4 }, Djinn: { speed: 2.5 } });
  assert.equal(possible(e, 'Ombre'), false);
  for (const patch of [{ trigger: 'cursed' }, { trigger: 'natural', enabled: false }]) {
    Object.assign(s.journal[3], patch);
    e.replace(s);
    assert.equal(possible(e, 'Ombre'), true);
  }
  Object.assign(s.journal[3], { enabled: true, sanity: 48 });
  e.replace(s);
  assert.equal(possible(e, 'Dayan'), false);
  scene.fact.complete = false;
  e.replace(s);
  assert.equal(context().Dayan, undefined);
  assert.equal(possible(e, 'Dayan'), true);
  scene.at--;
  e.replace(s);
  assert.deepEqual(context(), {});
  scene.at++;
  e.recordFact(24, 10, { type: 'scene', complete: true, players: [] });
  assert.deepEqual(context(), {});
});

test('le profil de vitesse modifie le classement, le mode amical suspend les critères', () => {
  const observation = {
    pace: 'exact', phase: 'base', speed: 1.2, los: '', power: '', gear: '', lit: '', talk: '',
    sprinting: '', flame: '', temp: null, target: null, during: null, players: [],
  };
  const scene = fact(1, 10, 'scene', { complete: true, ghostRoom: 1,
    players: [{ player: 1, room: 1, distance: 5, moving: false }] });
  const s = round(scene, hunt(2, 10, 30, { observation }));
  const e = createEngine(s);
  const score = () => e.read('ranking').find(g => g.name === 'Dayan').score;
  const still = score();
  scene.fact.players[0].moving = true;
  e.replace(s);
  assert.equal(still - score(), 7);
  assert.equal(possible(e, 'Dayan'), true);
  assert.equal(possible(e, 'Ombre'), false);
  s.options.friendly = 'Oui';
  e.replace(s);
  assert.equal(possible(e, 'Ombre'), true);
  assert.deepEqual(e.read('huntConditions'), []);
});

test('Gallu, sel sans cumul, affaiblissement en fin de chasse et délai d’aveuglement', () => {
  const protection = (id, at, item) => fact(id, at, 'protection', { item });
  const e = createEngine(round(fact(1, 0, 'gallu', { state: 'normal' }), protection(2, 1, 'salt'),
    protection(3, 2, 'salt'), hunt(4, 3, 14), protection(5, 14, 'salt'), protection(6, 18, 'blind')));
  for (const [at, mode] of [[2,'normal'],[3,'enraged'],[13,'enraged'],[14,'weakened'],
    [16,'weakened'],[17,'normal'],[22,'normal'],[23,'enraged']])
    assert.equal(current(e, at).Gallu.mode, mode, String(at));
  assert.equal(e.read('ghostStates').hunts[4].context.Gallu.threshold, 60);
  assert.equal(e.replayAt(10).eventLog.events.at(-1).end, null);
  assert.throws(() => e.replayAt(-1));
});

test('Thayé différé, objets distincts, crucifix, durée et cycle Obambo ancré à la première ouverture', () => {
  const object = (id, at, object) => fact(id, at, 'object', { object });
  const s = round(fact(1, 0, 'door'), fact(2, 30, 'door'), fact(3, 1, 'age', { level: 1 }),
    fact(4, 1, 'map', { size: 'small' }), object(5, 2, 2), object(6, 3, 2), object(7, 5, 3),
    hunt(8, 60, 99), fact(9, 70, 'age', { level: 2 }), object(10, 72, 4),
    player(11, 80, 2, 'dead'), player(12, 81, 2, 'dead'), object(13, 100, 1),
    fact(14, 101, 'protection', { item: 'crucifix' }));
  s.options.extend = 'Faible';
  const e = createEngine(s);
  for (const [at, expected] of [[59,false],[60,true],[179,true],[180,false],[300,true]])
    assert.equal(current(e, at).Obambo.aggressive, expected);
  assert.equal(current(e, 80).Thayé.age, 1);
  assert.equal(current(e, 99).Thayé.age, 2);
  for (const [at, n] of [[80,2],[99,0],[100,1],[101,0]]) assert.equal(current(e, at).Deildegast.movedObjects, n);
  const [conditions] = e.read('huntConditions');
  assert.equal(conditions.context.Deildegast.speed, 2.8);
  assert.equal(conditions.deaths, 1);
  assert.equal(conditions.seconds, 45);
  assert.equal(conditions.obamboSeconds, 39);
});

test('Onryo, attente puis protection, troisième souffle annulé en chasse ou sous encens', () => {
  const blows = t => [t,t+1,t+2].map(n => fact(n, n, 'blowout', { otherFlame: true }));
  const e = createEngine(round(...blows(1), fact(4, 4, 'flameAttempt'), hunt(5, 5, 20),
    ...blows(6), hunt(21, 21, null, { kind: 'incense', confirmed: true }), ...blows(22)));
  assert.equal(current(e, 3).Onryo.pending, true);
  assert.equal(current(e, 4).Onryo.outcome, 'protected');
  // La flamme qui a bloqué la tentative est déjà le premier souffle du cycle suivant.
  assert.equal(current(e, 4).Onryo.count, 1);
  for (const t of [7,23]) assert.equal(current(e, t).Onryo.outcome, 'cancelled');
  assert.equal(current(e, 24).Onryo.count, 1);
});

test('Mimic, fenêtre sans tirage, manifestation et chasse active ou fin inconnue', () => {
  const imitation = (t, ghost = 'Ombre') => fact(t, t, 'imitation', { ghost });
  const s = round(fact(1, 0, 'door'), imitation(59), imitation(60), imitation(89),
    fact(2, 90, 'manifestation', { until: 95 }), imitation(91), imitation(95, 'Dayan'),
    hunt(3, 96, null), imitation(97));
  s.options.sex = 'm';
  s.clock.active = 3;
  const e = createEngine(s);
  assert.deepEqual(e.read('ghostStates').imitations.map(x => x.reason), ['early',null,'early','busy','sex','busy']);
  assert.equal(current(e, 95)['Le Mimic'].possibleChange, true);
  s.clock.active = null;
  e.replace(s);
  assert.equal(e.read('ghostStates').imitations.at(-1).reason, null);
});

test('validation du journal local et distant, identités et témoignages dédoublés', () => {
  const e = createEngine();
  const witness = { type: 'witness', occurrence: 1, sign: 'quick' };
  for (const id of [1,2,3]) e.recordFact(id, 1, witness, id === 1 ? 1 : 2);
  assert.deepEqual(e.read('eventLog').reports, [{ ...witness, authors: [1,2] }]);
  assert.deepEqual(e.recordFact(1, 1, witness, 1), []);
  assert.throws(() => e.recordFact(1, 2, witness, 1));
  assert.throws(() => e.recordFact(4, 0, witness));
  for (const fact of [{ type: 'door', extra: 1 }, { type: 'roster', players: [1,1] },
    { type: 'player', player: 5, status: 'alive' }, { type: 'age', level: 11 },
    { type: 'scene', complete: true, players: [{ player: 1, distance: -1 }] }, { type: '__proto__' }]) {
    const bad = { ...factEvent(4, 1, { type: 'door' }), fact };
    assert.equal(matchValidEvent(bad), false);
    assert.equal(e.merge([['proof','e',null,1],['journal','4',null,bad]]).conflict, true);
    assert.deepEqual(e.snapshot().proof, {});
  }
});
