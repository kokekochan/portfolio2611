import { cp, mkdir, readFile, readdir, rm, stat } from 'node:fs/promises';
import { dirname, extname, join, relative, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { spawnSync } from 'node:child_process';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const dist = join(root, 'dist');
const failures = [];

async function walk(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) files.push(...(await walk(path)));
    else files.push(path);
  }
  return files;
}

function fail(message) {
  failures.push(message);
}

const sourceFiles = [
  join(root, 'index.html'),
  join(root, 'CREDITS.md'),
  ...(await walk(join(root, 'assets', 'css'))),
  ...(await walk(join(root, 'assets', 'js'))),
];

const forbidden = [
  [/#4ade80|#34d399|#22c55e|#10b981/i, 'legacy mint-green hex'],
  [/emerald-|green-/i, 'legacy green utility class'],
  [/VIDEO PAUSIEREN/i, 'legacy floating video control'],
  [/Beispielwert/i, 'unfinished example-value label'],
  [/wireframe\s*:\s*true/i, 'triangle wireframe material'],
  [/#4fe08f/i, 'legacy Hochwald green signal'],
];

for (const file of sourceFiles) {
  const text = await readFile(file, 'utf8');
  const name = relative(root, file);
  for (const [pattern, label] of forbidden) {
    if (pattern.test(text)) fail(`${name}: ${label}`);
  }
  if (extname(file) === '.css') {
    for (const [index, line] of text.split(/\r?\n/).entries()) {
      if (/box-shadow\s*:/i.test(line) && !/box-shadow\s*:\s*(none|0\s+0\s+)/i.test(line)) {
        fail(`${name}:${index + 1}: non-glow box-shadow`);
      }
    }
  }
}

for (const file of await walk(join(root, 'assets', 'js'))) {
  if (!file.endsWith('.js')) continue;
  const result = spawnSync(process.execPath, ['--check', file], { encoding: 'utf8' });
  if (result.status !== 0) fail(`${relative(root, file)}: ${result.stderr.trim()}`);
}

const html = await readFile(join(root, 'index.html'), 'utf8');
for (const match of html.matchAll(/(?:src|href|poster|data-film)="([^"]+)"/g)) {
  const reference = match[1];
  if (/^(?:https?:|data:|mailto:|#)/.test(reference)) continue;
  const target = resolve(root, reference.split('#')[0]);
  try {
    const info = await stat(target);
    if (!info.isFile()) fail(`Referenced asset is not a file: ${reference}`);
  } catch {
    fail(`Missing referenced asset: ${reference}`);
  }
}

try {
  const { calculate } = await import(pathToFileURL(join(root, 'assets', 'js', 'calculator.js')));
  const result = calculate({ area: 160, fuel: 'gas', insulation: 'partial' });
  if (result.heatDemand !== 12800 || result.hpEnergy !== 12800 / 3) {
    fail('Calculator smoke test returned an unexpected baseline');
  }
} catch (error) {
  fail(`Calculator smoke test failed: ${error.message}`);
}

const ids = new Set([...html.matchAll(/\bid="([^"]+)"/g)].map((match) => match[1]));
for (const [, anchor] of html.matchAll(/href="#([^"]+)"/g)) {
  if (!ids.has(anchor)) fail('Missing anchor: #' + anchor);
}
for (const step of [0, 1, 2, 3, 4]) {
  const name = 'assets/product/step-' + step + '.webp';
  if (!(await stat(join(root, name)).catch(() => null))) fail('Missing fallback: ' + name);
}

if (failures.length) {
  console.error(failures.join('\n'));
  process.exit(1);
}

await rm(dist, { recursive: true, force: true });
await mkdir(dist, { recursive: true });
// Keep legacy experiments and unused video sources out of the static build.
const runtime = [
  'index.html',
  'CREDITS.md',
  'assets/brand',
  'media/waldhaus.mp4',
  'assets/fonts',
  'assets/css',
  'assets/vendor/three.core.js',
  'assets/vendor/three.module.js',
  'assets/vendor/three-MIT.txt',
  'assets/vendor/LICENSES.md',
  'assets/vendor/lenis-MIT.txt',
  ...[
    'main',
    'calculator',
    'charts',
    'teardown',
    'studio',
    'lighting',
    'aquarea',
    'airflow',
    'home',
    'house',
    'landscape',
  ].map((name) => 'assets/js/' + name + '.js'),
  ...['hochnebel', 'waldhaus-film', 'waldhaus-1100', 'standort', 'house-day-768', 'house-dusk-768'].map(
    (name) => 'assets/stock/' + name + '.webp',
  ),
  ...['06', '09', '12'].map((id) => 'assets/product/hw-' + id + '-poster-768.webp'),
  ...[0, 1, 2, 3, 4].map((step) => 'assets/product/step-' + step + '.webp'),
];
for (const entry of runtime) {
  await cp(join(root, entry), join(dist, entry), { recursive: true });
}
console.log('Hochwald static build verified and written to dist/.');
