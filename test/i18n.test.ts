import { fieldName, gameText } from '../src/ui/contract-labels.ts';
import { differences, formatValue } from '../src/ui/review.ts';
import { newRound } from '../src/domain/rules/contract.ts';
import { setTranslator } from '../src/domain/messages.ts';
import assert from 'node:assert/strict';
const { test } = Deno;
import { readFile, readdir } from 'node:fs/promises';
import { build } from 'vite';
import { checks, data, keys, roomKinds, limits } from '../src/domain/catalog.ts';
import { settings } from '../src/domain/contracts.ts';

const files = await readdir('src/i18n/locales');
const read = (path) => readFile(path, 'utf8');
const catalogs = await Promise.all(
  files.map(async (file) => JSON.parse(await read('src/i18n/locales/' + file))),
);
const required = new Set(keys.map((key) => 'evidence.' + key));

for (const { id, cat } of checks) {
  required.add('category.' + cat);
  required.add('sign.' + id);
  required.add('question.' + id);
  for (const field of ['title', 'kit', 'test', 'trap']) required.add('wiki.' + id + '.' + field);
}
for (const [id] of data) {
  required.add('ghost.' + id);
  for (const field of ['title', 'how', 'test', 'trap']) required.add('book.' + id + '.' + field);
  if (limits[id]?.[1]) required.add(limits[id][1]);
}
for (const [, label, help] of roomKinds) {
  required.add(label);
  required.add(help);
}
for (const [id, , options] of settings) {
  for (const value of options) {
    if (!/^\d/.test(value) && id !== 'chosen') required.add('option.' + value);
  }
}
for (const path of await readdir('src', { recursive: true })) {
  if (!/\.(js|svelte)$/.test(path)) continue;
  const source = await read('src/' + path);
  for (const [, key] of source.matchAll(/\btr\(\s*['"]([^'"]+)['"]\s*[,)]/g)) {
    if (catalogs[0][key + '_one']) {
      required.add(key + '_one');
      required.add(key + '_other');
    } else required.add(key);
  }
}

test('Toutes les langues couvrent les textes et les paramètres du jeu', () => {
  for (const [i, catalog] of catalogs.entries()) {
    assert.deepEqual(Object.keys(catalog).sort(), Object.keys(catalogs[0]).sort());
    assert.deepEqual(
      [...required].filter((key) => !catalog[key]),
      [],
      files[i],
    );
    for (const [key, value] of Object.entries<string>(catalog)) {
      assert.ok(value.trim(), key);
      assert.doesNotMatch(value, /[<>⁇]/, key);
      const params = (text) => text.match(/\{\{\w+\}\}/g)?.sort() ?? [];
      assert.deepEqual(params(value), params(catalogs[0][key]), key);
    }
  }
});

test('Vite isole chaque langue et ne précharge aucun catalogue', async () => {
  const result = await build({ build: { write: false }, logLevel: 'error' });
  assert.ok('output' in result);
  const { output } = result;
  const chunks = output.filter((file) => file.type === 'chunk');
  const index = output.find((file) => file.fileName === 'index.html');
  assert.ok(index?.type === 'asset' && typeof index.source === 'string');
  const html = index.source;
  for (const file of files) {
    const matches = chunks.filter((chunk) =>
      Object.keys(chunk.modules).some((id) => id.endsWith('/locales/' + file)),
    );
    assert.equal(matches.length, 1, file);
    const [chunk] = matches;
    assert.ok(chunk.isDynamicEntry, file);
    assert.ok(!html.includes(chunk.fileName));
    assert.ok(!chunks.some((other) => other.imports.includes(chunk.fileName)));
    assert.equal(Object.keys(chunk.modules).filter((id) => id.includes('/locales/')).length, 1);
  }
});

test('4.8 · révisions et conflits reprennent les libellés de contrat des deux langues', () => {
  for (const catalog of catalogs) {
    const translate = key => {
      assert.ok(Object.hasOwn(catalog,key),key);
      return catalog[key];
    };
    setTranslator(translate);
    try {
      const initial = newRound().options;
      for (const mode of ['Amateur','Intermédiaire','Professionnel','Cauchemar','Démence','Personnalisée']) {
        const options = newRound(mode).options;
        const summary = formatValue('options',options,translate);
        assert.ok(summary.startsWith(gameText('mode',mode)));
        for (const [k,v] of Object.entries(options)) {
          assert.ok(fieldName(k),k);
          assert.ok(gameText(k,v),k);
        }
        assert.equal(differences(initial,options,translate).length,
          Object.keys(options).filter(k=>initial[k]!==options[k]).length);
      }
    } finally { setTranslator(key=>key); }
  }
});
