"""Measure registered product pixels only. Output a shareable camera comparison."""
from pathlib import Path
import numpy as np
from PIL import Image,ImageDraw,ImageFont,ImageFilter
import json

root=Path(__file__).resolve().parents[2]
qa=root/'_work/qa'
render=Image.open(root/'_work/render/calibrate.png')
m=np.array(render.getchannel('A').filter(ImageFilter.MinFilter(5)))>253
gl=Image.open(qa/'gl-lod0-closed.png').convert('RGB')
gpu=Image.open(qa/'gpu-lod0-closed.png').convert('RGB')
ref=Image.new('RGB',render.size,gl.getpixel((0,0)))
ref.paste(render,mask=render.getchannel('A'))
def diff(a,b):
    v=np.abs(np.array(a,dtype='float64')-np.array(b,dtype='float64'))[m]
    return dict(meanAbsoluteError=round(float(np.mean(v)),2),rmse=round(np.mean(v*v)**.5,2))
scores={'size':list(render.size),'pixels':int(m.sum()),'unit':'sRGB 8-bit, product interior',
        'webglToCycles':diff(gl,ref),'webgpuToCycles':diff(gpu,ref),'webglToWebgpu':diff(gl,gpu)}
print(scores)
for key in ('webglToCycles','webgpuToCycles'):assert scores[key]['meanAbsoluteError']<31
assert scores['webglToWebgpu']['meanAbsoluteError']<7
(root/'docs/qa/lighting.json').write_text(json.dumps(scores,indent=2)+'\n')
def font(size,bold=False):
    return ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans'+('-Bold' if bold else 'Mono')+'.ttf',size)
sheet=Image.new('RGB',(3*940+144,1080),'#f8f7f3')
d=ImageDraw.Draw(sheet)
d.text((36,28),'HOCHWALD    /    MATERIALPROBE      +      VWL 75/8.1 A 230V',font=font(24),fill='#172c32')
d.text((sheet.width-36,28),'78 mm    /    AgX    /    Studio Small 09',font=font(24),fill='#172c32',anchor='ra')
d.line((36,83,sheet.width-36,83),fill='#172c32',width=2)
for i,(im,lab,sub) in enumerate([(ref,'Blender 5.3.1','Cycles    /    16 Samples    /    OIDN'),
        (gpu,'WebGPU','three.js r187    /    LOD 0    /    SwiftShader'),
        (gl,'WebGL 2','three.js r187    /    LOD 0    /    SwiftShader')]):
    x=36+i*(940+36)
    sheet.paste(im,(x,119))
    d.text((x,954),lab,font=font(36,True),fill='#172c32')
    d.text((x,1017),sub,font=font(22),fill='#172c32')
d.text((sheet.width//2,28),'© 2026 Juno Henseler',font=font(24),fill='#172c32',anchor='ma')
credit=Image.Exif()
credit[315]='Juno Henseler'
credit[33432]='Copyright 2026 Juno Henseler. Review only. Third-party rights reserved.'
sheet.save(root/'docs/reference/calibration.jpg',quality=95,subsampling=0,exif=credit)
