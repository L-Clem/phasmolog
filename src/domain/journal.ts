import { validExtension } from './rules/event-log.ts';
import { tr } from './messages.ts';
const yesNo = ['', 'yes', 'no'];
export const huntChoices = {
  pace: ['', 'slow', 'normal', 'fast', 'exact'],
  phase: ['any', 'base', 'chase'],
  los: yesNo, power: ['', 'on', 'off'], gear: ['', 'on', 'off'],
  lit: yesNo, talk: yesNo, sprinting: yesNo, flame: yesNo,
};
function validObservation(o) {
  const within = (n, min, max) => Number.isFinite(n) && n >= min && n <= max;
  const percent = (n) => within(n, 0, 100);
  return !!o && Object.entries(huntChoices).every(([key, choices]) => choices.includes(o[key])) &&
    (o.pace === 'exact' ? o.speed > 0 && within(o.speed, 0, 8) : o.speed === null) &&
    (o.temp === null || within(o.temp, -99, 99)) &&
    (o.during === null || percent(o.during)) && (o.target === null || percent(o.target)) &&
    Array.isArray(o.players) && o.players.length <= 4 && o.players.every(percent);
}
const matchKinds = {
  get hunt() {
    return tr('App.chasse');
  },
  get sanity() {
    return tr('Tracker.sante_mentale');
  },
  get sighting() {
    return tr('Tracker.apparition');
  },
  get incense() {
    return tr('Tracker.encens');
  },
  get note() {
    return tr('Tracker.note');
  },
};
const matchTriggers = {
  get natural() {
    return tr('journal.naturelle');
  },
  get cursed() {
    return tr('journal.maudite');
  },
  get unknown() {
    return tr('journal.declenchement_inconnu');
  },
};
const matchSightings = {
  get ''() {
    return tr('Tracker.ombre_ou_silhouette');
  },
  get mist() {
    return tr('Tracker.boule_de_brume_avec_souffle');
  },
  get draw() {
    return tr('journal.dots_vus_a_l_il_nu');
  },
  get Goryo() {
    return tr('Tracker.dots_visibles_seulement_a_la_camera');
  },
  get shape() {
    return tr('Tracker.changement_de_silhouette_en_chasse');
  },
  get Fantôme() {
    return tr('Tracker.disparition_lors_d_une_photo_validee');
  },
};
const matchMaxTime = 359999;
const freshMatch = () => ({ elapsed: 0, since: null, active: null, events: [] });
function matchTime(seconds) {
  const pair = (n) => String(n).padStart(2, '0');
  const hours = Math.floor(seconds / 3600);
  return (hours ? pair(hours) + ':' : '') + pair(Math.floor(seconds / 60) % 60) + ':' + pair(seconds % 60);
}
function matchParseTime(text) {
  const parts = /^(\d{1,4}):([0-5]\d)(?::([0-5]\d))?$/.exec(text.trim());
  if (!parts) return null;
  const seconds =
    parts[3] === undefined ? +parts[1] * 60 + +parts[2] : +parts[1] * 3600 + +parts[2] * 60 + +parts[3];
  return seconds <= matchMaxTime ? seconds : null;
}
function matchValidEvent(e) {
  const time = (n) => Number.isInteger(n) && n >= 0 && n <= matchMaxTime;
  return (
    !!e && validExtension(e) &&
    (e.observation === undefined || (e.kind === 'hunt' && validObservation(e.observation))) &&
    Number.isSafeInteger(e.id) &&
    e.id > 0 &&
    Object.hasOwn(matchKinds, e.kind) &&
    time(e.at) &&
    (e.end === null || (time(e.end) && e.end >= e.at)) &&
    (e.sanity === null || (Number.isFinite(e.sanity) && e.sanity >= 0 && e.sanity <= 100)) &&
    (e.player === undefined || (e.kind === 'sanity' && [1, 2, 3, 4].includes(e.player))) &&
    Object.hasOwn(matchTriggers, e.trigger) &&
    Object.hasOwn(matchSightings, e.sighting) &&
    typeof e.note === 'string' &&
    typeof e.confirmed === 'boolean' &&
    typeof e.enabled === 'boolean'
  );
}
export {
  matchKinds,
  matchTriggers,
  matchSightings,
  matchMaxTime,
  freshMatch,
  matchTime,
  matchParseTime,
  matchValidEvent,
};
