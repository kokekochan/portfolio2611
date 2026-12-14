import { config } from '../../assets/js/config.js';
import { calculate, assumptions } from '../../assets/js/calculator.js';
import { num, temp, price, two, unit, soundAt } from '../../assets/js/shared.js';
import { chapter, esc, press, field, image, close, icon, consult } from './common.mjs';

export const soundLink='https://www.waermepumpe.de/werkzeuge/schallrechner/';
export const taLink='https://www.verwaltungsvorschriften-im-internet.de/bsvwvbund_26081998_IG19980826.htm';

function plan(c) {
  // 100 drawing units equal one metre. The receiver sits 0.5 m in front of the window.
  const trees=[[-651,449,88],[-674,176,68],[-648,-171,85],[-620,-370,44],[-710,-484,42],[693,261,53],[665,495,83],[697,-90,65],[-670,-612,64]];
  return `<svg class="plan" viewBox="-860 -696 1720 1376" aria-hidden="true">
    <defs><pattern id="timber" patternUnits="userSpaceOnUse" width="17" height="17" patternTransform="rotate(45)"><path d="M0 0v17"/></pattern></defs>
    <g transform="scale(1 -1)">
      <path d="M-785 -658h1570V644H-785z" stroke-dasharray="31 7 6 7"/>
      ${trees.map(([x,y,r])=>`<g transform="translate(${x} ${y})"><circle r="${r}"/><circle r="${r*.68}"/>
      <path d="M-12 0h24M0 -12v24"/></g>`).join('')}
      <path d="M-495 0v585H595V-282H295V0Z" fill="url(#timber)" stroke-width="8"/>
      <path d="M-471 24v537H571V-258H319V24Z" fill="var(--base)"/>
      <path d="M-471 258H571M-110 27v530M319 24V260M228 262v292M380 -270v-180h142v180"/>
      <path d="M-376 0h210" stroke="var(--base)" stroke-width="21"/><path d="M-376 0h210" stroke-width="9" stroke="var(--hot)"/>
      <g class="plan-unit"><rect x="-55" y="-22.5" width="110" height="45" fill="var(--hot)"/><path d="M-33 -41h66M-16 -57h32"/></g>
    </g>
    <text x="-291" y="-105">Schlafen</text><text x="220" y="-106">Wohnen</text>
    <text x="-345" y="508">Grundriss · Modell</text><path d="M-462 571h200M-462 553v36M-362 555v32M-262 553v36"/>
    <text x="-170" y="588">2 m</text>
    </svg>`;
}
export function residence(c) {
  const {house:h,facts:f}=c;
  const s=f.sound;
  const db=v=>unit(v,'dB(A)',1);
  const a=soundAt(h,h.sites[0],s.heatingErpDbA);
  const light=c.keyName==='C'?'day':'evening';
  return `<section class="house" id="haus">
    <div class="wrap home-grid">
      <div class="house-copy">
        ${chapter(3,'Ihr Haus')}
        <h2>Wo steht sie <i>gut?</i></h2>
        <p>Wir prüfen den Platz, die Leitungswege und den Schall am nächsten Fenster. Probieren Sie drei Standorte am selben Haus aus.</p>
        <div class="site-options" role="group" aria-label="Standort">
          ${h.sites.map((v,i)=>press(i,`<span>${two(i+1)}</span> ${v.label}${icon()}`,!i,`aria-describedby="sound-site-${i}"`)).join('')}
        </div>
        <div class="acoustic" id="sound-result"><div><span>Am Schlafzimmerfenster</span><strong id="noise">${db(a.db)}</strong></div>
        <div><span>Abstand</span><strong id="metres">${unit(a.r,'m',2)}</strong></div></div>
        <p id="reflection" class="note">${h.sites[0].note}</p>
        <p class="note">Schätzung, keine Schallprognose. Haus und Aufstellung sind fiktiv.</p>
      </div>
      <div class="house-figure">
        <div class="scene" data-light="${light}">
          ${c.keyName==='B'?plan(c):image(c,'images/'+light+'-free.webp','Holzhaus am Waldrand mit Außeneinheit im Garten.','residence','width="1650" height="1320" loading="lazy"')}
          <svg class="sound-lines" viewBox="0 0 1000 800" aria-hidden="true">
            <g class="waves"><circle r="39"/><circle r="61"/><circle r="86"/></g>
            <path class="distance"/><circle class="receiver" r="9"/><circle class="emitter" r="9"/>
          </svg>
        </div>
        <label class="volume">Schallleistung
        <select id="volume" aria-describedby="sound-result">
          <option value="${s.heatingErpDbA}">Heizen · ErP · ${db(s.heatingErpDbA)}</option>
          <option value="${s.maxHeatingDbA}">Heizen · Maximum · ${db(s.maxHeatingDbA)}</option>
          ${Object.entries(s.quietAminus7W35DbA).map(([k,v])=>`<option value="${v}">Leise ${k} % · A−7/W35 · ${db(v)}</option>`).join('')}
        </select></label>
      </div>
      <details class="sound-method expand"><summary>Wie laut ist das in der Nacht?</summary>
        <div class="two-col">
          <div><h3>Ein erster Anhaltspunkt</h3>
            <p>Die TA Lärm nennt für die Nacht außen in allgemeinen Wohngebieten 40 dB(A), in reinen Wohngebieten 35 dB(A). Maßgeblich ist der Beurteilungspegel. Die Schätzung allein zeigt nicht, ob die Anlage die Vorgaben einhält.</p>
            <p>Der ErP-Wert ist kein Nachtmaximum. Die Werte für den leisen Betrieb gelten bei −7 °C Luft und 35 °C Vorlauf. Für die Planung zählen auch Fremdgeräusche, Tonhaltigkeit, Betriebszeiten, Zuschläge und die genaue Umgebung.</p>
            <a class="under" href="${soundLink}">Schallrechner des BWP ${icon('ne')}</a>
          </div>
          <div><h3>Abstand und Reflexion</h3>
            <p class="formula">Lₚ = Lᵂᴬ + 10 · log₁₀(Q / (4π · r²))</p>
            <p>Vereinfachte Punktschallquelle. Wir rechnen mit dem räumlichen Abstand r in Metern vom Gerät bis 0,5 m vor dem Fenster. Q beschreibt die reflektierenden Flächen. In der Tabelle sehen Sie den gewählten Betrieb.</p>
            <table><thead><tr><th>Standort</th><th>Q</th><th>r</th><th>Pegel</th></tr></thead>
            <tbody>${h.sites.map((v,i)=>`<tr><th>${v.label}</th><td>${v.q}</td><td>${unit(soundAt(h,v,0).r,'m',2)}</td><td data-db="${i}" id="sound-site-${i}">${db(soundAt(h,v,s.heatingErpDbA).db)}</td></tr>`).join('')}</tbody></table>
            <a class="under" href="quellen.html#schall">Quellen und Modellgrenzen</a>
          </div>
        </div>
      </details>
    </div>
  </section>`;
}

export const rows=()=>{
  const a=assumptions;
  return [
    ['Wärmebedarf Altbau',a.demand.alt],['Wärmebedarf teilsaniert',a.demand.partial],['Wärmebedarf Neubau',a.demand.new],
    ['Nutzungsgrad Gas',a.efficiency.gas],['Nutzungsgrad Öl',a.efficiency.oil],
    ['Gaspreis',a.prices.gas],['Heizölpreis',a.prices.oil],['Umrechnung Heizöl',a.prices.oilEnergy],
    ['Wärmepumpenstrom',a.prices.heatPump],['Direktes CO₂ Gas',a.co2.gas],['Direktes CO₂ Heizöl',a.co2.oil],['Direktes CO₂ Strom',a.co2.grid],
    ['Jahresarbeitszahl',a.jaz],['Investition',a.investment],['Wartung Bestand',a.maintenance.old],['Wartung Wärmepumpe',a.maintenance.heatPump],
    ['Preisänderung Energie',a.escalation.energy]
  ];
};
export function assumptionTable() {
  return `<div class="assumptions"><table><caption>Startwerte der Modellrechnung</caption>
    <thead><tr><th>Größe</th><th>Wert</th><th>Herkunft</th></tr></thead>
    <tbody>${rows().map(([name,item])=>{
      const s=item.source;
      const isPercent=['Nutzungsgrad','p. a.'].includes(item.unit);
      const suffix=isPercent?'%'+(item.unit==='p. a.'?' p. a.':''):item.unit.replace('EUR','€');
      const value=item.unit==='JAZ'?num(item.value,1):unit(item.value*(isPercent?100:1),suffix,isPercent?0:item.value===.1223?4:item.value===.94?2:item.value<1?3:0);
      return `<tr><th scope="row">${name}</th><td>${value}</td><td>${item.model?'Modell · ':''}${s?`<a href="${s.url}">${s.label}</a> · ${s.date}<br>`:''}${item.note}</td></tr>`;
    }).join('')}</tbody></table></div>`;
}
export function costs(c) {
  const start=config.model.initialHouse,scenarios=c.client.scenarios;
  const base=scenarios[start],r=calculate(base);
  const fields=[
    ['gas-price','Gas','ct/kWh',1,35,assumptions.prices.gas.value*100,.01,2],
    ['oil-price','Heizöl','€/l',.1,3,assumptions.prices.oil.value,.01,2],
    ['tariff','Strom','ct/kWh',10,65,assumptions.prices.heatPump.value*100,.1,1],
    ['investment','Investition','€',0,60000,assumptions.investment.value,500,0]
  ];
  return `<section class="cost wrap" id="heizkosten">
    ${chapter(4,'Heizkosten')}
    <div class="cost-title"><h2>Was ändert sich <i>für Sie?</i></h2><p>Vergleichen Sie die laufenden Energiekosten. Wählen Sie ein fiktives Haus oder passen Sie die Werte selbst an.</p></div>
    <div class="examples" role="group" aria-label="Fiktive Häuser">${scenarios.map((s,i)=>press(i,`<span>${two(i+1)}</span><b>${esc(s.name)}</b> <small>${unit(s.area,'m²')} · ${s.fuel==='oil'?'Öl':'Gas'}</small>`,i===start)).join('')}</div>
    <p class="note" id="house-story">${esc(base.note)}</p>
    <div class="cost-grid">
      <div class="inputs">
        <label class="control"><span>Wohnfläche <b id="area-value">${unit(base.area,'m²')}</b></span>
          ${field('area','Wohnfläche',config.model.minArea,config.model.maxArea,base.area,5)}</label>
        <label class="control">Zustand
        <select id="insulation">${Object.entries({alt:'Altbau, unsaniert',partial:'Teilsaniert',new:'Neubau'}).map(([v,name])=>`<option value="${v}"${v===base.insulation?' selected':''}>${name}</option>`).join('')}</select></label>
        <div class="control"><span>Heizung heute</span><div class="switch" id="fuel" role="group" aria-label="Heizung heute">${press('gas','Gas',base.fuel==='gas')}${press('oil','Heizöl',base.fuel==='oil')}</div></div>
        <label class="control"><span>Angenommene JAZ <b id="jaz-value">${num(assumptions.jaz.value,1)}</b></span>
          ${field('jaz','Angenommene Jahresarbeitszahl',1.5,5.5,assumptions.jaz.value,.1)}</label>
        <details class="adjust"><summary>Preise und Investition ändern</summary>
          ${fields.map(([id,label,units,min,max,val,step,digits])=>`<label class="control"><span>${label} <b id="${id}-value">${unit(val,units,digits)}</b></span>${field(id,label,min,max,+val.toFixed(digits),step)}</label>`).join('')}
          <button type="button" class="under" id="reset-cost">Startwerte einsetzen</button>
        </details>
      </div>
      <div class="difference">
        <p id="saving-title">Mögliche ${r.yearlySaving<0?'Mehrkosten':'Ersparnis'} pro Jahr</p>
        <strong id="saving">${price(Math.abs(r.yearlySaving))}</strong>
        <span id="monthly">Im Schnitt ${price(Math.abs(r.yearlySaving)/12)} im Monat</span>
        <div class="meter"><div><b id="before-fuel">${base.fuel==='oil'?'Heizöl':'Gas'}</b><span id="before-price">${price(r.costOld)}</span></div><i></i></div>
        <div class="meter"><div><b>Wärmepumpe</b><span id="after-price">${price(r.costHP)}</span></div><i></i></div>
        <div class="consumption"><p id="demand"></p><p id="carbon"></p></div>
        <p class="note">Modellrechnung für Raumwärme. Ohne Warmwasser, Wartung und Anschaffung. Kein Angebot.</p>
      </div>
    </div>
    <p role="status" class="sr" id="cost-summary"></p>
    <details class="expand projection-cost">
      <summary>Wie sieht es über 20 Jahre aus?</summary>
      <div class="two-col"><div><h3 id="payback"></h3>
        <p>Verglichen werden die Gesamtkosten einer weiterlaufenden Heizung und einer neuen Wärmepumpe. Dieses Szenario berücksichtigt Anschaffung, Energie und Wartung.</p>
        <p id="cash"></p><p class="note">Beide Energiepreise steigen im Modell um 2 % pro Jahr. Ohne Förderung, Zinsen, Abzinsung, Ersatzgeräte und Restwert. Keine Prognose.</p>
      </div><div class="projection-figure">
        <div class="key"><span>Bestand</span><span>Wärmepumpe</span></div>
        <svg id="years" viewBox="0 0 560 302" role="img" aria-label="Gesamtkosten beider Heizungen über 20 Jahre"></svg>
        <label class="year-control">Jahr ${field('year','Jahr',0,20,20)} <b id="year-value">20</b></label><p id="annual"></p>
      </div></div>
    </details>
    <details class="expand">
      <summary>Rechenweg und Quellen</summary>
      <div class="two-col">
        <div><h3>So entsteht der Vergleich</h3><p id="equation"></p><p>Raumwärmebedarf geteilt durch den Nutzungsgrad ergibt den Brennstoffeinsatz. Bei der Wärmepumpe teilen wir durch die JAZ. Den Energieeinsatz multiplizieren wir mit dem jeweiligen Preis oder dem direkten CO₂-Faktor.</p></div>
        <div><h3>Grenzen der Rechnung</h3><p>Die drei Flächenwerte sind Annahmen für einzelne Häuser. Tarifdaten aus verschiedenen Zeiträumen lassen sich nur näherungsweise vergleichen. Die Rechnung erfasst keine Vorketten oder Herstellung und keine individuellen Grundpreise.</p>
          <p>Im Szenario startet die Wärmepumpe mit der Investition. Jedes Jahr kommen die Energieausgaben und die gleichbleibende Wartung dazu. Der Schnittpunkt ist das erste Jahr, in dem die Wärmepumpe insgesamt höchstens so viel kostet wie der Bestand.</p></div>
      </div>
      ${assumptionTable()}
      <a class="under" href="quellen.html#kosten">Alle Quellen</a>
    </details>
  </section>`;
}
