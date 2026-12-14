// Validate a public installer separately from its equipment evidence.
import { config } from '../assets/js/config.js';
import { cycleAt } from '../assets/js/pressure-enthalpy.js';
const check=(condition,text)=>{if(!condition)throw Error(text)};
const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
function plain(value,max,what) {
  check(typeof value==='string'&&value.trim().length>0&&value.length<=max&&!/[<>\p{Cc}\p{Cf}]/u.test(value),
    what+' must contain 1–'+max+' characters of plain text.');
}
export function installer(client) {
  check(client&&client.designer==='Juno Henseler','Preserve the author credit.');
  plain(client.name,18,'Installer name');plain(client.trade,32,'Trade');
  plain(client.intro,80,'Opening sentence');
  check(Array.isArray(client.scenarios)&&client.scenarios.length===3,'Provide three fictional houses.');
  for(const s of client.scenarios){
    plain(s?.name,26,'House');plain(s.note,230,'House description');
    check(['gas','oil'].includes(s.fuel)&&['alt','partial','new'].includes(s.insulation),'Unknown fuel or insulation.');
    check(Number.isInteger(s.area)&&s.area>=config.model.minArea&&s.area<=config.model.maxArea&&s.area%5===0,'Floor area must be a whole step of 5 m² within the calculator.');
  }
  if(client.base!==null){
    check(typeof client.base==='string'&&/^https:\/\/[a-z0-9.-]+(\/[a-z0-9._~-]+)*\/$/i.test(client.base)&&new URL(client.base).href===client.base,'Use a canonical HTTPS folder ending with / or null.');
  }
  check(/^[a-z0-9-]+\.svg$/.test(client.mark),'Expected a local SVG mark.');
  check(Array.isArray(client.editions)&&client.editions.length===3&&
    Object.keys(config.editions).every(k=>client.editions.includes(k)),'Choose an order for A, B and C.');
}
export function equipment({p,facts,table,model,parts,measurements,fit}) {
  check(p.status==='verified','Unverified product. Complete its evidence, geometry and cycle checks first.');
  check(p.product===facts.product&&p.manual===facts.manual.id&&facts.product.endsWith(p.short),'Product identification or manual mismatch.');
  check(/^https:\/\//.test(facts.manual.url)&&/^[a-f0-9]{64}$/.test(facts.manual.sha256),'Missing source URL or digest.');
  check(p.heatingMode===table.medium&&table.medium===facts.refrigerant.name&&table.medium==='R290','Supply a verified refrigerant model.');
  check(p.adapter==='vwl75-8.1'&&facts.manual.id==='8000041775_04'&&facts.product==='Vaillant aroTHERM plus VWL 75/8.1 A 230V',
    'This drawing and mechanical sequence have only been verified for VWL 75/8.1. Provide an adapter for the new unit.');
  check(table.parameters.airVolumeM3h===facts.general.maxAirM3h,'Machine and air model disagree.');
  check(fit.grid===108&&table.cycles.length===fit.grid&&fit.oracles.length===37&&fit.oracles.every(x=>Math.abs(x.deltaPct)<=1),'R290 oracle report failed.');
  for(const a of [2,7]){
    const reported=fit.manual.find(r=>r.name==='A'+a+'/W35');
    const cop=cycleAt(table,a,35).cop,rated=facts.heating['A'+a+'W35'].cop;
    check(reported?.reference===rated&&Math.abs(reported.model-cop)<.00001&&Math.abs(cop/rated-1)<=.1,'COP calibration out of date.');
  }
  for(const supply of [35,45,55])for(let t=-20;t<=15;t++){
    const c=cycleAt(table,t,supply);
    check(c.cop>1&&c.cop<c.carnot&&Math.abs(c.states[2].h-c.states[3].h)<.01,'Impossible cycle.');
  }
  const dims=Object.values(measurements);
  check(dims.length>=14&&dims.every(m=>Math.abs(m.mm-m.expected)<=2&&Math.abs(m.mm/m.expected-1)<=.01),'Missing or inaccurate dimensional proof.');
  for(const name of ['width','height','depth']){
    check(facts.envelope[name+'Mm']===measurements[name].expected,'Housing and evidence disagree · '+name);
  }
  check(equal(p.order,model.covers.map(x=>x.id))&&equal(facts.covers,model.covers),'Wrong removal order or cover description.');
  for(const c of model.covers){
    const bolts=Object.values(model.fasteners).filter(s=>s.belongs===c.id);
    check(equal(c.screws,c.screws.map((_,i)=>bolts.filter(s=>s.stage===i).length)),'Wrong screw bank · '+c.id);
  }
  check(parts.length===37&&model.paths.length===4&&model.poses.length===11,'Incomplete shot list or catalogue.');
  for(const part of parts) {
    check(model.isolation[part.id]?.span>0&&model.poses.some(p=>p.id===part.shot),'Missing inspection camera · '+part.id);
  }
  for(const pose of model.poses) {
    check(pose.pins.every(id=>parts.find(p=>p.id===id)&&pose.pinUV[id]?.every(v=>v>0&&v<1)),'Unregistered pin · '+pose.id);
  }
}
