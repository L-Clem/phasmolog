import { factEvent } from '../domain/rules/event-log.ts';

export function playerView({ members, roster, average, target, suspected, retargetAt }) {
  return { members, roster, average, target, suspected, retargetAt };
}

export function playerDraft(state) {
  const order = state.roster ?? Object.keys(state.members).map(Number);
  return {
    order: order.length ? [...order] : [1],
    rows: Object.fromEntries([1,2,3,4].map(id => {
      const current = state.members[id];
      return [id, {
        name: current?.name ?? '', location: current?.location ?? 'unknown',
        status: current?.status && current.status !== 'unknown' ? current.status : 'alive',
        sanity: undefined, clear: false,
      }];
    })),
    target: state.target ?? state.suspected ?? 0,
    confirmed: !!state.target,
  };
}

// Une modification de pseudo ne doit jamais rafraîchir la date d'une mesure.
export function playerFacts(state, draft, monitor = true) {
  const facts = [];
  if (JSON.stringify(state.roster) !== JSON.stringify(draft.order))
    facts.push({ type: 'roster', players: [...draft.order] });
  for (const player of draft.order) {
    const row = draft.rows[player], before = state.members[player];
    const name = row.name.trim();
    if (name !== (before?.name ?? '') || row.location !== (before?.location ?? 'unknown'))
      facts.push({ type: 'profile', player, name, location: row.location });
    const sanity = !monitor || row.status !== 'alive' ? undefined : row.clear ? null : row.sanity;
    if (row.status !== before?.status || sanity !== undefined) {
      const fact: {type: 'player'; player: number; status: string; sanity?: number} = { type: 'player', player, status: row.status };
      if (sanity !== undefined) fact.sanity = sanity;
      facts.push(fact);
    }
  }
  const target = draft.order.includes(draft.target) && draft.rows[draft.target].status === 'alive'
    ? draft.target : null;
  // La disparition de la cible confirmée déclenche la succession dans le moteur.
  if (target !== (state.target ?? state.suspected) || (target && draft.confirmed !== !!state.target)) {
    if (target || !draft.target)
      facts.push({ type: 'target', player: target, confirmed: !!target && draft.confirmed });
  }
  return facts;
}

// Les faits à la même seconde sont rejoués par ID croissant. Conserver cet
// ordre même chrono arrêté, avec des plages distinctes pour les ajouts concurrents.
export function nextEventId(events) {
  const high = events.reduce((max,e) => Math.max(max, e.id), 0);
  const nonce = crypto.getRandomValues(new Uint32Array(1))[0] % 0x1000000;
  return high + nonce * 16 + 1;
}

export function playerEntries(events, facts, at, author) {
  const start = nextEventId(events);
  return facts.map((fact, i) => factEvent(start + i, at, fact, author));
}
