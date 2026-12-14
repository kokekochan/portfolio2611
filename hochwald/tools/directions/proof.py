"""Static artboards. Serve the repository subdirectory on loopback port 3100."""
from io import BytesIO
from pathlib import Path
import argparse
import json
from PIL import Image,ImageStat
from playwright.sync_api import sync_playwright

BASE=Path(__file__).resolve().parents[2]
ART=BASE/'_work/boards'
DEST=BASE/'docs/directions'
URL='http://127.0.0.1:3100/tools/directions/stage.html'
SIZE=(1920,1080)


def load(browser,name,extra=''):
    p=browser.new_page(viewport=dict(width=SIZE[0],height=SIZE[1]),locale='de-DE',device_scale_factor=1)
    errors=[]
    p.on('console',lambda msg:errors.append(msg.text) if msg.type=='error' else None)
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.on('request',lambda r:errors.append(r.url) if not r.url.startswith('http://127.0.0.1:3100/') else None)
    p.goto(URL+'?view='+name+extra,wait_until='load')
    for _ in range(120):
        if p.evaluate('window.ready') or errors:break
        p.wait_for_timeout(150)
    assert p.evaluate('window.ready') and not errors,(name,errors[:5])
    return p


def check(p,name):
    overflow=p.evaluate('window.measure()')
    fonts=p.evaluate('[...document.fonts].filter(f=>f.status==="loaded").map(f=>f.family)')
    print(name,fonts,overflow[:3],flush=True)
    assert not overflow
    assert fonts
    assert p.evaluate('document.documentElement.scrollWidth===1920 && document.documentElement.scrollHeight===1080')
    return dict(view=name,fonts=fonts,width=1920,height=1080,overflow=overflow)


def print_page(p,name):
    folder=ART/'print'
    folder.mkdir(exist_ok=True,parents=True)
    p.emulate_media(media='screen')
    p.add_style_tag(content='*{-webkit-print-color-adjust:exact;print-color-adjust:exact}')
    p.pdf(path=folder/(name+'.pdf'),width='1920px',height='1080px',print_background=True,
        margin={k:'0px' for k in ['top','right','bottom','left']},tagged=True)


def still(p,name,release=False):
    proof=check(p,name)
    buf=p.screenshot()
    image=Image.open(BytesIO(buf)).convert('RGB')
    assert image.size==SIZE
    assert ImageStat.Stat(image.convert('L')).stddev[0]>18
    save=ART/'proof'
    save.mkdir(exist_ok=True,parents=True)
    (save/(name+'.png')).write_bytes(buf)
    image.resize((960,540),Image.Resampling.LANCZOS).save(save/(name+'.jpg'),quality=92,subsampling=0)
    if release:
        DEST.mkdir(exist_ok=True,parents=True)
        image.save(DEST/(name+'.jpg'),quality=95,subsampling=0,optimize=True,progressive=True)
        proof['bytes']=(DEST/(name+'.jpg')).stat().st_size
    return proof


if __name__=='__main__':
    args=argparse.ArgumentParser()
    args.add_argument('views',nargs='*')
    args.add_argument('--draft',action='store_true')
    args.add_argument('--release',action='store_true')
    args.add_argument('--print',action='store_true')
    opt=args.parse_args()
    assert not (opt.draft and opt.release)
    all_views=[k+'-'+page for k in 'ABC' for page in ['hero','spread','cycle','type']]
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path='/usr/bin/chromium')
        report=[]
        for name in opt.views or all_views:
            page=load(browser,name,'&draft' if opt.draft else '')
            report.append(still(page,name,opt.release))
            if opt.print:print_page(page,name)
            page.close()
        browser.close()
        if opt.release and len(report)==12:
            (BASE/'docs/qa/boards.json').write_text(json.dumps(report,indent=2)+'\n')
