export interface Rule { id: string; deps: string[]; compute: (...values: any[]) => unknown }
export interface Decision { id: string; priority: number; when: boolean; value: boolean }

/**
 * Les fonctions pures reçoivent leurs dépendances dans l'ordre déclaré.
 * Les entrées et sorties doivent être compatibles avec structuredClone.
 */
export function createDag(inputs: string[], definitions: Rule[]) {
  const sources = new Set(inputs);
  const nodes = new Map();
  const downstream = new Map();
  function register(id: string, deps: string[], compute?: Rule['compute']) {
    if (typeof id !== 'string' || !id || nodes.has(id)) throw Error('Identifiant invalide ou dupliqué : ' + id);
    nodes.set(id, { deps: [...deps], compute });
    downstream.set(id, []);
  }
  for (const id of inputs) register(id, []);
  for (const { id, deps, compute } of definitions) {
    if (typeof compute !== 'function' || !Array.isArray(deps) || new Set(deps).size !== deps.length)
      throw Error('Règle invalide : ' + id);
    register(id, deps, compute);
  }

  const order = new Map(), visiting = new Set();
  function visit(id) {
    if (order.has(id)) return;
    if (visiting.has(id)) throw Error('Cycle : ' + [...visiting, id].join(' → '));
    visiting.add(id);
    for (const dep of nodes.get(id).deps) {
      if (!nodes.has(dep)) throw Error('Dépendance inconnue : ' + id + ' → ' + dep);
      downstream.get(dep).push(id);
      visit(dep);
    }
    visiting.delete(id);
    order.set(id, order.size);
  }
  for (const id of nodes.keys()) visit(id);

  let cache = new Map();
  function update(patch: Record<string, unknown>) {
    const next = new Map(cache), pending = new Set(), evaluated = [];
    function propagate(id, value) {
      if (next.has(id) && Object.is(next.get(id), value)) return;
      next.set(id, value);
      for (const child of downstream.get(id)) pending.add(child);
    }
    for (const [id, value] of Object.entries(patch)) {
      if (!sources.has(id)) throw Error('Entrée inconnue : ' + id);
      propagate(id, structuredClone(value));
    }
    for (const id of sources) if (!next.has(id)) throw Error('Entrée absente : ' + id);
    for (const id of order.keys()) {
      if (!pending.has(id) && next.has(id)) continue;
      const { deps, compute } = nodes.get(id);
      // Une règle défectueuse ne doit pas altérer le cache déjà validé.
      const result = compute(...structuredClone(deps.map(dep => next.get(dep))));
      propagate(id, structuredClone(result));
      evaluated.push(id);
    }
    cache = next;
    return evaluated;
  }
  function read(id: string) {
    if (!cache.has(id)) throw Error('Valeur indisponible : ' + id);
    return structuredClone(cache.get(id));
  }
  function describe() {
    return [...order.keys()].map(id => ({
      id, dependencies: [...nodes.get(id).deps], dependents: [...downstream.get(id)],
    }));
  }
  function explain(id: string) {
    const ancestors = new Set([id]);
    read(id);
    for (const key of ancestors) for (const dep of nodes.get(key).deps) ancestors.add(dep);
    return describe().filter(node => ancestors.has(node.id)).map(node => ({ ...node, value: read(node.id) }));
  }
  return { update, read, describe, explain };
}

/**
 * Une égalité contradictoire est visible et revient à la valeur de repli.
 */
export function resolve(defaultValue: boolean, decisions: Decision[]) {
  const ids = new Set();
  for (const { id, priority, when, value } of decisions) {
    if (!id || ids.has(id) || !Number.isFinite(priority) || typeof when !== 'boolean' || typeof value !== 'boolean')
      throw Error('Décision invalide : ' + id);
    ids.add(id);
  }
  const active = decisions.filter(d => d.when);
  const priority = Math.max(...active.map(d => d.priority));
  const top = active.filter(d => d.priority === priority);
  const conflict = top.some(d => d.value !== top[0].value);
  return {
    value: conflict || !top.length ? defaultValue : top[0].value,
    conflict,
    winners: conflict ? [] : top.map(d => d.id),
    reasons: active.map(d => d.id),
  };
}
