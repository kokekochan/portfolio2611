"""Orthographic motion study from the evaluated, grouped assembly, in millimetres."""
from collections import Counter
import json
from itertools import product
from drawing import Plotter, axes, positions, project, PARTS, FIX, AIR, ROOT, STYLE
from filming import ART, FPS, LENGTH, ease, load, snap, save, blend, options, sync_playwright
import cv2
import numpy as np

RECT=(58,126,1246,788)
POWER={'electronics','inverter','installer','hmu','loom'}
# Time windows in seconds for each set of fasteners, then its freed panel.
RELEASE={
    'lid': ([(.50,1.00)],(1.055,1.88)),
    'right': ([(1.94,2.38)],(2.435,3.37)),
    'front': ([(3.43,3.88)],(3.935,4.96)),
    'grille': ([(5.02,5.47),(5.51,5.95)],(6.005,7.035)),
    'left': ([(7.095,7.54)],(7.595,8.35)),
}
SERVICE=[*RELEASE,'fan']
COVER=json.loads((ROOT/'docs/reference/geraet.json').read_text())['covers']
assert list(RELEASE)==[c['id'] for c in COVER]
for part in COVER:
    spec=Counter(s['stage'] for s in FIX.values() if s['belongs']==part['id'])
    assert [spec[k] for k in range(len(spec))]==part['screws']
    assert np.array_equal(np.sign(PARTS[part['id']]),part['move'])


def model(t,groups):
    progress={}
    screws={}
    selected=None
    tint=0
    for part,(fasteners,move) in RELEASE.items():
        progress[part]=ease(t,*move)
        for stage,(begin,end) in enumerate(fasteners):
            screws[part,stage]=ease(t,begin,end)
            assert not progress[part] or screws[part,stage]==1.
        if fasteners[0][0]-.12 <= t <= move[1]-.08:
            selected=part
            # Give the turn marks priority while fasteners back out.
            level=.36+.55*ease(t,move[0]-.1,move[0]+.16)
            tint=level*ease(t,fasteners[0][0]-.12,fasteners[0][0]+.12)*(1-ease(t,move[1]-.38,move[1]-.08))
    for k in PARTS:
        if k not in RELEASE:
            if k in POWER:progress[k]=ease(t,8.43,9.3)
            elif k in AIR:progress[k]=ease(t,8.48,9.55)
            else:progress[k]=ease(t,8.53,9.53)
    if t>=8.43:
        selected='fan'
        tint=ease(t,8.55,9.11)
    assert 0<=tint<=1.00001
    return positions(groups,progress,screws),selected,tint


def camera(t):
    orient=ease(t,.06,3.90)
    az=5+35*orient
    el=3+15*ease(t,.35,4.)
    span=1850+950*ease(t,.25,2.41)+570*ease(t,2.48,5.30)
    focus=(158*(ease(t,1.68,3.44)-ease(t,3.44,6.53)),
        -245*ease(t,3.15,5.21),482.5+138*ease(t,.55,2.)-59*ease(t,3.55,5.36))
    return az,el,span,focus


def bounds():
    """Conservative camera check. The raster check below also catches clipped edges."""
    x,y,w,h=RECT
    data=np.load(ART/'lines/desktop.npy',mmap_mode='r')
    groups=json.loads((ART/'lines/desktop.json').read_text())['groups']
    boxes=[]
    for i in range(len(groups)):
        p=data[data[:,6]==i,:3]
        corners=np.array(list(product(*zip(p.min(axis=0),p.max(axis=0)))))
        boxes.append(np.c_[corners,np.ones(8)])
    boxes=np.array(boxes)
    edges=[]
    for i in range(LENGTH):
        t=i/FPS
        az,el,span,focus=camera(t)
        mats,_,_=model(t,groups)
        xyz=(mats@boxes.transpose(0,2,1)).transpose(0,2,1).reshape(-1,4)[:,:3]
        uv=(xyz-focus)@axes(az,el)[:2].T*[w/span,-w/span]+[w/2,h/2]
        edge=[*uv.min(0),*([w,h]-uv.max(0))]
        if i%30==0:print(t,np.rint(edge).astype(int))
        edges.append(edge)
    print('Minimum inside conservative boxes',np.min(edges,axis=0),np.argmin(edges,axis=0))


def titles():
    result=[]
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path='/usr/bin/chromium')
        for part in range(7):
            p=load(browser,'B-film','&part='+str(part))
            assert not p.evaluate('window.measure()')
            result.append(snap(p))
            p.close()
        browser.close()
    return result


def page(sheets,t):
    frame=sheets[0].copy()
    # Restrict the dissolve to the current line. The sheet stays registered throughout.
    for index,start in enumerate([spec[0][0][0] for spec in RELEASE.values()]+[8.48]):
        k=ease(t,start-.18,start+.075)
        if k==0:break
        frame[420:860,1330:]=cv2.addWeighted(sheets[index][420:860,1330:],1-k,sheets[index+1][420:860,1330:],k,0)
    return frame


def points(sheet,t,matrices,groups):
    """Temporary drafting marks follow each screw origin in 3D, even on the far edge."""
    x,y,w,h=RECT
    az,el,span,focus=camera(t)
    signal=tuple(bytes.fromhex(STYLE['signal'][1:])[::-1])
    paper=tuple(bytes.fromhex(STYLE['base'][1:])[::-1])
    for key,spec in FIX.items():
        begin,end=RELEASE[spec['belongs']][0][spec['stage']]
        fade=ease(t,begin-.14,begin+.027)*(1-ease(t,end-.015,end+.112))
        if not fade:continue
        origin=matrices[groups.index(key)]@[*spec['origin'],1.]
        u,v=project(origin[:3],focus,w,h,span,az,el)
        left,top=round(x+u)-19,round(y+v)-19
        box=sheet[top:top+38,left:left+38]
        tip=box.copy()
        p=round((x+u-left)*16),round((y+v-top)*16)
        # One arc turns with the released fixing. The actual geometry also rotates.
        turn=round(-486*ease(t,begin,end))
        cv2.ellipse(tip,p,(170,170),turn,0,290,paper,5,cv2.LINE_AA,4)
        cv2.circle(tip,p,69,paper,-1,cv2.LINE_AA,4)
        cv2.ellipse(tip,p,(170,170),turn,0,290,signal,2,cv2.LINE_AA,4)
        cv2.circle(tip,p,43,signal,-1,cv2.LINE_AA,4)
        box[:]=cv2.addWeighted(tip,fade,box,1-fade,0)


def render():
    opt=options()
    x,y,w,h=RECT
    pages=titles()
    plot=Plotter(w,h,ss=2)
    assert len(SERVICE)==6
    edges=[]
    # Same contrast and exposure as the linework layer in the uncompressed still.
    lut=np.clip(((np.arange(256)-127.5)*1.11+127.5)*.972+.5,0,255).astype('uint8')
    for i in opt.sample or range(LENGTH):
        t=i/FPS
        offset,active,opacity=model(t,plot.groups)
        layer=plot.render(*camera(t),offset,active,opacity)
        u,v,du,dv=cv2.boundingRect(layer[:,:,3])
        edges.append([u,v,w-u-du,h-v-dv])
        assert min(edges[-1])>4,(i,edges[-1])
        layer[:,:,:3]=cv2.LUT(layer[:,:,:3],lut)[:,:,::-1]
        sheet=page(pages,t)
        blend(sheet[y:y+h,x:x+w],layer)
        points(sheet,t,offset,plot.groups)
        save('B',i,sheet,bool(opt.sample))
    plot.close()
    margins=np.min(edges,axis=0).tolist()
    print('Measured minimum margins in pixels',margins)
    if not opt.sample:
        (ART/'films/B.json').write_text(json.dumps(dict(rect=RECT,minimumMargins=margins,seconds=RELEASE)))


if __name__=='__main__':render()
