"""Photometric compositing. Mix isolated Cycles strip lights before applying AgX."""
import os
from functools import lru_cache
import cv2
import numpy as np
import OpenEXR
import PyOpenColorIO as ocio
from proof import BASE, ART
from filming import SIZE

SCENES={
    # fixed daylight, travelling strip, point spread along the rig
    'c-hero':(.91,.18,.62),
    'c-ring':(.90,.38,.56),
    'c-macro':(.61,.47,.68)
}


@lru_cache(maxsize=1)
def display():
    default=next((BASE/'_work/env/blender').rglob('config.ocio'),None)
    config=ocio.Config.CreateFromFile(os.environ.get('OCIO',str(default)))
    space=config.getColorSpace('scene_linear').getName()
    agx=ocio.DisplayViewTransform(src=space,display='sRGB',view='AgX')
    tone=ocio.LookTransform(src=space,dst=space,looks='AgX - Medium High Contrast')
    return config.getProcessor(ocio.GroupTransform([tone,agx])).getDefaultCPUProcessor()


def load_linear(path,size):
    source=OpenEXR.File(str(path)).channels()['RGBA'].pixels.astype(np.float32)
    if size is None:return source
    sampling=cv2.INTER_AREA if source.shape[1]>=size[0] else cv2.INTER_CUBIC
    return cv2.resize(source,size,interpolation=sampling)


def developed(rgb):
    display().applyRGB(rgb)
    rgb=255*np.clip(rgb,0.,1.)
    return (rgb+.5).astype('uint8')[:,:,::-1].copy()


def test():
    # The base EXR must round-trip through Blender's display transform.
    for scene in ['c-hero','c-ring','c-macro']:
        filename=ART/'plates'/scene
        pic=load_linear(filename.with_suffix('.exr'),None)
        png=cv2.imread(str(filename.with_suffix('.png')),cv2.IMREAD_COLOR)
        reference=developed(pic[:,:,:3].copy())
        solid=pic[:,:,3]>.9999
        err=float(cv2.absdiff(png,reference)[solid].mean())
        print(scene,'Mean absolute display error (0–255)',round(err,3),flush=True)
        assert err<1


class Studio:
    def __init__(self,name,scale=1):
        self.name=name
        shape=(1268,1086) if name=='c-macro' else SIZE
        shape=tuple(round(n*scale) for n in shape)
        p=load_linear(ART/'plates'/(name+'.exr'),shape)
        self.alpha=np.clip(p[:,:,3],0,1).copy()
        self.base=p[:,:,:3].copy()
        folder=ART/('strip' if name=='c-hero' else 'light')
        self.passes=[load_linear(folder/f'{name}-{i}.exr',shape)[:,:,:3].copy() for i in range(7)]
        self.gain,self.power,self.sigma=SCENES[name]

    def render(self,position):
        assert 0<=position<=6
        weights=np.exp(-.5*((np.arange(7)-position)/self.sigma)**2)
        dimmer=.27+.73*np.sin(np.pi*position/6) if self.name=='c-hero' else 1.
        weights*=dimmer*self.power/weights.sum()
        linear=self.base*self.gain
        for weight,layer in zip(weights,self.passes):
            if weight>1e-6:cv2.scaleAdd(layer,float(weight),linear,dst=linear)
        if self.name=='c-macro':
            # Convert from premultiplied scene values for the nonlinear display transform.
            linear/=np.maximum(self.alpha,.003)[:,:,None]
        return developed(linear)


if __name__=='__main__':
    test()
    cv2.imwrite(str(ART/'plates/c-detail.png'),Studio('c-ring').render(.79))
    for name in SCENES:
        studio=Studio(name,.3)
        for pos in (0,1.5,3,4.5,6):
            pic=studio.render(pos)
            cv2.imwrite(str(ART/f'test-{name}-{int(2*pos):02d}.jpg'),pic,[cv2.IMWRITE_JPEG_QUALITY,94])
