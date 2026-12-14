import {cycleAt,drawPH,sampleProcess,stations} from '../../assets/js/pressure-enthalpy.js';
const get = async path => {
 const res=await fetch(path);
 if(!res.ok)throw Error(path);
 return res.json();
};
const [table,meta,themes,tests,mark]=await Promise.all([
 get('../../assets/data/r290.json'),get('../../assets/models/assembly.json'),get('themes.json'),
 get('../../docs/qa/contrast.json'),fetch('../../assets/brand/hochwald-mark.svg').then(r=>r.text())
]);
const query=new URLSearchParams(location.search);
const [key,page='hero']=query.get('view').split('-');
const row=cycleAt(table,7,35),[s1,s2,s3,s4]=row.states,theme=themes[key];
const root=document.querySelector('main');
root.className=key+' '+page;
for (const [k,v] of Object.entries({ink:theme.ink,base:theme.base,hot:theme.signal,quiet:theme.quiet,
 ramp:themes.A.ramp.join(',')})) root.style.setProperty('--'+k,v);
const n=(x,d=1)=>x.toFixed(d).replace('.',',').replace('-','−');
const angle={down:90,up:-90,right:0,left:180,ne:-45,se:45};
const arrow=(direction='right',width=1.6)=>`<svg class="arrow" viewBox="0 0 28 28" fill="none" style="transform:rotate(${angle[direction]}deg)">
 <path d="M3 14h21m-9-9 9 9-9 9" stroke="currentColor" stroke-width="${width}"/></svg>`;
const markSVG=mark.replace('fill="#f4f5f2"','fill="currentColor"');
const brand=`<div class="id">${markSVG}<div><b>Hochwald</b><small>Wärmetechnik</small></div></div>`;
const nav=['Technik','Funktion','Ihr Haus','Heizkosten','FAQ'];
const header=(active='')=>`<header class="spread" id="head">${brand}
 <nav>${nav.map(t=>`<span class="${active===t?'chosen':''}">${t}</span>`).join('')}</nav>
 <div class="call flex">Beratung (Demo) ${arrow('ne')}</div>
</header>`;
const tap=(label,dir='down')=>`<div class="next flex"><span class="disc">${arrow(dir)}</span><b>${label}</b></div>`;
const reference='Vaillant aroTHERM plus VWL 75/8.1 A 230V';
const spreadNames={'a-hero':'draft2','a-heat':'draft2','a-spread':'draft3','a-pack':'draft3',
 'a-pack-heat':'draft3','c-hero':'draft3','c-macro':'draft','c-ring':'draft','c-spread':'draft','c-pack':'draft3'};
function asset(name,ext='png'){
 const original=query.has('draft') && spreadNames[name];
 return `../../_work/boards/${original||'plates'}/${original&&name==='c-hero'?'c-side':name}.${ext}`;
}
const anchors=async name=>(await get(asset(name,'json'))).anchors;
function picture(name,x=0,y=0,w=1920,h=1080,cls=''){
 return `<img class="image ${cls}" alt="" style="left:${x}px;top:${y}px;width:${w}px;height:${h}px" src="${asset(name)}">`;
}
const svg=(contents,cls='')=>`<svg class="fill ${cls}" viewBox="0 0 1920 1080" fill="none">${contents}</svg>`;
const block=(klass,x,y,html,w,tag='div')=>`<${tag} class="${klass}" style="position:absolute;left:${x}px;top:${y}px;${w?'width:'+w+'px':''}">${html}</${tag}>`;
const chart=()=>`<svg class="chart"></svg>`;
const fields=()=>`<div class="fields flex">
 <div><small>Außenluft</small><span>${row.air} °C</span></div>
 <div><small>Vorlauf</small><span>${row.flow} °C</span></div>
 <div><small>COP</small><span>${n(row.cop,2)}</span></div>
</div>`;
const sample=(station,f)=>sampleProcess(row,station,f);
const stage={root,key,page,query,theme,tests,themes,meta,markSVG,row,s1,s2,s3,s4,
  arrow,brand,header,tap,reference,asset,anchors,picture,svg,block,chart,fields,stations,sample,n};
const module=await import('./'+(page==='type'?'specimen':key)+'.js');
const css=document.createElement('link');
css.rel='stylesheet';
css.href='./'+(page==='type'?'specimen':key)+'.css';
const init=new Promise((resolve,reject)=>{css.onload=resolve;css.onerror=reject;});
document.head.append(css);
await init;
const motion=await module.create(stage);
for(const el of root.querySelectorAll('.chart')){
 const draw=drawPH(el,table);
 draw(row,Number(el.dataset.station||2),1);
 stage.draw=(i,k)=>draw(row,i,k);
}
await Promise.all([...document.images].map(img=>img.decode()));
await document.fonts.ready;
if([...document.fonts].some(f=>f.status==='error'))throw Error('font');
window.seek=motion||(()=>{});
window.seek(0);
window.measure=()=>{
 const boxes=[];
 for(const node of root.querySelectorAll('*')){
  if(node.nodeType!==1||node.tagName==='path'||!node.innerText||node.children.length)continue;
  const r=node.getBoundingClientRect();
  if(!r.width)continue;
  if(r.left<0||r.right>1920.5||r.top<0||r.bottom>1080.5)boxes.push([node.innerText,r.toJSON()]);
 }
 return boxes;
};
window.ready=true;
