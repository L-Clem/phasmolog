import { matchTime, matchKinds, matchSightings, matchTriggers } from '../domain/journal.ts';
import { fieldName, gameText } from './contract-labels.ts';
import { peerOptions } from '../domain/rules/contract.ts';
import { factDetails } from './events.ts';

export function eventLabel(e,t) {
  const values = [matchTime(e.at), e.fact ? t('events.'+e.fact.type) : matchKinds[e.kind]];
  if (e.fact) {
    if (e.fact.type === 'age') values.push(String(e.fact.level));
    else values.push(...factDetails(e.fact,t,[]));
  }
  if (e.end !== null) values.push('→ '+matchTime(e.end));
  if (e.sanity !== null) values.push(e.sanity+' %');
  if (e.player) values.push(t('players.short')+e.player);
  if (e.kind === 'sighting') values.push(matchSightings[e.sighting]);
  if (e.kind === 'hunt') values.push(matchTriggers[e.trigger]);
  if (e.author) values.push(t('events.author')+' '+t('players.short')+e.author);
  if (e.enabled) values.push(t('review.enabled'));
  if (e.note) values.push(e.note);
  return values.join(' · ');
}

export function fieldLabel(group,key,t) {
  if (group === 'proof') return t('evidence.'+key);
  if (group === 'observations') return t('sign.'+key);
  if (group === 'exclusions') return t('ghost.'+key);
  return t('review.'+group);
}

export function formatValue(group,v,t) {
  if (v == null) return t('review.absent');
  switch (group) {
    case 'proof': return t(v>0 ? 'events.yes' : 'events.no')+(Math.abs(v)===2 ? ' · '+t('journal.en_pause') : '');
    case 'observations': return t('events.yes');
    case 'exclusions': return t('review.excluded');
    case 'journal': return eventLabel(v,t);
    case 'options': return [gameText('mode',v.mode),v.limit+' '+t('App.preuves'),v.factor+' %'].join(' · ');
    case 'rooms': return v.book.map(r => (v.favorite === r.id ? '★ ' : '')+r.name).join(' · ') || t('review.absent');
    case 'clock': return matchTime(Math.floor(v.elapsed/1000))+' · '+t(v.since ? 'journal.en_cours' : 'journal.en_pause');
  }
}

export function actorLabel(actor,t) {
  if (!actor) return t('review.start');
  if (actor.self) return t('online.you');
  return actor.name || (actor.number ? t('players.seat')+' '+actor.number : t('review.sync'));
}

// For complex conflicts also expose exactly which values would be replaced.
export function differences(before,after,t) {
  const lines = [];
  if (before && after && Object.hasOwn(before,'mode') && Object.hasOwn(after,'mode')) {
    return [...peerOptions,'moon'].filter(key => before[key] !== after[key]).map(key =>
      fieldName(key)+' · '+gameText(key,before[key])+' → '+gameText(key,after[key]));
  }
  function visit(a,b,path,depth) {
    if (JSON.stringify(a) === JSON.stringify(b)) return;
    if (depth < 6 && a && b && typeof a === 'object' && typeof b === 'object') {
      for (const key of new Set([...Object.keys(a),...Object.keys(b)]))
        visit(a[key],b[key],[...path,t('review.'+key,{defaultValue:key})],depth+1);
    } else {
      const value = x => x == null ? '—' : typeof x === 'boolean' ? t(x ? 'events.yes':'events.no')
        : typeof x === 'object' ? JSON.stringify(x) : String(x);
      lines.push(path.join(' · ')+'   '+value(a)+' → '+value(b));
    }
  }
  if (before && after && typeof before === 'object') visit(before,after,[],0);
  return lines;
}
