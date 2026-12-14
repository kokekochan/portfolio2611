"""Exercise the actual production renderer and dialogs on both software backends."""
from pathlib import Path
import os,json,io,sys
from PIL import Image
from playwright.sync_api import sync_playwright
base=os.getenv('DEMO_URL','http://127.0.0.1:4173/')
work=Path('_work/qa/realtime')
work.mkdir(parents=True,exist_ok=True)
backend={'gl':'WebGL2','webgpu':'WebGPU'}
routes={'A':'','B':'pruefstand/','C':'atelier/'}
sizes={375:812,768:1024,1280:800,1440:900}
flags=['--enable-unsafe-swiftshader','--enable-unsafe-webgpu','--use-angle=swiftshader',
       '--disable-dev-shm-usage','--enable-features=Vulkan','--use-vulkan=swiftshader']
def exercise(b,key,api,w):
    errors=[]
    p=b.new_page(viewport=dict(width=w,height=sizes[w]),reduced_motion='reduce')
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.on('console',lambda msg:errors.append(msg.text[:240]) if msg.type=='error' else None)
    p.on('response',lambda r:errors.append([r.status,r.url]) if r.status>=400 else None)
    p.set_default_timeout(50000)
    p.goto(f'{base}{routes[key]}?demo=P01&gpu={api}#technik')
    p.evaluate('document.fonts.ready')
    data=[]
    def select(sel):
        p.locator(sel).first.evaluate('el=>el.click()')
    def snap(name,owner,check=False):
        canvas=p.locator('#'+owner+'.live canvas')
        canvas.wait_for()
        p.wait_for_timeout(145)
        box=canvas.bounding_box()
        image=Image.open(io.BytesIO(p.screenshot(path=str(work/f'{api}-{key}-{w}-{name}.png'))))
        meta=canvas.evaluate('e=>({...e.dataset,width:e.width,height:e.height})')
        assert meta['backend']==backend[api] and int(meta['lod'])==int(w<=820),meta
        assert p.locator('.model-slot canvas').count()==1
        assert not p.evaluate('document.documentElement.scrollWidth>innerWidth')
        if check:
            x,y=round(box['x'])+3,round(box['y'])+4
            corner=image.getpixel((x,y))
            assert sum(corner)>10,(key,api,w,name,'opaque black canvas',corner)
            assert int(meta['draws'])<=(60 if w<=820 else 120),meta
            meta['cornerRGB']=corner
        data.append(dict(state=name,**meta))
        print(key,api,w,name,meta['draws'],flush=True)
    snap('start','stage-3d',True)
    p.locator('.steps button').nth(7).click()
    snap('compressor','stage-3d',True)
    select('#pins [data-part=compressor]')
    snap('inspect','inspect-3d')
    select('.model-modes [data-choice=isolate]')
    snap('isolate','inspect-3d')
    p.locator('#query').fill('drucksensor')
    select('[data-part-id=pressureHigh]')
    snap('sensor','inspect-3d')
    for mode in ['cut','xray']:
        select('.model-modes [data-choice='+mode+']')
        snap(mode,'inspect-3d')
    select('#reset-model')
    p.locator('#query').fill('')
    p.keyboard.press('Escape')
    p.wait_for_selector('#explorer[open]',state='detached')
    select('.steps [data-choice="9"]')
    snap('spread','stage-3d',True)
    p.locator('#funktion').evaluate('el=>el.scrollIntoView()')
    p.wait_for_selector('#funktion[data-ready]')
    select('.subviews [data-choice="route"]')
    for s in range(1,5):
        select(f'.station-nav [data-choice="{s}"]')
        p.wait_for_function('s=>+document.querySelector(".route-shot").dataset.station===s',arg=s)
        snap(f'route{s}','path-3d')
    p.locator('#faq').evaluate('el=>el.scrollIntoView()')
    p.wait_for_timeout(220)
    count=lambda:p.locator('.model-slot canvas').get_attribute('data-frames')
    idle=count()
    p.wait_for_timeout(500)
    assert idle==count()
    p.close()
    assert not errors,errors[:4]
    return dict(edition=key,api=backend[api],width=w,states=data,errors=errors,offscreenIdle=True)
if __name__=='__main__':
    records=[]
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM','/usr/bin/chromium'),args=flags)
        for key in sys.argv[1] if len(sys.argv)>1 else 'ABC':
            for api in sys.argv[2].split(',') if len(sys.argv)>2 else backend:
                for w in map(int,sys.argv[3].split(',')) if len(sys.argv)>3 else [1440,375]:
                    records.append(exercise(browser,key,api,w))
        browser.close()
        Path(os.getenv('GRAPHICS_REPORT','docs/qa/graphics.json')).write_text(json.dumps({
            'platform':'Chromium, SwiftShader, software. Reduced motion for direct camera jumps.',
            'browser':browser.version,'runs':records},indent=1)+'\n')
