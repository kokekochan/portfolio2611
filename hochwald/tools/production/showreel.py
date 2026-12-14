"""Make review footage from the local sites. Only the combined cut belongs in the public pack."""
from datetime import datetime,timezone,timedelta
from pathlib import Path
from urllib.parse import urlparse
import argparse,hashlib,json,math,os,shutil,subprocess,sys
from PIL import Image
from playwright.sync_api import sync_playwright

sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'qa'))
from realtime import base,flags,routes
import capture

assert urlparse(base).hostname in ['localhost','127.0.0.1']
folder=Path('_work/show')
frames=Path('_work/capture')
pack=Path('docs/submission')
local=Path('_work/handoff')
width,height,hz=1440,900,60
stamp='© 2026 Juno Henseler · P01 · Nur zur Ansicht'
title='Hochwald'
sheets=[
    ('01-waermebild','A-start'),('02-zerlegung','A-step9'),('03-verdichten','A-diagram'),
    ('04-pruefstand','B-view0'),('05-atelier','C-start'),('06-standort','C-home1')
]
def enter(browser,k,tail='',controlled=False):
    p=browser.new_page(viewport=dict(width=width,height=height),device_scale_factor=1,locale='de-DE',
                       reduced_motion='no-preference' if controlled else 'reduce')
    p.set_default_timeout(25000)
    p.errors=[]
    p.on('pageerror',lambda e:p.errors.append(str(e)))
    p.on('console',lambda msg:p.errors.append(msg.text) if msg.type=='error' else None)
    p.on('response',lambda r:p.errors.append(r.url) if r.status>=400 else None)
    p.on('request',lambda r:p.errors.append(r.url) if r.url.startswith('http') and urlparse(r.url).netloc!=urlparse(base).netloc else None)
    p.goto(base+routes[k]+'index.html?demo=P01&gpu=off'+tail)
    p.evaluate('document.fonts.ready')
    p.wait_for_timeout(280)
    assert 'Juno Henseler' in p.locator('.review-stamp').inner_text()
    assert p.locator('.review-stamp').bounding_box()['y']==0
    return p

def snap(p,name,index=None):
    if index is None:
        p.wait_for_timeout(115)
        target=folder/(name+'.jpg')
    else:
        directory=folder/name
        directory.mkdir(exist_ok=True,parents=True)
        target=directory/f'{index:04d}.jpg'
    assert not p.errors,p.errors
    p.screenshot(type='jpeg',quality=97,path=target)
    if index is None or index%60==0:print(target,flush=True)

def press(p,selector,n):
    p.locator(selector+f' [data-choice="{n}"]').first.evaluate('el=>el.click()')

def heroes(b,k):
    p=enter(b,k,controlled=True)
    p.evaluate("Promise.all([...document.querySelectorAll('.hero img')].map(e=>e.decode()))")
    if k=='A':
        snap(p,'A-start')
        box=p.locator('.hero-photo').bounding_box()
        for i in range(240):
            t=max(0,min(1,(i-18)/196))
            d=.5-.5*math.cos(t*2*math.pi)
            # Follow the same lens path as a pointer moving across the cabinet.
            u=1518-406*d
            v=550-92*math.sin(2*math.pi*t)
            p.mouse.move(box['x']+box['width']*u/1920,box['y']+box['height']*v/1080)
            p.evaluate('()=>new Promise(r=>requestAnimationFrame(()=>r()))')
            snap(p,'A-lens',i)
            if i==116:assert 'Verdampfung' in p.locator('.probe-value').inner_text()
        assert 'Heißgas' in p.locator('.probe-value').inner_text()
    elif k=='B':
        for n in range(3):
            press(p,'.hero .view-controls',n)
            snap(p,'B-view'+str(n))
    else:
        snap(p,'C-start')
        # Tick the real light control with a deterministic clock between captures.
        start=datetime(2026,1,1,10,0,tzinfo=timezone.utc)
        p.clock.install(time=start)
        p.clock.pause_at(start+timedelta(seconds=30))
        p.locator('.light').evaluate('e=>e.click()')
        p.evaluate("Promise.all([...document.querySelectorAll('.studio-passes img')].map(e=>e.decode()))")
        assert p.locator('.studio-passes img').count()==3
        ms=0
        for i in range(240):
            next_ms=round(i*1000/hz)
            if next_ms>ms:p.clock.run_for(next_ms-ms)
            ms=next_ms
            snap(p,'C-sweep',i)
            if i==114:assert p.locator('.studio-passes img').nth(1).evaluate('e=>+e.style.opacity')>.9
        assert p.locator('.light').get_attribute('aria-pressed')=='false'
    p.close()

def chapters(b,k):
    p=enter(b,k)
    def move(selector):
        p.locator(selector).first.evaluate('e=>e.scrollIntoView({block:"start",behavior:"instant"})')
    move('#technik')
    for n,key in enumerate(['closed','lid','right','front','grille','left','core','pack','back','spread']):
        press(p,'.steps',n)
        p.wait_for_function("key=>document.querySelector('#layers img.current')?.src.endsWith('/'+key+'.webp')",arg=key)
        if k=='C':p.locator('.step-copy:not([hidden]) img').evaluate('el=>el.decode()')
        assert p.locator('.step-copy:not([hidden])').count()==1
        snap(p,k+'-step'+str(n))
    move('#funktion')
    p.wait_for_selector('#funktion[data-ready]')
    press(p,'.level','pro')
    press(p,'.subviews','diagram')
    press(p,'.station-nav',2)
    move('#funktion')
    snap(p,k+'-diagram')
    if k=='A':
        press(p,'.subviews','thermal')
        p.wait_for_selector('.thermal-frame canvas')
        move('#funktion')
        snap(p,'A-thermal')
    if k=='C':
        press(p,'.level','basic')
        press(p,'.subviews','photo')
        for n,tag in enumerate(['zoom-evap','c-macro','zoom-exchanger','zoom-expansion'],1):
            press(p,'.station-nav',n)
            p.wait_for_selector(f'.editorial-plate img[src$="/{tag}.webp"]')
            move('#funktion')
            snap(p,'C-photo'+str(n))
    move('#haus')
    for n in range(3):
        press(p,'.site-options',n)
        if k!='B':p.locator('.house-figure img').evaluate('e=>e.decode()')
        move('#haus')
        snap(p,k+'-home'+str(n))
    p.close()

def diagram(b):
    p=enter(b,'B','&reading=pro&shot=diagram#funktion')
    p.wait_for_selector('#funktion[data-ready]')
    p.locator('#funktion').evaluate('e=>e.scrollIntoView()')
    for i in range(720):
        p.evaluate("""v=>{const el=document.querySelector('#scrub');
        el.value=v;el.dispatchEvent(new Event('input',{bubbles:true}))}""",round(4000*i/719))
        snap(p,'B-trace',i)
    p.close()

def photographs():
    pack.mkdir(exist_ok=True,parents=True)
    for name,key in sheets:
        file=pack/(name+'.jpg')
        raw=(folder/(key+'.jpg')).read_bytes()
        # Insert a standards-based EXIF record. Keep the captured JPEG payload unchanged.
        assert raw[:2]==b'\xff\xd8'
        meta=Image.Exif()
        meta[315]='Juno Henseler'
        meta[33432]='Copyright 2026 Juno Henseler. Review only. Third-party rights reserved.'
        meta[270]=name+' / P01'
        data=meta.tobytes()
        file.write_bytes(raw[:2]+b'\xff\xe1'+(len(data)+2).to_bytes(2,'big')+data+raw[2:])
        with Image.open(file) as im:
            assert im.size==(width,height) and im.getexif()[315]=='Juno Henseler'
            im.verify()
def still(name,n):
    return [folder/(name+'.jpg')]*n

def sequence(name,n,start=0,end=None):
    site=frames if name in ['A-assembly','A-diagram','C-assembly'] else folder
    if end is None:end=n-1
    return [site/name/f'{round(start+(end-start)*k/(n-1)):04d}.jpg' for k in range(n)]

def assemble(key):
    # The complete stepped 60 Hz sequences are preserved separately in the QA record.
    if key=='ABC':
        return (
            sequence('A-lens',240)+sequence('A-assembly',480,0,719)+
            sequence('A-diagram',240,277,551)+
            still('B-view0',96)+still('B-view1',42)+still('B-view2',42)+
            still('B-step9',90)+sequence('B-trace',90,360,539)+
            sequence('C-sweep',240)+still('C-photo2',102)+still('C-home1',138))
    homes=sum([still(key+'-home'+str(n),100) for n in range(3)],[])
    if key=='A':
        return (sequence('A-lens',240)+sequence('A-assembly',720)+still('A-thermal',120)+
                sequence('A-diagram',420,0,1103)+homes)
    if key=='B':
        projected=still('B-view0',150)+still('B-view1',75)+still('B-view2',75)
        steps=sum([still('B-step'+str(i),42) for i in range(9)],[])+still('B-step9',102)
        return projected+steps+sequence('B-trace',720)+homes
    photos=sum([still('C-photo'+str(n),135) for n in [1,2,3,4]],[])
    return sequence('C-sweep',240)+sequence('C-assembly',720)+photos+homes

outputs={'ABC':'Hochwald-P01','A':'A-Waermebild-P01','B':'B-Pruefstand-P01','C':'C-Atelier-P01'}
def movie(key):
    local.mkdir(parents=True,exist_ok=True)
    pack.mkdir(parents=True,exist_ok=True)
    cut=assemble(key)
    assert len(cut)==30*hz,len(cut)
    for f in set(cut):
        if not f.is_file():raise FileNotFoundError(f)
    label=folder/'signature.txt'
    label.write_text('© JUNO HENSELER   /   P01')
    face=Path(os.getenv('DEJAVU_MONO','/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf'))
    assert face.is_file()
    target=local/(outputs[key]+'.mp4')
    # A second, translucent mark within the work survives a simple crop of the header.
    x="if(between(t,16,21.999),0.33,0.68)" if key=='ABC' else '.33' if key=='B' else '.68'
    overlay=(f"drawtext=fontfile={face}:textfile={label}:fontsize=16:fontcolor=white@0.31:"
             f"bordercolor=black@0.21:borderw=1:x='w*{x}-text_w/2':y=h*0.68")
    cmd=['ffmpeg','-hide_banner','-loglevel','error','-y','-threads','2','-f','image2pipe',
         '-framerate','60','-vcodec','mjpeg','-i','pipe:0','-frames:v','1800','-an',
         '-vf','scale=out_color_matrix=bt709:out_range=tv,format=yuv420p,'+overlay,
         '-c:v','libx264','-preset','medium','-crf','16','-profile:v','high','-threads','3',
         '-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-movflags','+faststart',
         '-metadata','title='+title+' · '+key+' · P01','-metadata','artist=Juno Henseler',
         '-metadata','copyright='+stamp,'-metadata','comment=Unabhängige Konzeptstudie. Keine Verbindung zu Vaillant.',
         str(target)]
    with subprocess.Popen(cmd,stdin=subprocess.PIPE) as stream:
        last=None
        for f in cut:
            if f!=last:raw=f.read_bytes();last=f
            stream.stdin.write(raw)
        stream.stdin.close()
        if stream.wait():raise RuntimeError('Encoding failed')
    probe=json.loads(subprocess.check_output(['ffprobe','-v','error','-show_entries',
        'stream=codec_name,width,height,nb_frames,duration,pix_fmt,r_frame_rate:format_tags=artist,copyright',
        '-of','json',str(target)]))
    info=probe['streams'][0]
    assert len(probe['streams'])==1 and info['codec_name']=='h264' and info['pix_fmt']=='yuv420p'
    assert [info['width'],info['height'],info['r_frame_rate'],info['nb_frames']]==[1440,900,'60/1','1800']
    assert float(info['duration'])==30 and probe['format']['tags']['copyright']==stamp
    raw=target.read_bytes()
    assert 0<raw.index(b'moov')<raw.index(b'mdat')
    subprocess.run(['ffmpeg','-xerror','-v','error','-threads','2','-i',str(target),'-f','null','-'],check=True)
    print(target,len(raw),hashlib.sha256(raw).hexdigest(),flush=True)
    if key=='ABC':shutil.copyfile(target,pack/target.name)

if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('stage',choices=['grab','hero','chapters','trace','studio','stills','edit','all'])
    parser.add_argument('sites',nargs='?',default='ABC')
    args=parser.parse_args()
    folder.mkdir(exist_ok=True,parents=True)
    selected=args.stage
    if selected in ['all','grab','hero','chapters','trace','studio']:
        with sync_playwright() as pw:
            browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM','/usr/bin/chromium'),args=flags)
            for k in args.sites:
                if selected in ['all','grab','hero']:heroes(browser,k)
                if selected in ['all','grab','chapters']:chapters(browser,k)
            if selected in ['all','grab','trace']:diagram(browser)
            if selected in ['all','studio']:
                capture.dest=folder
                capture.run(browser,'C','assembly')
            browser.close()
    if selected in ['all','grab','stills']:photographs()
    if selected in ['all','edit']:
        for k in (outputs if args.sites=='all' or selected=='all' else [args.sites]):movie(k)
