import { config } from '../../assets/js/config.js';
import { cycleAt } from '../../assets/js/pressure-enthalpy.js';
import { num, temp, unit, two } from '../../assets/js/shared.js';
import { json } from '../project.mjs';
import { assumptionTable, soundLink, taLink } from '../components/house.mjs';
import { esc, image, jump, shell } from '../components/common.mjs';

const block=(n,id,title,body)=>`<section class="record" id="${id}"><h2><span>${two(n)}</span>${title}</h2><div class="record-body">${body}</div></section>`;
const link=(url,copy)=>`<a href="${url}">${copy}</a>`;
const intro=(kicker,head,lead)=>`<div class="wrap reading"><div class="leaf-head">
  <p class="issue">${kicker}</p><h1>${head}</h1><p>${lead}</p></div>`;
const end=`<div class="leaf-end">${jump('index.html','Zurück zur Wärmepumpe','left')}</div></div>`;
const date=s=>s.split('-').reverse().join('.');
const dl=items=>`<dl class="facts">${items.map(([a,b])=>`<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl>`;
const proof=(c,air)=>{
  const calc=cycleAt(c.table,air,35).cop;
  const orig=c.facts.heating['A'+air+'W35'].cop;
  return [`A${air}/W35`,`COP ${num(calc,2)} im Modell · ${num(orig,2)} laut Anleitung · ${calc>orig?'+':''}${num((calc/orig-1)*100,2)} %`];
};

export function sources(c) {
  const {facts:f,p,table}=c;
  const g=f.general,r=f.refrigerant,s=f.sound,e=f.envelope;
  const params=table.parameters;
  const a=cycleAt(table,7,35);
  const local=(file,text)=>link(c.path+'assets/licenses/'+file+'.txt',text);
  const fonts=json('tools/directions/fonts/sources.json');
  const facts=dl([
    ['Breite × Höhe × Tiefe',`${num(e.widthMm)} × ${num(e.heightMm)} × ${num(e.depthMm)} mm · S. 21, 47`],
    ['Gewicht',`${g.operatingKg} kg betriebsbereit · ${g.packedKg} kg verpackt · S. 47`],
    ['Gehäuse',`RAL ${g.ral} · S. 47`],
    ['Anschlüsse',`${f.ports.thread} · Höhe ${f.ports.zMm} mm · Abstand ${f.ports.spacingMm} mm · S. 9, 22, 47`],
    ['Befestigung',`${f.mounts.spanMm} mm quer · längs ${f.mounts.largePitchMm} oder ${f.mounts.smallPitchMm} mm · S. 22, 26`],
    ['Ventilator',`${g.fans} Stück · ${g.fanW} W · max. ${g.maxRpm} U/min · max. ${num(g.maxAirM3h)} m³/h · S. 47`],
    ['Wasser im Heizbetrieb',`${g.waterC[0]} bis ${temp(g.waterC[1],0)} · S. 47`],
    ['Außenluft im Heizbetrieb',`${num(f.limits.heatingAirC[0])} bis ${temp(f.limits.heatingAirC[1],0)} · Grenzen je nach Vorlauf · S. 10–11`],
    ['Kältemittel',`${unit(r.kg,'kg',2)} ${r.name} (Propan) · max. ${unit(r.maxBar,'bar',1)} · S. 48`],
    ['Kompressor',`${r.compressor} · ${r.oil} · S. 48`],
    ['EN 14511',`A7/W35 · ${unit(f.heating.A7W35.kW,'kW',2)} · COP ${num(f.heating.A7W35.cop,2)}<br>A2/W35 · ${unit(f.heating.A2W35.kW,'kW',2)} · COP ${num(f.heating.A2W35.cop,2)} · S. 48`]
  ]);
  const body=intro('Verzeichnis · '+date(p.sourceDate),'Quellen <i>und Modell.</i>','Woher die Zahlen kommen, was die Zeichnungen zeigen und welche Annahmen in die Rechnung einfließen.')+
    block(1,'geraet', 'Referenzgerät',`<h3>${f.product}</h3>
      <p>${link(f.manual.url,'Installations- und Wartungsanleitung '+f.manual.id+' (PDF)')}, ${date(f.manual.date)}. In den Tabellen gilt die Spalte für ${p.short}. Ergänzend die ${link(f.productUrl,'Produktseite des Herstellers')}.</p>
      ${facts}
      <p>Die Bezeichnungen folgen den Abbildungen auf S. 9–10. Die Reihenfolge der Verkleidung und das Profil ${f.driver.profile} stehen auf S. 28–29. Die Anleitung zeigt insgesamt 16 Schrauben. Am Gitter sind es zuerst fünf und dann drei. Das Funktionsschema steht auf S. 8, die Enteisung auf S. 11 und das Leitungsschema auf S. 43.</p>
      <p>Das Modell zeigt die Konstruktionsidee. Blechstärke, Lamellenabstand, Lage im Inneren, Schraubenweg und Verlauf der Leitungen sind geschätzt. Für Arbeiten am Gerät ist die Anleitung des Herstellers maßgeblich.</p>`)+
    block(2,'waermebild','Farben und Temperaturen',`<div class="swatch"><span>0 °C</span><i></i><span>60 °C</span></div>
      <p>Die Lupe zeigt eine berechnete Ansicht des Kältemittels bei 7 °C Außenluft und 35 °C Vorlauf. Es verdampft bei ${temp(a.evap)} und verlässt den Kompressor mit ${temp(a.states[1].T)}. Die Skala reicht von Violett bis Hellgelb. Zunehmende Helligkeit steht für höhere Temperatur.</p>
      <p>Die eingefärbten Bauteile helfen bei der Orientierung. Die Darstellung liefert keine Messung der Oberflächen. Der Regler im Kältekreis ändert die Werte dort. Das Titelbild behält seinen Betriebspunkt.</p>`)+
    block(3,'modell','Kältekreis',`<h3>Modell, keine Messung</h3>
      <p>${link('https://coolprop.org/fluid_properties/fluids/n-Propane.html','CoolProp 8.1.0')} liefert die Stoffwerte für Propan mit dem HEOS-Modell. Die Tabelle enthält ${num(table.cycles.length)} Punkte von −20 bis +15 °C in Schritten von 1 K. Der Vorlauf beträgt 35, 45 oder 55 °C. Die Berechnung verwendet absolute Drücke.</p>
      ${dl([['Verdampfen',`Außenluft − ${params.evaporatorApproachK} K · Überhitzung ${params.superheatK} K`],
        ['Verflüssigen',`Vorlauf + ${params.condenserApproachK} K · Unterkühlung ${params.subcoolingK} K`],['Verdichten','Isentroper Wirkungsgrad '+num(params.isentropicEfficiency,2)],
        ['Entspannen','Isenthalp · h₄ = h₃'],['Heizleistung pro Antriebsleistung','COP = (h₂ − h₃) / (h₂ − h₁)'],proof(c,7),proof(c,2)])}
      <p>Die Punkte bezeichnen die Austritte von Verdampfer, Kompressor, Verflüssiger und Ventil. Die Linie im log p-h-Diagramm zeigt den thermodynamischen Weg. Die Animation verwendet einen eigenen Zeitmaßstab. Ihre Teilchen veranschaulichen den Massenstrom. Druckverluste, Hilfsenergie, Teillast und Abtauphasen fehlen in der COP-Rechnung. Die zwei Prüfwerte bestätigen nur die Größenordnung.</p>
      <h3>Wie stark kühlt die Luft ab?</h3>
      <p>Für den Vergleich setzen wir 1 kW Antriebsleistung und den maximalen Volumenstrom von ${num(params.airVolumeM3h)} m³/h an. Die Temperaturdifferenz ergibt sich aus der aufgenommenen Wärmeleistung geteilt durch Luftdichte, spezifische Wärmekapazität und Volumenstrom in m³/s.</p>
      <p class="formula">ΔT = Q̇<sub>Luft</sub> / (ρ · c<sub>p</sub> · V̇)</p>
      <p>Bei A7/W35 ergibt das im Modell ${unit(a.balance.air.dropK,'K',2)}. Dichte und Wärmekapazität berechnen wir für trockene Luft bei ${num(params.airPressurePa)} Pa. Die Wasserspreizung beträgt im Modell ${params.waterSpreadK} K. Luftfeuchte und Vereisung ändern das Ergebnis im Betrieb.</p>`)+
    block(4,'schall','Schall am Fenster',`<p>Die Schallleistung nach EN 12102-1 stammt aus Anhang E, S. 49. Heizen nach ErP ergibt ${unit(s.heatingErpDbA,'dB(A)',1)}, das Maximum im Heizbetrieb ${unit(s.maxHeatingDbA,'dB(A)',1)}. Für A−7/W35 nennt die Anleitung im leisen Betrieb bei 40, 50 und 60 % jeweils ${Object.values(s.quietAminus7W35DbA).map(x=>num(x,1)).join(' / ')} dB(A).</p>
      <p>Die freie Ausbreitung einer Punktquelle dient als Schätzung. Wir setzen für Boden, Wand und Ecke die Richtfaktoren Q = 2, 4 und 8 an. Die fiktive Quelle liegt in ${unit(c.house.sourceHeight,'mm')} Höhe, der Immissionsort ${unit(c.house.window[2],'mm')} hoch und 0,5 m vor dem Fenster. Die Strecke ist räumlich. Der Grundriss zeigt nur die Projektion.</p>
      <p class="formula">L<sub>p</sub> = L<sub>WA</sub> + 10 · log₁₀(Q / (4π · r²))</p>
      <p>${link(taLink,'TA Lärm')} Nr. 6.1 e und f nennt nachts 40 dB(A) für allgemeine und 35 dB(A) für reine Wohngebiete. Zum Messort siehe Anhang A.1.3. Maßgeblich ist die vollständige Beurteilung vor Ort. ${link(soundLink,'Schallrechner des Bundesverbands Wärmepumpe')}.</p>`)+
    block(5,'kosten','Heizkosten',`<p>Die Häuser und Eingaben sind fiktiv. Die Energiekosten beruhen auf unterschiedlichen Datenständen. Über 20 Jahre kommt die Wartung dazu. Das Szenario ist undiskontiert. CO₂-Kosten werden nicht doppelt addiert.</p>${assumptionTable()}
      <p>Die Gasrechnung verwendet den Brennwert. Das UBA unterscheidet dafür eigene Faktoren. Beim Heizöl rechnen wir mit dem Heizwert. Für Strom gilt die Schätzung für 2025. Alle Faktoren erfassen direktes CO₂ ohne Vorketten.</p>`)+
    block(6,'planung','Planung',`<p>${link('https://www.waermepumpe.de/werkzeuge/heizlastrechner/','BWP zur Heizlast nach DIN EN 12831-1')} · ${link('https://www.co2online.de/energie-sparen/heizenergie-sparen/hydraulischer-abgleich/','co2online zum hydraulischen Abgleich')} · ${link(assumptionSource(),'Verbraucherzentrale zu Heizflächen und JAZ')}. Die Leistungszahl an einem Punkt folgt EN 14511. Für die Saison gilt EN 14825. Die Anleitung verweist auf S. 47 auf das Prüfverfahren.</p>`)+
    block(7,'lizenzen','Werkzeuge und Rechte',`<h3>Gestaltung und Bilder</h3>
      <p>Konzept und Art Direction von Juno Henseler. Umsetzung mit KI-Agenten in Codex unter ihrer Leitung. Eigene Rekonstruktion, Zeichnungen, Materialien und Hausmodelle. Die Herstellerunterlagen dienten nur als Referenz. Alle Ansichten sind Renderings oder eigene Grafiken.</p>
      <p>Reflexionslicht aus ${link('https://polyhaven.com/a/studio_small_09','Studio Small 09 von Sergej Majboroda')} über Poly Haven, ${link('https://polyhaven.com/license','CC0')}. Für den Browser ist die Lichtkarte verkleinert.</p>
      <h3>Lokale Schriften</h3><p>Für die Webfassungen haben wir Zeichensätze und Achsen reduziert und die Kopien umbenannt. Alle stehen unter SIL OFL 1.1.</p>
      <ul>${Object.values(fonts).map(x=>`<li>${local(x.notice.slice(0,-4),x.family+' · Lizenz')} · ${link(x.url,'Original')}</li>`).join('')}</ul>
      <h3>Software im Browser</h3>
      <ul><li>${local('three-MIT','three.js 0.187.0 · MIT')} · ${local('meshoptimizer-MIT','meshoptimizer · MIT')}</li>
        <li>${local('basis-Apache-2.0','Basis Universal · Apache 2.0')} · ${local('ktx-parse-MIT','ktx-parse · MIT')}</li>
        <li>${local('zstd-BSD','Zstandard · BSD')} · ${local('zstddec-MIT','zstddec · MIT')}</li>
        <li>${local('ltc','LTC · Lizenz')} · Eric Heitz, Jonathan Dupuy, Stephen Hill und David Neubelt. Real-Time Polygonal-Light Shading with Linearly Transformed Cosines. ACM Transactions on Graphics 35(4), 2016.</li>
      </ul>
      <p>Die weiteren Werkzeuge für Modell, Berechnung und Prüfung stehen im ${link('making-of.html#werkzeug','Making-of')}. ${link('hinweis.html#rechte','Nutzung und Urheberrecht')}.</p><p>${p.trademark}</p>`)+end;
  return shell(c,'quellen.html','Quellen und Modell','Daten, Rechenwege und Lizenzen der unabhängigen Wärmepumpenstudie.',body);
}
import { sources as tariffs } from '../../assets/js/calculator.js';
const assumptionSource=()=>tariffs.jaz.url;

export function making(c) {
  const {facts:f,p}=c;
  const measures=Object.values(json(p.geometry).measurements);
  const peak=Math.max(...measures.map(x=>Math.abs(x.deviationPct)));
  const body=intro('Making-of · Juno Henseler','Vom Maß <i>zum Modell.</i>','Was lässt sich aus einer Montageanleitung sicher rekonstruieren? Und wie zeigt man die Wärme, die durch ein Kupferrohr fließt?')+
    `<figure class="wide-shot">${image(c,'units/spread.webp','Die Verkleidung, der Luftweg und die rechts angeordnete Kompressorbaugruppe in der Explosionsansicht.','','width="1536" height="1080"')}<figcaption>${f.product} · Eigene Rekonstruktion</figcaption></figure>`+
    block(1,'wahl','Warum dieses Gerät?',`<p>${p.reason}</p>
      <p>Der Bundesverband Wärmepumpe nennt in seiner ${link('https://www.waermepumpe.de/fileadmin/user_upload/2026-03-30_BWP-Branchenstudie_2026_final.pdf','Branchenstudie 2026 (PDF)')} für 2025 rund 299.000 verkaufte Heizungswärmepumpen in Deutschland. Der Anteil am Wärmeerzeugermarkt lag bei 48 %. Eine offizielle Absatzstatistik für einzelne Modelle liegt uns nicht vor. Die Auswahl ist eine gestalterische Entscheidung.</p>`)+
    block(2,'geometrie','Welche Maße stimmen?',`<p>Die Außenmaße, die Anschlussachsen und die Fußabstände stammen aus der ${link(f.manual.url,'Montageanleitung')}. Im Modell entspricht eine Einheit einem Meter. Wir prüfen die Geometrie in Millimetern.</p>
      <p>Über ${measures.length} dokumentierte Maße beträgt die größte relative Abweichung ${num(peak,3)} %. Die nominelle Tiefe von 450 mm schließt die rückseitige Abdeckung nicht ein. Die Draufsicht ist über den gespiegelten Grundriss registriert. Die Anleitung zeigt nur die Unterseite. Die Form des Deckels bleibt eine Annäherung.</p>
      <figure class="evidence">${image(c,'proof/front.png','Orthogonale Frontansicht mit Nennmaßen und rekonstruierten Kanten.')}<figcaption>Prüfblatt der eigenen Geometrie. Die Herstellerzeichnung bleibt außerhalb der Website.</figcaption></figure>
      <p>${[['right','Rechts'],['top','Oben'],['bottom','Unterseite'],['rear','Rückseite']].map(([key,v])=>link(c.path+'assets/proof/'+key+'.png',v)).join(' · ')}</p>
      <p>Der Sitz der Baugruppen folgt der Legende. Schlauchwege, Blechfalze, Schraubengeometrie und die Anordnung auf den Platinen sind freie Rekonstruktionen. Das Blatt ist keine Fertigungszeichnung.</p>`)+
    block(3,'licht','Material und Bewegung',`<p>Raues Blech, Kunststoff und gebürstetes Metall reagieren unterschiedlich auf dieselbe Lichtkante. Für die Studie haben wir die Teile in Blender gebaut, in Cycles beleuchtet und das Ergebnis mit der Echtzeitansicht verglichen.</p>
      <figure class="evidence">${image(c,'proof/calibration.jpg','Kalibrierung der Cycles-Ansicht und des Browser-Modells bei gleichem Blickwinkel.')}<figcaption>Vergleich der Lichtwirkung. Besonders auf dem Deckel bleiben Glanzunterschiede sichtbar.</figcaption></figure>
      <p>Beim Öffnen drehen die Schrauben vor dem Blech heraus. Beim Gitter geschieht das in zwei Gruppen. Greift die Darstellung auf vorberechnete Ansichten zurück, stehen alle Schritte und Bezeichnungen einzeln zur Verfügung.</p>`)+
    block(4,'temperatur','Wie entsteht die Wärme?',`<p>CoolProp berechnet Druck, Temperatur und Enthalpie an jedem Betriebspunkt. Im Browser teilen sich Zeichnung, Rohrweg und Diagramm eine Uhr. Die Lupe übersetzt die berechneten Temperaturen in einen Farbverlauf.</p>
      ${dl([proof(c,7),proof(c,2)])}<p>${link('quellen.html#modell','Zu den Modellgrenzen und Annahmen')}</p>`)+
    block(5,'werkzeug','Produktion',`<h3>Konzept und Art Direction</h3>
      <p>Juno Henseler. Umsetzung mit KI-Agenten in Codex unter ihrer Leitung. Drei Ansichten derselben technischen Grundlage.</p>
      <ul>
        <li>Blender 5.3.1 mit bpy und Cycles (GPL), Open Image Denoise (Apache 2.0), OpenEXR (BSD) und OpenColorIO (BSD).</li>
        <li>Python (PSF), CoolProp 8.1.0 (MIT), NumPy (BSD), Pillow (HPND), OpenCV (Apache 2.0) und ModernGL (MIT).</li>
        <li>glTF Transform 4.5.1 (MIT), KTX-Software 4.4.2 (Apache 2.0), Meshopt und Basis Universal.</li>
        <li>HTML, CSS und JavaScript. Node.js (MIT), esbuild (MIT) und FontTools (MIT). WebGPU mit WebGL 2 als Alternative.</li>
        <li>Playwright, Chromium, SwiftShader, Lighthouse, axe-core und FFmpeg für Tests und Aufnahmen. Die verwendeten Programme bleiben außerhalb der Website.</li>
      </ul>
      <p>${link('quellen.html#lizenzen','Schriften, Software und Lizenztexte')}</p>`)+end;
  return shell(c,'making-of.html','Making-of','Wie Juno Henseler die Wärmepumpe als 3D-Modell, Schnittzeichnung und interaktive Studie entwickelt hat.',body);
}

export function notice(c) {
  const body=intro('Hinweis','Über <i>die Studie.</i>',esc(c.client.name)+' '+esc(c.client.trade)+' ist ein fiktiver Fachbetrieb. Diese Website ist eine Arbeitsprobe von Juno Henseler.')+
    block(1,'konzept','Unabhängige Arbeit',`<p>${c.p.trademark}</p>
      <p>Das Gerät dient der Erklärung. Es gibt keine Angebote, Aufträge, Terminbuchungen oder echten Kundenprojekte. Die Animation ist keine Montageanleitung. Die Rechnungen ersetzen keine Fachplanung.</p>`)+
    block(2,'daten','Keine Datenerfassung',`<p>Die Demo verwendet keine Analysewerkzeuge, Werbedienste oder extern eingebundenen Schriften. Die Eingaben bleiben im aktuellen Browserfenster. Eine Beratung löst keine Anfrage aus. Die Seite setzt keine Cookies.</p>
      <p>Beim Abruf über einen Webserver erhält der jeweilige Betreiber technisch notwendige Verbindungsdaten. Bei GitHub Pages gelten die ${link('https://docs.github.com/de/site-policy/privacy-policies/github-general-privacy-statement','Datenschutzhinweise von GitHub')}. Externe Quellen öffnet Ihr Browser erst, wenn Sie den jeweiligen Link wählen.</p>`)+
    block(3,'rechte','Urheberrecht',`<h3>© 2026 Juno Henseler (Karaya). Alle Rechte vorbehalten.</h3>
      <p>Diese Arbeitsprobe dient der Ansicht. Die Vorführung überträgt keine Nutzungsrechte. Eine Übernahme geschützter eigener Beiträge, auch in Teilen, eine Bearbeitung, Weitergabe oder Veröffentlichung erfordert vorherige schriftliche Zustimmung.</p>
      <p>Das gilt für die geschützte Gestaltung, Texte, Auswahl, Anordnung, Grafiken, 3D-Darstellungen, Animationen und Programmcode. Gesetzlich erlaubte Nutzungen und bereits eingeräumte Rechte bleiben unberührt.</p>
      <p>Technische Fakten, bloße Ideen und rein maschinell erzeugte Bestandteile sind davon ausgenommen. Für freie Schriften, Software und weitere Inhalte Dritter gelten deren jeweilige Lizenzen.</p>
      <p>${link(c.path+'RIGHTS.txt','Deutsche und englische Fassung')} · ${link('quellen.html#lizenzen','Rechte Dritter und Lizenzen')}</p>`)+end;
  return shell(c,'hinweis.html','Hinweis und Rechte','Konzept, Datenschutz und Nutzungsrechte der interaktiven Studie von Juno Henseler.',body);
}
