import { traits } from './mechanics.ts';
import { spatialTraits } from './spatial.ts';
import { female } from '../catalog.ts';

const galluModes = {
  normal: { speed: 1.7, threshold: 50, blind: 5 },
  enraged: { speed: 1.955, threshold: 60, blind: 4 },
  weakened: { speed: 1.36, threshold: 40, blind: 6 },
};

function galluMachine() {
  let mode = 'normal', due = null, lastBlind = 0, anchored = false;
  function advance(at) {
    if (due !== null && due <= at) {
      mode = mode === 'weakened' ? 'normal' : 'enraged';
      due = null;
    }
  }
  function apply(e, hunting) {
    advance(e.at);
    const f = e.fact;
    if (f?.type === 'gallu') {
      mode = f.state;
      anchored = true;
      due = null;
    } else if (e.kind === 'huntEnd' && mode === 'enraged') {
      mode = 'weakened';
    } else {
      const item = e.kind === 'incense' && e.confirmed ? (hunting ? 'blind' : 'incense') : f?.item;
      if (!item) return;
      if (item === 'blind') lastBlind = galluModes[mode].blind;
      if (due !== null || mode === 'enraged') return;
      const delay = item === 'salt' ? (mode === 'weakened' ? 3 : 2) :
        item === 'crucifix' ? 0 : lastBlind;
      due = e.at + delay;
      advance(e.at);
    }
  }
  return { apply, advance, read: () => ({ mode, due, anchored, ...galluModes[mode] }) };
}

function flameMachine() {
  let count = 0, protectedUntil = 0, outcome = null, otherFlame = null;
  function apply(e, hunting, cooldownFrom) {
    if (e.kind === 'incense' && e.confirmed && e.at >= protectedUntil) protectedUntil = e.at + 90;
    if (e.fact?.type === 'blowout') {
      otherFlame = e.fact.otherFlame ?? null;
      count++;
      outcome = null;
      if (count >= 3 && (hunting || e.at < protectedUntil)) {
        count = 0;
        outcome = 'cancelled';
      }
    }
    // La sortie de l'état inactif est un fait distinct du troisième souffle.
    if (e.fact?.type === 'flameAttempt' && count >= 3 && !hunting && e.at >= protectedUntil &&
        (cooldownFrom === null || e.at - cooldownFrom >= 25)) {
      // La flamme qui a bloqué la tentative ouvre le cycle suivant.
      count = otherFlame ? 1 : 0;
      outcome = otherFlame ? 'protected' : 'attempt';
    }
  }
  return { apply, read: () => ({ count, pending: count >= 3, otherFlame, outcome, protectedUntil }) };
}

function mimicMachine(options) {
  let model = null, earliest = null, latest = null, busyUntil = 0;
  const history = [];
  function apply(e, hunting, door) {
    const f = e.fact;
    if (f?.type === 'door' && earliest === null) {
      model = 'blank';
      earliest = latest = door + 60;
    }
    if (f?.type === 'manifestation') busyUntil = Math.max(busyUntil, f.until);
    if (f?.type !== 'imitation') return;
    const reason = hunting || e.at < busyUntil ? 'busy' :
      options.sex === 'm' && female.includes(f.ghost) ? 'sex' :
      earliest !== null && e.at < earliest ? 'early' : null;
    history.push({ id: e.id, at: e.at, ghost: f.ghost, reason });
    if (reason) return;
    model = f.ghost;
    earliest = e.at + 30;
    latest = e.at + 120;
  }
  // Aucun tirage aléatoire sur les pairs. Un changement possible rend le modèle incertain.
  function read(at, hunting) {
    return { last: model, earliest, latest, locked: hunting || at < busyUntil,
      possibleChange: earliest !== null && at >= earliest && !hunting && at >= busyUntil };
  }
  return { apply, read, history };
}

// Chaque rejeu crée de nouvelles machines. Ni minuterie murale, ni état global.
// Les hypothèses non observées ne doivent pas devenir des exclusions certaines.
export function ghostStates(log, players, spatial, options) {
  const gallu = galluMachine(), flames = flameMachine(), mimic = mimicMachine(options);
  const hunts = {}, objects = new Set(), incenseModels = {};
  let cooldownFrom = null;
  let active = null, door = null, age = null, pendingAge = null, objectTracking = false;
  function sample(at, target) {
    const sinceDoor = door === null ? null : at - door;
    const movedObjects = objectTracking ? objects.size : null;
    const values = traits({ age, movedObjects, sinceDoor });
    return {
      Gallu: gallu.read(), Onryo: flames.read(), Banshee: { target },
      'Le Mimic': mimic.read(at, active !== null),
      Obambo: values.Obambo ? { ...values.Obambo, due: at + values.Obambo.remaining } : null,
      Thayé: { age, pendingAge, ...values.Thayé },
      Deildegast: { movedObjects, ...values.Deildegast },
    };
  }
  for (const e of log.events) {
    const f = e.fact;
    if (e.kind === 'huntEnd') {
      if (active !== e.id) continue;
      active = null;
      cooldownFrom = e.at;
      objects.clear();
      if (pendingAge !== null) {
        age = pendingAge;
        pendingAge = null;
      }
    }
    if (f?.type === 'door') door ??= e.at;
    if (f?.type === 'age') {
      if (active !== null) pendingAge = f.level;
      else age = f.level;
    }
    if (f?.type === 'object' && active === null) {
      objectTracking = true;
      objects.add(f.object);
    }
    if (f?.item === 'crucifix') {
      cooldownFrom = e.at;
      objects.clear();
    }
    gallu.apply(e, active !== null);
    flames.apply(e, active !== null, cooldownFrom);
    mimic.apply(e, active !== null, door);
    // Une imitation observée est certaine jusqu'au premier changement possible.
    // Pendant une chasse, le modèle reste celui du départ.
    const imitation = mimic.read(e.at, active !== null);
    const model = active !== null ? hunts[active].model :
      e.at < imitation.earliest ? imitation.last : null;
    if (e.kind === 'incense' && e.confirmed && model) incenseModels[e.id] = model;
    if (e.kind !== 'hunt') continue;
    active = e.tracked ? e.id : null;
    const player = players.hunts[e.id];
    const state = sample(e.at, player.target);
    const context: Record<string, object> = spatialTraits(spatial.hunts[e.id].scene, options);
    // Deux mesures contradictoires ne doivent pas renforcer le filtre.
    const gear = e.observation?.gear;
    if (context.Raiju && gear && (gear === 'on') !== spatial.hunts[e.id].scene.deviceNear)
      delete context.Raiju;
    if (state.Gallu.anchored) context.Gallu = state.Gallu;
    if (state.Obambo) context.Obambo = state.Obambo;
    if (age !== null) context.Thayé = state.Thayé;
    if (objectTracking) context.Deildegast = state.Deildegast;
    if (player.living) context.Banshee = { living: player.living };
    if (model) {
      // Ne pas reprendre l’âge ou l’état de rage calculé pour une autre hypothèse.
      const inherited = ['Dayan','Raiju','Ombre','Banshee'].includes(model) ? context[model] : null;
      context['Le Mimic'] = { model, ...inherited };
    }
    hunts[e.id] = { state, context, model, cooldownFrom, average: player.average, targetSanity: player.targetSanity };
  }
  gallu.advance(log.at);
  return {
    at: log.at, active, hunts, current: sample(log.at, players.target),
    imitations: mimic.history, incenseModels,
  };
}
