import { checks, lookup } from '../domain/catalog.js';
import { matchTime, matchKinds } from '../domain/journal.js';
import { tr, ghostName } from '../i18n/index.js';

const label = key => tr('trace.'+key);
const proofName = (key,value) => tr('evidence.'+key)+' ('+label(value > 0 ? 'yes' : 'no')+')';

export function diagnosticView(read) {
  const {causes,guide,impact,required} = read('diagnosticTrace');
  const stages = read('eliminations');
  const {active,paused} = read('proofs');
  const journal = read('journal');
  const scopes = read('scopes');
  const local = read('local');
  const diagnosis = read('diagnosis');
  const rejected = read('timeline').rejected;
  function reason(cause) {
    if (!cause) return '';
    const e = journal[cause.id];
    const parts = [label(cause.kind)];
    if (cause.target) parts.push(ghostName(cause.target));
    if (cause.kind === 'proof') parts.push(...cause.ids.map(k => proofName(k,active[k])));
    if (cause.kind === 'sign') parts.push(...cause.ids.map(id => lookup.get(id).label));
    if (e) parts.push(matchKinds[e.kind]+' '+matchTime(e.at));
    return parts.join(' · ');
  }
  const byName = Object.fromEntries(Object.keys(stages).map(name => [name,reason(causes[name])]));
  let remaining = Object.keys(stages).length;
  const steps = ['evidencePool','roomPool','signPool','timeline','candidates'].map(id => {
    const removed = Object.keys(stages).filter(name => stages[name] === id);
    remaining -= removed.length;
    return {id,removed,remaining};
  });
  const observations = read('observations');
  const dependencies = checks.flatMap(x => {
    const scope = scopes[x.id];
    const checked = !!observations[x.id];
    if (local.hideExpert && x.expert && !checked) return [];
    const detail = scope.blocked || (!scope.mimic && scope.reason);
    return [{id:x.id,checked,detail:detail || scope.caption,unavailable:!!detail,
      required:required[x.id], impact:!detail && !checked ? impact[x.id] : undefined}];
  }).sort((a,b) => Number(b.checked)-Number(a.checked));
  return {
    steps, byName, guide, dependencies,
    unavailable:dependencies.filter(x => x.unavailable),
    paused:Object.keys(paused).map(k => proofName(k,paused[k])),
    conflict:remaining === 0 || diagnosis.incompatibleJournal,
    failed:steps.find(s => !s.remaining)?.id,
    journalConflict:diagnosis.incompatibleJournal,
    suspended:diagnosis.incompatibleJournal ? [...new Set(Object.values(rejected).map(reason))] : [],
    contradicted:diagnosis.contradicted,
  };
}

export function correctionLabel({group,id},read) {
  if (group === 'observations') return label('uncheck')+' · '+lookup.get(id).label;
  if (group === 'exclusions') return label('restore')+' · '+ghostName(id);
  if (group === 'proof') return label('clear')+' · '+proofName(id,read('proof')[id]);
  const e = read('journal')[id];
  return label('disable')+' · '+matchKinds[e.kind]+' '+matchTime(e.at);
}
