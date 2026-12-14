// Static site generator. CI runs plain Node 20 without package installation.
import { cp, mkdir, readFile, readdir, rename, rm, stat, writeFile } from 'node:fs/promises';
import { basename, dirname, extname, join, relative, resolve, sep } from 'node:path';
import { createHash } from 'node:crypto';
import { gzipSync } from 'node:zlib';
import { spawnSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import { project, root, safeKey } from '../site/project.mjs';
import { home } from '../site/pages/home.mjs';
import { sources, making, notice } from '../site/pages/notes.mjs';
import { demo } from '../site/pages/demo.mjs';
import { config } from '../assets/js/config.js';
import { calculate } from '../assets/js/calculator.js';

const forbidden=[
  [/#4ade80|#34d399|#22c55e|#10b981/i,'legacy mint-green hex'],
  [/emerald-|green-/i,'legacy green utility class'],
  [/VIDEO PAUSIEREN/i,'legacy floating video control'],
  [/Beispielwert/i,'unfinished example-value label'],
  [/wireframe\s*:\s*true/i,'triangle wireframe material'],
  [/#4fe08f/i,'legacy Hochwald green signal'],
  [/panasonic|aquarea|hw[-_ ]?(?:06|09|12|serie)|plus jakarta|jetbrains mono/i,'retired product or identity'],
  [/meistverkauft|bestseller|marktführer/i,'unsupported rank'],
  [/unsplash\.com|fonts\.googleapis\.com|googletagmanager|google-analytics|cdn\.jsdelivr\.net/i,'external runtime service']
];
const rights='© 2026 Juno Henseler · All rights reserved for protected contributions. See RIGHTS.txt.';
const text=p=>readFile(p,'utf8');
export async function walk(dir) {
  const out=[];
  for(const entry of await readdir(dir,{withFileTypes:true})) {
    const file=join(dir,entry.name);
    if(entry.isDirectory())out.push(...await walk(file));
    else if(entry.isFile())out.push(file);
    else throw Error('Only real files in a release · '+file);
  }
  return out.sort();
}
async function save(dest,file,body) {
  const path=join(dest,file);
  await mkdir(dirname(path),{recursive:true});
  await writeFile(path,body);
}

function check(code,name) {
  for(const [pattern,label] of forbidden) if(pattern.test(code))throw Error(name+' · '+label);
  if(name.endsWith('.css')) for(const line of code.split('\n')) {
    if(/box-shadow\s*:/i.test(line)&&!/box-shadow\s*:\s*(none|0\s+0\s+)/i.test(line)) throw Error('Non-glow box-shadow · '+name);
  }
}

async function source(dest,file) {
  const body=await text(join(root,file));
  const name=basename(file);
  check(body,file);
  const marker='sourceMappingURL='+name+'.map';
  const js=name.endsWith('.js');
  if(js) {
    const result=spawnSync(process.execPath,['--check',join(root,file)],{encoding:'utf8'});
    if(result.status!==0) throw Error(result.stderr);
  }
  const lines=body.split('\n').length;
  const map={ version:3, file:name, sources:['author/'+name],sourcesContent:[body],names:[],
    mappings:';AAAA'+';AACA'.repeat(lines-1) };
  const output='/* '+rights+' */\n'+body+(js?'\n//# '+marker:'\n/*# '+marker+' */')+'\n';
  await save(dest,file,output);
  await save(dest,file+'.map',JSON.stringify(map));
  return js?gzipSync(output).length:0;
}

async function verify(dest,client) {
  const files=await walk(dest);
  const names=new Set(files.map(x=>relative(dest,x)));
  const fail=[];
  function local(from,ref) {
    if(/^(?:https?:|data:|mailto:|#)/.test(ref))return;
    const target=relative(dest,resolve(dirname(from),ref.split(/[?#]/)[0]));
    if(!names.has(target))fail.push(relative(dest,from)+' missing '+ref);
  }
  for(const name of files) {
    if(['.webp','.jpg','.glb','.png','.svg'].includes(extname(name))) {
      const notice=name.endsWith(sep+'calibration.jpg')?'Copyright 2026 Juno Henseler':'© 2026 Juno Henseler';
      if(!(await readFile(name)).includes(notice))fail.push('Attribution missing · '+relative(dest,name));
    }
    if(!['.html','.css','.js'].includes(extname(name)) || name.includes(sep+'vendor'+sep))continue;
    const body=await text(name);
    if(name.endsWith('.html')) {
      const ids=[...body.matchAll(/\sid="([^"]+)"/g)].map(m=>m[1]);
      if(new Set(ids).size!==ids.length)fail.push('Duplicate IDs · '+name);
      if((body.match(/<h1\b/g)||[]).length!==1)fail.push('Expected one h1 · '+name);
      if(!body.includes(client.designer)||!body.includes('© 2026'))fail.push('Missing credit · '+name);
      for(const [,key,ref] of body.matchAll(/\s(src|href|srcset|poster|data-film)="([^"]+)"/g)) {
        local(name,ref);
        if(/^https?:/.test(ref)&&key!=='href')fail.push('Off-site asset · '+ref);
        if(ref.startsWith('#')&&!ids.includes(ref.slice(1)))fail.push('Missing anchor · '+ref);
      }
    } else if(name.endsWith('.css')) {
      for(const [,ref] of body.matchAll(/url\(['"]?([^'")]+)['"]?\)/g))local(name,ref);
    } else {
      for(const [,ref] of body.matchAll(/(?:from |import(?:\(| ))['"]([^'"]+)['"]/g))local(name,ref);
    }
  }
  const r=calculate({area:160,fuel:'gas',insulation:'partial'});
  if(r.heatDemand!==12800||r.hpEnergy!==12800/3||r.hpSeries.length!==21)fail.push('Calculator smoke test failed');
  if(fail.length)throw Error(fail.join('\n'));
  return files.length;
}
export async function build(key='hochwald',privateCopy=false) {
  const ctx=project(key);
  const target=key==='hochwald'&&!privateCopy?join(root,'dist'):join(root,'_work','projects',safeKey(key),'dist');
  const dest=target+'-build-'+process.pid;
  const copy=async(from,to=from)=>{
    await mkdir(dirname(join(dest,to)),{recursive:true});
    await cp(join(root,from),join(dest,to),{recursive:true});
  };
  await mkdir(dest,{recursive:true});
  let js=0;
  try {
    for(const dir of ['js','css'])for(const path of await walk(join(root,'assets',dir))) {
      if(!['.js','.css'].includes(extname(path)))throw Error('Unexpected non-source · '+path);
      js+=await source(dest,relative(root,path));
    }
    if(js>config.limits.coreGzip)throw Error('Core exceeds gzip budget · '+js+' bytes');
    for(const dir of ['fonts','licenses','vendor'])await copy('assets/'+dir);
    for(const dir of ['plans','units','images','inspection'])await copy(ctx.p.art+'/'+dir,'assets/'+dir);
    for(const name of ['studio.hdr','pieces-0.json','pieces-1.json','unit-lod0.glb','unit-lod1.glb'])await copy(ctx.p.model+'/'+name,'assets/models/'+name);
    await copy(ctx.p.fluid,'assets/data/r290.json');
    await save(dest,'assets/models/unit.json',JSON.stringify(ctx.model));
    const mark='assets/brand/'+ctx.client.mark;
    await save(dest,mark,(await text(join(root,mark))).replace('</svg>','  <metadata>'+rights+'</metadata>\n</svg>'));
    if(key==='hochwald')await copy('RIGHTS.txt');
    else{
      for(const edition of ['a','b','c'])for(const kind of ['card-', 'demo-']) {
        const card=kind+edition+(kind==='card-'?'.jpg':'.webp');
        await copy(ctx.folder+'cards/'+card,'assets/images/'+card);
      }
      const notice=await text(join(root,'RIGHTS.txt'));
      await save(dest,'RIGHTS.txt',notice.replace(/^HOCHWALD/,()=>ctx.client.name.toUpperCase()));
    }
    const proof=dirname(ctx.p.geometry);
    for(const face of ['front','right','rear','top','bottom'])await copy(proof+'/overlay-'+face+'.png','assets/proof/'+face+'.png');
    await copy(proof+'/calibration.jpg','assets/proof/calibration.jpg');
    for(const shot of ctx.model.poses)for(const dir of ['plans','units']) {
      const file=join(dest,'assets',dir,shot.id+'.webp');
      if(!(await stat(file)).isFile())throw Error('Missing fallback · '+file);
    }
    const emit=async(path,body)=>{
      check(body,path);
      await save(dest,path,body+'\n');
    };
    for(const keyName of ctx.client.editions) {
      const folder=config.editions[keyName].path;
      const c={...ctx,keyName,path:folder?'../':''};
      for(const [name,fn] of Object.entries({'index.html':home,'making-of.html':making,'hinweis.html':notice,'quellen.html':sources})) {
        await emit(folder+name,fn(c));
      }
    }
    await emit('demo/index.html',demo(ctx));
    const count=1+await verify(dest,ctx.client);
    const hashes=[];
    for(const file of await walk(dest)){
      const digest=createHash('sha256').update(await readFile(file)).digest('hex');
      hashes.push(digest+'  '+relative(dest,file).split(sep).join('/'));
    }
    await save(dest,'SHA256SUMS',hashes.join('\n')+'\n');
    // Only the generated output is replaceable. Keep the last working build on a verification error.
    await rm(target,{recursive:true,force:true});
    await rename(dest,target);
    console.log(`${ctx.client.name} · 3 editions · 13 pages · ${count} files · scripts ${js} B gzip · ${relative(root,target)}/`);
    return target;
  } finally {
    await rm(dest,{recursive:true,force:true});
  }
}
if(process.argv[1] && import.meta.url===pathToFileURL(resolve(process.argv[1])).href)await build();
