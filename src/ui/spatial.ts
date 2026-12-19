import { siteById } from '../domain/maps.ts';

export function mapFact(value) {
  const site = siteById(value);
  return site ? {type:'map', site:site.id, size:site.size} : {type:'map',size:value};
}

// Omitted measurements are unknown. In particular zero metres and a confirmed
// absence of electronics are different observations.
export function sceneFact(fields, rooms) {
  const fact: {
    type: 'scene'; complete: boolean; ghostRoom?: number; target?: number;
    device?: number | null; power?: boolean; rooms?: {id: number; name: string}[];
    players: {player: number; room?: number; distance?: number; path?: number; visible?: boolean; moving?: boolean; equipment?: boolean}[];
  } = {type:'scene', complete:fields.has('complete'), players:[]};
  const copy = (obj,key,suffix: string | number = '',convert: (value: string) => number | boolean = Number) => {
    const raw = fields.get(key+suffix);
    if (raw != null && raw !== '') obj[key] = convert(raw);
  };
  const yes = value => value === 'yes';
  copy(fact,'ghostRoom');
  copy(fact,'power','',yes);
  copy(fact,'target');
  if (fields.has('noDevice')) fact.device = null;
  else copy(fact,'device');
  for (let player=1; player<=4; player++) {
    if (!fields.has('include'+player)) continue;
    const position = {player};
    for (const key of ['room','distance','path']) copy(position,key,player);
    for (const key of ['visible','moving','equipment']) copy(position,key,player,yes);
    fact.players.push(position);
  }
  if (fact.target && !fact.players.some(p => p.player === fact.target)) throw new TypeError('target');
  const used = new Set([fact.ghostRoom,...fact.players.map(p => p.room)]);
  const names = rooms.filter(r => used.has(r.id)).map(({id,name}) => ({id,name}));
  if (names.length) fact.rooms = names;
  return fact;
}

export function sceneRooms(fact, rooms) {
  const byId = new Map(rooms.map(r => [r.id,r]));
  for (const r of fact?.rooms ?? []) byId.set(r.id,r);
  for (const id of [fact?.ghostRoom,...(fact?.players ?? []).map(p => p.room)])
    if (id && !byId.has(id)) byId.set(id,{id,name:'#'+id});
  return [...byId.values()];
}

export function describeScene(f,tr) {
  const room = id => f.rooms?.find(r => r.id === id)?.name ?? '#'+id;
  const label = key => tr('space.'+key);
  const player = id => tr('players.short')+id;
  const lines = [tr(f.complete ? 'events.complete' : 'events.partial')];
  if (f.ghostRoom) lines.push(label('ghost')+' · '+room(f.ghostRoom));
  if (f.device !== undefined) lines.push(f.device === null ? label('none') : label('device')+' '+f.device+' m');
  if (f.power != null) lines.push(label('power')+' · '+tr(f.power ? 'events.yes' : 'events.no'));
  for (const p of f.players) {
    const details = [player(p.player)];
    if (p.room) details.push(room(p.room));
    if (p.distance != null) details.push(p.distance+' m');
    if (p.path != null) details.push(label('path')+' '+p.path+' m');
    if (p.player === f.target) details.push(label('target'));
    lines.push(details.join(' • '));
  }
  return lines;
}
