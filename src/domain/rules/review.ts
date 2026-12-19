import { protocol } from './contract.ts';
import { createEngine } from './engine.ts';
import { matchMaxTime } from '../journal.ts';

// A revision records what this client saw. Keep one base and bounded deltas,
// never one full journal per slider position.
function advance(state, changes, skipJournal = false) {
  for (const [group, key, , value] of changes) {
    if (skipJournal && group === 'journal') continue;
    if (key === null) state[group] = structuredClone(value);
    else if (value === null) delete state[group][key];
    else state[group][key] = structuredClone(value);
  }
  return state;
}

export function createHistory(initial, start, capacity = 150) {
  if (!Number.isSafeInteger(capacity) || capacity < 1) throw RangeError('Capacité invalide');
  const base = structuredClone(initial);
  let latest = base, weight = 0;
  const entries: { at: number; changes: ReturnType<typeof protocol.peerDiff>; actor?: {number?: number; name?: string}; size?: number; truncated?: boolean }[] = [{ at:start, changes:[] }];
  function record(snapshot, at: number, actor?: {number?: number; name?: string}) {
    const changes = protocol.peerDiff(latest, snapshot);
    if (!changes.length) return false;
    latest = structuredClone(snapshot);
    const size = JSON.stringify(changes).length;
    entries.push({ at, actor:structuredClone(actor), changes:structuredClone(changes), size });
    weight += size;
    while (entries.length > capacity + 1 || weight > 4000000) {
      entries.shift();
      const first = entries[0];
      weight -= first.size;
      advance(base, first.changes);
      entries[0] = { at:first.at, changes:[], truncated:true };
    }
    return true;
  }
  function freeze(now) {
    const rows = structuredClone(entries);
    const origin = structuredClone(base);
    const journal: import('./event-log.ts').Journal = structuredClone(latest.journal);
    const active = latest.clock.active;
    const points = new Set([0,now,...rows.map(row => row.at)]);
    for (const e of Object.values(journal)) {
      points.add(e.at);
      if (e.end !== null) points.add(e.end);
    }
    const marks = [...points].sort((a,b) => a-b);
    // Each open reader owns its own DAG. Moving the cursor only invalidates
    // the inputs that changed since the preceding position.
    let engine;
    function revision(index, byTime) {
      if (!Number.isInteger(index) || !rows[index]) throw RangeError('Révision invalide');
      const state = structuredClone(byTime ? {...origin,journal:{}} : origin);
      for (let i=1; i<=index; i++) advance(state, rows[i].changes, byTime);
      return state;
    }
    function review(index, at = null) {
      const byTime = at !== null;
      if (byTime) {
        if (!Number.isInteger(at) || at < 0 || at > matchMaxTime) throw RangeError('Temps invalide');
        index = Math.max(0,rows.findLastIndex(row => row.at <= at));
      }
      const state = revision(index,byTime);
      if (byTime) {
        // Use the corrected event times, including entries backfilled after a hunt.
        state.clock = { elapsed:at*1000, since:null, active:null };
        for (const e of Object.values(journal)) {
          if (e.at > at) continue;
          const open = e.end !== null && e.end > at;
          state.journal[e.id] = structuredClone(open ? {...e,end:null} : e);
          if (e.kind === 'hunt' && (open || e.id === active)) state.clock.active = e.id;
        }
      }
      if (engine) engine.replace(state);
      else engine = createEngine(state);
      return {
        at:at ?? rows[index].at, index, state,
        names:engine.read('ranking').map(g => g.name),
        diagnosis:engine.read('diagnosis'),
        frame:engine.replayAt(byTime ? at : rows[index].at),
      };
    }
    return { rows, marks, now, review };
  }
  return { record, freeze };
}
