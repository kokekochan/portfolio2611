"""Verify text pairs and the thermal scale, including simulated red-green deficiencies."""
import json
from pathlib import Path
import numpy as np

HERE=Path(__file__).resolve().parent
ROOT=HERE.parents[1]
themes=json.loads((HERE/'themes.json').read_text())
# Linear RGB transformations for severity 1, Machado, Oliveira & Fernandes 2009.
# https://www.inf.ufrgs.br/~oliveira/pubs_files/CVD_Simulation/CVD_Simulation.html
protan=[[.152286,1.052583,-.204868],[.114503,.786281,.099216],[-.003882,-.048116,1.051998]]
deutan=[[.367322,.860646,-.227968],[.280085,.672501,.047413],[-.01182,.04294,.968881]]


def linear(hexcode):
    c=np.array(list(bytes.fromhex(hexcode[1:])),dtype=float)/255
    return np.where(c<=.04045,c/12.92,((c+.055)/1.055)**2.4)


def luminance(x):
    return x@np.array([.2126,.7152,.0722])


def ratio(c1,c2):
    a,b=sorted(luminance(linear(c)) for c in [c1,c2])
    return (b+.05)/(a+.05)


def scale():
    steps=themes['A']['ramp']
    palette=np.array([linear(c) for c in steps])
    # Match the scene-linear interpolation in thermal.py, before form shading.
    samples=np.linspace(0,len(steps)-1,1001)
    ramp=np.stack([np.interp(samples,np.arange(len(steps)),channel) for channel in palette.T],axis=1)
    report={}
    for name,matrix in [('normal',np.eye(3)),('protanopia',protan),('deuteranopia',deutan)]:
        curve=luminance(np.clip(ramp@np.array(matrix).T,0,1))
        assert np.all(np.diff(curve)>0),name
        report[name]=dict(minStep=float(np.diff(curve).min()),luminance=curve[::100].round(5).tolist())
    return dict(swatches=steps,testedSamples=len(ramp),measurements=report)


if __name__=='__main__':
    report={}
    for key,style in themes.items():
        pairs={role:round(ratio(style[role],style['base']),2) for role in ['ink','quiet','signal']}
        print(key,pairs)
        assert min(pairs.values())>=4.5
        report[key]=pairs
    report['thermal']=scale()
    (ROOT/'docs/qa/contrast.json').write_text(json.dumps(report,indent=2)+'\n')
