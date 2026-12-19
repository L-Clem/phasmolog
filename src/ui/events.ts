import { siteById } from '../domain/maps.ts';
import { describeScene, mapFact, sceneFact, sceneRooms } from './spatial.ts';
import { checks, data } from '../domain/catalog.ts';
import { matchTime, matchParseTime } from '../domain/journal.ts';
import { factEvent, compareEvents } from '../domain/rules/event-log.ts';

export const types = ['note','door','protection','blowout','flameAttempt','object','manifestation',
  'witness','map','scene','age','gallu','imitation'];
export const playerTypes = ['roster','player','profile','target'];
export const categoryOf = event => event.fact?.type ?? event.kind;

export function journalEntries(journal: import('../domain/rules/event-log.ts').Journal, category, author) {
  return Object.values(journal).filter(e =>
    (!category || categoryOf(e) === category || (category === 'team' && playerTypes.includes(categoryOf(e)))) &&
    (!author || (e.author ?? 0) === Number(author))).sort((a,b) => compareEvents(b,a));
}

// The same choice lists drive entry and display. Wire values are language independent.
export function choices(tr, hiddenSigns: string[] = []) {
  const values = (list,prefix='events.') => list.map(v => [v,tr(prefix+v)]);
  return {
    protection: values(['salt','crucifix','blind']),
    blowout: [['',tr('players.unknown')],['yes',tr('events.yes')],['no',tr('events.no')]],
    map: values(['small','medium','large']),
    gallu: values(['normal','enraged','weakened']),
    imitation: values(data.map(([name]) => name).filter(n => n !== 'Le Mimic'),'ghost.'),
    witness: values(checks.filter(s => !hiddenSigns.includes(s.id)).map(s => s.id),'sign.'),
  };
}

export function factDetails(f, tr, reports, monitor = true) {
  const player = id => tr('players.short') + id;
  const label = key => tr('events.' + key);
  switch (f.type) {
    case 'roster': return [f.players.map(player).join(' → ')];
    case 'profile': return [player(f.player), f.name, tr('players.'+f.location)].filter(Boolean);
    case 'player': return [player(f.player), tr('players.'+f.status),
      !monitor ? '' : f.sanity === null ? tr('players.clear') : f.sanity === undefined ? '' : f.sanity+' %'].filter(Boolean);
    case 'target': return f.player ? [player(f.player),tr(f.confirmed === false ? 'players.suspected' : 'players.confirmed')] : [tr('players.unknown')];
    case 'scene': return describeScene(f,tr);
    case 'age': return [label('level')+' '+f.level];
    case 'object': return ['#'+f.object];
    case 'manifestation': return [label('until')+' '+matchTime(f.until)];
    case 'blowout': return [label('other')+' · '+(f.otherFlame == null ? tr('players.unknown') : label(f.otherFlame ? 'yes' : 'no'))];
    case 'imitation': return [tr('ghost.'+f.ghost)];
    case 'witness': {
      const report = reports.find(r => r.sign === f.sign && r.occurrence === f.occurrence);
      return [tr('sign.'+f.sign), '#'+f.occurrence, report?.authors.map(player).join(' + ')].filter(Boolean);
    }
    case 'map': return [siteById(f.site)?.name,label(f.size)].filter(Boolean);
    case 'protection': return [label(f.item)];
    case 'gallu': return [label(f.state)];
    default: return [];
  }
}

export function journalRecord(base, fields) {
  const {type, value, note, author} = fields;
  const make = fact => factEvent(base.id,base.at,fact,author);
  let record;
  switch (type) {
    case 'note':
      if (!note) throw new TypeError('note');
      record = {...base};
      break;
    case 'door': case 'flameAttempt': record = make({type}); break;
    case 'protection': record = make({type,item:value}); break;
    case 'blowout': record = make(value ? {type,otherFlame:value === 'yes'} : {type}); break;
    case 'object': record = make({type,object:Number(value)}); break;
    case 'manifestation': record = make({type,until:matchParseTime(value)}); break;
    case 'map': record = make(mapFact(value)); break;
    case 'scene': record = make(sceneFact(fields.form,sceneRooms(base.fact,fields.rooms))); break;
    case 'age': record = make({type,level:Number(value)}); break;
    case 'gallu': record = make({type,state:value}); break;
    case 'imitation': record = make({type,ghost:value}); break;
    case 'witness': record = make({type,sign:value,occurrence:Number(fields.occurrence)}); break;
    // Keep complete player payloads when correcting their time or annotation.
    default:
      if (!base.fact || base.fact.type !== type) throw new TypeError('fact');
      record = make(base.fact);
  }
  record.note = note;
  if (author) record.author = author;
  else delete record.author;
  return record;
}
