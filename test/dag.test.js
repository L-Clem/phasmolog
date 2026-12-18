import test from 'node:test';
import assert from 'node:assert/strict';
import { createDag, resolve } from '../src/domain/rules/dag.js';

test('ordre topologique, dépendances inverses et rejet des graphes invalides', () => {
  const edge = (id, dep) => ({ id, deps: [dep], compute: x => x });
  assert.throws(() => createDag([], [edge('A','B'), edge('B','A')]), /A → B → A/);
  assert.throws(() => createDag([], [edge('A','B')]), /inconnue/);
  assert.throws(() => createDag(['A'], [edge('A','A')]), /dupliqué/);
  const dag = createDag(['x'], [edge('y','z'), edge('z','x')]);
  assert.throws(() => dag.update({}), /absente/);
  assert.throws(() => dag.update({ y: 1 }), /inconnue/);
  assert.deepEqual(dag.update({ x: 1 }), ['z','y']);
  assert.deepEqual(dag.explain('y').map(x => x.id), ['x','z','y']);
  assert.deepEqual(dag.describe()[0].dependents, ['z']);
});

test('A masque B/C/D, D exclu révèle F, G entre 1 et 20 réaffiche B et masque M', () => {
  const dag = createDag(['A','D.excluded','G'], [
    { id: 'B', deps: ['A','range'], compute: (a,g) => resolve(true, [
      { id: 'A', priority: 10, value: false, when: a },
      { id: 'G', priority: 20, value: true, when: g },
    ]) },
    { id: 'range', deps: ['G'], compute: g => g >= 1 && g <= 20 },
    ...['C','D.visible','M'].map(id => ({ id, deps: [id === 'M' ? 'range' : 'A'], compute: x => !x })),
    { id: 'F', deps: ['D.excluded'], compute: d => d },
  ]);
  dag.update({ A: true, 'D.excluded': true, G: 0 });
  assert.deepEqual(['C','D.visible','F','M'].map(dag.read), [false,false,true,true]);
  assert.equal(dag.read('B').value, false);
  assert.deepEqual(dag.update({ G: 1 }), ['range','B','M']);
  assert.deepEqual(dag.read('B').winners, ['G']);
  assert.equal(dag.read('M'), false);
  assert.deepEqual(dag.update({ G: 20 }), ['range']);
  dag.update({ G: 21 });
  assert.equal(dag.read('B').value, false);
  assert.equal(dag.read('M'), true);
  assert.equal(resolve(false, [true,false].map(value => ({ id: String(value), value, when: true, priority: 1 }))).conflict, true);
});

test('une exception annule la transaction et les lectures restent isolées', () => {
  const dag = createDag(['x'], [{ id: 'y', deps: ['x'], compute: x => {
    if (!x.valid) throw Error('rejet');
    return x;
  }}]);
  const x = { valid: true };
  dag.update({ x });
  x.valid = false;
  dag.read('y').valid = false;
  assert.throws(() => dag.update({ x }), /rejet/);
  assert.equal(dag.read('x').valid, true);
  assert.equal(dag.read('y').valid, true);
});
