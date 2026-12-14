"""Scan actual UI states and all static pages with the local axe-core copy."""
import os, json, sys
from pathlib import Path
from playwright.sync_api import sync_playwright
base=os.getenv('DEMO_URL','http://127.0.0.1:4173/')
work=Path('_work/qa/access')
work.mkdir(parents=True,exist_ok=True)
axe=Path(os.getenv('AXE_PATH','_work/env/node_modules/axe-core/axe.min.js'))
code=axe.read_text()
states=[]
routes={'A':'','B':'pruefstand/','C':'atelier/','D':'demo/'}
widths={375:812,768:1024,1280:800,1440:900}
audit=r"""async()=>{
const a=await axe.run(document,{resultTypes:['violations','incomplete','passes']});
return {version:a.testEngine.version,passes:a.passes.length,incomplete:a.incomplete.map(x=>x.id),
fail:a.violations.map(v=>({rule:v.id,nodes:v.nodes.map(n=>[n.target,n.failureSummary])}))};
}"""

def exercise(b,key,w):
    p=b.new_page(viewport={'width':w,'height':widths[w]},reduced_motion='reduce')
    p.set_default_timeout(12000)
    def enter(path):
        p.goto(base+routes[key]+path)
        p.evaluate('document.fonts.ready')
        p.evaluate(code)
    def click(selector):
        p.locator(selector).first.evaluate('el=>el.click()')
    def scan(name):
        p.wait_for_timeout(85)
        rec=dict(site=key,width=w,state=name,**p.evaluate(audit))
        states.append(rec)
        print(key,w,name,'passes',rec['passes'],[v['rule'] for v in rec['fail']],flush=True)
        if rec['fail']:
            (work/f'{key}-{w}-{name}.json').write_text(json.dumps(rec,ensure_ascii=False,indent=2))
    if key=='D':
        enter('');scan('desk')
    else:
        for path in ['quellen','making-of','hinweis']:
            enter(path+'.html?demo=QA')
            p.eval_on_selector_all('details','items=>items.forEach(el=>el.open=true)')
            scan(path)
        enter('index.html?gpu=off&demo=QA')
        scan('hero')
        click('.review-stamp button')
        scan('switch')
        click('.review-stamp button')
        if w<940:
            click('.menu')
            scan('menu')
            click('.menu')
        p.locator('#technik').evaluate('el=>el.scrollIntoView()')
        click('.steps [data-choice="9"]')
        scan('assembly')
        click('#pins button')
        p.wait_for_selector('#explorer[open]')
        click('.model-modes [data-choice="isolate"]')
        scan('explorer')
        click('.tools [data-choice="drawing"]')
        scan('drawing')
        p.keyboard.press('Escape')
        p.locator('#funktion').evaluate('el=>el.scrollIntoView()')
        p.wait_for_selector('#funktion[data-ready]')
        scan('cycle')
        click('.level [data-choice=pro]')
        click('.station-nav [data-choice="2"]')
        click('.subviews [data-choice="diagram"]')
        p.eval_on_selector_all('details','items=>items.forEach(el=>el.open=true)')
        scan('technical-open')
        p.locator('#heizkosten').evaluate('el=>el.scrollIntoView()')
        click('.examples button')
        scan('cost')
        click('.head-tools [data-consult]')
        scan('consult')
    p.close()

if __name__=='__main__':
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM','/usr/bin/chromium'),args=['--disable-gpu'])
        for key in sys.argv[1] if len(sys.argv)>1 else 'DABC':
            for width in map(int,sys.argv[2].split(',')) if len(sys.argv)>2 else widths:
                exercise(browser,key,width)
        browser.close()
    failed=[x for x in states if x['fail']]
    unresolved=[x for x in states if 'aria-prohibited-attr' in x['incomplete']]
    results={'checks':len(states),'failures':len(failed),'browser':'Chromium','records':states}
    Path(os.getenv('AXE_REPORT','docs/qa/axe.json')).write_text(json.dumps(results,indent=1,ensure_ascii=False)+'\n')
    assert not failed,f'{len(failed)} scans with violations'
    assert not unresolved,'Check elements with unsupported accessible labels'
