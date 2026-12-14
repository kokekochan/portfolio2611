"""Step the production page at a 60 Hz timebase. This is not a real-time FPS measurement."""
import json,os,sys,subprocess,time
from pathlib import Path
from playwright.sync_api import sync_playwright
from realtime import base,flags,routes
root=Path('_work/capture')
dest=Path('docs/qa/recordings')
fps=60
w,h=1440,900
wait_next='''() => new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve())))'''

def run(browser,edition,mode,stride=1):
    part=mode=='assembly'
    full=fps*(12 if part else 18.4)
    count=int(full)
    name=edition+'-'+mode
    out=root/('sample-'*int(stride>1)+name)
    out.mkdir(parents=True,exist_ok=True)
    p=browser.new_page(viewport=dict(width=w,height=h),device_scale_factor=1,locale='de-DE')
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.on('console',lambda msg:errors.append(msg.text) if msg.type=='error' else None)
    p.set_default_timeout(50000)
    gfx=part or mode=='route'
    url='index.html?demo=P01&gpu='+('gl' if gfx else 'off')
    url+='#technik' if part else '&reading=pro&shot='+mode+'#funktion'
    p.goto(base+routes[edition]+url)
    p.evaluate('document.fonts.ready')
    if part:
        p.wait_for_selector('#stage-3d.live canvas')
        top,extent=p.evaluate('''() => {
          const s=document.querySelector('#technik'),panel=document.querySelector('.stick');
          // Stay just inside the sticky range, avoiding fractional borders on entry and exit.
          return [Math.ceil(s.getBoundingClientRect().top+scrollY-parseFloat(getComputedStyle(panel).top))+2,
                  s.offsetHeight-panel.offsetHeight-5]
        }''')
        assert extent>1800
    else:
        p.wait_for_selector('#funktion[data-ready]')
        if gfx:p.wait_for_selector('#path-3d.live canvas')
        p.locator('#funktion').evaluate('el=>el.scrollIntoView()')
    p.wait_for_timeout(450)
    start=time.perf_counter()
    ordered=list(range(0,count,stride))
    if ordered[-1]!=count-1:ordered.append(count-1)
    records=[]
    for f in ordered:
        path=out/f'{f:04d}.jpg'
        if part:
            y=top+extent*f/(count-1)
            p.evaluate('n=>scrollTo({top:n,behavior:"instant"})',y)
        else:
            p.evaluate('''v=>{const el=document.querySelector('#scrub');
                el.value=v;el.dispatchEvent(new Event('input',{bubbles:true}))}''',round(4000*f/(count-1)))
        p.evaluate(wait_next)
        data=p.evaluate('''part=>{
          const $=s=>document.querySelector(s),c=$('.model-slot.live canvas');
          return [part?+$('.steps [aria-pressed=true]').dataset.choice:+$('#funktion').dataset.position,
            c?+c.dataset.frames:null,c?+c.dataset.draws:null,part?+$('#pins').style.opacity:null,
            part?null:$('#ph [data-cursor]').getAttribute('transform')];
        }''',part)
        if gfx:assert data[1] and data[2],(f,data)
        assert not errors,errors[:2]
        p.screenshot(path=str(path),type='jpeg',quality=97)
        records.append([f,*data])
        if f%30==0 or f==count-1:
            print(name,f,round(time.perf_counter()-start,2),data[:3],flush=True)
    p.close()
    (out/'frames.json').write_text(json.dumps(records))
    if stride>1:return
    assert len(records)==count
    if part:assert sorted(set(r[1] for r in records))==list(range(10))
    else:assert records[-1][1]==4 and len(set(r[1] for r in records))==count
    dest.mkdir(parents=True,exist_ok=True)
    subprocess.run(['ffmpeg','-hide_banner','-loglevel','error','-y','-threads','2','-f','image2','-framerate',str(fps),'-i',str(out/'%04d.jpg'),'-frames:v',str(count),
      '-vf','scale=out_color_matrix=bt709:out_range=tv,format=yuv420p','-an','-vcodec','libx264','-preset','slow','-crf','16','-threads','3',
      '-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-movflags','+faststart',
      '-metadata','title=Hochwald · '+name+' · P01','-metadata','artist=Juno Henseler',
      '-metadata','copyright=© 2026 Juno Henseler · Nur zur Ansicht',str(dest/(name+'.mp4'))],check=True)

if __name__=='__main__':
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM','/usr/bin/chromium'),args=flags)
        run(browser,sys.argv[1],sys.argv[2],int(sys.argv[3]) if len(sys.argv)>3 else 1)
        browser.close()
