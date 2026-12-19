import { diagnosticTrace, corrections } from './diagnostic.js';
import { createDag, resolve } from './dag.js';
import { checks, data, keys, lookup } from '../catalog.js';
import { createInvestigation } from '../investigation.js';
import { rewardFor } from '../contracts.js';
import { contract, newRound, protocol } from './contract.js';
import { timeline } from './timeline.js';
import { hantuSpeeds, huntConditions } from './mechanics.js';

import { eventLog, factEvent } from './event-log.js';
import { playerState } from './players.js';
import { spatialContext } from './spatial.js';
import { ghostStates } from './entities.js';

export { newRound, factEvent };
export { traits } from './mechanics.js';
const identity = key => key;
const node = (id, deps, compute) => ({ id, deps, compute });
const groups = ['options', 'proof', 'observations', 'exclusions', 'rooms', 'journal', 'clock'];

// Toujours dans l'ordre du catalogue, même si les messages arrivent dans un autre ordre.
function investigation(options, states = {}, observations = {}, exclusions = {}, journal = {}, local = {}, messages = {}) {
  return createInvestigation({
    val: id => options[id] ?? '', checked: id => options[id] === true,
    states, seen: new Set(checks.filter(c => observations[c.id]).map(c => c.id)),
    dismissedGhosts: new Set(Object.keys(exclusions)),
    match: { events: Object.values(journal).sort((a,b) => a.at - b.at || a.id - b.id) },
    hideExpert: local.hideExpert, decimal: messages.decimal ?? (() => '.'), hantuSpeeds,
  }, messages.tr ?? identity);
}

function proofs(options, proof) {
  const active = {}, paused = {};
  for (const k of keys) {
    if (!proof[k]) continue;
    if (Math.abs(proof[k]) === 2) paused[k] = proof[k] / 2;
    else active[k] = proof[k];
  }
  const rules = investigation(options), n = +options.limit, base = rules.candidates(n, {});
  if (!base.length) return { active, paused, conflict: true };
  const restored = rules.restoreProofs(n, active, paused, base);
  return { active: restored.next, paused: restored.paused, conflict: !rules.candidates(n, active).length };
}

function roomRules(options, pool, exclusions) {
  const orbs = pool.filter(g => !exclusions[g.name] && g.options.some(v => v.includes('o')));
  const items = Array.from({ length: +options.curse }, (_, i) => options['item' + (i + 1)]);
  const has = name => options.curse === '' || items.length === 7 ||
    items.some(item => !item || item === 'Aléatoire' || item === name);
  return {
    mayMove: !!options.room && options.room !== 'Aucune',
    orb: orbs.length > 0, onlyMimic: orbs.length === 1 && orbs[0].name === 'Le Mimic',
    mirror: has('Miroir hanté'), ouija: has('Planche Ouija'), paw: has('Patte de singe'),
    hunt: options.friendly !== 'Oui',
  };
}

function definitions(messages) {
  const rulesFor = (o, p, s, e, j, local) => investigation(o, p, s, e, j, local, messages);
  const nodes = [
    node('contract', ['options'], contract),
    node('settings', ['contract'], c => c.effective),
    node('reward', ['settings'], o => rewardFor(o, messages.tr ?? identity)),
    node('speedFactor', ['settings'], o => investigation(o).mult()),
    node('eventLog', ['journal', 'activeHunt'], (journal, active) => eventLog(journal, Infinity, active)),
    node('playerState', ['eventLog'], playerState),
    node('spatialContext', ['eventLog', 'playerState'], spatialContext),
    node('ghostStates', ['eventLog', 'playerState', 'spatialContext', 'settings'], ghostStates),
    node('huntConditions', ['settings', 'journal', 'playerState', 'spatialContext', 'ghostStates'], huntConditions),
    node('proofs', ['settings', 'proof'], proofs),
    node('activeProof', ['proofs'], p => p.active),
    node('evidencePool', ['settings', 'activeProof'], (o, p) => investigation(o).candidates(+o.limit, p)),
    node('progress', ['settings', 'activeProof', 'evidencePool'], (o, p, pool) => {
      const bonus = p.o === 1 && pool.length > 0 && pool.every(g => g.name === 'Le Mimic');
      return { limit: +o.limit, count: keys.filter(k => p[k] === 1).length - Number(bonus), bonus };
    }),
    node('context', ['settings', 'activeProof', 'observations'], (o,p,s) => {
      const rules = rulesFor(o,p,s);
      return {
        selected: rules.selectedChecks().map(x => x.id),
        filtering: rules.signRules().map(x => x.id),
        moved: rules.favoriteFilter(),
        required: [...new Set(rules.signRules().map(rules.needProof).filter(Boolean))],
        friendly: rules.isFriendly(), target: rules.target(),
      };
    }),
    node('roomPool', ['evidencePool', 'settings', 'observations'], (pool, o, s) =>
      investigation(o, {}, s).favoriteSubset(pool)),
    node('signPool', ['settings', 'roomPool', 'context'], (o, pool, c) =>
      investigation(o).signPool(pool, c.filtering.map(id => lookup.get(id)))),
    node('roomRules', ['settings', 'signPool', 'exclusions'], roomRules),
    node('roomOrder', ['rooms', 'roomRules'], (rooms, r) => investigation({}).roomOrder(rooms.book, r)),
    node('timeline', ['settings', 'activeProof', 'journal', 'signPool', 'ghostStates'], (o,p,j,pool,states) =>
      timeline(rulesFor(o, p, {}, {}, j), pool, states)),
    node('candidates', ['timeline', 'exclusions'], (t, excluded) => t.pool.filter(g => !excluded[g.name])),
    node('ranking', ['settings', 'activeProof', 'observations', 'timeline', 'candidates'], (o,p,s,t,pool) => {
      const rules = rulesFor(o,p,s);
      return pool.map(g => rules.rank(g,t)).sort((a,b) => b.score - a.score);
    }),
    node('guide', ['question'], q => q?.[0] ?? null),
    node('question', ['settings','activeProof','observations','journal','rooms','ranking','local'],
      (o,p,s,j,r,pool,local) => rulesFor(o,p,s,{},j,local).nextQuestionFor(pool, {
        skip: new Set(local.skip), rooms: { favoriteKnown: r.known, favoriteChange: r.change },
      })),
    node('evidenceActions', ['settings','activeProof','observations','exclusions','journal','ghostStates'],
      (o,p,s,e,j,states) => {
        const rules = investigation(o,p,s,e,j);
        return Object.fromEntries(keys.map(k => [k, {
          ...rules.proofActions(+o.limit, k, pool => timeline(rules, pool, states)), selected: p[k] ?? 0,
        }]));
      }),
    node('wikiProofs', ['settings', 'activeProof'], (o, p) => {
      const rules = rulesFor(o);
      return {
        live: rules.solve(+o.limit, p), all: rules.solve(+o.limit, {}),
        fixes: keys.filter(k => p[k] && rules.candidates(+o.limit, { ...p, [k]: 0 }).length),
      };
    }),
    node('hints', ['settings','activeProof','observations','ranking','local'], (o,p,s,pool,local) => {
      const rules = rulesFor(o,p,s,{}, {},local);
      return Object.fromEntries(pool.map(g => {
        const choices = checks.filter(x => rules.allowed(x) && x.types.includes(g.name) &&
          x.w > 0 && !rules.scopeFor(x, [g]).reason);
        const best = choices.sort((a,b) => a.expert - b.expert || b.w - a.w)[0];
        return [g.name, {
          id: best?.id, marked: rules.marked(g.name),
          against: rules.related(g.name).some(x => x.w < 0),
        }];
      }));
    }),
    node('scopes', ['settings','activeProof','observations','candidates'], (o,p,s,pool) => {
      const rules = rulesFor(o,p,s);
      return Object.fromEntries(checks.map(x => [x.id, {
        ...rules.scopeFor(x,pool), blocked: rules.blockReason(x.id),
        caption: rules.signCaption(x), decisive: rules.decisive(x),
      }]));
    }),
    node('diagnosis', ['proofs','context','signPool','timeline','candidates','scopes'],
      (p, context, signs, t, pool, scopes) => ({
        incompatibleProofs: p.conflict,
        incompatibleSigns: !signs.length,
        incompatibleJournal: t.conflict,
        allExcluded: !!signs.length && !pool.length,
        contradicted: context.selected.filter(id => lookup.get(id).w > 0 && scopes[id].reason && !scopes[id].mimic),
        unique: pool.length === 1 ? pool[0].name : null,
      })),
  ];

  for (const k of keys) {
    const prefix = 'evidence.' + k;
    nodes.push(
      node(prefix + '.selected', ['activeProof'], p => p[k] ?? 0),
      node(prefix + '.paused', ['proofs'], p => p.paused[k] ?? 0),
      node(prefix + '.visible', ['evidenceActions'], actions => actions[k].show),
      node(prefix + '.confirmable', ['evidenceActions'], actions => actions[k].yes),
      node(prefix + '.excludable', ['evidenceActions'], actions => actions[k].no),
    );
  }
  for (const { id, expert } of checks) {
    const prefix = 'observation.' + id;
    nodes.push(
      node(prefix + '.scope', ['scopes'], scopes => scopes[id]),
      node(prefix + '.checked', ['observations'], s => s[id] === true),
      node(prefix + '.active', ['context'], c => c.selected.includes(id)),
      node(prefix + '.enabled', [prefix + '.checked',prefix + '.scope'], (checked, scope) => {
        const { blocked, reason, mimic } = scope;
        return checked || !(blocked || (reason && !mimic));
      }),
      node(prefix + '.visible', [prefix + '.checked',prefix + '.scope','local'], (checked, scope, local) =>
        resolve(!scope.reason, [
          { id: 'all', when: local.scope === 'all', priority: 10, value: true },
          { id: 'picked', when: local.scope === 'picked', priority: 10, value: checked },
          { id: 'hideExpert', when: expert && local.hideExpert, priority: 20, value: false },
        ])),
    );
  }
  const stages = ['evidencePool','roomPool','signPool','timeline','candidates'];
  nodes.push(node('diagnosticTrace',
    ['settings','activeProof','context','evidencePool','timeline','eliminations','guide','candidates'],
    (o,p,...args) => diagnosticTrace(rulesFor(o,p),o,p,...args)));
  nodes.push(node('eliminations', stages, (...values) => {
    const remaining = values.map(v => new Set((v.pool ?? v).map(g => g.name)));
    return Object.fromEntries(data.map(([name]) => {
      const index = remaining.findIndex(names => !names.has(name));
      return [name, stages[index] ?? null];
    }));
  }));
  for (const [name] of data) {
    nodes.push(node('ghost.' + name, ['eliminations'], reasons => ({
      possible: !reasons[name], eliminatedBy: reasons[name],
    })));
  }
  return nodes;
}

export function createEngine(snapshot = newRound(), round = 0, messages = {}) {
  const dag = createDag([...groups, 'local', 'activeHunt'], definitions(messages));
  let current;
  function replace(next, nextRound = round) {
    if (!Number.isSafeInteger(nextRound) || nextRound < 0 || (current && nextRound < round))
      throw Error('Manche invalide');
    if (!protocol.peerValidSnapshot(next)) throw Error('État de partie invalide');
    const changes = groups.filter(k => !current || !protocol.peerEqual(current[k], next[k]));
    const patch = Object.fromEntries(changes.map(k => [k, next[k]]));
    if (current?.clock.active !== next.clock.active) patch.activeHunt = next.clock.active;
    if (!current) patch.local = { hideExpert: false, scope: 'live', skip: [] };
    else if (nextRound !== round) patch.local = { ...dag.read('local'), skip: [] };
    const evaluated = dag.update(patch);
    round = nextRound;
    current = structuredClone(Object.fromEntries(groups.map(k => [k, next[k]])));
    return evaluated;
  }
  function preferences(patch) {
    const local = { ...dag.read('local'), ...patch };
    if (!['live','all','picked'].includes(local.scope) || typeof local.hideExpert !== 'boolean' ||
        !Array.isArray(local.skip) || local.skip.some(id => typeof id !== 'string')) throw Error('Préférences invalides');
    return protocol.peerEqual(dag.read('local'), local) ? [] : dag.update({ local });
  }
  replace(snapshot);
  return {
    read: dag.read, explain: dag.explain, describe: dag.describe, replace, preferences,
    recordFact(id, at, fact, author) {
      const entry = factEvent(id, at, fact, author);
      if (current.journal[id] && !protocol.peerEqual(entry, current.journal[id]))
        throw Error('Identifiant déjà utilisé');
      return replace({ ...current, journal: { ...current.journal, [id]: entry } });
    },
    replayAt(at) {
      if (!Number.isInteger(at) || at < 0 || at > 359999) throw RangeError('Temps invalide');
      const log = eventLog(structuredClone(current.journal), at, current.clock.active);
      const players = playerState(log), spatial = spatialContext(log, players);
      return { eventLog: log, playerState: players, spatialContext: spatial,
        ghostStates: ghostStates(log, players, spatial, dag.read('settings')) };
    },
    corrections() {
      if (dag.read('candidates').length && !dag.read('timeline').conflict) return [];
      const sandbox = createEngine(current,round,messages);
      return corrections(current, trial => {
        sandbox.replace(trial);
        if (sandbox.read('timeline').conflict) return [];
        return sandbox.read('candidates').map(g => g.name);
      });
    },
    snapshot: () => structuredClone(current),
    diff: before => protocol.peerDiff(before, structuredClone(current)),
    get round() { return round; },
    merge(changes, messageRound = round) {
      if (messageRound !== round) return { conflict: true, evaluated: [] };
      const { state, conflict } = protocol.peerMerge(current, changes);
      return { conflict, evaluated: replace(state) };
    },
  };
}
