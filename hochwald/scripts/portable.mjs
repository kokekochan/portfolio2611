// Portable review copies use ordinary local images, inlined data and classic scripts.
// No ES module, fetch, server, GPU, source map or model file is needed to open one.
import { readFile,mkdir,writeFile,copyFile,access } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { join,resolve,dirname,relative,sep } from 'node:path';
import { pathToFileURL } from 'node:url';
import { root,safeKey } from '../site/project.mjs';
import { build,walk } from './build.mjs';
import { digest } from './serve.mjs';
const utf=path=>readFile(path,'utf8');
const read=path=>utf(join(root,path));
// An extracted owner kit has four prebuilt files. No private projects belong in it.
const kit=join(root,'kit-offline');
const cache=existsSync(join(kit,'key'))?kit:join(root,'_work/portable');
const entries=['visit','demo','navigation'];
const esbuild=join(root,'_work/env/node_modules/esbuild/lib/main.js');
const notice='/*! © 2026 Juno Henseler · Nur zur Ansicht. Siehe RIGHTS.txt. */\n';
const rig=`import {read} from './shared.js';
export function rig(){
  let model;
  const empty=()=>{};
  return {active:false,failed:true,loading:false,data:()=>model??=read('models/unit.json'),
    auto:empty,enable:empty,show:()=>false,release:empty,onChange:empty};
}`;
async function key(){
  const data=await Promise.all([utf(new URL(import.meta.url)),...(await walk(join(root,'assets/js'))).map(utf)]);
  return digest(data.join('\0'));
}
export async function available() {
  try {
    await access(esbuild);
    return true;
  }catch{
    try{return await utf(join(cache,'key'))===await key()}catch{return false}
  }
}
async function prepare(){
  const stamp=await key();
  const cached=async()=>Promise.all(entries.map(id=>utf(join(cache,id+'.js'))));
  try{if(await utf(join(cache,'key'))===stamp)return await cached()}catch{/* first run */}
  if(!await available())throw Error('Für neue Skripte zuerst esbuild installieren. Siehe heatpump/README.md.');
  const {build:bundle}=await import(pathToFileURL(esbuild));
  const result=await bundle({
    absWorkingDir:root,entryPoints:entries.map(id=>'assets/js/'+id+'.js'),
    outdir:cache,format:'iife',target:'es2022',write:false,bundle:true,minify:true,
    banner:{js:notice},plugins:[{name:'portable',setup(b){
      b.onLoad({filter:/[/\\]rig\.js$/},()=>({contents:rig,loader:'js'}));
      b.onLoad({filter:/[/\\]shared\.js$/},async()=>{
        const source=await read('assets/js/shared.js');
        const text=source.replace('file => assets()+file','file => globalThis.pitch?.[file]??(assets()+file)')
          .replace(/export const read = async file => \{[^]+?\n\};/,'export const read = async file => globalThis.pitch[file];');
        if(text.includes('fetch('))throw Error('Check offline table access.');
        return {contents:text,loader:'js'};
      });
      b.onLoad({filter:/[/\\]navigation\.js$/},async()=>({
        contents:(await read('assets/js/navigation.js')).replace(".get('demo');",".get('demo')||'P01';"),loader:'js'
      }));
    }}]
  });
  await mkdir(cache,{recursive:true});
  for(const file of result.outputFiles){
    if(file.text.includes('fetch(')||file.text.includes('WebGPURenderer'))throw Error('Network renderer in portable build.');
    await writeFile(file.path,file.contents);
  }
  await writeFile(join(cache,'key'),stamp);
  return cached();
}

export async function portable(id='hochwald',dist){
  safeKey(id);
  const production=dist||await build(id);
  const bundles=await prepare();
  const base=dirname(production);
  const parent=id==='hochwald'?join(root,'_work/handoff'):base;
  await mkdir(parent,{recursive:true});
  // Reserve a new output folder. Do not remove personal files on a repeat run.
  let folder;
  for(let n=1;n<1000;n++){
    const name=join(parent,(id==='hochwald'?'Hochwald':id)+'-Offline'+(n===1?'':'-'+n));
    try{await mkdir(name);folder=name;break}catch(e){if(e.code!=='EEXIST')throw e}
  }
  if(!folder)throw Error('Kein freier Ordnername.');
  async function save(file,content) {
    const target=join(folder,file);
    await mkdir(dirname(target),{recursive:true});
    await writeFile(target,content,{flag:'wx'});
  }
  const embedded={};
  for(const file of ['data/r290.json','models/unit.json'])embedded[file]=JSON.parse(await utf(join(production,'assets',file)));
  for(const id of ['coil','pack']){
    const file='images/zones-'+id+'.webp';
    embedded[file]='data:image/webp;base64,'+(await readFile(join(production,'assets',file))).toString('base64');
  }
  for(const [i,name] of entries.entries()){
    const data=name==='visit'?'globalThis.pitch='+JSON.stringify(embedded)+';\n':'';
    await save('assets/js/'+name+'.js',notice+data+bundles[i].replace(notice,''));
  }
  for(const file of await walk(production)){
    const rel=relative(production,file).split(sep).join('/');
    if(rel.endsWith('.html')){
      let doc=(await utf(file)).replace('<script type="module"','<script defer')
        .replace(/<link rel="preload"[^>]+as="font"[^>]*>/g,'')
        .replace(/<link rel="canonical"[^>]+>/g,'<meta name="robots" content="noindex,nofollow,noarchive">')
        .replace(/<button[^>]*(?:id="renderer"|class="load-gpu")[^>]*>[^<]+<\/button>/g,'')
        .replace('Nur zur Ansicht</span><a href=','Nur zur Ansicht · Offline mit Einzelansichten</span><a href=');
      if(doc.includes('type="module"')||doc.includes('3D aktivieren'))throw Error('Incomplete portable page · '+rel);
      await save(rel,doc);
      if(rel==='demo/index.html')await save('START.html',doc.replaceAll('"../','"./'));
    }else if(rel.endsWith('.css')){
      let style=(await utf(file)).replace(/\/\*# sourceMappingURL=.+?\*\//g,'');
      for(const [,name] of style.matchAll(/url\(\.\.\/fonts\/([^()]+\.woff2)\)/g)){
        const encoded=(await readFile(join(production,'assets/fonts',name))).toString('base64');
        style=style.replace('url(../fonts/'+name+')','url(data:font/woff2;base64,'+encoded+')');
      }
      await save(rel,style);
    }else if(rel==='RIGHTS.txt'||(/^assets\/(brand|licenses|images|inspection|plans|proof|units)\//.test(rel)&&!rel.includes('/zones-'))){
      await mkdir(dirname(join(folder,rel)),{recursive:true});
      await copyFile(file,join(folder,rel));
    }
  }
  const hashes=[];
  for(const file of await walk(folder))hashes.push(digest(await readFile(file))+'  '+relative(folder,file).split(sep).join('/'));
  await save('SHA256SUMS',hashes.join('\n')+'\n');
  console.log(join(folder,'START.html'));
  return folder;
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
  await portable(process.argv[2]||'hochwald');
}
