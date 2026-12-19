import { mapLimits } from '../maps.ts';

function sample(event, players, size) {
  const f = event.fact;
  const present = f.players.filter(p => players.scenes[event.id].includes(p.player));
  const target = present.find(p => p.player === f.target);
  const distancesKnown = f.complete && present.length > 0 && present.every(p => p.distance !== undefined);
  const min = distancesKnown ? Math.min(...present.map(p => p.distance)) : null;
  const nearest = present.filter(p => p.distance === min);
  const moving = nearest.length && nearest.every(p => p.moving === nearest[0].moving)
    ? nearest[0].moving ?? null : null;
  const occupied = f.ghostRoom == null ? null :
    present.some(p => p.room === f.ghostRoom) ? true :
    f.complete && present.every(p => p.room != null) ? false : null;
  const deviceNear = f.device === null ? false :
    size && f.device !== undefined ? f.device <= mapLimits[size].raiju : null;
  return {
    id: event.id, at: event.at, ghostRoom: f.ghostRoom ?? null,
    positions: present, complete: f.complete, occupied, deviceNear, power: f.power ?? null,
    nearest: nearest.map(p => p.player), min, moving, target: target ?? null,
  };
}

export function spatialContext(log, players) {
  const history = [], hunts = {};
  let size = null, site = null, last = null;
  for (const event of log.events) {
    if (event.fact?.type === 'map') {
      size = event.fact.size;
      site = event.fact.site ?? null;
    }
    if (event.fact?.type === 'scene') {
      last = sample(event, players, size);
      history.push(last);
    }
    if (event.kind === 'hunt') {
      // Ne jamais réutiliser une position passée pour exclure une entité.
      const scene = last?.at === event.at && history.at(-2)?.at !== event.at ? last : null;
      hunts[event.id] = { size, scene };
    }
  }
  return { size, site, last, history, hunts };
}

// Les distances directes et les longueurs de trajet ne sont pas interchangeables.
export function spatialTraits(scene, options) {
  const traits: Record<string, {speed?: number; threshold?: number; blocked?: boolean}> = {};
  if (!scene) return traits;
  if (scene.min !== null) {
    if (scene.min > 10) traits.Dayan = { speed: 1.7, threshold: 50 };
    else if (scene.moving !== null) traits.Dayan = scene.moving
      ? { speed: 2.25, threshold: 65 } : { speed: 1.2, threshold: 45 };
  }
  if (scene.deviceNear !== null) traits.Raiju = scene.deviceNear
    ? { speed: 2.5, threshold: 65 } : { speed: 1.7, threshold: 50 };
  if (scene.occupied) traits.Ombre = { blocked: true };
  const t = scene.target;
  if (t?.path != null) traits.Deogen = { speed: Math.max(0.4, Math.min(3, 0.15 * 2 ** (t.path - 1))) };
  if (scene.power && options.breaker !== 'Cassé' && t?.visible && t.distance > 3)
    traits.Djinn = { speed: 2.5 };
  return traits;
}
