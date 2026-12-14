"""Browser network, image and fallback tests with no request outside loopback."""
import json,os,sys
from pathlib import Path
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright
from realtime import base,flags,routes
out=Path('_work/qa/resilience')
out.mkdir(exist_ok=True,parents=True)
def run(browser,edition,case):
    w,h=(390,844) if case in ('no3d','3g') else (1280,800)
    p=browser.new_page(viewport=dict(width=w,height=h),is_mobile=w<600,has_touch=w<600,reduced_motion='reduce')
    p.set_default_timeout(45000)
    p.set_default_navigation_timeout(75000)
    errors=[];urls=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.on('console',lambda msg:errors.append(msg.text[:240]) if msg.type=='error' else None)
    p.on('request',lambda r:urls.append(r.url) if r.url.startswith('http') else None)
    p.on('response',lambda r:errors.append([r.status,r.url]) if r.status>=400 else None)
    cdp=p.context.new_cdp_session(p)
    cdp.send('Network.enable')
    if case=='3g':
        cdp.send('Network.emulateNetworkConditions',{'offline':False,'latency':150,'downloadThroughput':1600000/8,
            'uploadThroughput':750000/8,'connectionType':'cellular3g'})
    if case in ['no3d','gl-only','save']:
        p.add_init_script("Object.defineProperty(navigator,'gpu',{configurable:true,value:undefined})")
    if case=='save':
        p.set_extra_http_headers({'Save-Data':'on'})
        p.add_init_script("Object.defineProperty(navigator.connection,'saveData',{configurable:true,value:true})")
    p.add_init_script('''{
        window.lcpp=[];
        new PerformanceObserver(e=>window.lcpp.push(...e.getEntries().map(v=>({time:v.startTime,tag:v.element?.tagName}))))
          .observe({type:'largest-contentful-paint',buffered:true});
    }''')
    p.goto(base+routes[edition])
    p.evaluate('document.fonts.ready')
    p.wait_for_timeout(650)
    snap=lambda name:p.screenshot(path=str(out/f'{edition}-{case}-{name}.jpg'),type='jpeg',quality=84)
    snap('start')
    initial=p.evaluate('''() => {
      const transfer=performance.getEntriesByType('navigation').concat(performance.getEntriesByType('resource'));
      const lcp=window.lcpp.at(-1),entries=transfer.filter(e=>e.startTime<=lcp.time);
      return {localLcpMs:Math.round(lcp.time),painted:lcp.tag,transferToPaint:entries.reduce((a,e)=>a+e.transferSize,0),
         firstScreenBytes:transfer.reduce((a,e)=>a+e.transferSize,0),saveData:navigator.connection.saveData,
         webgpuAPI:!!navigator.gpu,webgl2:!!document.createElement('canvas').getContext('webgl2')};
    }''')
    assert not any('/vendor/' in u or u.endswith('.glb') for u in urls)
    if w<600:assert initial['transferToPaint']<=600000,initial
    if case=='no3d':assert not initial['webgl2'] and not initial['webgpuAPI']
    move=lambda s:p.locator(s).first.evaluate('el=>el.scrollIntoView()')
    move('#technik')
    p.locator('.steps button').nth(9).click()
    p.wait_for_function("document.querySelector('#layers img.current')?.src.includes('/spread.webp')")
    if case in ('save','gl-only'):
        if case=='save':assert initial['saveData']
        assert not any(u.endswith('.glb') for u in urls)
        p.locator('#renderer').click()
        p.wait_for_selector('#stage-3d.live canvas')
        backend=p.locator('#stage-3d canvas').get_attribute('data-backend')
        lod=p.locator('#stage-3d canvas').get_attribute('data-lod')
        assert backend=='WebGL2' and lod==('1' if case=='save' else '0')
        initial.update(backend=backend,lod=int(lod))
    snap('spread')
    p.locator('.story-actions button[data-part=""]').click()
    if case=='no3d':
        p.locator('.model-modes [data-choice=isolate]').click()
        p.wait_for_selector('.inspection-fallback img[src*=isolate]')
        snap('isolate')
    p.locator('.tools [data-choice=drawing]').click()
    p.locator('#inspect-sheet [data-choice="2"]').click()
    snap('drawing')
    p.keyboard.press('Escape')
    move('#funktion')
    p.wait_for_selector('#funktion[data-ready]')
    p.locator('.level [data-choice=pro]').click()
    p.locator('.station-nav [data-choice="2"]').click()
    assert p.locator('#cycle-temperature').inner_text().startswith('59,2')
    p.locator('.subviews [data-choice=diagram]').click()
    move('.shot')
    snap('shot')
    p.locator('.site-options button').nth(2).click()
    assert p.locator('#noise').inner_text().startswith('29,6')
    p.locator('.examples button').first.click()
    assert p.locator('#area').input_value()=='130'
    snap('calculator')
    assert all(urlparse(u).netloc==urlparse(base).netloc for u in urls)
    assert not p.evaluate('document.documentElement.scrollWidth>innerWidth')
    if case in ('3g','no3d'):
        assert not any(u.endswith('.glb') for u in urls)
    initial['gpuRequests']=[u.split('/')[-1] for u in urls if u.endswith('.glb') or '/vendor/' in u]
    if case=='no3d':assert not initial['gpuRequests']
    print(edition,case,initial,errors[:2],flush=True)
    p.close()
    return dict(site=edition,path=case,width=w,errors=errors,**initial)
if __name__=='__main__':
    records=[]
    with sync_playwright() as pw:
        for case in sys.argv[2].split(',') if len(sys.argv)>2 else ['no3d','3g','save','gl-only']:
            args=flags if case in ('save','gl-only') else ['--disable-gpu','--disable-webgl']
            browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM','/usr/bin/chromium'),args=args)
            for key in sys.argv[1] if len(sys.argv)>1 else 'ABC':
                records.append(run(browser,key,case))
            browser.close()
        Path(os.getenv('RESILIENCE_REPORT','docs/qa/resilience.json')).write_text(json.dumps({
          'browser':browser.version,'network':'Fast 3G through CDP, 150 ms latency, 1.6 Mbps down, 750 kbps up.',
          'note':'Local diagnostics, no CPU throttle. Transfer through paint includes the full size of completed resources that started by LCP. See Lighthouse for simulated mobile results.',
          'runs':records},indent=1)+'\n')
        assert not any(r['errors'] for r in records)
