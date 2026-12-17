const matchKinds = {
  hunt: 'Chasse',
  sanity: 'Santé mentale',
  sighting: 'Apparition',
  incense: 'Encens',
  note: 'Note',
};
const matchTriggers = { natural: 'Naturelle', cursed: 'Maudite', unknown: 'Déclenchement inconnu' };
const matchSightings = {
  '': 'Ombre ou silhouette',
  mist: 'Boule de brume avec souffle',
  draw: 'DOTS vus à l’œil nu',
  Goryo: 'DOTS visibles seulement à la caméra',
  shape: 'Changement de silhouette en chasse',
  Fantôme: 'Disparition lors d’une photo validée',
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
    !!e &&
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
