import { moroiSpeed } from '../hunts.ts';

// Convention aux bornes communes des intervalles du wiki : conserver les
// deux hypothèses lorsqu'une mesure tombe exactement sur une borne.
export function hantuSpeeds(celsius) {
  const limits = [0, 3, 6, 9, 12, 15];
  const speeds = [2.7, 2.5, 2.4, 2.3, 2.1, 1.75, 1.4];
  if (celsius == null) return speeds;
  if (celsius < 0) return [2.7];
  if (celsius > 15) return [1.4];
  return speeds.filter((_, i) => i > 0 && i < 6 && limits[i-1] <= celsius && celsius <= limits[i]);
}

// Ces paramètres n'ont pas tous un champ dans le protocole actuel.
// Ils sont utilisables directement sans inventer des mesures absentes du journal.
interface Traits {
  Thayé?: {speed: number; threshold: number};
  Deildegast?: {speed: number};
  Obambo?: {aggressive: boolean; remaining: number; speed: number; threshold: number; durationFactor: number};
  Hantu?: {speeds: number[]};
  Moroï?: {speed: number};
}
export function traits({ age, movedObjects, sinceDoor, temperature, sanity }: Partial<Record<"age" | "movedObjects" | "sinceDoor" | "temperature" | "sanity", number>> = {}) {
  const results: Traits = {};
  if (age != null) {
    if (!Number.isInteger(age) || age < 0 || age > 10) throw RangeError('Âge du Thayé');
    results.Thayé = { speed: (2750 - 175*age)/1000, threshold: 75 - 6*age };
  }
  if (movedObjects != null) {
    if (!Number.isInteger(movedObjects) || movedObjects < 0) throw RangeError('Objets déplacés');
    results.Deildegast = { speed: Math.max(4, 30 - movedObjects)/10 };
  }
  if (sinceDoor != null) {
    if (!Number.isFinite(sinceDoor) || sinceDoor < 0) throw RangeError('Temps depuis l’ouverture');
    const elapsed = sinceDoor - 60;
    const aggressive = elapsed >= 0 && elapsed % 240 < 120;
    const remaining = elapsed < 0 ? -elapsed : 120 - elapsed % 120;
    results.Obambo = aggressive
      ? { aggressive, remaining, speed: 1.955, threshold: 65, durationFactor: 0.8 }
      : { aggressive, remaining, speed: 1.445, threshold: 10, durationFactor: 1 };
  }
  if (temperature != null) {
    if (!Number.isFinite(temperature)) throw RangeError('Température');
    results.Hantu = { speeds: hantuSpeeds(temperature) };
  }
  if (sanity != null) {
    if (!Number.isFinite(sanity) || sanity < 0 || sanity > 100) throw RangeError('Santé mentale');
    results.Moroï = { speed: moroiSpeed(sanity) };
  }
  return results;
}

const durations = { Faible: [15,30,40], Moyenne: [20,40,50], Élevée: [30,50,60] };
const extensions = { Aucune: [0,0,0], Faible: [15,20,25], Moyenne: [25,30,35], Élevée: [35,40,45] };
const bySize = values => values ? { small: values[0], medium: values[1], large: values[2] } : null;

export function huntConditions(options, journal: import('./event-log.ts').Journal, players, spatial, states) {
  if (options.friendly === 'Oui') return [];
  let cursed = false;
  return Object.values(journal).filter(e => e.kind === 'hunt').sort((a,b) => a.at - b.at || a.id - b.id)
    .map(e => {
      if (e.trigger === 'cursed') cursed = true;
      const duration = durations[options.duration]?.map(t => t + (cursed ? 20 : 0));
      const size = spatial.hunts[e.id].size;
      const end = e.end ?? (states.active === e.id ? states.at : null);
      const deaths = end === null ? null :
        players.deaths.filter(d => d.at > e.at && d.at <= end).length;
      const extension = bySize(extensions[options.extend]);
      const baseSeconds = bySize(duration)?.[size];
      const factor = states.hunts[e.id].state.Obambo?.durationFactor;
      const extra = deaths !== null && extension && size ? deaths * extension[size] : null;
      return {
        id: e.id, size, deaths,
        seconds: baseSeconds != null && extra !== null ? baseSeconds + extra : null,
        obamboSeconds: baseSeconds != null && extra !== null && factor ? baseSeconds * factor + extra : null,
        context: states.hunts[e.id].context, cursedDuration: cursed,
        grace: e.trigger === 'cursed' ? 1 : e.trigger === 'natural' && options.grace ? parseInt(options.grace, 10) : null,
        duration: bySize(duration), aggressiveObambo: bySize(duration?.map(t => t * 0.8)),
        extension,
        base: traits({
          temperature: e.observation?.temp,
          sanity: options.monitor === 'Oui' ? e.observation?.during ?? e.sanity ?? players.hunts[e.id].average : null,
        }),
      };
    });
}
