const faces={
 A:['Bricolage Grotesque · 550','Onest · 440','Source Code Pro · 510'],
 B:['IBM Plex Sans · 675 · Breite 75 %','IBM Plex Sans · 450','Source Code Pro · 510'],
 C:['Source Serif 4 · 390 · kursiv','Onest · 410','Source Serif 4 · 400']
};
const swatches={
 A:['Wald','Papier','Salbei','Glut'],
 B:['Zeichenpapier','Tusche','Graphit','Signalrot'],
 C:['Kalk','Kohle','Stein','Kupfer']
};
function palette({key,theme,tests,n}){
 const chips=['base','ink','quiet','signal'].map((role,i)=>{
  const ratio=i?n(tests[key][role],2)+' : 1':'Grundton';
  return `<div class="swatch" style="--fill:${theme[role]};--color:${i?theme.base:theme.ink}">
    <div class="spread"><b>${swatches[key][i]}</b><span>${ratio}</span></div>
    <div class="spread"><span>${theme[role].toUpperCase()}</span><strong>Aa</strong></div>
   </div>`;
 }).join('');
 return `<div class="palette"><div class="spread palette-label"><span>Farbpalette</span>
   <span>Textkontrast zum Grundton &nbsp; / &nbsp; WCAG 2.2</span></div><div class="chips">${chips}</div></div>`;
}
function sample({key,s2,n}){
 const read=`${n(s2.p,2)} bar &nbsp;·&nbsp; ${n(s2.h)} kJ/kg &nbsp;·&nbsp; ${n(s2.T)} °C`;
 if(key==='A')return `<div class="band">
    <div class="spread"><span>Temperaturskala &nbsp; / &nbsp; R290</span><span class="values">${read}</span></div>
    <div class="spectrum"></div><div class="graduation flex">${Array.from({length:11},(_,i)=>'<b style="left:'+i*10+'%">'+i*6+' °C</b>').join('')}</div>
  </div>`;
 if(key==='B'){
  const strokes=['<path d="M22 39H385" stroke-width="3"/>','<path d="M22 39H385" stroke-width="1.5"/>',
   '<path d="M22 39H385" stroke-width="1.5" stroke-dasharray="31 7 4 7" stroke="var(--hot)"/>',
   Array.from({length:39},(_,i)=>`<path d="M${13+i*9} 54l30 -30" stroke-width="1.6"/>`).join('')];
  return `<div class="band line-test"><div class="spread"><span>Linien nach ISO 128 &nbsp; / &nbsp; Gestaltungsprobe</span><span class="values">${read}</span></div><div class="samples">
    ${['Sichtbare Kante','Maßlinie','Mittellinie','Schnittfläche'].map((s,i)=>`<div>
     <svg viewBox="0 0 408 75" stroke="var(--ink)" fill="none">${strokes[i]}</svg><b>${s}</b></div>`).join('')}
  </div></div>`;
 }
 return `<div class="band spread book-test"><span><i>Wie</i> wird aus Luft <i>Wärme?</i></span>
   <span class="measure">${read}</span></div>`;
}

export async function create(ctx){
 const {root,theme,key,markSVG}=ctx;
 const copy=(await (await fetch('copy.json')).json())[key];
 const [title,body,data]=faces[key];
 const heading=key==='C'?'Atelier.':theme.name+'<em>.</em>';
 const reasons=copy.lines.map((s,i)=>`<div class="reason flex"><span>0${i+1}</span><b>${s}</b></div>`).join('');
 root.innerHTML=`<div class="top spread"><div class="flex imprint">${markSVG}<b>Hochwald</b></div>
     <span>Entwurf ${key} &nbsp; / &nbsp; Schrift und Farbe</span><span>SIL Open Font License 1.1</span></div>
   <section class="letters"><h1>${heading}</h1>
   <div class="face-label">${title}</div>
   <div class="glyphs">„ÄÖÜ äöü ß“ &nbsp;–&nbsp; Außenluft</div>
   <div class="face-label">${body} &nbsp; / &nbsp; Zahlen &nbsp; ${data}</div></section>
   <section class="notes"><h2>${copy.idea}</h2>${reasons}</section>
   ${sample(ctx)}${palette(ctx)}
   <div class="bottom spread"><span>Referenzgerät &nbsp; / &nbsp; ${ctx.reference}</span><span>Modell, keine Messung &nbsp; · &nbsp; A7/W35 &nbsp; · &nbsp; CoolProp 8.1.0</span></div>`;
}
