import { one, all } from './shared.js';

const chosen=one('#entry'), code=one('#code');
const destinations={
  start:'', technik:'#technik', explosion:'&step=9#technik', drawing:'&tool=drawing#technik',
  funktion:'#funktion', compressor:'&station=2&reading=pro&shot=diagram#funktion',
  haus:'#haus', heizkosten:'#heizkosten', 'making-of':''
};
function update() {
  const name=code.value.toUpperCase().replace(/[^A-Z0-9-]/g,'').slice(0,10);
  if(name!==code.value)code.value=name;
  const tag=name||'P01';
  const page=chosen.value==='making-of'?'making-of.html':'index.html';
  for(const a of all('.option')) a.href=a.dataset.path+page+'?demo='+tag+destinations[chosen.value];
}
const saved=new URLSearchParams(location.search);
if(saved.has('demo'))code.value=saved.get('demo');
if(Object.hasOwn(destinations,saved.get('entry')))chosen.value=saved.get('entry');
code.addEventListener('input',update);
chosen.addEventListener('change',update);
update();
