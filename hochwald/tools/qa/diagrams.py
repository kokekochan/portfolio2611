"""Check SVG labels at actual rendered scale, including short screens and high cost estimates."""
from pathlib import Path
import json
import os
from playwright.sync_api import sync_playwright
from realtime import base, routes

sizes=[
    (320,568),(330,640),(350,640),(360,640),(361,640),(375,812),(390,844),
    (420,750),(502,640),(560,640),(600,850),(620,640),(699,640),(720,830),
    (721,640),(735,640),(768,1024),(820,1024),(840,780),(900,640),(901,640),
    (910,681),(1000,640),(1001,640),(1010,640),(1024,450),(1024,768),(1080,800),
    (1170,755),(1241,640),(1280,800),(1366,768),(1440,900),(1540,510),(1920,1080)
]
prepare=r"""()=>{
  for(const el of document.querySelectorAll('details'))el.open=true;
  for(const el of document.querySelectorAll('.inputs input[type=range]'))
    el.value=el.id==='jaz'?el.min:el.max;
  const house=document.querySelector('#insulation');
  house.value='alt';
  house.dispatchEvent(new Event('input',{bubbles:true}));
}"""

scan=r"""async()=>{
  const frame=()=>new Promise(resolve=>requestAnimationFrame(resolve));
  const errors=[],charts={};
  function measure(selector){
    const svg=document.querySelector(selector);
    if(!svg)return;
    const bounds=svg.getBoundingClientRect(), boxes=[];
    for(const label of svg.querySelectorAll('text')){
      const box=label.getBoundingClientRect();
      if(!box.width||!box.height||!label.checkVisibility({visibilityProperty:true,opacityProperty:true}))continue;
      const m=label.getScreenCTM();
      const size=parseFloat(getComputedStyle(label).fontSize)*Math.hypot(m.c,m.d);
      const record=charts[selector]??={minPx:Infinity,count:0};
      record.minPx=Math.min(record.minPx,Number(size.toFixed(2)));
      record.count++;
      const text=label.textContent;
      if(size<11)errors.push([selector,'small',text,record.minPx]);
      if(box.left<bounds.left-1||box.right>bounds.right+1)errors.push([selector,'width',text]);
      for(const [prev,other] of boxes){
        if(box.left<prev.right-1&&prev.left<box.right-1&&box.top<prev.bottom-1&&prev.top<box.bottom-1)
          errors.push([selector,'overlap',text,other]);
      }
      boxes.push([box,text]);
    }
    if(!boxes.length)errors.push([selector,'no visible labels']);
  }
  await frame();
  await frame();
  measure('#ph');
  measure('#years');
  measure('#reverse');
  measure('.plan');
  for(const b of document.querySelectorAll('.hero .view-controls button')){
    b.click();
    measure('.hero .ortho');
  }
  for(const b of document.querySelectorAll('.station-nav [data-choice]')){
    b.click();
    measure('#sketch svg');
  }
  document.querySelector('[data-part=drawing]').click();
  for(const b of document.querySelectorAll('#inspect-sheet .view-controls button')){
    b.click();
    measure('#inspect-sheet .ortho');
  }
  document.querySelector('#explorer').close();
  return {charts,errors};
}"""

def inspect(browser,site):
    page=browser.new_page(reduced_motion='reduce')
    page.goto(base+routes[site]+'index.html?demo=P01&gpu=off&reading=pro&shot=diagram&station=2#funktion')
    page.wait_for_selector('#funktion[data-ready]')
    page.evaluate('document.fonts.ready')
    page.evaluate(prepare)
    totals={}
    failed=[]
    for w,h in sizes:
        page.set_viewport_size({'width':w,'height':h})
        result=page.evaluate(scan)
        if result['errors']:
            failed.append([site,w,h,result['errors']])
        assert {'#sketch svg','#ph','#years','#reverse','#inspect-sheet .ortho'}<=set(result['charts'])
        for k,v in result['charts'].items():
            record=totals.setdefault(k,dict(minPx=v['minPx'],count=0))
            record['minPx']=min(record['minPx'],v['minPx'])
            record['count']+=v['count']
    if site=='B':
        assert {'.hero .ortho','.plan'}<=set(totals)
    print(site,totals)
    page.close()
    return totals,failed

if __name__=='__main__':
    with sync_playwright() as pw:
        b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM','/usr/bin/chromium'),args=['--disable-gpu'])
        data={site:inspect(b,site) for site in routes}
        version=b.version
        b.close()
    failures=[issue for _,issues in data.values() for issue in issues]
    if failures:
        Path('_work/qa/label-errors.json').write_text(json.dumps(failures,ensure_ascii=False))
        raise AssertionError(failures[:4])
    Path('docs/qa/diagrams.json').write_text(json.dumps({
        'chromium':version,
        'method':'SVG text size after transformation, horizontal bounds and pairwise text box intersections over 1 CSS pixel. Minimum 11 CSS px for this review. Four station drawings, initial p-h chart, reversing valve, high cost inputs and all drawing tabs in the inspector and the opening drawing and site plan where present. No automated judgment about linework behind text.',
        'sizes':sizes,'sites':{k:v[0] for k,v in data.items()},'failures':failures
    },indent=2,ensure_ascii=False)+'\n')
