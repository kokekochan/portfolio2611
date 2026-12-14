// Loopback only. The static server serves exactly the release manifest, never the project.
import { createServer } from 'node:http';
import { readFile,realpath,stat } from 'node:fs/promises';
import { resolve,dirname,extname,sep } from 'node:path';
import { fileURLToPath,pathToFileURL } from 'node:url';
import { gzip } from 'node:zlib';
import { promisify } from 'node:util';
import { createHash } from 'node:crypto';
import { setTimeout as wait } from 'node:timers/promises';

const here=dirname(fileURLToPath(import.meta.url));
const zip=promisify(gzip);
const types={
  '.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8',
  '.txt':'text/plain; charset=utf-8','.json':'application/json','.map':'application/json',
  '.woff2':'font/woff2','.webp':'image/webp','.jpg':'image/jpeg','.png':'image/png','.svg':'image/svg+xml',
  '.wasm':'application/wasm','.glb':'model/gltf-binary','.hdr':'application/octet-stream'
};
export const digest=data=>createHash('sha256').update(data).digest('hex');
const canZip=new Set(['.html','.css','.js','.json','.map','.wasm','.txt','.glb','.svg']);
export function error(res,code,why=''){
  res.writeHead(code,{'Content-Type':'text/plain; charset=utf-8','Cache-Control':'no-store'});
  return res.end(why);
}
export function localServer(handler) {
  return createServer(async(req,res)=>{
    const port=req.socket.localPort;
    const host=req.headers.host;
    if(!['127.0.0.1:'+port,'localhost:'+port].includes(host))return error(res,403);
    res.setHeader('X-Content-Type-Options','nosniff');
    res.setHeader('Referrer-Policy','no-referrer');
    res.setHeader('Cross-Origin-Resource-Policy','same-origin');
    res.setHeader('X-Frame-Options','SAMEORIGIN');
    try{
      const path=decodeURIComponent(req.url.split('?')[0]);
      if(!path.startsWith('/')||path.includes('\\')||path.includes('\0')||path.split('/').includes('..'))return error(res,404);
      await handler(req,res,path);
    }catch(err){
      if(!res.headersSent)error(res,err instanceof URIError?400:500);
      else res.end();
    }
  });
}
const replacing=Symbol('replacing generated files');
export async function files(folder) {
  const base=await realpath(folder),file=resolve(base,'SHA256SUMS');
  let release,version;
  async function current(){
    const info=await stat(file,{bigint:true});
    const key=[info.dev,info.ino,info.mtimeNs,info.size].join('-');
    if(version!==key){
      // Rebuilding replaces the manifest. Discard its old ETags and gzip cache together.
      release=snapshot(base,file);
      version=key;
    }
    return release;
  }
  await current();
  return async(req,res,path)=>{
    // A rebuild can replace the release between reading its manifest and opening
    // the requested file. Never return unchecked bytes, even during that window.
    for(const delay of [0,20,45,95,160]){
      if(delay)await wait(delay);
      if(res.destroyed)return;
      try{
        const result=await (await current())(req,res,path);
        if(result!==replacing)return result;
      }catch(err){
        if(err.code!=='ENOENT'||res.headersSent)throw err;
        version=undefined;
      }
    }
    return error(res,409,'Release changed. Restart the preview.');
  };
}
async function snapshot(base,file) {
  const manifest=await readFile(file,'utf8');
  const hashes=new Map(manifest.trim().split('\n').map(line=>[line.slice(66),line.slice(0,64)]));
  hashes.set('SHA256SUMS',digest(manifest));
  const compressed=new Map();
  return async(req,res,path)=>{
    if(!['HEAD','GET'].includes(req.method))return error(res,405);
    const key=path.slice(1)+(path.endsWith('/')?'index.html':'');
    if(!hashes.has(key)){
      if(hashes.has(key+'/index.html')&&!path.startsWith('//')){
        const search=req.url.includes('?')?req.url.slice(req.url.indexOf('?')):'';
        res.writeHead(308,{Location:encodeURI(path)+'/'+search});return res.end();
      }
      return error(res,404);
    }
    const filename=await realpath(resolve(base,key));
    if(!filename.startsWith(base+sep))return error(res,403);
    const ext=extname(filename),hash=hashes.get(key);
    const gz=canZip.has(ext)&&/(?:^|,)\s*gzip(?:\s*,|\s*$)/.test(req.headers['accept-encoding']||'');
    const headers={'Content-Type':types[ext]||'text/plain; charset=utf-8','Vary':'Accept-Encoding',
      'Cache-Control':'private, no-cache',ETag:'"'+hash+(gz?'.gz':'')+'"'};
    if(req.headers['if-none-match']===headers.ETag){res.writeHead(304,headers);return res.end()}
    let data;
    if(gz&&compressed.has(key))data=await compressed.get(key);
    else{
      data=await readFile(filename);
      if(digest(data)!==hash)return replacing;
      if(gz){
        const compact=zip(data);
        compressed.set(key,compact);
        data=await compact;
      }
    }
    if(gz)headers['Content-Encoding']='gzip';
    headers['Content-Length']=data.length;
    res.writeHead(200,headers);
    res.end(req.method==='HEAD'?undefined:data);
  };
}
export function listen(server,port=4173,start='/demo/') {
  if(!Number.isInteger(port)||port<0||port>65535)throw Error('Use a numeric port from 0 to 65535.');
  return new Promise((ok,fail)=>{
    server.once('error',fail);
    server.listen(port,'127.0.0.1',()=>{
      const origin='http://127.0.0.1:'+server.address().port;
      console.log(origin+start);
      ok({origin,server});
    });
  });
}
export async function serve(dir,port) {
  return listen(localServer(await files(dir)),port);
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
  await serve(resolve(here,'../dist'),Number(process.argv[2]||4173));
}
