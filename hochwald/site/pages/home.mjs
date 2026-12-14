import { shell } from '../components/common.mjs';
import { hero } from '../components/hero.mjs';
import { dissection, explorer } from '../components/dissection.mjs';
import { cycle } from '../components/cycle.mjs';
import { residence, costs } from '../components/house.mjs';
import { ending, consultation } from '../components/close.mjs';
import { config } from '../../assets/js/config.js';

export function home(c) {
  const title=c.keyName==='A'?'Kostenlose Website-Demo für Heizungsbetriebe':config.editions[c.keyName].headline+' · Wärmepumpen';
  const description=c.keyName==='A'?'Testen Sie die Website eines fiktiven Heizungsbetriebs. Wärmepumpe öffnen, Standort prüfen und Heizkosten vergleichen. Kostenlos und ohne Anmeldung.':'Öffnen Sie eine Luft-Wasser-Wärmepumpe. Entdecken Sie den Kältekreis und vergleichen Sie Standorte und Heizkosten. Eine interaktive Konzeptstudie von '+c.client.designer+'.';
  const page=hero(c)+dissection(c)+cycle(c)+residence(c)+costs(c)+ending()+explorer(c)+consultation();
  return shell(c,'index.html',title,description,page,{
    edition:c.keyName, view:c.p.view, ramp:c.themes.A.ramp,zoneInks:c.zoneInks, house:c.house, windows:c.windows, scenarios:c.client.scenarios,
    poses:c.shots.map(({id,pins,pinUV})=>({id,pins,pinUV})),
    legend:Object.fromEntries(c.parts.map(({id,label})=>[id,label])),
    hot:c.row.states[1].T,cold:c.row.evap
  });
}
