"""Exercise the individual thermometer labels and repeat the supply change under CPU load."""
import os,json,statistics
from pathlib import Path
from playwright.sync_api import sync_playwright
from realtime import base,routes

values=r"""async()=>{
  const table=await (await fetch(document.documentElement.dataset.assets+'data/r290.json')).json();
  const temp=(number,digits=1)=>number.toLocaleString("de-DE",{minimumFractionDigits:digits,
    maximumFractionDigits:digits}).replace("-","−")+" °C";
  const pick=(group,value)=>document.querySelector(group+' [data-choice="'+value+'"]').click();
  const air=document.querySelector('#air');
  let visits=0,labels=0;
  pick(".subviews","diagram");
  for(let n=1;n<=4;n++){
    pick(".station-nav",n);
    const art=document.querySelector('#sketch svg');
    if(!art)throw Error('Missing drawing');
    for(const row of table.cycles){
      if(!document.querySelector('.flow-control [data-choice="'+row.flow+'"][aria-pressed=true]'))
        pick('.flow-control',row.flow);
      air.value=row.air;
      air.dispatchEvent(new Event('input',{bubbles:true}));
      if(art!==document.querySelector('#sketch svg'))throw Error("Diagram rebuilt during adjustment");
      const [a,b,c,d]=row.states.map(s=>temp(s.T));
      const target=[
        [temp(row.air,0),temp(row.air-row.balance.air.dropK)],
        [b,a],
        [b,temp(row.flow,0),c,temp(row.returnC,0)],
        [c,d]
      ][n-1];
      const seen=[...art.querySelectorAll('tspan')].map(e=>e.textContent);
      if(JSON.stringify(target)!==JSON.stringify(seen))throw Error([row.air,row.flow,n,target,seen]);
      if(document.querySelector('#cycle-temperature').textContent!==[a,b,c,d][n-1])throw Error('Wrong outlet');
      visits++;labels+=seen.length;
    }
  }
  return {visits,labels};
}"""
def visit(browser,site):
    errors=[]
    def phone(motion):
        page=browser.new_page(viewport=dict(width=390,height=844),is_mobile=True,has_touch=True,reduced_motion=motion)
        page.set_default_timeout(15000)
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.on('console',lambda msg:errors.append(msg.text) if msg.type=='error' else None)
        return page
    p=phone('reduce')
    url=base+routes[site]+'?gpu=off&station=2&reading=pro&shot=diagram#funktion'
    p.goto(url)
    p.wait_for_selector('#funktion[data-ready]')
    proof=p.evaluate(values)
    assert proof==dict(visits=432,labels=1080)
    # Fresh visit with normal motion. Measure actual trusted interactions without the lookup loop.
    p.close()
    p=phone('no-preference')
    cdp=p.context.new_cdp_session(p)
    cdp.send('Emulation.setCPUThrottlingRate',{'rate':4})
    p.goto(url)
    p.wait_for_selector('#funktion[data-ready]')
    p.evaluate('document.fonts.ready')
    p.wait_for_timeout(580)
    p.evaluate("""()=>{
      const durations=window.durations={};
      new PerformanceObserver(batch=>{
        for(const e of batch.getEntries()){
          if(e.interactionId && e.target?.closest('.flow-control'))
            durations[e.interactionId]=Math.max(durations[e.interactionId]||0,e.duration);
        }
      }).observe({type:'event',durationThreshold:16});
    }""")
    targets=[45,55,35]*6
    for target in targets:
        p.locator('.flow-control [data-choice="'+str(target)+'"]').click()
        p.wait_for_timeout(175)
        assert p.locator('.flow-control [aria-pressed=true]').get_attribute('data-choice')==str(target)
    p.wait_for_timeout(400)
    events=list(p.evaluate('window.durations').values())
    assert events and not errors,(events,errors)
    info={'edition':site,**proof,'clicks':len(targets),'observedMs':events,
          'medianObservedMs':statistics.median(events),'maximumObservedMs':max(events)}
    print(info,flush=True)
    p.close()
    return info
if __name__=='__main__':
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM','/usr/bin/chromium'),args=['--disable-gpu'])
        rows=[visit(browser,k)for k in 'ABC']
        version=browser.version
        browser.close()
    Path('docs/qa/controls.json').write_text(json.dumps({'chromium':version,
      'method':'Compare all 108 combinations at every station in the production page with reduced motion. In a separate normal-motion visit repeat 18 trusted supply control clicks at 390 × 844. CPU slowed four times. Event Timing with a 16 ms floor. This is a local sample.',
      'results':rows},indent=1)+'\n')
