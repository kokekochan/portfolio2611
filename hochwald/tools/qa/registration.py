"""Orthographic checks. Archive the PDF composites locally and publish only our own graphics."""
from pathlib import Path
import math, json, hashlib, io
from PIL import Image, ImageDraw, ImageFont, ImageOps
from PIL.PngImagePlugin import PngInfo
import fitz

root=Path(__file__).resolve().parents[2]
renders=root/'_work/render'
dest=root/'docs/reference'
private=dest/'private'
private.mkdir(exist_ok=True)
facts=json.loads((dest/'geraet.json').read_text())
measured=json.loads((dest/'dimensions.json').read_text())['measurements']
manual=next((root/'_quellen/vaillant').glob('*1522029.pdf'))
assert hashlib.sha256(manual.read_bytes()).hexdigest()==facts['manual']['sha256']
document=fitz.open(manual)
# One registration scale per view. Calibrated against the horizontal witness marks
# in a 4 px/pt crop. Do not separately stretch height to match the silhouette.
# Values after crop: left mark, right mark, floor or case midline, known span.
register={
 'front':(21,(330,224,532,408),91.5,714.5,593,1100),
 'right':(21,(357,520,473,693),103,358,583,450),
 'rear':(22,(75,220,271,406),122,745,581,1100),
 'bottom':(22,(65,45,280,190),134,761,300,1100),
 'top':(22,(65,45,280,190),134,761,300,1100)
}
fonts=Path('/usr/share/fonts/truetype/dejavu')
def font(size,bold=False):
    return ImageFont.truetype(str(fonts/('DejaVuSans-Bold.ttf' if bold else 'DejaVuSansMono.ttf')),size)
names={'front':'Vorderansicht','right':'Seitenansicht, rechts','rear':'Rückansicht',
       'top':'Draufsicht · Grundriss gespiegelt','bottom':'Unteransicht'}
red='#cb3924'
ink='#172c32'
paper='#f7f6f2'
for key,(page,clip,x0,x1,y0,mm) in register.items():
    img=Image.open(renders/f'ortho-{key}.png').convert('RGBA')
    w,h=img.size
    plan=key in ('top','bottom')
    ox,oy=w/2,h/2 if plan else h/2+482.5
    scale=mm/(x1-x0)
    # Independent pixel check on the model render. Include projecting screws and rails.
    alpha=img.getchannel('A')
    box=alpha.point(lambda x:255 if x>=128 else 0).getbbox()
    target=(527,965) if key=='right' else (1106.5,527 if plan else 965)
    assert abs(box[2]-box[0]-target[0])<=2 and abs(box[3]-box[1]-target[1])<=2,(key,box)
    base=Image.new('RGB',(w,h),paper)
    base.paste(img,mask=alpha)
    pdf=document[page-1].get_pixmap(matrix=fitz.Matrix(4,4),clip=fitz.Rect(*clip),colorspace=fitz.csGRAY)
    lines=Image.frombytes('L',(pdf.width,pdf.height),pdf.samples)
    # Omit borders, typography and all irrelevant page content.
    y1=0 if plan else y0-965/scale-5
    lines=lines.crop((round(x0-46),round(y1),round(x1+46),round(y0+(190 if plan else 5))))
    upper=round(y1)
    if key=='top':
        lines=ImageOps.flip(lines)
    im=lines.resize((round(lines.width*scale),round(lines.height*scale)),Image.Resampling.LANCZOS)
    px=round(ox-(x0-round(x0-46)+(x1-x0)/2)*scale)
    py=round(oy-((lines.height-y0 if key=='top' else y0)-upper)*scale)
    screen=Image.new('L',(w,h),0)
    screen.paste(ImageOps.invert(im),(px,py))
    over=Image.blend(base,Image.new('RGB',(w,h),'white'),.38)
    over.paste('#ea3724',mask=screen)
    # All public lines below are redrawn from published dimensions.
    witness=base.copy()
    d=ImageDraw.Draw(witness)
    def line(x1,y1,x2,y2,fill=red):
        d.line((x1,y1,x2,y2),fill=fill,width=2)
    def cross(x,y):
        line(x-11,y,x+11,y)
        line(x,y-11,x,y+11)
        d.ellipse((x-5,y-5,x+5,y+5),outline='#ffffff',width=1)
    def ruler(x1,x2,y,label):
        line(x1,y,x2,y)
        for x in (x1,x2):line(x-5,y+6,x+5,y-6)
        a=(x1+x2)/2
        half=len(label)*6.8+9
        d.rectangle((a-half,y-14,a+half,y+14),fill=paper)
        d.text((a,y-1),label,font=font(19),fill=ink,anchor='mm')
    if not plan:
        half=225 if key=='right' else 550
        d.rectangle((ox-half,oy-965,ox+half,oy),outline=red,width=2)
        ruler(ox-half,ox+half,28,'450 mm' if key=='right' else '1.100 mm')
        x=ox-half-34
        line(x,oy-965,x,oy)
        for y in (oy,oy-965):line(x-6,y+5,x+6,y-5)
        label=Image.new('RGB',(94,28),paper)
        ImageDraw.Draw(label).text((47,14),'965 mm',font=font(19),fill=ink,anchor='mm')
        witness.paste(label.transpose(Image.Transpose.ROTATE_90),(round(x-35),round(oy-529.5)))
        if key=='front':
            for x in (ox-370,ox+370):cross(x,oy-19)
            ruler(ox-370,ox+370,oy+28,'740 mm')
            d.ellipse((ox-467,oy-768,ox+59,oy-242),outline='#a7c7c6',width=2)
        if key=='rear':
            for x in (ox-396,ox-486):cross(x,oy-122)
            ruler(ox-486,ox-396,oy+28,'90 mm')
        if key=='right':
            line(ox+225,oy-710,ox+266,oy-710)
            line(ox+266,oy-920,ox+266,oy-367)
            ruler(ox-238.5,ox+238.5,oy+28,'477 mm')
    else:
        d.rectangle((ox-550,oy-225,ox+550,oy+225),outline=red,width=2)
        for x in (ox-370,ox+370):
            for y in (oy-238.5,oy+238.5,oy-180,oy+180):cross(x,y)
        ruler(ox-370,ox+370,oy-294,'740 mm')
        ruler(ox-550,ox+550,oy+294,'1.100 mm')
        if key=='bottom':cross(ox-100,oy+132.5)
    for pic,folder,mode in [(witness,dest,'MASSKONTROLLE'),(over,private,'PDF-ÜBERLAGERUNG · INTERN')]:
        canvas=Image.new('RGB',(w+60,h+172),paper)
        canvas.paste(pic,(30,94))
        d=ImageDraw.Draw(canvas)
        d.text((30,18),'HOCHWALD    /    '+mode,font=font(15),fill=red)
        d.text((30,45),names[key],font=font(24,True),fill=ink)
        d.text((w+30,52),'S. '+str(page),font=font(16),fill=ink,anchor='ra')
        d.line((30,84,w+30,84),fill=ink)
        d.line((30,h+98,w+30,h+98),fill=ink)
        note={'front':'Rot · Nennmaße    /    Hellblau · geschätzter Ring','right':'Rückseitiger Überstand 41 mm','top':'Nur Grundrissprüfung · keine Herstelleransicht des Deckels',
              'bottom':'Ablauf und Befestigungsachsen','rear':'Rohrmitten 122 mm über der Standfläche'}[key]
        d.text((30,h+111),note if folder==dest else 'Rot · 8000041775_04    /    Grau · Rekonstruktion',font=font(16),fill=ink)
        d.text((30,h+138),'VWL 75/8.1 A 230V    ·    1 mm / Pixel    ·    8000041775_04',font=font(14),fill=ink)
        info=PngInfo()
        if folder==dest:
            credit='© 2026 Juno Henseler'
            d.text((w+30,18),credit,font=font(15),fill=ink,anchor='ra')
            info.add_itxt('Author','Juno Henseler')
            info.add_itxt('Copyright',credit+' · Nur zur Ansicht. Rechte Dritter bleiben unberührt.')
        canvas.save(folder/f'overlay-{key}.png',optimize=True,pnginfo=info)
    print(key,'render extent',box,'px/mm',scale)
