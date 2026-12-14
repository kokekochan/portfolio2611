"""Exercise the local review documents, including a real extraction of the offline kit."""
from pathlib import Path
import json
from urllib.parse import urlparse,unquote
from PIL import Image
from edition import ART, BASE, DEST, URI, STYLES, LABELS, sync_playwright, PDF

OFFLINE=ART/'offline/Hochwald'
# Managed Chromium blocks file URLs. Exercise the extracted copy on loopback,
# rejecting every request that leaves its extracted folder.
ROOT='http://127.0.0.1:3100/'
BUNDLE=ROOT+OFFLINE.relative_to(BASE).as_posix()+'/'
TARGET=BUNDLE+'index.html'


def local(name,src):
    return src.startswith(ROOT if name=='repo' else BUNDLE)


def page_check(browser,name,width,motion,script=True,play=False):
    screen=browser.new_page(viewport=dict(width=width,height=832 if width<1000 else 963),
        locale='de-DE',reduced_motion=motion,java_script_enabled=script)
    errors=[]
    screen.on('pageerror',lambda e:errors.append(str(e)))
    screen.on('console',lambda msg:errors.append(msg.text) if msg.type=='error' else None)
    screen.on('request',lambda r:errors.append(r.url) if not local(name,r.url) else None)
    screen.on('response',lambda r:errors.append(str(r.status)+' '+r.url) if r.status>=400 else None)
    screen.goto(URI if name=='repo' else TARGET)
    screen.evaluate('document.fonts.ready')
    assert screen.locator('h1').count()==1
    assert screen.locator('video').count()==3
    assert screen.locator('.tools button').count()==(15 if script else 0)
    assert screen.locator('.exhibit figure:visible').count()==(3 if script else 15)
    assert screen.evaluate('Array.from(document.fonts).some(f=>f.status==="loaded"&&f.family==="Onest")')
    assert screen.evaluate('document.documentElement.scrollWidth===innerWidth'),width
    assert screen.evaluate('Array.from(document.querySelectorAll("video")).every(v=>v.paused && v.controls && !v.autoplay)')
    if name=='offline':
        links=screen.evaluate('Array.from(document.links,el=>el.href)')
        for location in links:
            file=(BASE/unquote(urlparse(location).path).lstrip('/')).resolve()
            assert file.is_relative_to(OFFLINE) and file.is_file(),file
    if script and motion=='no-preference':
        screen.screenshot(path=ART/'proof'/f'{name}-{width}-index.png')
    if not script:
        screen.evaluate('window.scrollTo(0,document.documentElement.scrollHeight)')
        assert screen.evaluate('document.documentElement.scrollWidth===innerWidth')
        assert not errors,errors[:5]
        screen.close()
        return dict(width=width,javascript=False,figures=15)
    videos=[]
    for key in STYLES:
        section=screen.locator('#'+key)
        screen.locator('.chooser a[href="#'+key+'"]').click()
        screen.wait_for_function('k=>location.hash==="#"+k',arg=key)
        for i in range(5):
            control=section.locator('button').nth(i)
            control.focus()
            control.press('Enter' if i%2 else 'Space')
            assert control.get_attribute('aria-pressed')=='true'
            assert section.locator('button[aria-pressed=true]').count()==1
            assert section.locator('figure:visible').count()==1
            assert section.locator('figure:visible').get_attribute('id')==control.get_attribute('aria-controls')
            assert screen.evaluate('document.documentElement.scrollWidth<=innerWidth'),(key,i,width)
            if i<4:
                image=section.locator('figure:visible img')
                result=image.evaluate('async img=>{await img.decode();return [img.naturalWidth,img.naturalHeight];}')
                assert result==[1920,1080]
            if i==0 and motion=='no-preference':
                screen.evaluate("id=>document.getElementById(id).scrollIntoView()",key)
                screen.screenshot(path=ART/'proof'/f'{name}-{width}-{key}.png')
        v=section.locator('video')
        assert v.evaluate('v=>v.paused')
        if play:
            v.evaluate('v=>v.play()')
            screen.wait_for_function("key=>document.querySelector('#'+key+' video').currentTime>.08",arg=key)
            metrics=v.evaluate("""async v=>{
                v.pause();
                const frames=[];
                for (const t of [.5,5.51,9.76]){
                    await new Promise((ok,err)=>{
                      v.addEventListener('seeked',ok,{once:true});
                      v.addEventListener('error',err,{once:true});
                      v.currentTime=t;
                    });
                    frames.push(v.currentTime);
                }
                await v.play();
                return {width:v.videoWidth,height:v.videoHeight,duration:v.duration,frames};
              }""")
            assert metrics['width']==1920 and metrics['height']==1080 and metrics['duration']==10
            videos.append(metrics)
        section.locator('button').first.press('Enter')
        assert v.evaluate('v=>v.paused')
        section.locator('.jump').click()
        screen.wait_for_function('location.hash==="#auswahl"')
    assert not errors,errors[:5]
    screen.close()
    info=dict(width=width,motion=motion,controls=15,errors=errors,overflow=False)
    if videos:info['playback']=videos
    return info


def run():
    report={'transport':'HTTP loopback. Managed Chromium blocks local file URLs.'}
    for key in STYLES:
        for tag in LABELS:
            p=DEST/f'{key}-{tag}.jpg'
            image=Image.open(p)
            assert image.size==(1920,1080)
            image.verify()
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path='/usr/bin/chromium')
        report['browser']=browser.version
        for name in ['repo','offline']:
            runs=[]
            for w in ([375,768,1280,1440] if name=='repo' else [320,375,768,1280,1440,1920]):
                for motion in ['no-preference','reduce']:
                    runs.append(page_check(browser,name,w,motion,play=(w in [375,1440] and motion=='no-preference')))
                print(name,w,'both motion settings',flush=True)
            runs.append(page_check(browser,name,375,'reduce',False))
            report[name]=runs
        browser.close()
    report['pdf']=json.loads((ART/'print/audit.json').read_text())
    assert len(report['pdf'])==14 and (OFFLINE/PDF).read_bytes()==(DEST/PDF).read_bytes()
    (BASE/'docs/qa/edition.json').write_text(json.dumps(report,indent=2,ensure_ascii=False)+'\n')


if __name__=='__main__':run()
