const { test } = Deno;
import assert from 'node:assert/strict';
import { createInvestigation } from '../src/domain/investigation.ts';
import { checks } from '../src/domain/catalog.ts';
import { matchValidEvent } from '../src/domain/journal.ts';
import { createProtocol } from '../src/sync/protocol.ts';

function hunt(at, speed, observation = {}, event = {}) {
  return {
    id: at, at, kind: 'hunt', end: null, enabled: true, trigger: 'natural',
    sanity: null, note: '', confirmed: false, sighting: '',
    observation: {
      phase: 'base', pace: 'exact', speed, gear: '', power: '', los: '', talk: '',
      lit: '', sprinting: '', flame: '', players: [], target: null, during: null,
      temp: null, ...observation,
    },
    ...event,
  };
}

test('le guide suit les chasses du journal, même sans filtrage, et leur suppression', () => {
  const events: {kind: string; enabled?: boolean; trigger?: string}[] = [{ kind: 'incense' }, { kind: 'sighting' }];
  const settings = { limit: '3', sex: 'f', monitor: 'Oui' };
  const rules = createInvestigation({
    val: id => settings[id] ?? '', checked: () => false, match: { events },
    seen: new Set(), states: {}, dismissedGhosts: new Set(),
  });
  const pool = rules.solve(3, {});
  function questions() {
    const skip = new Set();
    for (let i = 0; i <= checks.length; i++) {
      const q = rules.nextQuestionFor(pool, { skip, rooms: {} });
      if (!q) return skip;
      skip.add(q[0]);
    }
    assert.fail('Le guide répète une question passée');
  }
  const before = questions();
  assert.ok(before.has('check:Banshee'));
  assert.ok(before.has('check:candle'));
  assert.ok(!before.has('check:Dayan'));
  assert.ok(!before.has('check:blink'));
  assert.ok(rules.usable('Dayan'));

  events.push({ kind: 'hunt', enabled: false, trigger: 'cursed' });
  const first = questions();
  assert.ok(first.has('check:Dayan'));
  assert.ok(!first.has('check:fastHunt'));
  assert.ok(!first.has('check:dual'));
  assert.ok(!first.has('check:Le Mimic'));

  events.push(hunt(120, 1.7));
  const second = questions();
  assert.ok(second.has('check:fastHunt'));
  assert.ok(second.has('check:dual'));
  assert.ok(second.has('check:Le Mimic'));
  events.splice(2);
  assert.deepEqual(questions(), before);
});

function diagnose(events, options = {}, names = ['Esprit', 'Moroï', 'Banshee', 'Le Mimic']) {
  const settings = { factor: '100', monitor: 'Oui', ...options };
  const rules = createInvestigation({
    val: id => settings[id] ?? '', checked: () => false, match: { events },
    seen: new Set(), states: {}, dismissedGhosts: new Set(),
  });
  const result = rules.matchFilterPool(names.map(name => ({ name })));
  return { ...result, names: result.pool.map(g => g.name), ranks: result.pool.map(g => rules.rank(g, result)) };
}

test('deux vitesses de base précises, ordre chronologique et retrait du filtre', () => {
  const a = hunt(60, 1.5, {}, { sanity: 45 });
  const b = hunt(120, 2, {}, { sanity: 18 });
  const result = diagnose([b, a]);
  assert.ok(result.trends.has('Moroï'));
  assert.ok(result.ranks.find(g => g.name === 'Moroï').score > 0);
  assert.deepEqual(result.names, ['Moroï', 'Le Mimic']);
  assert.equal(diagnose([a,b], { monitor: 'Non' }).trends.size, 0);
  assert.equal(diagnose([a,b], { friendly: 'Oui' }).removed, 0);
  assert.ok(diagnose([a,b], {}, ['Esprit']).conflict);
  b.enabled = false;
  assert.equal(diagnose([a,b]).removed, 0);
  assert.equal(diagnose([a,b]).trends.size, 0);
});

test('une poursuite, une phase inconnue ou une estimation ne filtre pas la vitesse', () => {
  for (const o of [{ phase: 'chase' }, { phase: 'any' }, { pace: 'fast', speed: null }]) {
    assert.equal(diagnose([hunt(60, 2), hunt(120, 2, o)]).removed, 0);
  }
  assert.equal(diagnose([hunt(60, 2.55), hunt(120, 2.55)], { factor: '150' }).removed, 0);
});

test('les comparaisons utilisent les conditions de chaque chasse', () => {
  const a = hunt(60, 1.7, { gear: 'off', temp: 14 });
  const b = hunt(120, 2.5, { gear: 'on', temp: -3 });
  const { trends } = diagnose([a,b]);
  assert.ok(trends.has('Raiju') && trends.has('Hantu'));
  assert.ok(diagnose([hunt(60,1.5), hunt(120,1.9)]).trends.has('Les Jumeaux'));
  assert.ok(diagnose([hunt(60,2.4), hunt(120,2.05), hunt(180,1.7)]).trends.has('Thayé'));
  const common = { power: 'on', gear: 'off' };
  assert.ok(diagnose([
    hunt(60,1.5,{ ...common, los:'yes' }), hunt(120,2,{ ...common, los:'no' }),
  ]).trends.has('Le Mimic'));
});

test('le seuil utilise uniquement la santé au départ des chasses naturelles', () => {
  const a = hunt(60, 1.7, { during: 15, target: 40 }, { sanity: 70 });
  assert.deepEqual(diagnose([a]).names, ['Banshee', 'Le Mimic']);
  a.observation.target = 80;
  assert.deepEqual(diagnose([a]).names, ['Le Mimic']);
  a.trigger = 'cursed';
  assert.equal(diagnose([a]).removed, 0);
});

test('ancien journal et fusion de deux chasses en coop', () => {
  const a = hunt(60, 1.5);
  const b = hunt(120, 1.9);
  assert.ok(matchValidEvent({ ...a, observation: undefined }));
  assert.ok(!matchValidEvent(hunt(60, 9)));
  const peer = createProtocol([]);
  const base = {
    options: { moon: false }, proof: {}, observations: {}, exclusions: {}, journal: {},
    rooms: { known: false, change: 'unknown', book: [], favorite: 0, past: [] },
    clock: { elapsed: 0, since: null, active: null },
  };
  const delta = peer.peerDiff(base, { ...base, journal: { [a.id]: a } });
  const merged = peer.peerMerge({ ...base, journal: { [b.id]: b } }, delta);
  assert.equal(merged.conflict, false);
  assert.deepEqual(Object.values(merged.state.journal), [a,b]);
});
