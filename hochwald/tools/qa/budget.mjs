// Compare the packaged bytes (including notices), production manifests and optional measurements.
import assert from 'node:assert/strict';
import { readFile,writeFile } from 'node:fs/promises';
import { gzipSync } from 'node:zlib';
import { resolve } from 'node:path';
import { digest } from '../../scripts/serve.mjs';
import { walk } from '../../scripts/build.mjs';
import { config } from '../../assets/js/config.js';

const limits=config.limits;
const full=process.argv.includes('--measurements');
const folder=resolve('dist');
const report=async file=>JSON.parse(await readFile('docs/qa/'+file+'.json','utf8'));
const manifest=(await readFile('dist/SHA256SUMS','utf8')).trimEnd().split('\n');
const actual=await walk(folder);
assert.equal(manifest.length+1,actual.length);
const bytes=new Map();
for(const line of manifest){
  const key=line.slice(66);
  assert(!bytes.has(key)&&!key.includes('\\')&&actual.includes(resolve(folder,key)),key);
  const buffer=await readFile(resolve(folder,key));
  assert.equal(digest(buffer),line.slice(0,64),key);
  if(/^assets\/plans\/view-(front|side|top)\.webp$/.test(key)){
    // Opaque padding would hide the grid and add a false border around the unit.
    assert.equal(buffer.toString('ascii',12,16),'VP8X');
    assert.equal(buffer[20]&0x14,0x14,'Missing drawing transparency or XMP · '+key);
  }
  const size=/\.(js|wasm|html|json|glb|css|svg|txt|map)$/.test(key)?gzipSync(buffer).length:buffer.length;
  bytes.set(key,{size,raw:buffer.length});
  if(/^assets\/(js|css)\/.*\.(js|css)$/.test(key)){
    assert.match(buffer.toString(),/© 2026 Juno Henseler/);
    const map=JSON.parse(await readFile(resolve(folder,key+'.map'),'utf8'));
    assert.equal(map.sourcesContent[0],await readFile(key,'utf8'));
  }
}
function sum(list,mode='size'){
  return list.reduce((s,key)=>{
    assert(bytes.has(key),key);
    return s+bytes.get(key)[mode];
  },0);
}
const scripts=[...bytes.keys()].filter(k=>k.startsWith('assets/js/')&&k.endsWith('.js'));
const coreGzip=sum(scripts);
assert(coreGzip<=limits.coreGzip,coreGzip);
const tier=(lod)=>{
  const files=['vendor/three.js','vendor/basis_transcoder.js','vendor/basis_transcoder.wasm',
    'models/unit-lod'+lod+'.glb','models/pieces-'+lod+'.json','models/unit.json','models/studio.hdr','js/renderer.js'].map(x=>'assets/'+x);
  const total=sum(files);
  const unit=bytes.get('assets/models/unit-lod'+lod+'.glb');
  assert(total<=(lod?limits.mobile3d:limits.desktop3d),total);
  return {lod,modelBytes:unit.raw,rendererAndModelBytesGzip:total,rendererAndModelWithoutCompression:sum(files,'raw')};
};
const record={coreGzip,modules:scripts.length,files:actual.length,desktop:tier(0),mobile:tier(1)};
console.log(record);
if(full){
  const devices=await report('geometry'),packed=await report('packed'),runtime=await report('graphics');
  for(const name of ['mobile','desktop']){
    const t=record[name],q=packed[t.lod];
    assert.equal(q.bytes,t.modelBytes);
    assert.equal(q.sha256,digest(await readFile('dist/assets/models/'+q.file)));
    const models=devices.filter(r=>r.case.includes('lod'+t.lod));
    assert.equal(models.length,4);
    assert(models.every(r=>r.bytes===t.modelBytes),name);
    t.maxTexture=Math.max(...Object.values(q.textures).flatMap(v=>[v.w,v.h]));
    t.triangles=Math.max(...models.map(r=>r.triangles));
    t.peakDraws=Math.max(...runtime.runs.flatMap(r=>r.states.filter(s=>+s.lod===t.lod).map(s=>+s.draws)));
    assert(t.maxTexture<=limits[name+'Textures']&&t.triangles<=limits[name+'Tris']&&t.peakDraws>0&&t.peakDraws<=limits[name+'Draws']);
  }
  const lab=await report('lighthouse/summary'),trace=await report('scroll/summary');
  const misses=[];
  const controls=await report('controls');
  assert.equal(controls.results.length,3);
  for(const sample of controls.results){
    assert(sample.visits===432&&sample.labels===1080&&sample.observedMs.length>0);
    if(sample.maximumObservedMs>limits.inpMs)misses.push(sample.edition+' supply input '+sample.maximumObservedMs);
  }
  assert.equal(lab.representative.length,6);
  assert.equal(trace.traces.length,7);
  assert.equal(trace.cpuThrottle,4);
  const desktop=await report('scroll-desktop/summary');
  assert.equal(desktop.cpuThrottle,1);
  assert.equal(desktop.traces.length,3);
  for(const r of lab.representative){
    const tag=r.site+' '+r.device;
    const target=[limits.performance[r.device],limits.accessibility,limits.practices,limits.seo];
    r.scores.forEach((v,i)=>{if(v<target[i])misses.push(tag+' '+lab.scoreOrder[i]+' '+v)});
    if(r.device==='mobile'){
      if(r.lcpMs>limits.lcpMs)misses.push(tag+' LCP '+r.lcpMs);
      if(r.totalBytes>limits.critical)misses.push(tag+' transfer '+r.totalBytes);
    }
    if(r.cls>limits.cls)misses.push(tag+' CLS '+r.cls);
  }
  for (const set of [desktop,trace])for(const data of set.traces){
    const r={...data,route:data.route+' '+set.cpuThrottle+'x'};
    if(r.maxInteractionMs>limits.inpMs)misses.push(r.route+' local Event Timing '+r.maxInteractionMs);
    if(r.scrollTasksOver50Ms.length)misses.push(r.route+' scroll tasks >50 ms · '+r.scrollTasksOver50Ms.join(', '));
    if(r.noInputShiftSum>limits.cls)misses.push(r.route+' total shift '+r.noInputShiftSum);
    if(r.rafPerSecond<59.5)misses.push(r.route+' rAF/s '+r.rafPerSecond);
    if(r.renderedFramesPerSecond<59.5)misses.push(r.route+' rendered fps '+r.renderedFramesPerSecond);
  }
  await writeFile('docs/qa/budget.json',JSON.stringify({...record,limits,misses,
    note:'Includes generated notices and source map links in project scripts. Model delivery includes three.js, Basis JS and WASM, studio HDR, the renderer and both JSON files for the tier. Gzip as served on loopback. Draw peaks are measured in the sampled UI states. Field INP and hardware GPU frame rates remain unverified.'},null,2)+'\n');
  if(misses.length)console.warn('Document these measured exceptions in the handoff',misses);
}
