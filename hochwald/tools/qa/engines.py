"""Extra engine checks. Uses only the loopback build. No live shared browser."""
import sys,os,json
from pathlib import Path
from playwright.sync_api import sync_playwright
base=os.getenv('DEMO_URL','http://127.0.0.1:4173/')
work=Path('_work/qa/engines')
work.mkdir(parents=True,exist_ok=True)
with sync_playwright() as pw:
 for target in sys.argv[1:] or ['firefox','webkit']:
    browser=getattr(pw,target).launch(timeout=18000)
    print(target,browser.version,flush=True)
    records=[]
    for site,sub in zip('ABC',['','pruefstand/','atelier/']):
      for w,h in [(375,812),(768,1024),(1280,800),(1440,900)]:
        page=browser.new_page(viewport=dict(width=w,height=h),reduced_motion='reduce')
        errors=[]
        page.set_default_timeout(12000)
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.on('console',lambda m:errors.append(m.text[:220]) if m.type=='error' else None)
        page.on('response',lambda r:errors.append([r.url,r.status]) if r.status>=400 else None)
        page.goto(base+sub+'?gpu=off&demo=Q01')
        page.evaluate('document.fonts.ready')
        def check(name):
            page.wait_for_timeout(170)
            page.screenshot(path=str(work/f'{target}-{site}-{w}-{name}.png'))
            if page.evaluate('document.documentElement.scrollWidth>innerWidth'):errors.append('overflow '+name)
        check('hero')
        page.locator('#technik').evaluate('el=>el.scrollIntoView()')
        page.locator('.steps button').nth(9).click()
        check('spread')
        page.locator('[data-part="drawing"]').click()
        page.locator('#inspect-sheet [data-choice="2"]').click()
        check('sheet')
        page.keyboard.press('Escape')
        page.locator('#funktion').evaluate('el=>el.scrollIntoView()')
        page.wait_for_selector('#funktion[data-ready]')
        page.locator('.level [data-choice="pro"]').click()
        page.locator('.station-nav button').nth(1).click()
        assert '59,2' in page.locator('#cycle-temperature').inner_text()
        page.locator('#funktion').evaluate('el=>el.scrollIntoView()')
        check('cycle')
        page.locator('.site-options button').nth(2).click()
        page.locator('.examples button').first.click()
        assert page.locator('#area').input_value()=='130'
        page.locator('.head-tools [data-consult]').click()
        assert page.locator('#consultation').is_visible()
        page.keyboard.press('Escape')
        records.append(dict(site=site,width=w,errors=errors))
        print(records[-1],flush=True)
        page.close()
    Path('docs/qa/engine-'+target+'.json').write_text(json.dumps(dict(engine=target,version=browser.version,views=records),indent=2)+'\n')
    browser.close()
    assert not any(r['errors'] for r in records)
