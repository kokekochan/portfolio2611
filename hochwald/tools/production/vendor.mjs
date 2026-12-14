import { build } from '../../_work/env/node_modules/esbuild/lib/main.js';
import { resolve } from 'node:path';
import { readFile, copyFile, mkdir } from 'node:fs/promises';

const modules = resolve('_work/env/node_modules');
const three = resolve(modules, 'three');
const api = JSON.parse(await readFile(three + '/package.json', 'utf8'));
if (api.version !== '0.187.0') throw Error('Review the renderer before updating three.js.');
const target = 'assets/vendor';
await mkdir(target, {recursive: true});
await build({
  entryPoints: ['tools/production/engine.mjs'],
  outfile: target + '/three.js',
  nodePaths: [modules],
  bundle: true, minify: true, target: 'es2022', format: 'esm',
  sourcemap: 'linked', sourcesContent: true,
  plugins: [{
    name: 'one-engine',
    setup(builder) {
      // Share all data types between add-ons and the WebGPU / WebGL2 renderer.
      builder.onResolve({filter: /^three$/}, () => ({path: three + '/build/three.webgpu.js'}));
    }
  }],
  banner: {js: '/*! three.js r187, MIT. meshoptimizer 1.1, MIT. See ../licenses/ */'},
  logLevel: 'info'
});
for (const suffix of ['js', 'wasm']) {
  const name = 'basis_transcoder.' + suffix;
  await copyFile(three + '/examples/jsm/libs/basis/' + name, target + '/' + name);
}
await copyFile(three + '/LICENSE', 'assets/licenses/three-MIT.txt');
await copyFile(modules + '/meshoptimizer/LICENSE.md', 'assets/licenses/meshoptimizer-MIT.txt');
const map = 'assets/vendor/three.js.map';
const { writeFile } = await import('node:fs/promises');
const file = JSON.parse(await readFile(map, 'utf8'));
file.sources = file.sources.map(path => path.replace('../../_work/env/node_modules/', 'npm/'));
await writeFile(map, JSON.stringify(file));
