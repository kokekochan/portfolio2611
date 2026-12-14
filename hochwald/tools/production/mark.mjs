// Write attribution in standard metadata, without touching any image pixels,
// material data or vertices. Operate only on Hochwald's own generated assets.
import { readFile,writeFile,readdir } from 'node:fs/promises';
import { join } from 'node:path';

const notice='© 2026 Juno Henseler (Karaya). All rights reserved for protected contributions. See RIGHTS.txt.';
const xml=Buffer.from(`<x:xmpmeta xmlns:x="adobe:ns:meta/"><rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#"><rdf:Description rdf:about="" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:xmpRights="http://ns.adobe.com/xap/1.0/rights/" xmpRights:Marked="True"><dc:creator><rdf:Seq><rdf:li>Juno Henseler</rdf:li></rdf:Seq></dc:creator><dc:rights><rdf:Alt><rdf:li xml:lang="x-default">${notice}</rdf:li></rdf:Alt></dc:rights></rdf:Description></rdf:RDF></x:xmpmeta>`);
function check(ok){if(!ok)throw Error('Unexpected metadata or container')}
function glb(data){
  check(data.subarray(0,4).toString()==='glTF'&&data.readUInt32LE(4)===2&&data.readUInt32LE(8)===data.length&&data.subarray(16,20).toString()==='JSON');
  const end=20+data.readUInt32LE(12);
  const scene=JSON.parse(data.subarray(20,end));
  if(scene.asset.copyright===notice)return data;
  check(!scene.asset.copyright);
  scene.asset.copyright=notice;
  const json=Buffer.from(JSON.stringify(scene));
  const pad=Buffer.alloc((4-json.length%4)%4,32);
  const head=Buffer.from(data.subarray(0,20));
  const tail=data.subarray(end);
  head.writeUInt32LE(20+json.length+pad.length+tail.length,8);
  head.writeUInt32LE(json.length+pad.length,12);
  return Buffer.concat([head,json,pad,tail]);
}
function webp(data){
  check(data.subarray(0,4).toString()==='RIFF'&&data.readUInt32LE(4)===data.length-8&&data.subarray(8,12).toString()==='WEBP');
  if(data.includes(xml))return data;
  let payload=data.subarray(12);
  const kind=payload.subarray(0,4).toString();
  if(kind==='VP8X'){
    check(payload.readUInt32LE(4)===10&&!(payload[8]&4));
    payload=Buffer.from(payload);
    payload[8]|=4;
  }else{
    const ext=Buffer.alloc(18);
    ext.write('VP8X');ext.writeUInt32LE(10,4);
    let w,h;
    ext[8]=4;
    if(kind==='VP8 '){
      w=payload.readUInt16LE(14)&0x3fff;
      h=payload.readUInt16LE(16)&0x3fff;
    }else{
      check(kind==='VP8L'&&payload[8]===0x2f);
      const n=payload.readUInt32LE(9);
      w=(n&0x3fff)+1;h=(n>>>14&0x3fff)+1;
      if(n&0x10000000)ext[8]|=16;
    }
    ext.writeUIntLE(w-1,12,3);ext.writeUIntLE(h-1,15,3);
    payload=Buffer.concat([ext,payload]);
  }
  const header=Buffer.alloc(8);
  header.write('XMP ');header.writeUInt32LE(xml.length,4);
  const out=Buffer.concat([data.subarray(0,12),payload,header,xml,Buffer.alloc(xml.length%2)]);
  out.writeUInt32LE(out.length-8,4);
  return out;
}
function jpeg(data){
  check(data.readUInt16BE()===0xffd8);
  if(data.includes(xml))return data;
  const xmp=Buffer.concat([Buffer.from('http://ns.adobe.com/xap/1.0/\0'),xml]);
  check(!data.includes('http://ns.adobe.com/xap/1.0/'));
  const app=Buffer.alloc(4);
  app.writeUInt16BE(0xffe1,0);app.writeUInt16BE(2+xmp.length,2);
  const start=data.readUInt16BE(2)===0xffe0?4+data.readUInt16BE(4):2;
  return Buffer.concat([data.subarray(0,start),app,xmp,data.subarray(start)]);
}

let n=0,changed=0;
for(const group of ['models','images','units','plans','inspection','cards']){
  if(process.argv[2]&&process.argv[2]!==group)continue;
  const dir=group==='cards'?'heatpump/profiles/vwl75/cards':'assets/'+group;
  for(const name of (await readdir(dir)).sort()){
    const mark=name.endsWith('.glb')?glb:name.endsWith('.webp')?webp:name.endsWith('.jpg')?jpeg:null;
    if(!mark)continue;
    const dest=join(dir,name);
    const input=await readFile(dest);
    const result=mark(input);
    check(mark(result).equals(result)&&result.includes(notice));
    if(!result.equals(input)){await writeFile(dest,result);changed++}
    n++;
  }
}
console.log('Attribution verified on '+n+' assets, '+changed+' tagged.');
