import test from 'node:test';
import assert from 'node:assert/strict';
import { createInvestigationView } from '../src/ui/investigation.js';
import { newRound, profileReward, rewardAlternatives } from '../src/domain/rules/contract.js';

const preferences = { hideExpert: false, scope: 'live', skip: [] };

test('les fiches, le guide et les cartes suivent la langue sans modifier le diagnostic', () => {
  let language = 'fr';
  const view = createInvestigationView({
    tr: key => language + '/' + key,
    decimal: () => language === 'fr' ? ',' : '.',
  });
  const state = newRound();
  state.observations.tele = true;
  view.sync(state, preferences, 0);
  const candidates = view.activePicks();
  assert.equal(view.read('question')[0], 'sex');
  assert.match(view.read('question')[1], /^fr\//);
  assert.match(view.read('ranking')[0].info, /1,70/);
  assert.equal(view.read('hints').Spectre.marked, true);
  assert.equal(view.scopeFor({ id: 'tele' }).caption.includes('fr/'), true);
  language = 'en';
  view.sync(state, preferences, 0, true);
  assert.match(view.read('question')[1], /^en\//);
  assert.match(view.read('ranking')[0].info, /1\.70/);
  assert.equal(view.scopeFor({ id: 'tele' }).caption.includes('en/'), true);
  assert.deepEqual(view.activePicks(), candidates);
});

test('la liste et le wiki distinguent sélection, suspension et visibilité locale', () => {
  const view = createInvestigationView();
  const state = newRound();
  state.observations.oddUV = true;
  view.sync(state, preferences, 0);
  assert.deepEqual(view.activePicks().map(g => g.name).sort(), ['Le Mimic', 'Obake']);
  assert.ok(view.read('context').required.includes('u'));
  state.options.limit = '0';
  view.sync(state, preferences, 0);
  assert.equal(view.read('observation.oddUV.active'), false);
  assert.equal(view.read('observation.oddUV.visible').value, false);
  assert.ok(view.blockReason('oddUV'));
  assert.ok(view.enabled('oddUV'));
  view.setScope('picked');
  assert.equal(view.read('observation.oddUV.visible').value, true);
  assert.equal(view.read('observation.Goryo.visible').value, false);
  view.setScope('');
  assert.equal(view.read('observation.oddUV.visible').value, false);
  assert.equal(view.read('wikiProofs').live.length, 30);
});

test('un journal distant pilote les filtres et les diagnostics, puis la partie locale est restaurée', () => {
  const view = createInvestigationView();
  const local = newRound();
  local.observations.Goryo = true;
  view.sync(local, preferences, 0);
  const remote = newRound();
  const event = { end: null, trigger: 'natural', sanity: null, sighting: '', note: '' };
  remote.journal = {
    1: { ...event, id: 1, at: 5, kind: 'incense', confirmed: true, enabled: false },
    2: { ...event, id: 2, at: 75, kind: 'hunt', confirmed: false, enabled: true },
  };
  view.sync(remote, preferences, 3);
  assert.deepEqual(view.read('timeline').criteria[1].labels, ['journal.incenseWindow']);
  assert.deepEqual(view.activePicks().map(g => g.name), ['Démon', 'Le Mimic']);
  assert.equal(view.read('ranking').length, 2);
  assert.equal(view.read('ghost.Goryo').eliminatedBy, 'timeline');
  remote.journal[2].enabled = false;
  view.sync(remote, preferences, 3);
  assert.equal(view.activePicks().length, 30);
  view.sync(local, preferences, 0);
  assert.equal(view.read('diagnosis').unique, 'Goryo');
  assert.deepEqual(view.read('timeline').criteria, []);
});

test('les pièces et les simulations de contrats ne modifient pas les autres choix', () => {
  const view = createInvestigationView();
  const state = newRound();
  view.sync(state, preferences, 0);
  const rooms = structuredClone(state.rooms);
  rooms.book.push({ id: 1, name: 'Entrée', checks: ['orb'], temps: [] });
  view.replaceRooms(rooms);
  assert.equal(view.read('roomOrder').winner.id, 1);
  assert.equal(view.read('evidence.o.confirmable'), true);
  assert.equal(view.read('evidence.o.selected'), 0);
  const value = view.read('reward').value;
  assert.equal(profileReward(state.options).value, value);
  const alternatives = rewardAlternatives(state.options, 0);
  assert.ok(alternatives.some(([id, choice]) => id === 'friendly' && choice === 'Oui'));
  assert.equal(view.read('reward').value, value);
  state.proof.o = -1;
  state.rooms = rooms;
  view.sync(state, preferences, 0);
  assert.equal(view.read('roomOrder').winner, null);
  assert.equal(view.read('roomRules').orb, false);
});
