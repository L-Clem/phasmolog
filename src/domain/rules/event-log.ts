export interface JournalEntry {
  id: number;
  at: number;
  end: number | null;
  kind: string;
  author?: number;
  fact?: { type: string };
  trigger?: string;
  observation?: { temp?: number; during?: number };
  sanity?: number;
}
export type Journal = Record<string, JournalEntry>;

import { siteById } from '../maps.ts';
import { playerId, validName } from '../identity.ts';
import { data, lookup } from '../catalog.ts';

const record = x => x !== null && typeof x === 'object' && !Array.isArray(x);
const oneOf = (...values) => value => values.includes(value);
const optional = check => x => x === undefined || check(x);
const bool = x => typeof x === 'boolean';
const id = x => Number.isSafeInteger(x) && x > 0;
const metres = x => Number.isFinite(x) && x >= 0 && x <= 10000;
const room = x => x === null || id(x);
const percent = x => Number.isFinite(x) && x >= 0 && x <= 100;
export { playerId };

function shape(fields: Record<string, (value: unknown) => boolean>) {
  return obj => record(obj) && Object.keys(obj).every(k => Object.hasOwn(fields, k)) &&
    Object.entries(fields).every(([key, check]) => check(obj[key]));
}

const position = shape({
  player: playerId, room: optional(room), distance: optional(metres), path: optional(metres),
  moving: optional(bool), equipment: optional(bool), visible: optional(bool),
});
const positions = list => Array.isArray(list) && list.length <= 4 && list.every(position) &&
  new Set(list.map(p => p.player)).size === list.length;

// Une scène est une mesure instantanée. Une liste partielle ne permet pas
// d'inférer que le joueur mesuré est le plus proche ni que la pièce est vide.
const roomLabel = shape({ id, name: s => typeof s === 'string' && !!s.trim() && s.length <= 60 });
const roomLabels = list => Array.isArray(list) && list.length <= 5 && list.every(roomLabel) &&
  new Set(list.map(r => r.id)).size === list.length;

const schemas = {
  roster: { players: list => Array.isArray(list) && list.length > 0 && list.length <= 4 &&
    list.every(playerId) && new Set(list).size === list.length },
  profile: { player: playerId, name: validName, location: oneOf('unknown', 'inside', 'outside', 'truck') },
  player: { player: playerId, status: oneOf('alive', 'dead', 'disconnected'), sanity: optional(x => x === null || percent(x)) },
  map: { size: oneOf('small', 'medium', 'large'), site: optional(key => !!siteById(key)) },
  scene: {
    rooms: optional(roomLabels), ghostRoom: optional(room), players: positions, complete: bool, target: optional(playerId),
    // Distance du plus proche appareil actif du même étage, null si absence vérifiée.
    device: optional(x => x === null || metres(x)), power: optional(bool),
  },
  target: { player: x => x === null || playerId(x), confirmed: optional(bool) },
  door: {},
  object: { object: id },
  age: { level: n => Number.isInteger(n) && n >= 0 && n <= 10 },
  protection: { item: oneOf('salt', 'crucifix', 'blind') },
  gallu: { state: oneOf('normal', 'enraged', 'weakened') },
  blowout: { otherFlame: optional(bool) },
  flameAttempt: {},
  imitation: { ghost: name => data.some(([n]) => name === n) && name !== 'Le Mimic' },
  manifestation: { until: n => Number.isInteger(n) && n >= 0 && n <= 359999 },
  witness: { occurrence: id, sign: key => lookup.has(key) },
};
const validators = Object.fromEntries(Object.entries(schemas).map(([type, fields]) =>
  [type, shape({ type: oneOf(type), ...fields })]));

export function validExtension(event) {
  if (event.author !== undefined && !playerId(event.author)) return false;
  const fact = event.fact;
  if (fact === undefined) return true;
  return event.kind === 'note' && event.end === null && event.enabled === false && event.confirmed === true &&
    event.sanity === null && event.sighting === '' && event.trigger === 'unknown' &&
    record(fact) && typeof fact.type === 'string' && Object.hasOwn(validators, fact.type) &&
    validators[fact.type](fact) &&
    (fact.type !== 'map' || !fact.site || siteById(fact.site).size === fact.size) &&
    (fact.type !== 'scene' || !fact.rooms || fact.rooms.every(r =>
      r.id === fact.ghostRoom || fact.players.some(p => p.room === r.id))) &&
    (fact.type !== 'witness' || playerId(event.author)) &&
    (fact.type !== 'manifestation' || fact.until >= event.at);
}

// Le format note reste lisible par les clients qui ignorent le champ fact.
export function factEvent(idValue: number, at: number, fact, author?: number) {
  const event = {
    id: idValue, at, kind: 'note', end: null, enabled: false, confirmed: true, trigger: 'unknown',
    sanity: null, sighting: '', note: '', fact: structuredClone(fact),
    ...(author === undefined ? {} : { author }),
  };
  if (!id(idValue) || !Number.isInteger(at) || at < 0 || at > 359999 || !fact || !validExtension(event))
    throw new TypeError('Fait de partie invalide');
  return event;
}

// Les fins sont virtuelles, elles ne sont jamais renvoyées dans le journal.
// Une chasse de durée nulle se termine après son propre début.
function phase(e) {
  if (e.kind === 'huntEnd') return e.instant ? 4 : 0;
  if (e.kind === 'hunt') return 3;
  if (e.fact?.type === 'scene') return 2;
  return 1;
}

export function compareEvents(a,b) {
  return a.at - b.at || phase(a) - phase(b) || a.id - b.id;
}

export function eventLog(journal: Journal, until = Infinity, active = null) {
  const events = [];
  for (const e of Object.values(journal)) {
    if (e.at > until || (e.kind === 'note' && !e.fact)) continue;
    const entry = e.end !== null && e.end > until ? { ...e, end: null } : e;
    events.push(e.kind === 'hunt' ? { ...entry, tracked: e.end !== null || e.id === active } : entry);
    if (e.kind === 'hunt' && e.end !== null && e.end <= until)
      events.push({ id: e.id, at: e.end, kind: 'huntEnd', instant: e.at === e.end });
  }
  events.sort(compareEvents);
  const reports = new Map();
  for (const { fact, author } of events) {
    if (fact?.type !== 'witness') continue;
    const key = fact.occurrence + '/' + fact.sign;
    if (!reports.has(key)) reports.set(key, { ...fact, authors: [] });
    const authors = reports.get(key).authors;
    if (!authors.includes(author)) authors.push(author);
  }
  return {
    at: until === Infinity ? events.at(-1)?.at ?? 0 : until,
    events, reports: [...reports.values()],
  };
}
