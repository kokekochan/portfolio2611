const $=key=>document.querySelector(key);
const form=$('#create'),result=$('#result'),submit=$('[type=submit]');
const text=name=>form.elements.namedItem(name).value.trim();
const read=async()=>await (await fetch('/projects')).json();
function paint(){
  $('#brand').textContent=text('name')||'Ihr Betrieb';
  $('#sub').textContent=text('trade')||'Wärmetechnik';
}
function link(id,label) {
  const a=document.createElement('a');
  a.href='/show/'+id+'/demo/';
  a.textContent=label+' ↗';
  return a;
}
function list(projects){
  $('.library').hidden=!projects.length;
  $('#projects').replaceChildren(...projects.map(p=>{
    const row=document.createElement('div');
    const open=link(p.id,p.name+' '+p.trade);
    const folder=document.createElement('small');
    folder.textContent=p.id;
    open.append(folder);
    const copy=document.createElement('button');
    copy.type='button';
    copy.textContent='Als Vorlage';
    copy.setAttribute('aria-label','Als Vorlage verwenden · '+p.id);
    copy.onclick=()=>{
      for(const field of ['name','trade','intro'])form.elements.namedItem(field).value=p[field];
      form.elements.namedItem('first').value=p.editions[0];
      $('#examples').replaceChildren();
      p.scenarios.forEach(house);
      paint();
      result.textContent='Vorlage · '+p.id+' · Sie arbeiten in einer Kopie.';
      $('#name').focus();
      $('#name').select();
    };
    row.append(open,copy);
    return row;
  }));
}
function house(values,index){
  const card=document.createElement('fieldset');
  card.innerHTML=`<legend>Haus ${index+1}</legend>
    <div class="fields">
      <label>Name<input name="name" type="text" required maxlength="26"></label>
      <label>Wohnfläche in m²<input name="area" type="number" min="60" max="350" step="5" required></label>
      <label>Bestand<select name="fuel"><option value="gas">Gas</option><option value="oil">Heizöl</option></select></label>
      <label>Dämmung<select name="insulation"><option value="alt">Unsaniert</option><option value="partial">Teilsaniert</option><option value="new">Neubau</option></select></label>
    </div>
    <label>Beschreibung<textarea name="note" rows="3" maxlength="230" required></textarea></label>`;
  for(const [key,value] of Object.entries(values)){
    const field=card.elements.namedItem(key);
    field.name='home-'+index+'-'+key;
    field.value=value;
  }
  $('#examples').append(card);
}
function houses(){
  return [0,1,2].map(i=>{
    const item=key=>text('home-'+i+'-'+key);
    return {name:item('name'),area:Number(item('area')),fuel:item('fuel'),insulation:item('insulation'),note:item('note')};
  });
}
form.addEventListener('input',paint);
form.addEventListener('invalid',e=>{if(e.target.closest('details'))e.target.closest('details').open=true},true);
form.addEventListener('submit',async e=>{
  e.preventDefault();
  if(submit.disabled)return;
  submit.disabled=true;
  const first=text('first');
  result.textContent='Baue alle drei Entwürfe …';
  const fields={offline:form.elements.namedItem('offline').checked,name:text('name'),trade:text('trade'),intro:text('intro'),
    editions:[first,...['A','B','C'].filter(key=>key!==first)],scenarios:houses()};
  try{
    const response=await fetch('/create',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(fields)});
    if(!response.ok)throw Error(await response.text()||'Eingaben prüfen.');
    const {id,file,warning}=await response.json();
    const a=link(id,'Präsentation öffnen');
    result.replaceChildren(a,'_work/projects/'+id+'/dist/');
    if(file||warning){
      const line=document.createElement('span');
      line.textContent=warning||'Offline per Doppelklick · '+file;
      result.append(line);
    }
    a.focus();
    list((await read()).projects);
  }catch(e){result.textContent='Der Entwurf ist noch nicht fertig. '+e.message}
  finally{submit.disabled=false}
});
try{
  const {projects,houses,offline}=await read();
  $('.offline').hidden=!offline;
  houses.forEach(house);list(projects);
  submit.disabled=false;
}catch{result.textContent='Bitte starten Sie die Werkstatt mit npm run studio.'}
paint();
