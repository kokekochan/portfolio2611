"""Exercise the data, live chart and controls independently from the production site."""
from pathlib import Path
import json
from playwright.sync_api import sync_playwright
from fixtures import fixtures,ORIGIN,CHROME
ROOT=Path(__file__).resolve().parents[2]
QA=ROOT/'_work/qa'
QA.mkdir(parents=True,exist_ok=True)
URL=ORIGIN+'tools/qa/cycle.html'
errors=[]
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=CHROME)
    p=browser.new_page(viewport=dict(width=1170,height=1000))
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.on('console',lambda m:errors.append(m.text) if m.type=='error' else None)
    p.on('request',lambda r:errors.append(r.url) if not r.url.startswith(ORIGIN) else None)
    fixtures(p)
    p.goto(URL)
    p.wait_for_function('!!window.check')
    assert p.locator('#cop').inner_text()=='COP 4,91'
    p.screenshot(path=QA/'cycle-test.png',full_page=True)
    p.locator('article').screenshot(path=ROOT/'docs/qa/diagram.png')
    result=p.evaluate("""()=>{
      const {data,draw,cycleAt,update}=window.check;
      const cursor=document.querySelector('[data-cursor]');
      let samples=0;
      const svg=document.querySelector('svg');
      const bbox=svg.getBBox();
      if(bbox.x<0||bbox.y<0||bbox.x+bbox.width>600||bbox.y+bbox.height>355)throw Error('overflow');
      for(const row of data.cycles){
        if(cycleAt(data,row.air,row.flow)!==row)throw Error('sort');
        for(let i=1;i<=4;i++){
          for(let t=0;t<=100;t++){
            const result=draw(row,i,t/100);
            if(!Number.isFinite(result.h+result.p+result.T)||!result.phase)throw Error('state');
            if(t===0&&result!==row.states[(i+2)%4])throw Error('inlet');
            if(t===100&&result!==row.states[i-1])throw Error('outlet');
            const m=cursor.transform.baseVal.getItem(0).matrix;
            const x=52+(result.h-90)*525/690,y=294-Math.log(result.p/1.4)*252/Math.log(50/1.4);
            if(m.e<52||m.e>577||m.f<42||m.f>294||Math.hypot(m.e-x,m.f-y)>.01)throw Error('dot');
            if(svg.querySelector('path[d*=NaN]'))throw Error('path');
            samples++;
          }
        }
      }
      update();
      return {cases:data.cycles.length,cursorSamples:samples};
    }""")
    for w in [1170,375,768]:
        p.set_viewport_size(dict(width=w,height=880))
        p.emulate_media(reduced_motion='reduce' if w!=1170 else 'no-preference')
        for flow in [35,45,55]:
            p.locator(f'input[name=flow][value="{flow}"]').check()
            for key,air in [('Home',-20),('End',15)]:
                p.locator('#air').press(key)
                actual=p.locator('#cop').inner_text()
                expected=p.evaluate(f'check.cycleAt(check.data,{air},{flow}).cop.toFixed(2)')
                assert actual=='COP '+expected.replace('.',',')
                for i in range(4):
                    p.locator('button').nth(i).press('Enter')
                    assert p.locator('button').nth(i).get_attribute('aria-pressed')=='true'
                    p.locator('#position').press('Home')
                    p.locator('#position').press('End')
                assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
        p.locator('input[value=basic]').check()
        assert p.locator('article').is_hidden() and p.locator('#sentence').is_visible()
        p.locator('input[value=detail]').check()
        assert p.locator('article').is_visible()
        box=p.locator('#ph').bounding_box()
        assert abs(box['height']/box['width']-355/600)<.001,box
        assert p.locator('.ph-axis text').first.bounding_box()['height']>11
        p.screenshot(path=QA/f'cycle-{w}.png',full_page=True)
    result.update(widths=[1170,375,768],modes=['basic','detail'],browser=browser.version,errors=errors)
    browser.close()
    assert not errors,errors
    (ROOT/'docs/qa/chart.json').write_text(json.dumps(result,indent=2)+'\n')
    print(result)
