"""Print the German speaker sheet using only local fonts and the three captured sites."""
import base64,os
from pathlib import Path
import fitz
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[2]
def embed(file,mime):
    raw=(root/file).read_bytes()
    return 'data:'+mime+';base64,'+base64.b64encode(raw).decode('ascii')
fonts=''
for family,file,weight,style in [
    ('Onest','onest','400 700','normal'),('Title','bricolage','550','normal'),
    ('Label','source-code','510','normal'),('Book','source-serif-italic','370','italic')]:
    uri=embed('assets/fonts/'+file+'.woff2','font/woff2')
    fonts+=f'@font-face{{font-family:{family};src:url({uri});font-weight:{weight};font-style:{style}}}'
scene=[
    ('01-waermebild','00 – 40 s','Wärmebild','Die Lupe über das Gerät führen. <b>Gerät öffnen</b> wählen, zwei Schritte vor, dann <b>Übersicht</b>.',
     '„Die Farben stehen für berechnete Temperaturen. Die Außenmaße folgen der Anleitung. Bei den Bauteilen im Inneren zeige ich, was geschätzt ist.“'),
    ('04-pruefstand','40 – 65 s','Prüfstand','Zur Auswahl zurück. <b>Kompressor im Schnitt</b> und <b>Prüfstand</b> wählen. Den Regler langsam bewegen.',
     '„Wenn der Rollkolben den Dampf verdichtet, steigen Druck und Temperatur. Im Diagramm wandert der Punkt mit. Beide Ansichten lesen dieselben Daten.“'),
    ('05-atelier','65 – 85 s','Atelier','Zurück zur <b>Startseite</b> von <b>Atelier</b>. <b>Licht bewegen</b>, zum Kapitel <b>Ihr Haus</b> wechseln und <b>An der Wand</b> wählen.',
     '„Hier sieht man, was die Aufstellung für das Schlafzimmer bedeutet. Der Pegel am Fenster ist eine erste Schätzung. Die Fachplanung kommt danach.“')
]
cards=''
for i,(file,t,name,do,say) in enumerate(scene):
    src=embed('docs/submission/'+file+'.jpg','image/jpeg')
    cards+=f"""<article><div class="pic"><img alt="{name}" src="{src}"></div>
      <div><div class="top"><h2>{name}</h2><small>{t}</small></div>
      <p>{do}</p><p class="say">{say}</p></div></article>"""
html="""<!doctype html><html lang="de"><head><meta charset="utf-8">
<title>Hochwald · Drei Wege zur Wärme · Gesprächsnotizen</title>
<style>"""+fonts+"""
@page{size:A4;margin:0}*{box-sizing:border-box}body,h1,h2,p{margin:0}
body{width:210mm;color:#10271f;background:#f8f6ef;font:440 15px/1.35 Onest;letter-spacing:-.21px;
-webkit-print-color-adjust:exact;print-color-adjust:exact}
main{width:210mm;height:296.8mm;padding:40px 48px 31px;display:flex;flex-direction:column}
header,.top,footer,.exit{display:flex;align-items:center;justify-content:space-between}
header,small,footer,.hint{font:510 12px/1.4 Label;letter-spacing:.22px;text-transform:uppercase}
header{border-bottom:1px solid #142b22;padding-bottom:14px}
header span:first-child{display:flex;align-items:center;gap:8px}
header i{width:10px;height:10px;border-radius:20px;background:#d24c1c}
h1{font:550 69px/.99 Title;letter-spacing:-3.4px;margin:27px 0 15px}
h1 em{font:italic 370 71px/1 Book;letter-spacing:-3.6px}
b{font-weight:655}
.lead{max-width:620px;font:460 18.5px/1.38 Onest;letter-spacing:-.45px}
.hint{background:#10271f;color:#faf8ef;padding:12px 15px;display:flex;align-items:center;
gap:11px;margin:22px 0 6px;font-size:11.5px}
.hint b{color:#ff9456}.hint span{margin-left:auto}
.list{flex:1;display:grid;grid-template-rows:repeat(3,1fr)}
article{display:grid;grid-template-columns:256px 1fr;gap:24px;
align-items:center;border-bottom:1px solid #b1b8ae;min-height:180px;padding:13px 0}
.pic{height:160px;box-shadow:0 0 0 1px #10271f20;line-height:0}
img{width:100%;height:100%;object-fit:contain}
.top{margin-bottom:8px}
h2{font:550 31px/.96 Title;letter-spacing:-1.35px}
small{font-size:12px;color:#a33b16;white-space:nowrap;margin-left:10px}
article p{font-size:14.3px;line-height:1.39}
p.say{margin-top:8px;color:#344b43}
.exit{margin:20px 0 18px;gap:12px;align-items:baseline}
.exit p{font:italic 370 25px/1.12 Book;letter-spacing:-.85px}
footer{padding-top:12px;border-top:1px solid #142b22;font-size:10.8px;color:#334a40;text-transform:none}
</style></head>
<body><main>
<header><span><i></i> Hochwald &nbsp; / &nbsp; Juno Henseler</span><span>Gesprächsnotizen &nbsp; · &nbsp; 90 Sekunden</span></header>
<h1>Drei Wege zur <em>Wärme.</em></h1>
<p class="lead">„Ich habe für einen fiktiven Fachbetrieb drei Websites entworfen. Alle zeigen dieselbe Wärmepumpe. Der Einstieg ändert sich mit der Zielgruppe.“</p>
<div class="hint"><b>Alt + Umschalt + D</b> Zur Auswahl <span>Nur das Browserfenster teilen</span></div>
<div class="list">"""+cards+"""</div>
<div class="exit"><p>„Was würden Sie Ihrer Kundschaft zuerst zeigen?“</p><small>85 – 90 s</small></div>
<footer><span>© 2026 Juno Henseler &nbsp; · &nbsp; Persönliche Notizen</span><span>Für die Nachbesprechung den markierten Film verwenden.</span></footer>
</main></body></html>"""
target=root/'docs/PITCH.pdf'
with sync_playwright()as pw:
    b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM','/usr/bin/chromium'),args=['--disable-gpu'])
    p=b.new_page(viewport=dict(width=794,height=1123),locale='de-DE')
    p.route('http://**/*',lambda route:route.abort())
    p.route('https://**/*',lambda route:route.abort())
    p.set_content(html)
    p.evaluate('document.fonts.ready')
    p.evaluate("Promise.all(Array.from(document.images,e=>e.decode()))")
    assert p.evaluate("Array.from(document.querySelectorAll('main, .list,article,footer')).every(el=>el.scrollHeight<=el.clientHeight+1&&el.scrollWidth<=el.clientWidth+1)")
    blob=p.pdf(print_background=True,prefer_css_page_size=True,tagged=True)
    b.close()
doc=fitz.open(stream=blob,filetype='pdf')
assert len(doc)==1 and len(doc[0].get_images())>=3
doc.set_metadata({**doc.metadata,'author':'Juno Henseler','subject':'© 2026 Juno Henseler · Persönliche Gesprächsnotizen'})
doc.save(target,garbage=4,deflate=True)
with fitz.open(target)as doc:
    text=doc[0].get_text()
    assert all(t in text for t in ['Wärmebild','Prüfstand','Atelier','Juno Henseler','Fachplanung'])
    preview=root/'_work/qa/editor'
    preview.mkdir(exist_ok=True,parents=True)
    doc[0].get_pixmap().save(preview/'guide.png')
    print(target.name,len(doc),target.stat().st_size)
