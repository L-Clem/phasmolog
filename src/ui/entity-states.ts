// The journal clock is the only time source. History uses the engine's exact
// hunt frame, including events that share the same timestamp.
export function entityFrame({ghostStates, playerState, eventLog}, huntId = null) {
  const starts = eventLog.events.filter(e => e.kind === 'hunt').map(({id,at}) => ({id,at}));
  const start = starts.find(e => e.id === huntId);
  const hunt = start && ghostStates.hunts[start.id];
  const at = start?.at ?? ghostStates.at;
  const players = start ? playerState.hunts[start.id] : playerState;
  const current = hunt?.state ?? ghostStates.current;
  const target = current.Banshee.target ?? players.suspected;
  const mimic = current['Le Mimic'];
  const active = hunt ?? ghostStates.hunts[ghostStates.active];
  return {
    at, starts, selected:start?.id ?? null, current,
    target, name:players.members[target]?.name, retargetAt:players.retargetAt,
    // A locked change window alone does not prove which ghost was copied.
    certainModel:active ? active.model : at < mimic.earliest ? mimic.last : null,
    rejection:ghostStates.imitations.findLast(e => e.at <= at && e.reason) ?? null,
  };
}
