"""Atelier. Three locked cameras and smoothly cross-dimmed physical light passes."""
from math import sin, pi
from functools import lru_cache
import cv2
import numpy as np
from filming import ART, FPS, LENGTH, save, snap, load, options, dissolve, sync_playwright
from develop import Studio


class Overlay:
    def __init__(self,img):
        a=img[:,:,3].astype('f')/255
        self.under=1-cv2.merge([a,a,a])
        self.ink=img[:,:,:3].astype('f')
        self.ink*=a[:,:,None]

    def over(self,plate):
        result=cv2.multiply(plate,self.under,dtype=cv2.CV_32F)
        return cv2.add(result,self.ink,dtype=cv2.CV_8U)


def titles():
    layers={}
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path='/usr/bin/chromium')
        for view in ('hero','ring','cycle'):
            p=load(browser,'C-'+view)
            assert not p.evaluate('window.measure()')
            p.add_style_tag(content='.image{visibility:hidden}')
            if view=='cycle':
                hide=p.add_style_tag(content='main>:not(.close-up){visibility:hidden!important}')
                layers['plaster']=snap(p)
                hide.evaluate('el=>el.remove()')
            p.add_style_tag(content='main{background:transparent!important}.close-up{visibility:hidden}')
            layers[view]=Overlay(snap(p,alpha=True))
            p.close()
        browser.close()
    return layers


@lru_cache(maxsize=2)
def set_up(name):
    return Studio(name)


def travel(t,start,end):
    k=min(1.,max(0.,(t-start)/(end-start)))
    return 6*(k-.51*sin(2*pi*k)/(2*pi))


def render(frames=None):
    opt=options()
    labels=titles()
    def hero(t):
        plate=set_up('c-hero').render(travel(t,0,4))
        return labels['hero'].over(plate)
    def ring(t):
        plate=set_up('c-ring').render(travel(t,3.80,6.93))
        return labels['ring'].over(plate)
    def chamber(t):
        studio=set_up('c-macro')
        pos=travel(t,6.71,10)
        # Match the crop in the still. The static text layer is composited last.
        plate=studio.render(pos)
        frame=labels['plaster'].copy()
        box=frame[157:,:1040]
        alpha=studio.alpha[:923,185:1225,None]
        box[:]=np.round(box*(1-alpha)+plate[:923,185:1225]*alpha)
        return labels['cycle'].over(frame)
    for i in opt.sample or frames or range(LENGTH):
        frame=dissolve([hero,ring,chamber],i/FPS,[(3.80,4.),(6.71,6.93)])
        save('C',i,frame,bool(opt.sample))


if __name__=='__main__':render()
