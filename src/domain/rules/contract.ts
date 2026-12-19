import { settings, presetList, rewardFor } from '../contracts.ts';
import { createProtocol } from '../../sync/protocol.ts';

const modes = ['Amateur', 'Intermédiaire', 'Professionnel', 'Cauchemar', 'Démence', 'Personnalisée'];
const choices = {
  mode: modes, limit: ['0', '1', '2', '3'], factor: ['50', '75', '100', '125', '150'],
  sex: ['', 'm', 'f'],
  ...Object.fromEntries(settings.map(([id, , values]) => [id, ['', ...values]])),
};
export const peerOptions = Object.keys(choices);
export const protocol = createProtocol(peerOptions, (id, value) => choices[id].includes(value));

export function newRound(mode = 'Professionnel') {
  const i = modes.indexOf(mode);
  if (i < 0) throw Error('Mode inconnu : ' + mode);
  const options: Record<string, string | boolean> & {moon: boolean} = { mode, factor: '100', sex: '', moon: false, limit: ['3','3','3','2','1','3'][i] };
  for (const [id, , values] of settings) {
    const index = presetList[id];
    options[id] = i === 5 ? '' : values[Array.isArray(index) ? index[i] : index] ?? '';
  }
  if (i < 4) options.item1 = 'Aléatoire';
  return {
    options, proof: {} as Record<string, number>, observations: {} as Record<string, boolean>, exclusions: {} as Record<string, boolean>, journal: {},
    rooms: { book: [], past: [], favorite: 0, change: 'unknown', known: false },
    clock: { elapsed: 0, since: null, active: null },
  };
}

// Les simulations du comparateur ne modifient jamais la partie en cours.
export function profileReward(profile) {
  return rewardFor(contract(profile).effective, key => key);
}

export function rewardAlternatives(options, target) {
  const hits = [];
  const { disabled } = contract(options);
  for (const id of peerOptions) {
    if (['sex', 'mode', 'extend'].includes(id) || disabled.includes(id)) continue;
    if (id.startsWith('item') && options.curse === '7') continue;
    for (const value of choices[id]) {
      if (!value || options[id] === value) continue;
      const candidate = contract({ ...options, [id]: value });
      if (candidate.duplicates.length || rewardFor(candidate.effective, key => key).value !== target) continue;
      hits.push([id, value]);
      if (id === 'chosen') break;
    }
  }
  return hits;
}

export function contract(options) {
  const effective = { ...options }, unavailable = {}, disabled = [], duplicates = [], used = new Set();
  if (options.friendly === 'Oui') disabled.push('factor', 'duration', 'grace', 'extend');
  if (options.limit === '0') disabled.push('uvChance', 'uvTime');
  if (options.breaker === 'Cassé') disabled.push('fusemap');
  for (let i = 1; i <= 7; i++) {
    const id = 'item' + i, value = options[id];
    unavailable[id] = [...used];
    if (i > +options.curse) disabled.push(id);
    else if (used.has(value)) {
      duplicates.push(id);
      effective[id] = '';
    } else if (value && value !== 'Aléatoire') used.add(value);
  }
  return { effective, disabled, duplicates, unavailable };
}
