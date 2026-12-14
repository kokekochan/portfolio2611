import { two } from '../../assets/js/shared.js';
import { chapter, icon, consult, close, press } from './common.mjs';

const path=[
  ['Hausbesuch','Wir sehen uns Heizflächen, Dämmung, Verbrauch und den möglichen Aufstellort an.','M4 23 24 6l20 17M10 19v22h28V19M21 41V27h7v14'],
  ['Heizlast','Wir ermitteln nach DIN EN 12831, welche Leistung die Räume an einem kalten Tag benötigen.','M9 35V9h30v26H9M9 22h19m0-13v13m-9 0v13M6 41h36M7 39v4m34-4v4'],
  ['Auslegung','Wir wählen Gerät und Heizflächen so, dass möglichst niedrige Vorlauftemperaturen genügen.','M5 38h38M9 7v35M10 34 39 9M9 24l30 8M26 19v19M23 20a3 3 0 1 0 6 0 3 3 0 1 0-6 0'],
  ['Einbau','Wir stellen das Gerät auf und verbinden Heizkreis, elektrische Anschlüsse und Regelung.','M4 12h40v25H4ZM9 37v4h5v-4m20 0v4h5v-4M23 24a7 7 0 1 1-14 0 7 7 0 1 1 14 0M28 12v25m5-18h6'],
  ['Hydraulischer Abgleich','Wir stellen die Wassermengen für die einzelnen Räume ein.','M6 7v34m36-34v34M6 13h36M6 24h36M6 35h36M16 9v8m13 3v8m-8 3v8'],
  ['Einregulierung','Gemeinsam prüfen wir die Raumtemperaturen und passen die Heizkurve im Betrieb an.','M5 12h38M5 24h38M5 36h38M17 7v10M32 19v10M12 31v10']
];
const faq=[
  ['Funktioniert das auch im Altbau?','Das hängt von der Heizlast und den Heizflächen ab. Wir prüfen für jeden Raum, welche Vorlauftemperatur an kalten Tagen ausreicht. Größere Heizkörper oder bessere Dämmung können den Bedarf senken.'],
  ['Brauche ich eine Fußbodenheizung?','Auch ausreichend große Heizkörper können mit niedrigen Wassertemperaturen arbeiten. Entscheidend ist, ob ihre Wärmeleistung für den jeweiligen Raum ausreicht.'],
  ['Was passiert bei Frost?','Auch kalte Luft enthält nutzbare Wärme. Bei feuchter Witterung kann der Verdampfer vereisen. Zum Abtauen kehrt das gezeigte Gerät den Kältekreis kurz um und entnimmt der Heizungsanlage Wärme.'],
  ['Wie laut wird es vor dem Fenster?','Schallleistung und Schalldruck sind verschiedene Größen. Der Pegel am Fenster hängt unter anderem von Abstand, Betriebsart und Reflexionen ab. Die Schätzung oben ist ein erster Vergleich. Vor dem Einbau braucht es eine Prüfung des Standorts.'],
  ['Was ist R290?','R290 ist die Bezeichnung für Propan als Kältemittel. Es ist brennbar. Der Fachbetrieb berücksichtigt bei der Aufstellung die Schutzbereiche der Montageanleitung. Die Zeichnungen hier sind keine Arbeitsanweisung.'],
  ['Gilt die Ersparnis auch für mein Haus?','Die Rechnung verwendet Modellwerte. Für eine belastbare Einschätzung brauchen wir unter anderem Ihren Verbrauch, Ihre Tarife und die Heizlast. Der COP eines einzelnen Betriebspunkts sagt nicht, wie viel Strom Ihre Heizung im Jahr braucht.']
];
export function ending() {
  return `<section class="service wrap">
    <h2>Vom ersten Besuch <i>bis zum Betrieb.</i></h2>
    <ol>${path.map(([title,text,d],i)=>`<li><div><span>${two(i+1)}</span><svg aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" viewBox="0 0 48 48"><path d="${d}"/></svg></div><h3>${title}</h3><p>${text}</p></li>`).join('')}</ol>
    <a class="under note" href="quellen.html#planung">Grundlagen der Planung</a>
  </section>
  <section id="faq" class="questions wrap"><div>${chapter(5,'FAQ')}<h2>Häufige <i>Fragen.</i></h2></div>
    <div>${faq.map(([q,a])=>`<details class="expand"><summary>${q}</summary><p>${a}</p></details>`).join('')}</div>
  </section>
  <section class="contact"><div class="wrap"><h2>Und bei <i>Ihnen?</i></h2>
    <p>Probieren Sie ein Erstgespräch aus. Die Demo läuft nur in Ihrem Browser.</p>
    ${consult('Beratung simulieren')}
    <small>Keine Anfrage. Keine Datenerfassung.</small>
  </div></section>`;
}
export function consultation() {
  return `<dialog id="consultation" aria-labelledby="consult-title">
    <div class="dialog-head"><span class="micro">Beratung · Demo</span>${close('Beratung schließen')}</div>
    <h2 id="consult-title">Was möchten Sie klären?</h2>
    <p>Wählen Sie ein Thema für Ihr fiktives Erstgespräch.</p>
    <div class="consult-topics" role="group" aria-label="Thema">
      ${['Heizkörper behalten','Standort finden','Kosten einordnen'].map((s,i)=>press(i,s,!i)).join('')}
    </div>
    <div class="advice"><h3>Das würden wir gemeinsam prüfen</h3><p id="advice-text"></p>
      <a class="under" id="advice-link" href="#haus">Zum Haus</a>
    </div>
    <p class="note">Sie senden keine Daten und buchen keinen Termin.</p>
    <button class="consult" type="button" data-dismiss>Demo beenden ${icon()}</button>
  </dialog>`;
}
