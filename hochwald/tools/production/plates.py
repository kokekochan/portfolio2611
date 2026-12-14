"""Package original Cycles plates and the matching hidden-line projections for all three sites."""
from pathlib import Path
import json
import sys
import cv2
from PIL import Image
from drawing import ROOT, ART, Plotter, positions, META, FIX, PARTS

ASSETS=ROOT/'assets'
PROFILE=ROOT/'heatpump/profiles/vwl75'
WORK=ROOT/'_work/v4'
BOARDS=ART/'plates'
PRODUCT=WORK/'product'
CHAPTERS=json.loads((PROFILE/'cameras.json').read_text())
PUMP={'compressor','jacket','collector','separator','exchanger','reverse','expansion','pipes','sensors','pump','water'}
COVERS=[v['id'] for v in META['covers']]

def web(im,name,w,q=87):
    if isinstance(im,Path):im=Image.open(im)
    if im.width>w:im=im.resize((w,round(im.height*w/im.width)),Image.Resampling.LANCZOS)
    f=ASSETS/(name+'.webp')
    f.parent.mkdir(exist_ok=True,parents=True)
    if name=='plans/view-front':
        # The grille has antialiased ink edges on a single paper tint.
        # An indexed palette preserves line placement better than lossy chroma.
        # The transparent edges around the projected feet must show the drawing grid.
        alpha=im.getchannel('A')
        im=im.convert('RGB').quantize(16,dither=Image.Dither.NONE).convert('RGB')
        im.putalpha(alpha)
        im.save(f,lossless=True,method=6)
        assert Image.open(f).getchannel('A').tobytes()==alpha.tobytes()
    else:im.save(f,quality=q,method=5)
    print(f.name,f.stat().st_size,flush=True)

def figures():
    pen=Plotter(1280,900,2.4)
    for i,pose in enumerate(CHAPTERS):
        shown=PUMP if pose.get('focus')=='pump' else set(pen.groups)-set(COVERS) if pose.get('focus')=='inside' else pen.groups
        moves={key:1. if key in COVERS[:pose['panels']] or key not in COVERS and pose.get('open') else 0. for key in PARTS}
        screws={(s['belongs'],s['stage']):moves[s['belongs']] for s in FIX.values()}
        offset=positions(pen.groups,moves,screws,set(pen.groups)-set(shown))
        highlight=pose['id'] if pose['id'] in COVERS else {6:'fan',7:'compressor',8:'separator',9:'fan'}.get(i)
        img=pen.render(pose['yaw'],pose['pitch'],pose['span'],pose['focusMm'],offset,highlight)
        web(Image.fromarray(img),'plans/'+pose['id'],1280,94)
        web(PRODUCT/(pose['id']+'.png'),'units/'+pose['id'],1536,90)
    pen.close()
    for name in ['front','side','top']:
        web(BOARDS/('b-'+name+'.png'),'plans/view-'+name,1300,97)

def art():
    for name in ['a-hero','a-heat','c-hero']:
        for w in [1200,2400]:web(BOARDS/(name+'.png'),f'images/{name}-{w}',w,86 if name=='a-heat' else 88 if w==1200 else 90)
    for name in ['c-macro','c-detail','a-pack']:
        web(BOARDS/(name+'.png'),'images/'+name,1190,88)
    # Separate physical light positions. No film or image bundle on first paint.
    from develop import Studio
    studio=Studio('c-hero',.75)
    for p in (1,3,5):
        im=Image.fromarray(cv2.cvtColor(studio.render(p),cv2.COLOR_BGR2RGB))
        web(im,'images/light-'+str(p),1440,88)
    for code in 'ABC':
        frame=Image.open(ART/f'proof/{code}-hero.png').convert('RGB')
        web(frame,'images/demo-'+code.lower(),960,89)
        frame=frame.resize((1200,675),Image.Resampling.LANCZOS)
        frame.crop((0,22,1200,652)).save(ASSETS/f'images/card-{code.lower()}.jpg',quality=91,optimize=True)
    data=cv2.imread(str(ROOT/'_quellen/studio_small_09_1k.hdr'),cv2.IMREAD_UNCHANGED)
    assert cv2.imwrite(str(ASSETS/'models/studio.hdr'),cv2.resize(data,(256,128),interpolation=cv2.INTER_AREA))

def macros():
    for name in ['lid','evap','exchanger','expansion','valve','inverter','fan']:
        web(WORK/'macros'/(name+'.png'),'images/zoom-'+name,1300,89)

def homes():
    pins={}
    for site in ('free','wall','corner'):
        for light in ['day','evening']:
            p=WORK/'house'/light/site
            web(p.with_suffix('.png'),f'images/{light}-{site}',1650,89)
            pins[site]=json.loads(p.with_suffix('.json').read_text())
    (PROFILE/'windows.json').write_text(json.dumps(pins,indent=2)+'\n')

if __name__=='__main__':
    for action in (sys.argv[1:] or ['figures','art','homes','macros']):
        {'figures':figures,'art':art,'homes':homes,'macros':macros}[action]()
