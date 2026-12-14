"""Make local visual indexes. Keep full-size review frames out of the publish tree."""
import json,math
from PIL import Image,ImageOps,ImageDraw
from pathlib import Path
src=Path('_work/qa/gallery')
out=Path('_work/qa/review')
out.mkdir(parents=True,exist_ok=True)
groups='desk start switch menu infrared plan light step- sheet- part- cut- xray reset- query empty- basic- pro- point- chart- information valve- house- window- sound home- cost- rates year- assumptions service questions faq- contact footer consult- quellen making- hinweis'.split()
def order(path):
    return next((i for i,prefix in enumerate(groups)if path.name.startswith(prefix)),len(groups)),path.name

for group in json.loads(Path('docs/qa/visual.json').read_text())['runs']:
    name=group['edition']+'-'+str(group['width'])
    folder=src/name
    frames=sorted(folder.glob('*.jpg'),key=order)
    assert len(frames)==group['captures'],(folder,len(frames),group['captures'])
    w,h,cols=(140,88,10) if group['width']>=1024 else (100,134,13) if group['width']>480 else (79,165,17)
    grid=Image.new('RGB',((w+3)*cols,math.ceil(len(frames)/cols)*(h+3)),'#9b9e9b')
    for index,f in enumerate(frames):
        with Image.open(f)as pic:
            pic.draft('RGB',(w,h))
            tile=ImageOps.contain(pic,(w,h),Image.Resampling.LANCZOS)
            x=index%cols*(w+3);y=index//cols*(h+3)
            grid.paste(tile,(x+(w-tile.width)//2,y))
    grid.save(out/(name+'.jpg'),quality=92,optimize=True)
    (out/(name+'.txt')).write_text('\n'.join(f'{i//cols+1:02d}/{i%cols+1:02d} {f.name}' for i,f in enumerate(frames)))
    print(name,len(frames),flush=True)
