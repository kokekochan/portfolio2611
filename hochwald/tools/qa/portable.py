"""Open an extracted no-server handout in a local browser with the network offline."""
from playwright.sync_api import sync_playwright,Error
from urllib.parse import urlsplit
from pathlib import Path
import sys,json,os
out=Path('_work/qa/offline')
out.mkdir(exist_ok=True,parents=True)
folder=Path(sys.argv[2] if len(sys.argv)>2 else '_work/handoff/Hochwald-Offline').resolve()
engine=sys.argv[1]
assert (folder/'START.html').is_file()
assert not any(f.suffix in ('.map','.glb','.wasm','.mjs','.json') for f in folder.rglob('*'))
records=[]
origin='http://127.0.0.1:3100/'
files={p.relative_to(folder).as_posix():p for p in folder.rglob('*') if p.is_file()}
def local_resource(route):
    url=route.request.url
    name=urlsplit(url).path[1:]
    if not url.startswith(origin) or name not in files:return route.abort()
    route.fulfill(path=files[name])
with sync_playwright() as pw:
    b=getattr(pw,engine).launch(timeout=35000,**({'executable_path':os.getenv('CHROMIUM','/usr/bin/chromium')} if engine=='chromium' else {}))
    print(engine,b.version,flush=True)
    protocol='file'
    if engine=='chromium':
        # A managed browser can prohibit opening local files. Respect the policy.
        check=b.new_page()
        check.route('http://**/*',lambda route:route.abort())
        check.route('https://**/*',lambda route:route.abort())
        try:check.goto((folder/'START.html').as_uri())
        except Error as e:
            if 'ERR_BLOCKED_BY_ADMINISTRATOR' not in str(e):raise
            print('Local file navigation blocked by browser policy. Testing the archive via an intercepted loopback origin.')
            protocol='mock HTTP (file navigation blocked by policy)'
        check.close()
    for i,site in enumerate(['A','B','C']):
        for width,height in [(375,812),(1440,900)]:
            p=b.new_page(viewport=dict(width=width,height=height),reduced_motion='reduce')
            p.route('http://**/*',local_resource if protocol!='file' else lambda route:route.abort())
            p.route('https://**/*',lambda route:route.abort())
            errors=[]
            p.set_default_timeout(20000)
            p.on('request',lambda r:errors.append(r.url[:100]) if r.url.startswith('http') and
                 (protocol=='file' or not r.url.startswith(origin) or urlsplit(r.url).path[1:] not in files) else None)
            p.on('console',lambda msg:errors.append(msg.text[:240]) if msg.type=='error' else None)
            p.on('pageerror',lambda e:errors.append(str(e)))
            p.goto((folder/'START.html').as_uri() if protocol=='file' else origin+'START.html')
            p.evaluate('document.fonts.ready')
            def snap(name):
                p.screenshot(type='jpeg',quality=85,path=str(out/f'{site}-{width}-{engine}-{name}.jpg'))
                assert p.evaluate("document.documentElement.scrollWidth<=innerWidth")
            def scroll(id):p.locator(id).first.evaluate("e=>e.scrollIntoView()")
            snap('desk')
            p.locator('#code').fill('K08')
            p.locator('#entry').select_option('explosion')
            p.locator('.variant-'+site.lower()).click()
            p.wait_for_selector('#technik')
            p.wait_for_function("document.querySelector('#layers img.current')?.src.includes('/spread.webp')")
            assert p.locator('.step-copy:not([hidden])').count()==1
            p.evaluate('document.fonts.ready')
            assert 'K08' in p.locator('.review-stamp').inner_text()
            assert not p.locator('#renderer').count()
            snap('spread')
            p.locator('[data-part=drawing]').first.click()
            p.locator('#inspect-sheet [data-choice="2"]').click()
            snap('sheet')
            p.keyboard.press('Escape')
            scroll('#funktion')
            p.wait_for_selector('#funktion[data-ready]')
            p.locator('.level [data-choice="pro"]').click()
            p.locator('.station-nav [data-choice="2"]').click()
            assert '59,2' in p.locator('#cycle-temperature').inner_text()
            if site=='A':
                p.locator('.subviews [data-choice="thermal"]').click()
                p.wait_for_selector('.thermal-key:not([hidden])')
            scroll('#funktion')
            snap('cycle')
            p.locator('.site-options button').nth(1).click()
            p.locator('.examples button').first.click()
            snap('cost')
            p.locator('.review-stamp button').click()
            p.locator('#change-design a').last.click()
            p.wait_for_selector('#entry')
            assert p.locator('#code').input_value()=='K08'
            p.close()
            records.append(dict(edition=site,width=width,errors=errors))
            print(records[-1],flush=True)
    b.close()
    assert not any(v['errors'] for v in records)
    Path('docs/qa/portable-'+engine+'.json').write_text(json.dumps({'engine':engine,'version':b.version,'protocol':protocol,'outgoingNetwork':'blocked','checks':records},indent=1)+'\n')
