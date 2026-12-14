const one=selector=>document.querySelector(selector);
const select=one('#study'),code=one('#code'),print=one('#print'),sheet=one('main');
let studies=[],version=0;
function mark() {
  const id=code.value.toUpperCase().replace(/[^A-Z0-9-]/g,'').slice(0,10);
  if(code.value!==id)code.value=id;
  const tag=id||'P01';
  for(const el of document.querySelectorAll('[data-code]'))el.textContent=tag;
  document.title=(studies[select.selectedIndex]?.name||'Studie')+' · '+tag+' · Juno Henseler';
}
function fail(){
  print.disabled=true;
  sheet.hidden=true;
  one('#error').hidden=false;
}
async function show(){
  const rev=++version;
  const item=studies[select.selectedIndex];
  print.disabled=true;
  sheet.hidden=true;
  one('#error').hidden=true;
  if(!item||[...item.editions].sort().join('')!=='ABC')return fail();
  one('#installer').textContent=item.name+' '+item.trade;
  const cards=item.editions.map(key=>one('#'+key));
  one('#editions').replaceChildren(...cards);
  const images=cards.map(section=>section.querySelector('img'));
  for(const [i,img] of images.entries()){
    const prefix=item.id?'/':'/hw-';
    img.src=prefix+item.editions[i].toLowerCase()+'.webp';
  }
  mark();
  try{
    await Promise.all(images.map(el=>el.decode()));
    if(rev!==version)return;
    sheet.hidden=false;
    await document.fonts.ready;
    if(rev===version)print.disabled=false;
  }catch{if(rev===version)fail()}
}
async function start(){
  const {original,projects}=await (await fetch('/projects')).json();
  studies=[original,...projects];
  for(const [index,item] of studies.entries()){
    const name=String(index+1).padStart(2,'0')+' / '+item.name+' '+item.trade+(item.id?' · '+item.id:'');
    select.add(new Option(name,item.id||'hochwald'));
  }
  select.disabled=false;
  select.addEventListener('change',()=>show().catch(fail));
  code.addEventListener('input',mark);
  print.addEventListener('click',()=>window.print());
  window.addEventListener('beforeprint',mark);
  await show();
}
start().catch(fail);
