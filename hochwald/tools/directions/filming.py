"""Common deterministic 1080p60 masters for art direction review."""
import argparse
import json
from pathlib import Path
import subprocess
import numpy as np
import cv2
from proof import ART, DEST, SIZE, load, check, sync_playwright

FPS=60
LENGTH=10*FPS
MASTERS=ART/'films'
YUV='scale=out_color_matrix=bt709:out_range=tv:flags=accurate_rnd+full_chroma_int,format=yuv420p'
ENCODING={'A':('medium',15,2),'B':('slow',19,4),'C':('slow',18,4)}
cv2.setNumThreads(2)


def ease(time,start,end):
    f=max(0,min(1,(time-start)/(end-start)))
    return f**3*(10+f*(-15+6*f))


def dissolve(images,t,transitions):
    """Mix 8-bit display images at a cut. Contributions within shots stay separate."""
    for i,(start,end) in enumerate(transitions):
        if t<=start:return images[i](t)
        if t<end:
            k=ease(t,start,end)
            return cv2.addWeighted(images[i](t),1-k,images[i+1](t),k,0)
    return images[-1](t)


def snap(p,alpha=False):
    png=p.screenshot(omit_background=alpha,animations='disabled')
    return cv2.imdecode(np.frombuffer(png,np.uint8),cv2.IMREAD_UNCHANGED if alpha else cv2.IMREAD_COLOR)


def blend(under,over):
    """Straight BGRA over a BGR backing. In-place, including the drawing's subpixels."""
    a=over[:,:,3]
    assert under.shape[:2]==a.shape
    fg=over[:,:,:3]
    solid=(a==255)
    mid=(a>0)&(~solid)
    under[solid]=fg[solid]
    q=a[mid,None].astype(np.float32)/255
    under[mid]=np.round(under[mid]*(1-q)+fg[mid]*q)
    return under


def save(name,i,image,sample=False):
    assert image.shape==(1080,1920,3) and image.dtype==np.uint8
    folder=MASTERS/(name+'-proof' if sample else name)
    folder.mkdir(parents=True,exist_ok=True)
    file=folder/f'{i:04d}.png'
    assert cv2.imwrite(str(file),image,[cv2.IMWRITE_PNG_COMPRESSION,1])
    if i%60==0 or sample:print(name,f'{i:04d}',flush=True)


def options():
    p=argparse.ArgumentParser()
    p.add_argument('--sample',type=int,nargs='+',help='Individual frames for art checks, separate from master.')
    return p.parse_args()


def lens_cut(shots,t):
    # The two dense text layers should never overprint. Fade outwards from the lens
    # to the forest background, then reveal the real compressor close-up.
    if t<=4.54:return shots[0](t)
    if t>=5.16:return shots[1](t)
    a,b=shots[0](t),shots[1](t)
    ground=json.loads((Path(__file__).with_name('themes.json')).read_text())['A']['base']
    dark=np.array(tuple(bytes.fromhex(ground[1:])[::-1]),dtype='f')
    y,x=np.ogrid[0:1080,0:1920]
    distance=np.hypot((x-1518)/1580,(y-550)/1580).astype('f')
    def cover(u):
        z=np.clip(u,0,1)
        return (z*z*(3-2*z))[:,:,None]
    before=1.-cover((t-4.54-distance*.17)/.235)
    after=cover((t-4.785-distance*.17)/.20)
    body=dark+(a-dark)*before+(b-dark)*after
    k=ease(t,4.62,5.08)
    head=cv2.addWeighted(a,1-k,b,k,0)
    top=1.-cover((y-95)/55)
    return np.round(head*top+body*(1.-top)).astype('uint8')


def expose_a(frames=None):
    opt=options()
    with sync_playwright() as pw:
        b=pw.chromium.launch(executable_path='/usr/bin/chromium')
        def screen(view,offset,first,last):
            p=load(b,'A-'+view,'&movie')
            check(p,'A-'+view)
            prev=None
            def draw(t):
                nonlocal prev
                k=min(last,max(t-offset,first))
                if prev is None or k!=prev[0]:
                    p.evaluate('t=>window.seek(t)',k)
                    prev=k,snap(p)
                    if view=='cycle':
                        # A single-digit value may gain a digit. The unit and separators stay put.
                        pos=p.evaluate('[...document.querySelectorAll(".deg,.data-row i")].map(e=>e.getBoundingClientRect().left)')
                        if not hasattr(draw,'initial'):draw.initial=pos
                        assert pos==draw.initial,(t,pos,draw.initial)
                return prev[1]
            return draw
        shots=[screen('hero',0,0,4.14),screen('cycle',4.90,0,3.94)]
        for i in opt.sample or frames or range(LENGTH):
            save('A',i,lens_cut(shots,i/FPS),bool(opt.sample))
        b.close()


def encode(key):
    preset,quality,key_seconds=ENCODING[key]
    frames=MASTERS/key
    assert len(list(frames.glob('????.png')))==LENGTH
    DEST.mkdir(exist_ok=True,parents=True)
    subprocess.run(['ffmpeg','-hide_banner','-loglevel','error','-xerror','-y','-threads','2',
        '-framerate',str(FPS),'-i',str(frames/'%04d.png'),'-an',
        '-vf',YUV,
        '-c:v','libx264','-preset',preset,'-crf',str(quality),'-profile:v','high','-level:v','4.2',
        '-threads','4','-g',str(key_seconds*FPS),'-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709',
        '-movflags','+faststart',str(DEST/(key+'-motion.mp4'))],check=True)
    print(key,'encoded',flush=True)


if __name__=='__main__':expose_a()
