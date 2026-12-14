"""Quantize the geometry buffers. R indexes a zone, G is the Cycles shading gain."""
from pathlib import Path
import numpy as np
from PIL import Image
import OpenEXR
import json

root=Path(__file__).resolve().parents[2]
src=root/'_work/v4/thermal'
dest=root/'assets/images'
tags={}
for name in ['coil','pack']:
    record=json.loads((src/(name+'-map.json')).read_text())
    for rgb,key in record['inks'].items():
        if key in tags:assert tags[key]==rgb
        tags[key]=rgb
    f=OpenEXR.File(str(src/(name+'-map.exr')))
    passes={p.name():next(iter(p.channels.values())).pixels for p in f.parts}
    combined=passes['ViewLayer.Combined']
    field=passes['ViewLayer.Material Index'].astype(np.uint8)
    shade=combined[...,0]/np.maximum(.12,combined[...,3])
    height=combined[...,1]*1000/np.maximum(.12,combined[...,3])
    for key,first,last,a,b in [(6,32,159,82,443),(7,160,223,162,553),(8,224,255,55,855)]:
        mask=field==key
        field[mask]=np.round(np.clip((height[mask]-a)/(b-a),0,1)*(last-first)+first).astype(np.uint8)
    data=np.zeros(field.shape+(3,),dtype=np.uint8)
    data[...,0]=field
    data[...,1]=np.where(field==0,0,np.round(63*np.clip(shade,0,1))).astype(np.uint8)
    out=dest/('zones-'+name+'.webp')
    Image.fromarray(data).save(out,lossless=True,method=6)
    assert np.array_equal(data,np.asarray(Image.open(out)))
    print(name,out.stat().st_size)
Image.open(src/'coil.png').save(dest/'a-coil.webp',quality=90,method=5)
(root/'heatpump/profiles/vwl75/zones.json').write_text(json.dumps(tags,indent=2)+'\n')
