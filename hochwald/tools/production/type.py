"""Small web copies of the local OFL sources. Rename all derivatives including reserved families."""
from pathlib import Path
import json
import shutil
from fontTools.ttLib import TTFont
from fontTools import subset
from fontTools.varLib.instancer import instantiateVariableFont

ROOT=Path(__file__).resolve().parents[2]
SRC=ROOT/'tools/directions/fonts'
DEST=ROOT/'assets/fonts'
INSTANCES={
    'onest':('HW Text',{'wght':(400,700)}),
    'bricolage':('HW Display',{'wdth':96,'opsz':74,'wght':550}),
    'plex':('HW Engineer',{'wdth':(75,100),'wght':(400,700)}),
    'source-code':('HW Scale',{'wght':510}),
    'source-serif':('HW Book',{'opsz':60,'wght':390}),
    'source-serif-italic':('HW Book',{'opsz':60,'wght':370}),
}
DEST.mkdir(exist_ok=True,parents=True)
for slug,record in json.loads((SRC/'sources.json').read_text()).items():
    font=TTFont(SRC/record['file'],recalcTimestamp=False)
    name,axes=INSTANCES[slug]
    opt=subset.Options()
    opt.name_IDs=['*']
    opt.name_languages=['*']
    opt.layout_features=['calt','ccmp','kern','liga','locl','tnum','pnum','mark','mkmk','case']
    opt.hinting=False
    s=subset.Subsetter(options=opt)
    s.populate(unicodes=[*range(0x20,0x100),*range(0x300,0x370),*range(0x2000,0x20d0),
                        *range(0x2190,0x219a),0x2212,0x201e,0x1e9e,0x2122,0x2264,0x2265,
                        0x0152,0x0153,0x0178,0x0160,0x0161,0x017d,0x017e])
    s.subset(font)
    instantiateVariableFont(font,axes,inplace=True)
    style='Italic' if slug.endswith('italic') else 'Regular'
    names=font['name']
    for i in [1,2,3,4,6,16,17,18,21,22,25]:names.removeNames(nameID=i)
    for i,value in {1:name,2:style,3:'1.0;HW;'+name+' '+style,4:name+' '+style,
                    6:name.replace(' ','')+'-'+style,16:name,17:style,25:name.replace(' ','')}.items():
        names.setName(value,i,3,1,0x409)
    if 'fvar' in font:
        font['fvar'].instances=[]
        if 'STAT' in font:
            # Drop named optical and width combinations from the full parent family.
            del font['STAT']
    for r in names.names:
        if r.nameID>=256 and ('Plex' in r.toUnicode() or 'Source' in r.toUnicode()):
            r.string=name.encode(r.getEncoding())
    font.flavor='woff2'
    f=DEST/(slug+'.woff2')
    font.save(f)
    assert all(ord(c) in TTFont(f).getBestCmap() for c in record['tested'])
    print(f.name,f.stat().st_size)
    shutil.copyfile(SRC/record['notice'],ROOT/'assets/licenses'/record['notice'])
