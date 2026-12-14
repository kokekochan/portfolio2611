import { existsSync, readFileSync } from 'node:fs';
import { join, resolve, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { config } from '../assets/js/config.js';
import { cycleAt } from '../assets/js/pressure-enthalpy.js';

export const root = fileURLToPath(new URL('../', import.meta.url));
export const read = path => readFileSync(join(root,path),'utf8');
export const json = file => JSON.parse(read(file));
export const safeKey = key => {
  if (!/^[a-z][a-z0-9-]{1,39}$/.test(key)) throw Error('Use 2–40 lowercase letters, digits or dashes, starting with a letter.');
  return key;
};
export function local(path) {
  const full = resolve(root, path);
  const rel = relative(root,full);
  if (!rel || rel.startsWith('..') || rel.split(sep).some(x=>x.startsWith('.') || x.startsWith('_'))) throw Error('Invalid public path.');
  return rel;
}

function catalogue(facts,meta,parts) {
  const categories = {
    covers: ['Verkleidung',facts.covers.map(x=>x.label),28],
    inside: ['Innenleben',facts.device.inside,facts.device.page],
    rear: ['Anschlüsse',facts.device.rear,facts.device.page],
    compressorFront: ['Baugruppe vorn',facts.compressorFront.parts,facts.compressorFront.page],
    compressorRear: ['Baugruppe hinten',facts.compressorRear.parts,facts.compressorRear.page]
  };
  const names = new Set();
  return Object.entries(categories).flatMap(([type,[category,labels,page]])=>{
    if (parts[type].length !== labels.length) throw Error('Check the manual legend · '+type);
    return labels.map((label,i)=>{
      const [id,group,description,fact,extra] = parts[type][i];
      const pin = ({pack:'compressor',feed:'supply',inlet:'return'})[id] || id;
      const shot = id==='evapSensor'?'core':({covers:id,inside:'core',rear:'rear',compressorFront:'pack',compressorRear:'back'})[type];
      if (!meta.anchors[pin] || names.has(id) || !fact || !description || !label) throw Error('Missing or duplicate part · '+id);
      names.add(id);
      return {id,pin,group,category,shot,label,description,fact,page:type==='covers'?facts.covers[i].page:page,extra};
    });
  });
}

export function project(key='hochwald') {
  const client = json('heatpump/projects/'+safeKey(key)+'.json');
  const folder='heatpump/profiles/'+safeKey(client.profile)+'/';
  const p = json(folder+'profile.json');
  if (p.status!=='verified') throw Error('Unverified product. Complete its evidence, geometry and cycle checks first.');
  if (client.designer!=='Juno Henseler') throw Error('Preserve the author credit.');
  if (!client.name || !client.trade || !client.intro || client.scenarios?.length!==3) throw Error('Incomplete installer brief.');
  if (client.base!==null && (!/^https:\/\/[^ <>"]+\/$/.test(client.base) || new URL(client.base).search)) throw Error('Expected canonical HTTPS site folder with final slash, or null.');
  if (new Set(client.editions).size!==3 || !Object.keys(config.editions).every(k=>client.editions.includes(k))) throw Error('Choose an order for A, B and C.');
  for (const string of [client.name,client.trade,client.intro,...client.scenarios.flatMap(x=>[x.name,x.note])]) {
    if (typeof string!=='string' || /[<>]/.test(string)) throw Error('Use plain text for the company and house entries.');
  }
  const facts=json(local(p.evidence));
  const table=json(local(p.fluid));
  const meta=json(local(p.model+'/assembly.json'));
  const poses=json(folder+'cameras.json');
  const shots=poses.filter(x=>x.id!=='rear');
  const parts=catalogue(facts,meta,json(folder+'parts.json'));
  const themes=json('tools/directions/themes.json');
  const names=Object.fromEntries(parts.map(part=>[part.id,part]));
  const house=json(folder+'house.json');
  const windows=json(folder+'windows.json');
  const row=cycleAt(table,config.model.air,config.model.flow);
  const model={...meta,poses,paths:json(folder+'paths.json'),isolation:json(folder+'isolation.json'),groups:{air:p.air,power:p.power,pump:p.pump},parts};
  if (!/^[a-z0-9-]+\.svg$/.test(client.mark)) throw Error('Expected a local SVG mark.');
  const mark=read('assets/brand/'+client.mark).trim().replace(' id="hochwald-mark"','')
    .replace('fill="#f4f5f2"','fill="currentColor"').replace('<svg ','<svg aria-hidden="true" ');
  if (/<script|<foreignObject|on[a-z]+=|href=|url\(/i.test(mark)) throw Error('Use a self-contained mark with paths only.');
  for (const k of ['evidence','measurements','fluid','fit','geometry','art','model']) {
    if (!existsSync(join(root,local(p[k])))) throw Error('Missing product record · '+k);
  }
  return {key,client,folder,p,facts,themes,zoneInks:json(folder+'zones.json'),shots,parts,names,house,windows,row,table,model,mark};
}
