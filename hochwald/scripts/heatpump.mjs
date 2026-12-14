import { join,resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { mkdir,writeFile,readFile,realpath } from 'node:fs/promises';
import { installer } from '../heatpump/check.mjs';
import { root,project,safeKey,json } from '../site/project.mjs';
import { build } from './build.mjs';
import { serve } from './serve.mjs';

const pretty=record=>JSON.stringify(record,null,2)+'\n';
export const defaults=()=>json('heatpump/projects/hochwald.json');
export const library=join(root,'_work/projects');
export function slugFor(name){
  const slug=name.toLowerCase().replaceAll('ä','ae').replaceAll('ö','oe').replaceAll('ü','ue').replaceAll('ß','ss')
    .normalize('NFD').replace(/\p{Diacritic}/gu,'').replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'').slice(0,32);
  return /^[a-z].+/.test(slug)&&slug!=='hochwald'?slug:'studie-'+(slug||'neu');
}
export async function freshFolder(group,slug) {
  safeKey(slug);
  if(slug==='hochwald'||slug==='vwl75')throw Error('Dieser Name gehört zur Referenz. Bitte wählen Sie einen eigenen Namen.');
  const base=join(root,'_work',group);
  await mkdir(base,{recursive:true});
  if(await realpath(base)!==base)throw Error('Arbeitsordner darf kein Verweis sein.');
  const folder=join(base,slug);
  await mkdir(folder,{mode:0o700});
  return folder;
}
export async function createInstaller(slug,fields){
  const ref=defaults();
  // Only accept editable text, order and house inputs. Source paths and notices stay fixed.
  const proposal={
    profile:ref.profile,designer:ref.designer,mark:'flow.svg',base:null,
    name:fields.name,trade:fields.trade??ref.trade,intro:fields.intro??ref.intro,
    editions:fields.editions??ref.editions,
    scenarios:(fields.scenarios??ref.scenarios).map(({name,fuel,insulation,area,note})=>({name,fuel,insulation,area,note}))
  };
  installer(proposal);
  const folder=await freshFolder('projects',slug);
  await writeFile(join(folder,'project.json'),pretty(proposal),{flag:'wx',mode:0o600});
  return folder;
}

async function newProduct(slug){
  const folder=await freshFolder('intake',slug);
  // A new appliance starts without the reference product's identity, geometry, facts or COP.
  const request={
    status:'research',product:null,manufacturer:null,variant:null,generation:null,market:null,
    manual:{id:null,language:null,date:null,url:null,sha256:null},productURL:null,
    dimensionsMm:{width:null,height:null,depth:null,projection:null,pages:[]},
    equipment:{type:null,refrigerant:null,chargeKg:null,compressor:null,fanCount:null,airVolumeM3h:null,pages:[]},
    ratings:[{point:'A7/W35',standard:null,outputKW:null,cop:null,page:null},{point:'A2/W35',standard:null,outputKW:null,cop:null,page:null}],
    soundPower:[{mode:null,point:null,dbA:null,page:null}],defrost:{method:null,page:null},
    covers:[{id:null,label:null,page:null,fastenerStages:[],axis:null}],
    components:[{label:null,page:null,function:null,fact:null,anchorMm:null}],
    sources:[],trademarkNotice:null,licenses:[],uncertainties:[],
    review:{dimensions:null,mechanicalOrder:null,cycle:null,copy:null,artRights:null,tests:null}
  };
  const blankCSV='part,dimension,value,unit,source,status\n';
  const save=(file,data)=>writeFile(join(folder,file),data,{flag:'wx',mode:0o600});
  await save('intake.json',pretty(request));
  await save('measurements.csv',blankCSV);
  await save('NEXT.md',await readFile(join(root,'heatpump/NEXT.md'),'utf8'));
  return folder;
}

const help=`Hochwald · Wärmepumpen
  npm run studio                            Lokalen Projekteditor starten
  npm run demo                              Die drei fertigen Studien zeigen
  npm run heatpump -- new <id> "Name"       Neuen fiktiven Betrieb anlegen
  npm run heatpump -- build <id>            Nur diese drei Entwürfe neu bauen
  npm run heatpump -- demo <id> [port]      Nur diesen Entwurf lokal zeigen
  npm run heatpump -- check [id]            Modell und Datensätze abgleichen
  npm run heatpump -- product <id>          Leere Recherche für ein anderes Gerät`;

async function main([command,key='hochwald',...rest]){
  if(!command||command==='help'||command==='--help')return console.log(help);
  safeKey(key);
  if(command==='product')return console.log(await newProduct(key));
  if(command==='new'){
    const name=rest.join(' ').trim()||key[0].toUpperCase()+key.slice(1).replaceAll('-',' ');
    const dir=await createInstaller(key,{name});
    console.log(join(dir,'project.json'));
    return;
  }
  if(command==='check'){
    const c=project(key);
    console.log(`${c.client.name} · ${c.facts.product} · ${c.parts.length} Bauteile · ${c.table.cycles.length} Betriebspunkte · Datenabgleich bestanden.`);
    return;
  }
  if(!['build','demo'].includes(command))throw Error(help);
  const dir=await build(key);
  if(command==='demo')await serve(dir,Number(rest[0]??4173));
}

if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
  main(process.argv.slice(2)).catch(err=>{
    console.error(err.code==='EEXIST'?'Schon vorhanden. Es wurde nichts überschrieben.':err.message);
    process.exitCode=1;
  });
}
