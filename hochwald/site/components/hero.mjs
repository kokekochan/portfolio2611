import { config } from '../../assets/js/config.js';
import { num, temp } from '../../assets/js/shared.js';
import { jump, esc, press, icon } from './common.mjs';

export function elevations(c,id) {
  const {envelope:e, mounts:m}=c.facts;
  const line=(d,cls='')=>`<path d="${d}" class="${cls}"/>`;
  const note=(x,y,n,a=0)=>`<text x="${x}" y="${y}" transform="rotate(${a} ${x} ${y})">${num(n)}</text>`;
  const dim=(d)=>`<path d="${d}" marker-start="url(#${id}-tip)" marker-end="url(#${id}-tip)"/>`;
  const span=(x,y,w,ref,n)=>line(`M${x} ${ref}V${y+(ref>y?-10:10)}M${x+w} ${ref}V${y+(ref>y?-10:10)}`,'witness')+dim(`M${x} ${y}h${w}`)+note(x+w/2,y-14,n);
  const height=(x,y,h,ref,n)=>line(`M${ref} ${y}H${x-10}M${ref} ${y+h}H${x-10}`,'witness')+dim(`M${x} ${y}v${h}`)+note(x-16,y+h/2,n,-90);
  const base=(x,w)=>`<rect x="${x}" y="965" width="${w}" height="22" stroke="none" fill="url(#${id}-hatch)"/>`+line(`M${x} 965h${w}`,'ground');
  const img=(name,x,y,w,h)=>`<image href="${c.path}assets/plans/view-${name}.webp" x="${x}" y="${y}" width="${w}" height="${h}"/>`;
  const axis=d=>line(d,'centerline');
  return `<div class="projection" data-projection>
    <svg viewBox="-185 -140 2050 1260" class="ortho" role="img" aria-label="Gehäusemaße in Millimetern. Breite ${num(e.widthMm)}, Höhe ${num(e.heightMm)}, Tiefe ${num(e.depthMm)}.">
      <defs>
      <marker id="${id}-tip" orient="auto-start-reverse" markerWidth="12" markerHeight="7" refX="10.6" refY="3.5"><path d="M0 0L11 3.5L0 7Z" stroke="none" fill="currentColor"/></marker>
      <pattern id="${id}-hatch" patternUnits="userSpaceOnUse" width="13" height="13" patternTransform="rotate(45)">${line('M0 0v15')}</pattern>
      </defs>
      <g class="front-view">
        ${img('front',-30,-32.5,1160,1030)}
        ${height(-92,0,965,-8,e.heightMm)}${span(0,-72,1100,-6,e.widthMm)}${base(-25,1150)}
        ${span(0,1073,180,996,m.outerOffsetMm)}${span(180,1073,740,996,m.spanMm)}${span(920,1073,180,996,m.outerOffsetMm)}
        ${axis('M16 460h660 M346 132v656')}<circle cx="346" cy="460" r="8" class="centerline"/>
      </g>
      <g class="side-view" transform="translate(1320)">
        ${img('side',-82.5,-32.5,615,1030)}${span(0,-72,450,-5,e.depthMm)}${base(-43,555)}
        ${span(-13.5,1073,477,996,m.largePitchMm)}${axis('M225 -32v990')}
      </g>
      <g class="top-view" style="display:none">
        ${img('top',-30,-65,1160,580)}${height(-92,0,450,-8,e.depthMm)}${span(0,-82,1100,-10,e.widthMm)}
        ${axis('M-28 225h1162M550 -35v520')}
      </g>
    </svg>
    <div class="switch view-controls" role="group" aria-label="Zeichnungsansicht">${press(0,'Vorne',true)}${press(1,'Rechts') }${press(2,'Oben')}</div>
  </div>`;
}

function photo(c,name,alt='',cls='') {
  const path=c.path+'assets/images/'+name;
  return `<picture class="${cls}"><source media="(max-width: 700px)" srcset="${path}-1200.webp"><img alt="${esc(alt)}" src="${path}-2400.webp" width="2400" height="1350" fetchpriority="${name.startsWith('a-')?'low':'high'}"></picture>`;
}
function thermal(c) {
  return `<div class="hero-photo visible-case">
    <template data-thermal-base>${photo(c,'a-hero','','key-plate')}</template>
    <div class="grade"></div>
    <div class="aperture" aria-hidden="true"><template data-thermal-overlay>${photo(c,'a-heat','','ir')}</template>
      <svg viewBox="-240 -240 480 480" fill="none" stroke="currentColor" stroke-width="1.5" class="dial">
      <circle r="221" stroke-width="2"/></svg></div>
    <div class="lens-target"></div>
    <svg class="probe" viewBox="0 0 1920 1080" aria-hidden="true"><polyline points="1571,426 1618,287 1698,287" fill="none" stroke="currentColor" stroke-width="1.7"/><g transform="translate(1571 426)"><circle r="11" fill="var(--base)" stroke="currentColor" stroke-width="2"/><circle r="5" fill="var(--hot)"/></g></svg>
    <div class="probe-value"><span>Heißgas · R290</span><strong>${temp(c.row.states[1].T)}</strong></div>
  </div>`;
}
function bench(c) {
  return `<section class="hero wrap" aria-labelledby="headline">
    <div class="paper-sheet">
      <div class="drawing-grid">${elevations(c,'hero')}</div>
      <div class="manifest">
        <p class="issue">Luft / Wasser</p>
        <h1 id="headline">Wärme<br> im Detail<em>.</em></h1>
        <p class="intro">${esc(c.client.intro)} ${config.editions.B.lead}</p>
        ${jump('#technik','Gerät öffnen','right')}
      </div>
    </div>
    <div class="title-block">
      <span><small>Referenzgerät</small>${c.facts.product}</span><span><small>Darstellung</small>Maßzeichnung in mm</span>
      <span><small>Ansicht</small><b class="view-label">Vorne und rechts</b></span>
      <span><small>Blatt</small><b><em>01</em> / 03</b></span>
      <a href="#technik" aria-label="Zur Zerlegung">${icon()}</a>
    </div></section>`;
}

function invitation(c) {
  return `<section class="hero welcome" aria-labelledby="headline">
    <div class="hero-copy">
      <p class="sample-label">${config.editions.A.lead}</p>
      <h1 id="headline">Ihre Website<br> <i>zum Testen.</i></h1>
      <p class="intro">So könnten Ihre Kunden eine Wärmepumpe von innen sehen, den Standort am Haus prüfen und ihre Heizkosten vergleichen.</p>
      <div class="try">
        <a href="#technik" class="action">Demo starten ${icon('down')}</a>
        <span>Ohne Anmeldung</span>
      </div>
    </div>
    <div class="art-fit">
      ${photo(c,'c-hero','Anthrazitfarbene Luft-Wasser-Wärmepumpe im Tageslicht.','daylight')}
      ${thermal(c)}
    </div>
    <div class="legend">
      <div class="reference"><span>Referenzgerät</span> ${c.facts.product}</div>
      <div class="thermal-controls">
        <a class="method" href="quellen.html#waermebild">Modell, keine Messung</a>
        <span class="scale" role="img" aria-label="Temperaturskala von null bis sechzig Grad Celsius">0 °C <i></i> 60 °C</span>
        <button id="infrared" type="button" aria-pressed="false"><i></i>Wärmebild</button>
      </div>
    </div>
  </section>`;
}
export function hero(c) {
  if(c.keyName==='B')return bench(c);
  if(c.keyName==='A')return invitation(c);
  return `<section class="hero" aria-labelledby="headline">
    <div class="art-fit"><div class="hero-photo">${photo(c,'c-hero','Außeneinheit auf einem hellen Podest im Streiflicht.','key-plate')}<div class="studio-passes"></div><div class="grade"></div></div></div>
    <div class="hero-copy wrap">
      <h1 id="headline">Wärme<br> <i>aus Luft.</i></h1>
      <p class="intro">${esc(c.client.intro)}<br> ${config.editions.C.lead}</p>
      ${jump('#technik','Ein Blick ins Innere')}
    </div>
    <div class="legend wrap">
      <div class="reference"><span>Abb. 01</span> ${c.facts.product}</div>
      <button class="light" type="button" aria-pressed="false">Licht bewegen ${icon('right')}</button>
    </div></section>`;
}
