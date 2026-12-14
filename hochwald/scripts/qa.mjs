// Public, repeatable browser and asset checks. See tools/qa/README.md for prerequisites.
import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { copyFile,mkdir,readdir } from 'node:fs/promises';
import { join,delimiter } from 'node:path';
import { root } from '../site/project.mjs';
import { build } from './build.mjs';
import { serve } from './serve.mjs';
import { portable } from './portable.mjs';

const groups=['quick','proof','performance','gallery','keys','fallbacks','engines','offline','graphics','motion','report'];
const pick=process.argv.slice(2);
for(const key of pick)if(!groups.includes(key))throw Error('Choose from '+groups.join(', '));
const enabled=key=>!pick.length||pick.includes(key);
const env={...process.env,PYTHONPATH:[join(root,'_work/env/physics'),process.env.PYTHONPATH].filter(Boolean).join(delimiter)};
process.chdir(root);
const run=(bin,...args)=>new Promise((resolve,reject)=>{
  console.log('\n›',bin,...args);
  const task=spawn(bin,args,{cwd:root,stdio:'inherit',env});
  task.on('error',reject);
  task.on('close',(code,signal)=>code===0?resolve():reject(Error(args.join(' ')+' failed · '+(signal||code))));
});
const node=(...args)=>run(process.execPath,...args);
const py=(file,...args)=>run(env.PYTHON||'python3','-u','tools/'+file+'.py',...args);
const test=(file,...args)=>py('qa/'+file,...args);
const engines=(env.QA_ENGINES||'webkit,firefox').split(',');
const manual=join(root,'_quellen/vaillant');
const reference=existsSync('_work/render/ortho-front.png')&&existsSync(manual)&&
  (await readdir(manual)).some(f=>f.endsWith('1522029.pdf'));
await mkdir('docs/qa',{recursive:true});
await mkdir('_work/qa',{recursive:true});
if(enabled('proof')){
  await py('physics/test_r290');
  await test('packed');
  if(reference)await test('registration');
  else console.log('Private registration skipped. Checking public dimensional evidence during build.');
  await test('model');
  if(existsSync('_work/render/calibrate.png')&&existsSync('_quellen/studio_small_09_1k.hdr'))await test('calibration');
  else console.log('Fresh Cycles comparison skipped. The published material comparison is available in docs/reference.');
}
const out=await build();
if(enabled('quick')){
  await node('--test','tools/qa/workshop.mjs');
  await node('tools/qa/numbers.mjs');
  await node('tools/qa/budget.mjs');
}
if(pick.length===1&&pick[0]==='quick')process.exit(0);
if(enabled('proof')){
  await test('facts');
  await test('cycle');
  await node('tools/qa/travel.mjs');
}
const {server,origin}=await serve(out,0);
env.DEMO_URL=origin+'/';
try{
  if(enabled('performance')){
    await test('scroll','--desktop');
    await test('scroll');
    await test('dials');
    await test('lighthouse');
  }
  if(enabled('gallery')){
    await test('gallery','ABC','375,768,1280,1440,320');
    await test('sheets');
  }
  if(enabled('keys')){
    await test('keyboard');
    await test('access');
    await py('directions/contrast');
    await test('legibility');
    await test('diagrams');
  }
  if(enabled('fallbacks'))await test('resilience');
  if(enabled('engines'))await test('engines',...engines);
  if(enabled('offline')){
    const folder=await portable('hochwald',out);
    await test('studio');
    for(const browser of ['chromium',...engines])await test('portable',browser,folder);
  }
  if(enabled('graphics'))await test('realtime');
  if(enabled('motion')){
    await test('capture','A','assembly');
    await test('capture','A','diagram');
    await test('motion');
  }
  if(enabled('report')){
    await node('tools/qa/budget.mjs','--measurements');
    await copyFile(join(out,'SHA256SUMS'),'docs/qa/release.sha256');
  }
}finally{
  server.close();
}
console.log('Complete the visual, reading order, motion, rights and independent review checklist in tools/qa/README.md.');
