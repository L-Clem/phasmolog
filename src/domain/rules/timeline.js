// Une seconde fumigation pendant la protection ne décale pas sa fin.
// Le Mimic peut changer de modèle. On conserve les fins possibles, sans
// supposer que le modèle au début de la chasse était celui de l'encens.
export function incenseWindows(events, models = {}) {
  const windows = { demon: [60], normal: [90], spirit: [180], mimic: [60, 90, 180] };
  const deadlines = Object.fromEntries(Object.keys(windows).map(k => [k, new Set([0])]));
  const tests = [];
  for (const e of events) {
    if (e.kind === 'incense' && e.confirmed) {
      for (const [kind, durations] of Object.entries(windows)) {
        const model = models[e.id];
        const protection = kind === 'mimic' && model
          ? [model === 'Démon' ? 60 : model === 'Esprit' ? 180 : 90] : durations;
        const times = deadlines[kind];
        for (const end of [...times]) {
          if (end > e.at) continue;
          times.delete(end);
          for (const seconds of protection) times.add(e.at + seconds);
        }
      }
    }
    if (e.kind !== 'hunt' || e.trigger !== 'natural' || !e.enabled) continue;
    const blocked = [];
    for (const [kind, times] of Object.entries(deadlines)) {
      if (![...times].some(end => end <= e.at)) blocked.push(kind);
      else deadlines[kind] = new Set([0]);
    }
    if (blocked.length) tests.push({ id: e.id, blocked });
  }
  return tests;
}

export function timeline(rules, pool, states) {
  const events = rules.matchOrdered();
  const tests = rules.isFriendly() ? [] : incenseWindows(events, states?.incenseModels);
  const criteria = rules.matchCriteria(events, { states: states?.hunts, incense: new Set(tests.map(t => t.id)) });
  // Le délai de récupération s'applique aussi après une chasse maudite.
  // Seul le déclenchement de la chasse suivante doit être naturel.
  const cooldowns = [];
  for (const [id, { hunt, spacing }] of criteria) {
    if (rules.isFriendly() || !hunt?.enabled || hunt.trigger !== 'natural' || spacing == null || spacing >= 25)
      continue;
    cooldowns.push({ id, spacing });
  }
  const kind = name => ({ 'Démon': 'demon', Esprit: 'spirit', 'Le Mimic': 'mimic' })[name] ?? 'normal';
  const rejected = {};
  const allowed = pool.filter(g => {
    const incense = tests.find(t => t.blocked.includes(kind(g.name)));
    const cooldown = cooldowns.find(t => t.spacing < 20 || !(g.name === 'Démon' ||
      (g.name === 'Le Mimic' && states?.hunts[t.id]?.model !== 'blank')));
    if (incense) rejected[g.name] = {kind:'incense',id:incense.id};
    else if (cooldown) rejected[g.name] = {kind:'cooldown',id:cooldown.id};
    return !incense && !cooldown;
  });
  const result = rules.matchFilterPool(allowed, criteria);
  const conflict = result.conflict || (pool.length > 0 && !allowed.length);
  return {
    ...result, rejected:{...rejected,...result.rejected}, tests, cooldowns, conflict, pool: conflict ? pool : result.pool,
    removed: conflict ? 0 : pool.length - result.pool.length,
    criteria: [...criteria].map(([id, c]) => ({
      id, signs: c.signs.map(s => s.id), health: c.health, spacing: c.spacing, labels: c.labels,
    })),
  };
}
