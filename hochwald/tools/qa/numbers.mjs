// Recompute interactive figures independently from the displayed formulas.
import assert from 'node:assert/strict';
import { writeFile } from 'node:fs/promises';
import { project } from '../../site/project.mjs';
import { calculate,assumptions } from '../../assets/js/calculator.js';
import { soundAt,unit } from '../../assets/js/shared.js';
import { config } from '../../assets/js/config.js';
import { rolling } from '../../assets/js/sections.js';
import { zones } from '../../assets/js/thermal.js';
import { atStep,project as projectPoint,anchor } from '../../assets/js/mechanics.js';
const {model,client,house,facts,table,themes,zoneInks}=project();
const near=(x,y,tol=1e-6)=>assert(Math.abs(x-y)<tol,`${x} ≠ ${y}`);
const report={};
const {general:g,sound}=facts;
assert.deepEqual([g.operatingKg,g.maxAirM3h,g.maxRpm,facts.refrigerant.kg],[132,2300,620,.9]);
assert.deepEqual(model.covers.map(c=>c.screws),[[2],[2],[2],[5,3],[2]]);
assert.deepEqual(model.covers.map(c=>c.move),[[0,0,1],[1,0,0],[0,-1,0],[0,-1,0],[-1,0,0]]);
assert.equal(model.parts.length,37);
assert.equal(new Set(model.parts.map(p=>p.id)).size,37);
assert.deepEqual([config.model.nightPure,config.model.nightGeneral],[35,40]);
assert.deepEqual(house.sites.map(s=>s.q),[2,4,8]);
const scenarios=[46.8,57.4,49.4,47.6,46.2];
assert.deepEqual([sound.heatingErpDbA,sound.maxHeatingDbA,...Object.values(sound.quietAminus7W35DbA)],scenarios);
report.sound=house.sites.map((site,index)=>{
  const distance=Math.hypot((site.center[0]-house.window[0])*.001,(site.center[1]-house.window[1])*.001,(house.window[2]-house.sourceHeight)*.001);
  const levels=scenarios.map(l=>{
    const v=soundAt(house,site,l);
    near(v.r,distance);
    near(v.db,l+10*Math.log10([2,4,8][index])-10*Math.log10(4*Math.PI)-20*Math.log10(distance));
    return unit(v.db,'dB(A)',1);
  });
  return {site:site.id,distance:unit(distance,'m',2),levels};
});
let complete=0;
for(const fuel of ['gas','oil'])for(const insulation of ['new','partial','alt']){
  for(let area=config.model.minArea;area<=config.model.maxArea;area+=5){
    for(const jaz of [1.5,3,5.5]){
      const data=structuredClone(assumptions);
      data.jaz.value=jaz;
      const r=calculate({area,insulation,fuel},data);
      const heat=area*({alt:200,partial:80,new:55})[insulation];
      const old=heat/.7*(fuel==='gas'?.1223:.094),hp=heat/jaz*.262;
      near(r.heatDemand,heat);near(r.hpEnergy,heat/jaz);near(r.fuelEnergy,heat/.7);
      near(r.co2HP,heat/jaz*.344);near(r.co2Old,heat/.7*(fuel==='gas'?.183:.266));
      near(r.costOld,old);near(r.costHP,hp);near(r.yearlySaving,old-hp);
      let first=null;
      for(let y=0;y<=20;y++){
        const sum=(1.02**y-1)/.02;
        const conventional=old*sum+300*y,modern=25000+hp*sum+200*y;
        near(r.oldSeries[y],conventional);
        near(r.hpSeries[y],modern);
        if(modern<=conventional)first??=y;
      }
      assert.equal(r.breakEvenYear,first);
      complete++;
    }
  }
}
report.heating={cases:complete,annualComparisons:21*complete,examples:client.scenarios.map(s=>unit(calculate(s).yearlySaving,'€'))};
let error=0;
for(let i=0;i<36000;i++){
  const {x,y,tx,ty,tip}=rolling(i/100);
  error=Math.max(error,Math.abs(Math.hypot(x,tip-y)-118),Math.abs(Math.hypot(tx-x,ty-y)-118),Math.abs(Math.hypot(tx,ty)-161));
}
assert(error<1e-10);
report.roller={positions:36000,maxTangencyError:error};
let count=0,max=0;
for(const [i,pose] of model.poses.slice(0,10).entries()){
  const f=atStep(model,i);
  for(const id of pose.pins){
    const xy=projectPoint(f.camera,anchor(model,id,f));
    const err=Math.hypot(...xy.map((v,j)=>v-pose.pinUV[id][j]));
    max=Math.max(max,err);count++;
  }
}
report.anchors={count,maxNormalizedDelta:max};
assert(max<.001,`Label drift ${max}`);
for(const row of table.cycles){
  const [a,b,c,d]=row.states;
  const {lo,hi,table:map}=zones(row,themes.A.ramp,zoneInks);
  assert(lo<=Math.min(a.T,b.T,c.T,d.T)&&hi>=Math.max(a.T,b.T,c.T,d.T)&&hi>lo);
  assert.equal(map.length,256*64);
  near(row.cop,(b.h-c.h)/(b.h-a.h),.0005);
  near(row.balance.ambientKW*1000/(row.balance.air.rhoKgM3*row.balance.air.cpJkgK*(2300/3600)),row.balance.air.dropK,.0001);
}
report.thermalRows=table.cycles.length;
await writeFile('docs/qa/figures.json',JSON.stringify(report,null,2)+'\n');
console.log(report);
