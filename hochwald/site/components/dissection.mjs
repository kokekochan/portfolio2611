import { chapter, openParts, image, press, close, field, icon, cite } from './common.mjs';
import { two, num } from '../../assets/js/shared.js';
import { elevations } from './hero.mjs';

export function sequence(c) {
  const {facts:f}=c;
  const covers = [
    ['Deckel','Der Deckel','Oben sitzen die Anschlüsse der Elektronik. Der Deckel schützt sie vor Regen.'],
    ['Rechts','Die rechte Seite','Hinter der Seitenwand liegt der Verflüssiger. Hier geht Wärme auf das Heizwasser über.'],
    ['Front','Die Front','Mit der Front öffnet sich der Blick auf die Kompressorbaugruppe und ihre Kupferleitungen.'],
    ['Gitter','Das Gitter','Das Gitter schützt den Ventilator. Er zieht Luft durch den Verdampfer und bläst sie nach vorn aus.'],
    ['Links','Die linke Seite','Hinter der letzten Verkleidung liegen dünne Lamellen. Sie vergrößern die Fläche, über die Wärme aus der Luft ins Gerät gelangt.']
  ];
  return [
    {label:'Gerät',title:'Unter der Hülle',message:'16 Schrauben halten die fünf Teile der Verkleidung. Dahinter liegen Luftweg, Kältekreis und Steuerung.',note:`${num(f.general.operatingKg)} kg betriebsbereit`,page:f.general.page,detail:'lid'},
    ...covers.map(([label,title,message],i)=>{
      const part=f.covers[i];
      return {label,title,message,note:part.screws.join(' + ')+' Schrauben · '+f.driver.profile,page:part.page,
        official:part.label,detail:['lid','exchanger','inverter','grille','evap'][i]};
    }),
    {label:'Innen',title:'Der Luftweg',message:'Der Ventilator bewegt die Luft. Im Verdampfer dahinter nimmt das Kältemittel Wärme auf. Rechts regelt die Elektronik die Leistung.',note:`Max. ${num(f.general.maxRpm)} U/min · ${num(f.general.maxAirM3h)} m³/h`,page:f.general.page,detail:'fan'},
    {label:'Vorn',title:'Der Kompressor',message:'Vorn sitzt der schwarze Rollkolbenkompressor. Er verdichtet den Dampf. Rechts daneben bewegt die Heizungspumpe das Wasser.',note:`${num(f.refrigerant.kg,2)} kg ${f.refrigerant.name} im Kältekreis`,page:f.refrigerant.page,detail:'compressor'},
    {label:'Hinten',title:'Die Rückseite',message:'Der Kältemittelsammler nimmt überschüssiges Kältemittel auf. Der Abscheider hält Flüssigkeit vom Kompressor fern.',note:'Kompressorbaugruppe · Rückansicht',page:f.compressorRear.page,detail:'valve'},
    {label:'Übersicht',title:'Alle Baugruppen',message:'Die Luft liefert Wärme. Der Kompressor hebt die Temperatur an. Das Wasser bringt die Wärme ins Haus. Sehen Sie jetzt, wie das zusammenspielt.',note:'Positionen im Inneren geschätzt',page:f.device.page,detail:'expansion'}
  ];
}
function stepText(c,step,i) {
  const head=step.title.split(' ');
  const end=head.pop();
  return `<article class="step-copy" data-shot="${i}" ${i?'hidden':''}>
    ${c.keyName==='C'?`<div class="detail-plate" data-macro="${step.detail}"></div>`:''}
    <h3>${head.join(' ')} <i>${end}</i><em>.</em></h3>
    ${step.official?`<div class="official">${step.official}</div>`:''}
    <p id="step-summary-${i}">${step.message}</p>
    <div class="source-note">${step.note} · ${cite(step.page)}</div>
  </article>`;
}
export function dissection(c) {
  const steps=sequence(c);
  const dir=c.keyName==='B'?'plans':'units';
  return `<section id="technik" class="teardown" aria-label="Die Zerlegung">
    <div class="stick">
      <div class="wrap story">
        <div class="story-top"><h2>${chapter(1,'Die Zerlegung')}</h2>
          <div class="row"><button id="renderer" class="renderer" type="button" aria-pressed="false">3D aktivieren</button>
          <a class="skip-story" href="#funktion">Überspringen ${icon('down')}</a></div>
        </div>
        <div class="spread">
          <div class="story-copy">
            <div class="story-text">${steps.map((s,i)=>stepText(c,s,i)).join('')}</div>
            <div class="story-actions">${openParts()}<button type="button" data-part="drawing" class="under">Zeichnung</button></div>
          </div>
          <div class="plot-box ${dir}">
            <div class="assembly-frame">
              <div id="layers" aria-hidden="true">${image(c,dir+'/closed.webp','','still current','width="1536" height="1080" loading="lazy" fetchpriority="low"')}</div>
              <div id="stage-3d" class="model-slot" aria-hidden="true"></div>
              <svg id="leaders" aria-hidden="true"></svg>
              <div id="pins"></div>
            </div>
          </div>
        </div>
        <div class="track">
          <button type="button" id="back" class="arrow-btn" aria-label="Voriger Schritt" disabled>${icon('left')}</button>
          <div class="steps" role="group" aria-label="Schritte der Zerlegung">
          ${steps.map((step,i)=>press(i,`<span>${two(i+1)}</span> <b>${step.label}</b>`,!i,`aria-label="${two(i+1)} ${step.label}" aria-describedby="step-summary-${i}"`)).join('')}
          </div>
          <button type="button" id="forth" class="arrow-btn" aria-label="Nächster Schritt">${icon()}</button>
          <a class="step-next" href="#funktion" hidden>Zum Kältekreis ${icon()}</a>
        </div>
        <p id="render-info" class="sr"></p>
        <a class="jump-short" href="#funktion">Zum Kältekreis ${icon('down')}</a>
      </div>
    </div>
    <noscript><ol class="wrap plain-steps">${steps.slice(1).map(s=>`<li><strong>${s.official||s.title}</strong> · ${s.message} ${s.note}</li>`).join('')}</ol></noscript>
  </section>`;
}
export function explorer(c) {
  return `<dialog id="explorer" aria-labelledby="explorer-name">
    <div class="inspector">
      <div class="dialog-head"><h2 id="explorer-name">Bauteil-Explorer</h2>${close('Explorer schließen')}</div>
      <div class="investigate">
        <div class="explorer-view">
          <div class="tools" role="group" aria-label="Darstellung">
            ${press('model','Modell',true)}${press('drawing','Zeichnung')}
            <button type="button" id="reset-model">Zurücksetzen</button>
          </div>
          <div id="inspect-model">
            <div class="rotate-stage" tabindex="0" role="group" aria-label="Modell drehen mit Pfeiltasten. Plus und Minus ändern den Zoom.">
              <div class="inspection-fallback" aria-hidden="true"></div>
              <div class="model-slot" id="inspect-3d" aria-hidden="true"></div>
              <i class="locator" aria-hidden="true"></i>
            </div>
            <div class="turn">
              <button type="button" data-orbit="-1" aria-label="Nach links drehen">${icon('left')}</button>
              <button type="button" data-orbit="1" aria-label="Nach rechts drehen">${icon()}</button>
              <button type="button" data-scale="-1" aria-label="Verkleinern">${icon('minus')}</button>
              <button type="button" data-scale="1" aria-label="Vergrößern">${icon('plus')}</button>
              <button type="button" class="load-gpu">3D aktivieren</button>
            </div>
            <div class="explorer-controls">
              <label>Explosion ${field('explode','Explosion',0,100,0)}</label>
              <div role="group" aria-label="Werkzeuge" class="model-modes">
                ${press('isolate','Isolieren') }${press('cut','Schnitt') }${press('xray','Röntgen')}
              </div>
              <label class="cut-control" hidden>Schnittlage ${field('slice','Schnittlage',-205,205,-20)}</label>
            </div>
          </div>
          <template id="sheet">${elevations(c,'explore')}</template>
          <div class="drawing-grid" id="inspect-sheet" hidden></div>
          <div id="inspector-status" class="micro">Positionen im Inneren und Leitungswege sind rekonstruiert.</div>
        </div>
        <div class="directory">
          <div class="selected-part" tabindex="-1"><h3></h3><p></p><div></div></div>
          <label class="lookup">Bauteil suchen<input type="search" autocomplete="off" placeholder="z. B. Drucksensor" id="query"></label>
          <div class="catalogue">
          ${c.parts.map((part,i)=>`<button type="button" data-part-id="${part.id}"><span>${two(i+1)}</span><b>${part.label}<small>${part.category}</small></b></button>`).join('')}
          <p class="no-results" hidden>Kein Treffer. Versuchen Sie einen kürzeren Begriff.</p>
          </div>
        </div>
      </div>
    </div>
  </dialog>`;
}
