import { checks, data, female, keys, lookup } from '../catalog.js';

// Remove redundant conditions until the remaining combination still explains
// the exclusion. Catalogue order makes this witness deterministic across peers.
function sufficient(items, rejects) {
  let result = items;
  for (const item of items) {
    const rest = result.filter(x => x !== item);
    if (rejects(rest)) result = rest;
  }
  return result;
}

export function diagnosticTrace(rules, options, proof, context, evidence, log, stages, question, candidates) {
  const all = rules.solve(+options.limit,{});
  const causes = {};
  const filters = context.filtering.map(id => lookup.get(id));
  for (const [name] of data) {
    const stage = stages[name];
    if (stage === 'evidencePool') {
      const optionsForGhost = all.find(g => g.name === name)?.options ?? [];
      if (context.target && context.target !== name) causes[name] = {kind:'chosen',target:context.target};
      else if (options.sex === 'm' && female.includes(name)) causes[name] = {kind:'sex'};
      else {
        const ids = sufficient(keys.filter(k => proof[k]), group =>
          !optionsForGhost.some(v => group.every(k => v.includes(k) === (proof[k] === 1))));
        causes[name] = {kind:'proof',ids};
      }
    } else if (stage === 'signPool') {
      const g = evidence.find(g => g.name === name);
      const subset = sufficient(filters, group => !rules.signPool([g],group).length);
      causes[name] = {kind:'sign',ids:subset.map(x => x.id)};
    } else if (stage === 'timeline') causes[name] = log.rejected[name];
    else if (stage) causes[name] = {kind:stage};
  }
  const impact = {};
  for (const x of checks) {
    if (!rules.decisive(x) && x.id !== 'move') continue;
    const kept = x.id === 'move' ? candidates.filter(g => g.name !== 'Goryo') : rules.signPool(candidates,[x]);
    impact[x.id] = candidates.filter(g => !kept.some(k => k.name === g.name)).map(g => g.name);
  }
  const guide = question === 'sex' ? candidates.filter(g => female.includes(g.name)).map(g => g.name)
    : question?.startsWith('check:') ? impact[question.slice(6)] : null;
  return {causes,impact,guide,required:Object.fromEntries(checks.map(x => [x.id,rules.needProof(x)]))};
}

// Compute suggestions only on request, in a separate engine. No writes to the
// live DAG, local history, clock, or WebSocket edit queue.
export function corrections(snapshot, simulate) {
  const choices = [];
  for (const group of ['proof','observations','exclusions','journal']) {
    for (const id of Object.keys(snapshot[group]).sort()) {
      if (group === 'journal' && !snapshot.journal[id].enabled) continue;
      const patch = {...snapshot[group]};
      if (group === 'journal') patch[id] = {...patch[id],enabled:false};
      else delete patch[id];
      const result = simulate({...snapshot,[group]:patch});
      if (result.length) choices.push({group,id,names:result});
    }
  }
  return choices;
}
