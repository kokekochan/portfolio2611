"""Build the Gate A comparison, contact sheets and bookmarked review document.
This is isolated documentation. It does not import, generate or publish the website.
"""
import json
import sys
import zipfile
import html
from pathlib import Path
from io import BytesIO
from PIL import Image
import fitz
from credit import apply,rights
from proof import BASE,ART,DEST,SIZE,print_page,sync_playwright

HERE=Path(__file__).parent
STYLES=json.loads((HERE/'themes.json').read_text())
COPY=json.loads((HERE/'copy.json').read_text())
LABELS={'hero':'Einstieg','spread':'Zerlegung','cycle':'Kältekreis','type':'Schrift und Farbe'}
NOTES='Grundlagen und Bildnachweise'
URI='http://127.0.0.1:3100/docs/directions/'
PDF='Hochwald-Gate-A.pdf'
NAME='Hochwald-Gate-A.zip'


def entry(key,theme):
    words=COPY[key]
    assert len(words['lines'])==5
    lines=''.join('<li>'+html.escape(line)+'</li>' for line in words['lines'])
    name=html.escape(theme['name'])
    colors=f"--paper:{theme['base']};--ink:{theme['ink']};--accent:{theme['signal']}"
    content=f"""
    <section class="plate" id="{key}" aria-labelledby="heading-{key}" style="{colors}">
      <div class="wrap">
        <div class="row"><h2 class="direction" id="heading-{key}"><span class="section-id">{key}</span> {name}</h2>
          <a class="jump" href="#auswahl">Zur Auswahl ↑</a></div>
        <div class="exhibit">"""
    for i,(tag,label) in enumerate(LABELS.items()):
        title=html.escape(words['idea']) if tag=='hero' else label
        alt=html.escape(words['alt'][tag])
        desc=f'<ol>{lines}</ol>' if tag=='type' else f'<p>{alt}</p>'
        img=f'{key}-{tag}.jpg'
        sheet=f'<a href="{key}-board.jpg">Alle vier Bilder auf einer Tafel</a>' if tag=='hero' else ''
        content+=f"""
          <figure id="{key}-{tag}" data-name="{label}">
            <a href="{img}" aria-label="{label} für {name} vergrößern"><img src="{img}" width="1920" height="1080" loading="lazy" alt="{alt}"></a>
            <figcaption><b>0{i+1} &nbsp; / &nbsp; {name}</b><h3>{title}</h3>
              {desc}<a href="{img}">Bild öffnen · 1.920 × 1.080</a>{sheet}</figcaption>
          </figure>"""
    film=f'{key}-motion.mp4'
    content+=f"""
          <figure id="{key}-film" data-name="Film · 10 s">
            <video width="1920" height="1080" controls playsinline muted preload="none" poster="{key}-hero.jpg"
              aria-label="{name} in Bewegung, zehn Sekunden ohne Ton" aria-describedby="{key}-text" src="{film}"></video>
            <figcaption><b>05 &nbsp; / &nbsp; {name}</b><h3>In Bewegung</h3>
              <p id="{key}-text">{html.escape(words['film'])}</p>
              <a href="{film}" download>MP4 laden · 10 s · 60 fps</a>
              <p>© 2026 Juno Henseler · Nur zur Ansicht</p></figcaption>
          </figure>
        </div>
      </div>
    </section>"""
    return content


def index():
    path=DEST/'index.html'
    target=path.read_text()
    left,right='<!-- plates -->','<!-- /plates -->'
    content=''.join(entry(k,v) for k,v in STYLES.items())
    path.write_text(target[:target.index(left)+len(left)]+content+'\n    '+target[target.index(right):])


def boards():
    # Keep all 16:9 images intact, with a slim matching mat between them.
    for key in STYLES:
        w,h=1664,936
        gap=19
        mat='#20332b' if key=='A' else '#d3d1c9' if key=='B' else '#dcd5c7'
        page=Image.new('RGB',(2*w+3*gap,2*h+3*gap),mat)
        for i,name in enumerate(LABELS):
            source=Image.open(ART/'proof'/(key+'-'+name+'.png')).convert('RGB')
            page.paste(source.resize((w,h),Image.Resampling.LANCZOS),(gap+i%2*(w+gap),gap+i//2*(h+gap)))
        page.save(DEST/(key+'-board.jpg'),quality=92,subsampling=0,optimize=True,progressive=True)


def bookends():
    boxes=[]
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path='/usr/bin/chromium')
        for area in ['auswahl','hinweise']:
            page=browser.new_page(viewport=dict(width=1920,height=1080),locale='de-DE')
            errors=[]
            page.on('pageerror',lambda e:errors.append(str(e)))
            page.goto(URI)
            page.evaluate("""section=>{
                document.body.classList.add('printing');
                document.getElementById(section).classList.add('selected');
                for (const [i,a] of [...document.querySelectorAll('.chooser a')].entries()){
                  a.removeAttribute('href');
                  a.querySelector('.label span').textContent=['S. 02–05','S. 06–09','S. 10–13'][i];
                }
                return document.fonts.ready;
            }""",area)
            assert not errors,errors
            assert page.evaluate('document.body.scrollHeight===1080 && document.body.scrollWidth===1920')
            if area=='auswahl':
                boxes=page.evaluate("""Array.from(document.querySelectorAll('.chooser a'),a=>{
                    const r=a.getBoundingClientRect();return [r.left,r.top,r.right,r.bottom];
                })""")
            gap=page.evaluate("""([area])=>{
                const last=document.querySelector(area==='auswahl'?'.decision':'.credits');
                const foot=document.querySelector(area==='auswahl'?'.folio':'footer');
                return foot.getBoundingClientRect().top-last.getBoundingClientRect().bottom;
            }""",[area])
            print(area,'clearance',gap,flush=True)
            data=page.screenshot()
            (ART/'proof'/(area+'.png')).write_bytes(data)
            im=Image.open(BytesIO(data)).convert('RGB')
            im.resize((960,540),Image.Resampling.LANCZOS).save(ART/'proof'/(area+'.jpg'),quality=94,subsampling=0)
            if area=='auswahl':
                im.save(DEST/'vergleich.jpg',quality=94,subsampling=0,optimize=True,progressive=True)
            assert gap>12
            print_page(page,area)
            page.close()
        browser.close()
    return boxes


def deck(boxes):
    sequence=['auswahl']+[k+'-'+tag for k in STYLES for tag in LABELS]+['hinweise']
    doc=fitz.open()
    toc=[[1,'Hochwald · Auswahl',1]]
    for i,key in enumerate(sequence,1):
        book=fitz.open(ART/'print'/(key+'.pdf'))
        assert len(book)==1 and len(book[0].get_text())>140,(key,len(book))
        # Keep the drafting linework lossless. Recompress only the studio images.
        if key.startswith(('A-','C-')) and not key.endswith('-type'):
            # Rewrite the RGB XObject only, keeping its profile and separate alpha mask.
            # Reprocessing the full page in MuPDF drops Chromium pattern resources.
            for xref,alpha,w,h,bits,space,_,_,fmt in book[0].get_images():
                raw=book.xref_stream(xref)
                if bits!=8 or len(raw)!=3*w*h or fmt!='FlateDecode':continue
                data=BytesIO()
                Image.frombytes('RGB',(w,h),raw).save(data,'JPEG',quality=95,subsampling=0,optimize=True)
                book.update_stream(xref,data.getvalue(),compress=0)
                book.xref_set_key(xref,'Filter','/DCTDecode')
        doc.insert_pdf(book,links=False,annots=False)
        if '-' in key:
            name,slot=key.split('-')
            if slot=='hero':toc.append([1,name+' · '+STYLES[name]['name'],i])
            toc.append([2,LABELS[slot],i])
        book.close()
    toc.append([1,NOTES,len(doc)])
    doc.set_toc(toc,collapse=1)
    doc.set_metadata({'title':'Hochwald · Wärme sichtbar machen','author':'Juno Henseler · Konzept und Art Direction',
                      'subject':'Entwurfsauswahl A, B, C · Unabhängige Konzeptstudie · Dezember 2026 · '+rights})
    doc.set_language('de-DE')
    doc.set_pagemode('UseNone')
    for i,box in enumerate(boxes):
        doc[0].insert_link(dict(kind=fitz.LINK_GOTO,page=1+i*4,
                                **{'from':fitz.Rect(*(v*.75 for v in box))},to=fitz.Point(0,0),zoom=0))
    doc.save(DEST/PDF,garbage=4,deflate=True,deflate_fonts=True,use_objstms=1)
    doc.close()
    reopened=fitz.open(DEST/PDF)
    assert len(reopened)==14
    assert [a['page'] for a in reopened[0].get_links()]==[1,5,9]
    assert len(reopened.get_toc())==17
    print('Review PDF',len(reopened),'pages,',(DEST/PDF).stat().st_size,'bytes',flush=True)
    import numpy as np
    stats=[]
    for page,key in zip(reopened,sequence):
        pix=page.get_pixmap(matrix=fitz.Matrix(4/3,4/3),alpha=False)
        assert (pix.width,pix.height)==SIZE
        screen=np.asarray(Image.open(ART/'proof'/(key+'.png')).convert('RGB'))
        paper=np.frombuffer(pix.samples,dtype=np.uint8).reshape((1080,1920,3))
        diff=np.abs(screen.astype('i2')-paper)
        mean=float(diff.mean())
        assert mean<5 and float((diff>28).mean())<.05,(key,mean)
        assert len(page.get_text())>140
        Image.fromarray(paper).resize((704,396),Image.Resampling.LANCZOS).save(
          ART/'print'/f'slide-{page.number+1:02d}.jpg',quality=93,subsampling=0)
        stats.append(dict(name=key,meanAbsoluteError=round(mean,3),characters=len(page.get_text())))
    (ART/'print/audit.json').write_text(json.dumps(stats))
    reopened.close()


def bundle():
    archive=ART/NAME
    with zipfile.ZipFile(archive,'w',compression=zipfile.ZIP_DEFLATED,compresslevel=6) as z:
        prefix='Hochwald/'
        for name in ['index.html','review.css','review.js']:
            s=(DEST/name).read_text().replace('../../tools/directions/fonts/','schrift/').replace('../../assets/brand/','zeichen/')
            z.writestr(prefix+name,s)
        z.write(BASE/'RIGHTS.txt',prefix+'RIGHTS.txt')
        z.write(BASE/'assets/brand/hochwald-mark.svg',prefix+'zeichen/hochwald-mark.svg')
        for name in ['onest.woff2','sources.json',*[p.name for p in sorted((HERE/'fonts').glob('*-OFL.txt'))]]:
            z.write(HERE/'fonts'/name,prefix+'schrift/'+name)
        media=[k+'-'+tag+'.jpg' for k in STYLES for tag in [*LABELS,'board']]
        for name in [PDF,'vergleich.jpg',*media,*[k+'-motion.mp4' for k in STYLES]]:
            z.write(DEST/name,prefix+name,compress_type=zipfile.ZIP_STORED)
    with zipfile.ZipFile(archive) as z:
        assert z.testzip() is None
        assert len(z.infolist())==32
        z.extractall(ART/'offline')
    print(archive.name,archive.stat().st_size,'bytes',flush=True)


if __name__=='__main__':
    if 'zip' in sys.argv:bundle()
    else:
        index()
        boards()
        deck(bookends())
        apply()
