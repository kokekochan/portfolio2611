"""Exercise the actual installer workflow in a temporary copy. Leave saved projects alone."""
from pathlib import Path
import json,os,shutil,subprocess,sys,tempfile
import fitz
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright

root=Path(__file__).resolve().parents[2]
work=root/'_work/qa/studio'
work.mkdir(exist_ok=True,parents=True)
source=Path(sys.argv[1]).resolve() if len(sys.argv)>1 else root

def copy_editor(dest):
    for name in ['heatpump','assets','site','scripts']:
        shutil.copytree(source/name,dest/name)
    for name in ['tools/directions/themes.json','tools/directions/fonts/sources.json','package.json','RIGHTS.txt','docs/qa/r290.json']:
        (dest/name).parent.mkdir(exist_ok=True,parents=True)
        shutil.copyfile(source/name,dest/name)
    shutil.copytree(source/'docs/reference',dest/'docs/reference',ignore=shutil.ignore_patterns('private'))
    scripts=source/'kit-offline'
    if not scripts.exists():scripts=source/'_work/portable'
    (dest/'kit-offline').mkdir()
    for name in ['demo.js','navigation.js','visit.js','key']:
        shutil.copyfile(scripts/name,dest/'kit-offline'/name)

def check(b,dest,origin):
    errors=[]
    p=b.new_page(viewport=dict(width=1440,height=900),reduced_motion='reduce')
    p.set_default_timeout(55000)
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.on('console',lambda msg:errors.append(msg.text) if msg.type=='error' else None)
    p.on('request',lambda r:errors.append(r.url) if r.url.startswith('http') and urlparse(r.url).netloc!=urlparse(origin).netloc else None)
    p.on('response',lambda r:errors.append([r.status,r.url]) if r.status>=400 else None)
    widths=[320,375,768,1280,1440]
    def width(w):
        p.set_viewport_size(dict(width=w,height=568 if w==320 else 900))
        p.evaluate('document.fonts.ready')
        p.wait_for_timeout(105)
        assert p.evaluate('document.documentElement.scrollWidth<=innerWidth'),(p.url,w)
    def snap(k,w):
        width(w)
        p.screenshot(type='jpeg',quality=84,path=work/f'{k}-{w}.jpg')
    def submit():
        with p.expect_response(lambda r:r.url==origin+'create')as reply:
            p.locator('[type="submit"]').click()
        response=reply.value
        assert response.ok,response.text()
        p.wait_for_selector('#result a')
        data=response.json()
        assert 'warning' not in data and 'file' in data,data
        assert (dest/data['file']).is_file()
        return data['id']
    p.goto(origin)
    assert not p.locator('#projects a').count()
    p.locator('#name').fill('Schwarzwaldwärme')
    p.locator('#trade').fill('Heizung und Gebäudetechnik')
    p.locator('#intro').fill('Wir planen und installieren Wärmepumpen für Altbauten und Einfamilienhäuser.')
    p.locator('input[value=C]').check()
    p.locator('#create details summary').click()
    p.locator('[name=home-1-area]').fill('245')
    p.locator('[name=home-2-name]').fill('Garten & Hof')
    p.locator('[name=offline]').check()
    first=submit()
    assert first=='schwarzwaldwaerme'
    first_dir=dest/'_work/projects'/first
    saved=(first_dir/'project.json').read_bytes()
    hashes=(first_dir/'dist/SHA256SUMS').read_bytes()
    assert json.loads(saved)['editions']==list('CAB')
    for w in widths:snap('form',w)
    p.reload()
    p.locator('#projects button').click()
    assert p.locator('input[value=C]').is_checked()
    assert p.locator('[name=home-1-area]').input_value()=='245'
    assert p.locator('[name=home-2-name]').input_value()=='Garten & Hof'
    p.locator('input[value=B]').check()
    p.locator('[name=offline]').check()
    second=submit()
    assert second==first+'-2'
    assert (first_dir/'project.json').read_bytes()==saved and (first_dir/'dist/SHA256SUMS').read_bytes()==hashes
    p.locator('#result a').click()
    p.wait_for_selector('#entry')
    assert p.locator('.option').first.evaluate('a=>a.classList.contains("variant-b")')
    p.locator('#code').fill('NF-7')
    for w in widths:snap('desk',w)
    for k in 'ABC':
        p.locator('.variant-'+k.lower()).click()
        p.wait_for_selector('.review-stamp')
        assert 'NF-7' in p.locator('.review-stamp').inner_text()
        assert 'Juno Henseler' in p.locator('meta[name=copyright]').get_attribute('content')
        assert 'noindex' in p.locator('meta[name=robots]').get_attribute('content')
        assert p.locator('#head .brand b').text_content()=='Schwarzwaldwärme'
        assert p.locator('#area').input_value()=='245'
        assert p.locator('link[rel=canonical]').count()==0
        assert 'Garten & Hof' in p.locator('.examples').inner_text()
        for w in widths:
            snap(k,w)
            assert p.evaluate("""() => {
              const header=document.querySelector('#head');
              const logo=header.querySelector('.brand').getBoundingClientRect();
              const action=header.querySelector('.head-tools').getBoundingClientRect();
              return logo.right<=action.left+1&&logo.bottom<=header.getBoundingClientRect().bottom+1;
            }"""),(k,w)
        p.keyboard.press('Alt+Shift+d')
        p.wait_for_selector('#code')
        assert p.locator('#code').input_value()=='NF-7'
    # The print copy is an owner tool. The PDF must not include the private origin or controls.
    p.goto(origin)
    p.locator('.print-link a').click()
    p.wait_for_selector('#print:enabled')
    assert p.locator('#study option').count()==3
    assert 'Hochwald' in p.locator('#installer').inner_text()
    for index,slug in enumerate(['hochwald',first,second]):
        p.locator('#study').select_option(slug)
        p.wait_for_selector('#print:enabled')
        p.locator('#code').fill('u-7 /?')
        assert p.locator('#code').input_value()=='U-7'
        p.locator('#code').fill('K-2026-A03')
        assert p.locator('[data-code]').all_text_contents()==['K-2026-A03']*4
        order=p.eval_on_selector_all('#editions section','els=>els.map(e=>e.id).join("")')
        assert order==['ABC','CAB','BAC'][index]
        if index==2:
            for w in widths:snap('print',w)
        raw=p.pdf(prefer_css_page_size=True,print_background=True,tagged=True)
        with fitz.open(stream=raw,filetype='pdf')as doc:
            assert len(doc)==1
            sheet=doc[0]
            assert not sheet.get_links() and len(sheet.get_image_info())==3
            label=sheet.get_text()
            assert label.count('K-2026-A03')==4 and 'Juno Henseler' in label
            assert 'Keine Verbindung zu Vaillant' in label
            assert '127.0.0.1' not in label and 'Werkstatt' not in label
            assert ('Schwarzwaldwärme' if index else 'Hochwald') in label
            for x,y,u,v,*_ in sheet.get_text('blocks'):
                assert min(x,y,sheet.rect.width-u,sheet.rect.height-v)>18
            sheet.get_pixmap().save(work/f'blatt-{index}.png')
    p.evaluate("window.print=()=>{document.body.dataset.printed='yes'}")
    p.locator('#print').click()
    assert p.locator('body').get_attribute('data-printed')=='yes'
    p.close()
    assert not errors,errors[:5]
    return dict(browser=b.version,widths=widths,projects=2,offlineExports=2,previousUnchanged=True,
        reusedOrder='BAC',visits=15,printedSheets=3,errors=errors,host='Disposable copy with no installed Node packages')

with tempfile.TemporaryDirectory(prefix='Editor Test ',dir=work)as temp:
    dest=Path(temp)
    copy_editor(dest)
    server=subprocess.Popen(['node','scripts/studio.mjs','0'],cwd=dest,text=True,stdout=subprocess.PIPE)
    try:
        origin=server.stdout.readline().strip()
        assert origin.startswith('http://127.0.0.1:') and origin.endswith('/')
        with sync_playwright() as pw:
            b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM','/usr/bin/chromium'),args=['--disable-gpu'])
            result=check(b,dest,origin)
            b.close()
    finally:
        server.terminate()
        server.wait(timeout=10)
print(result)
(root/'docs/qa/studio.json').write_text(json.dumps(result,indent=2)+'\n')
