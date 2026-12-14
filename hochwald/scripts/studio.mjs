// Private authoring process, outside the static build. Bind only to this computer.
import { readFile,readdir,access } from 'node:fs/promises';
import { join,relative } from 'node:path';
import { localServer,files,listen,error } from './serve.mjs';
import { build } from './build.mjs';
import { available,portable } from './portable.mjs';
import { root } from '../site/project.mjs';
import { defaults,createInstaller,slugFor,library } from './heatpump.mjs';

const send=(res,body)=>{
  res.writeHead(200,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});
  res.end(JSON.stringify(body));
};
const approved=defaults();
const works=new Map();
const offline=await available();
const assets=new Map([
  ['/blatt/','heatpump/studio/print.html'],['/print.css','heatpump/studio/print.css'],['/print.js','heatpump/studio/print.js'],
  ['/','heatpump/studio/index.html'],['/style.css','heatpump/studio/style.css'],['/create.js','heatpump/studio/create.js'],
  ['/base.css','assets/css/base.css'],['/unit.webp','assets/units/spread.webp'],['/mark.svg','assets/brand/flow.svg']
]);
for(const filename of ['onest','bricolage','source-code','source-serif-italic'])assets.set('/fonts/'+filename+'.woff2','assets/fonts/'+filename+'.woff2');
for(const k of ['a','b','c']){
  assets.set('/'+k+'.webp','heatpump/profiles/vwl75/cards/demo-'+k+'.webp');
  assets.set('/hw-'+k+'.webp','assets/images/demo-'+k+'.webp');
}
const mime={html:'text/html; charset=utf-8',js:'text/javascript; charset=utf-8',css:'text/css; charset=utf-8',webp:'image/webp',woff2:'font/woff2',svg:'image/svg+xml'};
let building=false;
async function catalogue() {
  const available=[];
  const entries=await readdir(library,{withFileTypes:true}).catch(()=>[]);
  for(const entry of entries){
    if(!entry.isDirectory()||!/^[a-z][a-z0-9-]{1,39}$/.test(entry.name))continue;
    try{
      const meta=JSON.parse(await readFile(join(library,entry.name,'project.json'),'utf8'));
      await access(join(library,entry.name,'dist/SHA256SUMS'));
      const {name,trade,intro,editions,scenarios}=meta;
      available.push({id:entry.name,name,trade,intro,editions,scenarios});
    }catch{ /* A new project may still be rendering. */ }
  }
  return available.sort((a,b)=>a.id.localeCompare(b.id));
}
async function create(req,res) {
  if(req.method!=='POST'||req.headers.origin!=='http://'+req.headers.host||
    req.headers['content-type']!=='application/json')return error(res,403);
  if(building)return error(res,409,'Es läuft bereits ein Build.');
  let count=0;
  const bytes=[];
  for await(const part of req){
    if((count+=part.length)>12000)return error(res,413);
    bytes.push(part);
  }
  if(building)return error(res,409,'Es läuft bereits ein Build.');
  building=true;
  try{
    const fields=JSON.parse(Buffer.concat(bytes).toString('utf8'));
    const stem=slugFor(fields.name);
    let id;
    for(let i=1;i<=999;i++){
      const slug=i===1?stem:stem+'-'+i;
      try{await createInstaller(slug,fields);id=slug;break}
      catch(e){if(e.code!=='EEXIST')throw e}
    }
    if(!id)throw Error('Bitte wählen Sie einen kürzeren anderen Namen.');
    const dest=await build(id);
    works.set(id,await files(dest));
    const response={id};
    if(offline&&fields.offline===true){
      try{response.file=relative(root,join(await portable(id,dest),'START.html'))}
      catch(e){response.warning='Interaktive Seiten erstellt. Die Offline-Kopie fehlt. '+e.message}
    }
    send(res,response);
  }catch(e){error(res,400,e.message)}
  finally{building=false}
}
const server=localServer(async(req,res,path)=>{
  if(path==='/create')return create(req,res);
  if(req.method!=='GET')return error(res,405);
  if(path==='/projects'){
    const {name,trade,editions}=approved;
    return send(res,{projects:await catalogue(),houses:approved.scenarios,original:{name,trade,editions},offline});
  }
  const match=path.match(/^\/show\/([a-z][a-z0-9-]{1,39})(\/.*)$/);
  if(match){
    const [,id,file]=match;
    if(!works.has(id)){
      if(!(await catalogue()).some(x=>x.id===id))return error(res,404);
      works.set(id,await files(join(library,id,'dist')));
    }
    return works.get(id)(req,res,file);
  }
  if(!assets.has(path))return error(res,404);
  const asset=assets.get(path),data=await readFile(join(root,asset));
  res.writeHead(200,{
    'Content-Type':mime[asset.split('.').at(-1)],'Cache-Control':'no-store',
    'Content-Security-Policy':"default-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'; object-src 'none'"
  });
  res.end(data);
});
await listen(server,Number(process.argv[2]??4174),'/');
