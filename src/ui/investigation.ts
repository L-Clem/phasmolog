import { createEngine } from '../domain/rules/engine.ts';

// Une instance par application. Les lectures servent aussi aux dialogues qui restent
// ouverts pendant une modification distante. Seules les entrées sont synchronisées.
export function createInvestigationView(messages: {decimal?: () => string; tr?: import('../domain/messages.ts').Translator} = {}) {
  let engine;
  function sync(snapshot, local, round, languageChanged = false) {
    if (!engine || languageChanged || round < engine.round) {
      engine = createEngine(snapshot, round, messages);
    } else {
      engine.replace(snapshot, round);
    }
    engine.preferences(local);
  }

  const read = id => engine.read(id);
  const scopeFor = x => read('observation.' + x.id + '.scope');
  const enabled = id => read('observation.' + id + '.enabled');
  return {
    sync, read, scopeFor, enabled,
    replayAt: at => engine.replayAt(at),
    setScope: scope => engine.preferences({ scope: scope || 'live' }),
    replaceRooms: rooms => engine.replace({ ...engine.snapshot(), rooms }),
    activePicks: () => read('candidates'),
    favoriteFilter: () => read('context').moved,
    isFriendly: () => read('context').friendly,
    target: () => read('context').target,
    mult: () => read('speedFactor'),
    fmt: value => (Math.round((value + 1e-10) * 100) / 100).toFixed(2).replace('.', messages.decimal?.() ?? '.'),
    decisive: x => scopeFor(x).decisive,
    signCaption: x => scopeFor(x).caption,
    blockReason: id => read('observation.' + id + '.scope').blocked,
    allowed: x => !x.expert || !read('local').hideExpert,
  };
}
