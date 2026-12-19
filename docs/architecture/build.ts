import { existsSync, mkdtempSync, mkdirSync, rmSync, readFileSync, renameSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { join, resolve } from 'node:path';
import { tmpdir } from 'node:os';
import { pathToFileURL } from 'node:url';

const env = Deno.env.toObject();
const candidates = [
  env.BROWSER_PATH,
  ...[env.ProgramFiles, env['ProgramFiles(x86)'], env.LOCALAPPDATA].filter(Boolean).flatMap(root => [
    join(root, 'Google/Chrome/Application/chrome.exe'),
    join(root, 'Microsoft/Edge/Application/msedge.exe'),
  ]),
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
  '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser', '/usr/bin/microsoft-edge',
];
const browser = candidates.find(file => file && existsSync(file));
if (!browser) throw Error('Définir BROWSER_PATH avec le chemin de Chrome, Edge ou Chromium.');
const output = resolve(import.meta.dirname, '../../output/pdf');
mkdirSync(output, { recursive: true });
const profile = mkdtempSync(join(tmpdir(), 'phasmo-dat-'));
const work = mkdtempSync(join(output, '.build-'));
try {
  for (const name of ['DAT-application', 'DAT-moteur']) {
    const source = join(import.meta.dirname, name + '.html');
    const pdf = join(work, name + '.pdf');
    const result = spawnSync(browser, [
      '--headless', '--disable-gpu', '--disable-background-networking', '--no-first-run',
      '--no-default-browser-check', '--no-pdf-header-footer', '--user-data-dir=' + profile,
      '--print-to-pdf=' + pdf, pathToFileURL(source).href,
    ], { timeout: 60000, encoding: 'utf8', windowsHide: true });
    if (result.error) throw result.error;
    if (result.status !== 0 || !existsSync(pdf)) throw Error(result.stderr || 'Échec de la compilation de ' + name);
    const pages = readFileSync(pdf, 'latin1').match(/\/Type\s*\/Page\b/g)?.length;
    const expected = readFileSync(source, 'utf8').match(/<section /g).length;
    if (pages !== expected) throw Error(name + ' — pagination à vérifier (' + pages + ' au lieu de ' + expected + ')');
    renameSync(pdf, join(output, name + '.pdf'));
    console.log(name + ' — ' + pages + ' pages');
  }
} finally {
  for (const folder of [work, profile]) rmSync(folder, { recursive: true, force: true, maxRetries: 5 });
}
