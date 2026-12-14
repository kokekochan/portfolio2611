// Local editor and static-release regression tests. No network outside loopback.
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdir,mkdtemp,writeFile,readFile,rm,rename } from 'node:fs/promises';
import { join } from 'node:path';
import { root, project, safeKey } from '../../site/project.mjs';
import { installer } from '../../heatpump/check.mjs';
import { defaults,slugFor } from '../../scripts/heatpump.mjs';
import { serve, digest } from '../../scripts/serve.mjs';

test('Private installer input cannot replace technical evidence or credit',()=>{
  const ref=defaults();
  assert.equal(slugFor('Wärme & Öl GmbH'),'waerme-oel-gmbh');
  assert.equal(slugFor('HOCHWALD'),'studie-hochwald');
  assert.throws(()=>safeKey('../other'));
  assert.throws(()=>safeKey('ab/../../'));
  for(const change of [{name:'<b>Test</b>'},{editions:['A','A','B']},{designer:''},
    {base:'https://example.net/?redirect='},{mark:'../test.svg'},{intro:'\0'},{scenarios:[]}])
    assert.throws(()=>installer({...ref,...change}));
  const example=structuredClone(ref);
  example.scenarios[0].area=501;
  assert.throws(()=>installer(example));
  assert.equal(project().model.parts.length,37);
});

test('Local preview follows a complete new build and refuses unpublished files',async t=>{
  const dir=join(root,'_work/qa');
  await mkdir(dir,{recursive:true});
  const base=await mkdtemp(join(dir,'serve-'));
  t.after(()=>rm(base,{recursive:true,force:true}));
  await mkdir(join(base,'demo'));
  async function publish(data){
    await writeFile(join(base,'demo/index.html'),data);
    await writeFile(join(base,'sum.new'),digest(data)+'  demo/index.html\n');
    await rename(join(base,'sum.new'),join(base,'SHA256SUMS'));
  }
  await publish('Hochwald');
  await writeFile(join(base,'private.txt'),'hidden');
  const {origin,server}=await serve(base,0);
  t.after(()=>server.close());
  const get=(url,options={})=>fetch(origin+url,options);
  const a=await get('/demo/?demo=Q01');
  assert.equal(a.headers.get('content-encoding'),'gzip');
  assert.equal(await a.text(),'Hochwald');
  assert.equal((await get('/demo?demo=P01',{redirect:'manual'})).headers.get('location'),'/demo/?demo=P01');
  assert.equal((await get('/private.txt')).status,404);
  assert.equal((await get('/demo/',{method:'POST'})).status,405);
  const old={'If-None-Match':a.headers.get('etag')};
  assert.equal((await get('/demo/',{headers:old})).status,304);
  await publish('Neue Studie');
  assert.equal(await (await get('/demo/',{headers:old})).text(),'Neue Studie');
  assert.equal(await readFile(join(base,'private.txt'),'utf8'),'hidden');
  await rename(join(base,'SHA256SUMS'),join(base,'sum.previous'));
  const pending=get('/demo/');
  await new Promise(resolve=>setTimeout(resolve,30));
  await publish('Nach dem Wechsel');
  assert.equal(await (await pending).text(),'Nach dem Wechsel');
  await writeFile(join(base,'demo/index.html'),'partial');
  assert.equal((await get('/demo/',{headers:{'accept-encoding':'identity'}})).status,409);
});

test('Shared Hochwald URL starts with the free demo and optional thermal image',async()=>{
  const html=await readFile(join(root,'dist/index.html'),'utf8');
  assert.match(html,/Kostenlose Website-Demo/);
  assert.match(html,/Ohne Anmeldung/);
  assert.match(html,/<a href="#technik" class="action">Demo starten/);
  assert.match(html,/id="technik"/);
  assert.match(html,/id="infrared"[^>]+aria-pressed="false"/);
  assert.match(html,/property="og:image" content="[^"]+website-demo\.jpg"/);
  await readFile(join(root,'dist/assets/images/website-demo.jpg'));
});
