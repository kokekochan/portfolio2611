"""Export a marked A4 handout from the local editor. Existing copies are preserved."""
import argparse,os,re,subprocess
from pathlib import Path
from urllib.parse import urlparse
import fitz
from playwright.sync_api import sync_playwright

root=Path(__file__).resolve().parents[2]
hand=root/'_work/handoff'

def validate(raw,tag,name):
    with fitz.open(stream=raw,filetype='pdf') as pdf:
        assert len(pdf)==1
        page=pdf[0]
        assert abs(page.rect.width-595)<1 and abs(page.rect.height-842)<1
        assert not page.get_links() and not pdf.embfile_names()
        text=page.get_text()
        assert text.count(tag)>=4 and name in text
        for term in ('Wärmebild','Prüfstand','Atelier','© 2026 Juno Henseler','Gesetzlich erlaubte','Keine Verbindung zu Vaillant'):
            assert term in text,term
        assert '127.0.0.1' not in text and 'localhost' not in text
        assert len(page.get_image_info())==3
        for x,y,u,v,*_ in page.get_text('blocks'):
            assert min(x,y,page.rect.width-u,page.rect.height-v)>18
        assert all(b not in raw for b in (b'_work/',b'/JavaScript',b'http://127.0.0.1'))

def capture(browser,origin,slug,tag):
    page=browser.new_page(locale='de-DE')
    issues=[]
    page.on('response',lambda r:issues.append(r.url) if r.status>=400 else None)
    page.on('pageerror',lambda e:issues.append(str(e)))
    page.route('**/*',lambda route:route.continue_() if route.request.url.startswith(origin) else route.abort())
    page.goto(origin+'blatt/')
    page.wait_for_selector('#print:enabled')
    if slug!='hochwald':
        page.locator('#study').select_option(slug)
        page.wait_for_selector('#print:enabled')
    page.locator('#code').fill(tag)
    assert page.locator('[data-code]').all_text_contents()==[tag]*4
    name=page.locator('#installer').text_content()
    raw=page.pdf(prefer_css_page_size=True,print_background=True,tagged=True,outline=True)
    page.close()
    assert not issues,issues
    with fitz.open(stream=raw,filetype='pdf') as pdf:
        pdf.set_metadata({**pdf.metadata,'author':'Juno Henseler','title':name+' · '+tag,
            'subject':'© 2026 Juno Henseler · Nur zur Beurteilung der Arbeitsprobe · Rechte Dritter bleiben unberührt.'})
        raw=pdf.tobytes(garbage=3,deflate=True)
    validate(raw,tag,name)
    return raw

if __name__=='__main__':
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument('--code',default='P01')
    cli.add_argument('--project',default='hochwald')
    args=cli.parse_args()
    tag=args.code.upper()
    if not re.fullmatch('[A-Z0-9-]{1,10}',tag) or not re.fullmatch('[a-z][a-z0-9-]{1,39}',args.project):
        cli.error('Choose a project ID and a short review code (A-Z, 0-9, hyphen).')
    hand.mkdir(exist_ok=True,parents=True)
    file=hand/(('Hochwald' if args.project=='hochwald' else args.project)+'-'+tag+'.pdf')
    if file.exists():raise FileExistsError('Choose a new code or archive the previous handout.')
    server=subprocess.Popen(['node','scripts/studio.mjs','0'],cwd=root,text=True,stdout=subprocess.PIPE)
    try:
        origin=server.stdout.readline().strip()
        assert urlparse(origin).hostname=='127.0.0.1' and origin.endswith('/')
        with sync_playwright() as pw:
            browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM','/usr/bin/chromium'),args=['--disable-gpu'])
            raw=capture(browser,origin,args.project,tag)
            browser.close()
    finally:
        server.terminate()
        server.wait(timeout=10)
    with file.open('xb') as output:output.write(raw)
    with fitz.open(file) as pdf:
        assert pdf.metadata['author']=='Juno Henseler'
        print(file.name,len(pdf),file.stat().st_size)
