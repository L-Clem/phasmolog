import { data, roomKinds, lookup, keys } from '../domain/catalog.ts';
import { matchValidEvent } from '../domain/journal.ts';
export function createProtocol(peerOptions: string[], validOption?: (id: string, value: string) => boolean) {
  const peerGhosts = new Set(data.map(([name]) => name));
  const peerRoomChecks = new Set(roomKinds.map(([id]) => id));
  const peerMaps = ['proof', 'observations', 'exclusions', 'journal'];
  const peerGroups = ['options', 'rooms', 'clock', ...peerMaps];
  const peerEqual = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const peerObject = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
  const peerId = (n) => Number.isSafeInteger(n) && n > 0;
  function peerValidBook(book) {
    return (
      Array.isArray(book) &&
      new Set(book.map((room) => room?.id)).size === book.length &&
      book.every(
        (room) =>
          peerObject(room) &&
          peerId(room.id) &&
          typeof room.name === 'string' &&
          room.name.trim().length &&
          room.name.length <= 60 &&
          Array.isArray(room.checks) &&
          room.checks.every((k) => peerRoomChecks.has(k)) &&
          Array.isArray(room.temps) &&
          room.temps.every((n) => Number.isFinite(n) && Math.abs(n) < 100),
      )
    );
  }
  function peerValidSnapshot(s) {
    if (!peerObject(s) || !peerGroups.every((k) => peerObject(s[k]))) return false;
    const { options, proof, observations, exclusions, rooms, clock, journal } = s;
    if (
      typeof options.moon !== 'boolean' ||
      !peerOptions.every(
        (id) => typeof options[id] === 'string' && validOption(id, options[id]),
      )
    )
      return false;
    if (
      !Object.entries<number>(proof).every(([k, v]) => keys.includes(k) && [-2, -1, 1, 2].includes(v)) ||
      !Object.entries(observations).every(([k, v]) => lookup.has(k) && v === true) ||
      !Object.entries(exclusions).every(([k, v]) => peerGhosts.has(k) && v === true)
    )
      return false;
    if (
      typeof rooms.known !== 'boolean' ||
      !['unknown', 'stable', 'paw', 'unsure'].includes(rooms.change) ||
      !peerValidBook(rooms.book) ||
      (rooms.favorite !== 0 && !rooms.book.some((r) => r.id === rooms.favorite)) ||
      !Array.isArray(rooms.past) ||
      !rooms.past.every(
        (p) =>
          peerObject(p) &&
          peerValidBook(p.book) &&
          (p.selected === 0 || p.book.some((r) => r.id === p.selected)) &&
          (p.directId === 0 || p.book.some((r) => r.id === p.directId)) &&
          typeof p.title === 'string' &&
          p.title.length <= 240 &&
          Array.isArray(p.rooms) &&
          p.rooms.every(
            (r) =>
              peerObject(r) &&
              typeof r.name === 'string' &&
              r.name.length <= 60 &&
              typeof r.summary === 'string',
          ),
      )
    )
      return false;
    return (
      Number.isFinite(clock.elapsed) &&
      clock.elapsed >= 0 &&
      (clock.since === null || (Number.isSafeInteger(clock.since) && clock.since > 0)) &&
      (clock.active === null ||
        (peerId(clock.active) &&
          journal[clock.active]?.kind === 'hunt' &&
          journal[clock.active]?.end === null)) &&
      Object.entries<{id: number; note: string}>(journal).every(
        ([id, event]) => matchValidEvent(event) && String(event.id) === id && event.note.length <= 240,
      )
    );
  }
  function peerDiff(before, after) {
    const changes = [];
    for (const group of peerGroups) {
      if (peerMaps.includes(group)) {
        for (const key of new Set([...Object.keys(before[group]), ...Object.keys(after[group])])) {
          const from = before[group][key] ?? null,
            to = after[group][key] ?? null;
          if (!peerEqual(from, to)) changes.push([group, key, from, to]);
        }
      } else if (!peerEqual(before[group], after[group])) {
        changes.push([group, null, before[group], after[group]]);
      }
    }
    return changes;
  }
  // A note and the journal filter can change independently of the measurement.
  // Never combine two competing measurements, or concurrent creations/deletions.
  function combineEvent(current, from, to) {
    if (![current, from, to].every(peerObject) || current.id !== from.id ||
        to.id !== from.id || current.kind !== from.kind || current.kind !== to.kind) return null;
    const metadata = ['note','enabled'];
    const core = ({note,enabled,...rest}) => rest;
    const left = core(current), original = core(from), right = core(to);
    if (!peerEqual(left, original) && !peerEqual(right, original) && !peerEqual(left,right)) return null;
    const result = {...(peerEqual(left, original) ? to : current)};
    for (const k of metadata) {
      if (current[k] !== from[k] && to[k] !== from[k] && current[k] !== to[k]) return null;
      result[k] = current[k] === from[k] ? to[k] : current[k];
    }
    return result;
  }

  function peerMerge(previous, changes) {
    if (!Array.isArray(changes) || changes.length > 20000) return { state: previous, conflict: true };
    const state = structuredClone(previous);
    let conflict = false;
    for (const change of changes) {
      if (!Array.isArray(change) || change.length !== 4) return { state: previous, conflict: true };
      const [group, key, from, to] = change;
      if (!peerGroups.includes(group)) return { state: previous, conflict: true };
      if (peerMaps.includes(group)) {
        const valid =
          group === 'proof'
            ? keys.includes(key)
            : group === 'exclusions'
              ? peerGhosts.has(key)
              : group === 'observations'
                ? lookup.has(key)
                : typeof key === 'string' && /^\d{1,16}$/.test(key);
        if (!valid) return { state: previous, conflict: true };
        const current = state[group][key] ?? null;
        if (peerEqual(current, to)) continue;
        if (!peerEqual(current, from)) {
          const combined = group === 'journal' && combineEvent(current, from, to);
          if (combined) {
            state[group][key] = combined;
            continue;
          }
          conflict = true;
          continue;
        }
        if (to === null) delete state[group][key];
        else state[group][key] = to;
      } else {
        if (key !== null || !peerObject(to)) return { state: previous, conflict: true };
        if (peerEqual(state[group], to)) continue;
        if (!peerEqual(state[group], from)) {
          conflict = true;
          continue;
        }
        state[group] = to;
      }
    }
    // La chasse active peut avoir été terminée ou retirée pendant un autre ajout.
    if (
      state.clock.active !== null &&
      (!state.journal[state.clock.active] || state.journal[state.clock.active].end !== null)
    ) {
      state.clock = { ...state.clock, active: null };
    }
    return peerValidSnapshot(state) ? { state, conflict } : { state: previous, conflict: true };
  }
  return { peerObject, peerEqual, peerDiff, peerMerge, peerValidSnapshot, combineEvent };
}
