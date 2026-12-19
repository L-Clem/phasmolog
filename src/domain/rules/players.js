// Les numéros 1 à 4 identifient les joueurs en jeu pour toute la manche.
// Un pair WebSocket peut saisir des données pour n'importe lequel d'entre eux.
// Une moyenne datée exige une équipe complète et des mesures simultanées.
function teamReading(roster, members) {
  if (!roster || roster.some(id => !members[id] || members[id].status === 'unknown')) return null;
  const alive = roster.map(id => members[id]).filter(p => p.status === 'alive');
  const at = alive[0]?.measuredAt;
  if (at == null || alive.some(p => p.measuredAt !== at)) return null;
  return { at, value: alive.reduce((sum,p) => sum + p.sanity, 0) / alive.length };
}

export function playerState(log) {
  const members = {}, hunts = {}, history = [], deaths = [], scenes = {};
  let target = null, suspected = null, roster = null, retargetAt = null;
  function advance(at) {
    if (retargetAt === null || at < retargetAt || !roster) return;
    for (const id of roster) {
      const status = members[id]?.status;
      if (!status || status === 'unknown') return;
      if (status === 'alive') {
        target = id;
        retargetAt = null;
        return;
      }
    }
  }
  function member(player) {
    return members[player] ??= { player, status: 'unknown', sanity: null, measuredAt: null };
  }
  for (const e of log.events) {
    advance(e.at);
    const f = e.fact;
    if (f?.type === 'roster') {
      roster = f.players;
      if (!roster.includes(target)) target = null;
      if (!roster.includes(suspected)) suspected = null;
    }
    if (f?.type === 'profile') {
      Object.assign(member(f.player), { name: f.name, location: f.location });
    }
    if (f?.type === 'target') {
      retargetAt = null;
      const eligible = f.player && (!roster || roster.includes(f.player)) &&
        !['dead','disconnected'].includes(member(f.player).status);
      suspected = eligible && f.confirmed === false ? f.player : null;
      target = eligible && f.confirmed !== false ? f.player : null;
    }
    if (f?.type === 'player' || (e.kind === 'sanity' && e.player)) {
      const p = member(f?.player ?? e.player);
      if (f) {
        if (f.status === 'dead' && p.status !== 'dead') deaths.push({ at: e.at, player: p.player, id: e.id });
        if (p.player === suspected && f.status !== 'alive') suspected = null;
        if (f.sanity === null || (p.status !== f.status && !(p.status === 'unknown' && f.status === 'alive'))) p.sanity = p.measuredAt = null;
        p.status = f.status;
        if (target === p.player && p.status !== 'alive') {
          target = null;
          retargetAt = e.at + 2;
        }
      }
      const sanity = f ? f.sanity : e.sanity;
      if (sanity != null) {
        p.sanity = sanity;
        p.measuredAt = e.at;
      }
      history.push({ id: e.id, at: e.at, ...p });
    }
    if (f?.type === 'scene') {
      scenes[e.id] = f.players.filter(pos =>
        !['dead','disconnected'].includes(member(pos.player).status)).map(pos => pos.player);
    }
    advance(e.at);
    if (e.kind !== 'hunt') continue;
    // Les anciennes listes anonymes ne donnent pas l'identité des joueurs.
    const victim = members[target];
    const reading = teamReading(roster, members);
    hunts[e.id] = {
      members: structuredClone(members), target, suspected, retargetAt,
      average: reading?.at === e.at ? reading.value : null,
      living: roster?.filter(id => !['dead','disconnected'].includes(members[id]?.status)).length ?? null,
      targetSanity: e.observation?.target ?? (victim?.measuredAt === e.at ? victim.sanity : null),
      players: e.observation?.players ?? [],
    };
  }
  advance(log.at);
  return { members, history, target, suspected, roster, retargetAt, hunts, deaths, scenes, average: teamReading(roster, members) };
}
