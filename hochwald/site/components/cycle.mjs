import { stations } from '../../assets/js/pressure-enthalpy.js';
import { num, temp, two } from '../../assets/js/shared.js';
import { chapter, icon, press, field } from './common.mjs';

export const verbs=[
  ['Verdampfer','Die Luft gibt Wärme an das kalte Kältemittel ab, bis es verdampft.','Im Verdampfer siedet R290 bei niedrigem Druck. Am Austritt ist der Dampf leicht überhitzt.'],
  ['Kompressor','Ein elektrisch angetriebener Kompressor presst den Dampf zusammen und macht ihn heiß.','Ein exzentrisch gelagerter Rollkolben verkleinert die Kammer. Druck und Temperatur steigen.'],
  ['Verflüssiger','Der heiße Dampf erwärmt das Heizwasser und wird dabei wieder flüssig.','Im Plattenwärmetauscher strömt Heizwasser entgegen dem Kältemittel. R290 gibt Wärme ab, kondensiert und kühlt weiter aus.'],
  ['Elektronisches Expansionsventil','Am Ventil sinkt der Druck, ein Teil der Flüssigkeit verdampft und das Gemisch wird wieder kälter als die Außenluft.','Die Nadel dosiert den Durchfluss. Bei annähernd konstanter Enthalpie fällt der Druck. Ein Teil der Flüssigkeit verdampft.']
];
export function cycle(c) {
  const thermal=c.keyName==='A';
  const pro = c.keyName==='B', editorial=c.keyName==='C';
  const {row,table}=c;
  const state=row.states[0];
  return `<section class="cycle wrap" id="funktion" data-reading="${pro?'pro':'basic'}" aria-label="So funktioniert eine Wärmepumpe">
    <div class="cycle-head">
      <h2>${chapter(2,'Der Kältekreis')}</h2>
      <div class="switch level" role="group" aria-label="Erklärung">
        ${press('basic','Einfach erklärt',!pro)}${press('pro','Fachansicht',pro)}
      </div>
      <button id="short-play" type="button">${icon('play')}${icon('pause')}<span>Start</span></button>
    </div>
    <div class="cycle-stage">
      <div class="station-copy">
        ${verbs.map(([name,basic,precise],i)=>`<article data-station="${i+1}" ${i?'hidden':''}>
          <h3>${stations[i]}<em>.</em></h3>
          <div class="official">${name}</div>
          <p class="basic">${basic}</p><p class="pro">${precise}</p>
        </article>`).join('')}
        <div class="readout">
          <div class="hot-label micro">Kältemittel · <span class="time">Auslass</span></div>
          <strong id="cycle-temperature">${temp(state.T)}</strong>
          <div class="pro live-numbers"><span data-state="p">${num(state.p,2)} bar</span>
            <span data-state="h">${num(state.h,1)} kJ/kg</span><span data-state="phase">Gas</span></div>
          <div class="basic plain-numbers"><b>Einlass</b> <span id="t-in">${temp(row.states[3].T)}</span> ${icon()} <b>Auslass</b> <span id="t-out">${temp(state.T)}</span></div>
          <p class="note" id="passage"></p>
        </div>
      </div>
      <div class="station-art" id="station-art">
        <div class="shot">
          <div id="sketch" role="img" aria-label="Kreisprozess im Schnitt"></div>
          ${thermal?`<div class="thermal-display" hidden role="img" aria-label="Schematische Temperaturen des Kältemittels im Gerät">
            <div class="thermal-frame"></div><div class="thermal-key" hidden><b></b><i></i><span></span></div></div>`:''}
          <div class="route-shot" hidden role="img" aria-label="Rekonstruierter Weg des Kältemittels in der Außeneinheit"><div class="route-view">
            <div class="model-slot" id="path-3d" aria-hidden="true"></div>
            <div class="route-plate" aria-hidden="true"></div>
            <svg id="route" viewBox="0 0 640 540" aria-hidden="true"></svg>
            </div><span class="route-caption pro"></span><span class="route-caption basic">Leitungsweg · Schema</span>
          </div>
          ${editorial?'<div class="editorial-plate" hidden></div>':''}
        </div>
        <div class="subviews" role="group" aria-label="Darstellung der Station">
          ${editorial?press('photo','Detail',true):''}
          ${thermal?press('thermal','Wärmebild'):''}
          ${press('diagram','Schnitt',!editorial)}${press('route','Leitungsweg')}
        </div>
      </div>
      <div class="energy">
        <div class="basic">
          <h4>Wie ein Kühlschrank.</h4>
          <p>Der Kühlschrank holt Wärme aus seinem Inneren und gibt sie an den Raum ab. Die Wärmepumpe holt sie aus der Außenluft und bringt sie ins Haus.</p>
          <div class="simple-balance">
            <span><b>1</b>Teil Strom</span> + <span><b data-number="ambient">${num(row.cop-1,2)}</b>Teile aus der Luft</span>
            = <span><b data-number="heating">${num(row.cop,2)}</b>Teile Wärme</span>
          </div>
        </div>
        <div class="pro technical">
          <div class="chart-title"><strong>Druck &amp; Enthalpie</strong> <span>R290 · log p-h</span></div>
          <svg id="ph"></svg>
          <div class="heat-balance">1 kWh Strom + <span data-number="ambient">${num(row.cop-1,2)}</span> kWh Umweltwärme
            = <b><span data-number="heating">${num(row.cop,2)}</span> kWh Heizwärme</b></div>
        </div>
        <div class="energy-line" aria-hidden="true"><i></i><i></i></div>
        <div class="energy-note"><a href="quellen.html#modell">Modell, keine Messung</a><span class="pro">CoolProp 8.1.0</span></div>
      </div>
    </div>
    <div class="cycle-controls">
      <div class="station-nav" role="group" aria-label="Station wählen">
        ${stations.map((s,i)=>press(i+1,`<span>${two(i+1)}</span> ${s}`,!i)).join('')}
      </div>
      <div class="playback">
        <button id="play" type="button">${icon('play')}${icon('pause')}<span>Abspielen</span></button>
        ${field('scrub','Ablauf des Kältekreises',0,4000,1000)}
        <button type="button" class="arrow-btn" id="prev-process" aria-label="Vorige Station">${icon('left')}</button>
        <button type="button" class="arrow-btn" id="next-process" aria-label="Nächste Station">${icon()}</button>
      </div>
      <div class="conditions">
        <div class="air-control"><label for="air">Außenluft <span id="air-value">${temp(row.air,0)}</span></label>
          ${field('air','Außenluft',table.temperatures[0],table.temperatures.at(-1),row.air)}</div>
        <div class="flow-control"><span>Vorlauf</span>
          <div class="switch" role="group" aria-label="Vorlauftemperatur">${table.flows.map(flow=>press(flow,temp(flow,0),flow===row.flow)).join('')}</div>
        </div>
        <div class="cop"><abbr title="Leistungszahl">COP</abbr> <span id="cop-value">${num(row.cop,2)}</span></div>
      </div>
    </div>
    <p class="sr" id="station-announcement" role="status"></p>
    <div class="context-grid">
      <div>
        <h3>Was sagt der COP?</h3>
        <p>Der COP beschreibt einen Betriebspunkt. Hier bedeutet das, dass aus einem Teil Strom <b data-number="heating">${num(row.cop,2)}</b> Teile Heizwärme werden. Je höher der Vorlauf, desto mehr Arbeit hat der Kompressor.</p>
        <details><summary>Ein Jahr im Vergleich</summary>
          <p>Der SCOP ist ein saisonaler Vergleichswert nach EN 14825. Die Jahresarbeitszahl (JAZ) zeigt vor Ort, wie viel Heizwärme die Anlage pro eingesetzter elektrischer Energie über ein Jahr geliefert hat.</p>
        </details>
        <details class="pro"><summary>Annahmen und Luftbilanz</summary>
          <p id="air-equation"></p>
          <p>Im Modell liegt die Verdampfung 7 K unter der Außenluft, die Verflüssigung 5 K über dem Vorlauf. Wir rechnen mit 5 K Überhitzung, 3 K Unterkühlung und 0,70 isentropem Wirkungsgrad. Drücke sind absolut.</p>
          <a class="under" href="quellen.html#modell">Alle Gleichungen und Grenzen</a>
        </details>
      </div>
      <div class="reversal">
        <div class="reverse-text">
          <h3>Wenn sich der Kreis umkehrt.</h3>
          <p>Das 4-Wege-Umschaltventil lenkt das heiße Gas um. Der Kompressor läuft in gleicher Richtung weiter.</p>
          <div class="switch" role="group" aria-label="Betriebsart">${press('heat','Heizen',true)}${press('cool','Kühlen') }${press('ice','Abtauen')}</div>
          <p id="reverse-note">Im Heizbetrieb fließt Wärme von der Außenluft ins Haus.</p>
          <a class="source-note" href="quellen.html#geraet">Anleitung, S. 8 und 11</a>
        </div>
        <svg id="reverse" viewBox="0 0 290 215" aria-hidden="true"></svg>
      </div>
    </div>
    <noscript><ol>${verbs.map(([n,d])=>`<li><strong>${n}</strong> · ${d}</li>`).join('')}</ol></noscript>
  </section>`;
}
