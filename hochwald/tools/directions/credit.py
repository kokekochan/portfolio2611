"""Identify the original design studies without recompressing the approved images or video."""
import json,subprocess,tempfile
from io import BytesIO
from pathlib import Path
from PIL import Image

base=Path(__file__).resolve().parents[2]
dest=base/'docs/directions'
author='Juno Henseler'
rights='© 2026 Juno Henseler · Nur zur Ansicht · Rechte Dritter bleiben unberührt.'
notice='Copyright 2026 Juno Henseler. Review only. Third-party rights reserved.'

def photo(path):
    raw=path.read_bytes()
    with Image.open(BytesIO(raw)) as old:
        meta=old.getexif()
        assert old.format=='JPEG'
        if meta.get(33432)==notice and meta.get(315)==author:return
        assert not meta and b'Exif\0\0' not in raw,path
        meta[315]=author
        meta[33432]=notice
        meta[270]='Hochwald / '+path.stem
        exif=meta.tobytes()
        result=raw[:2]+b'\xff\xe1'+(len(exif)+2).to_bytes(2,'big')+exif+raw[2:]
        with Image.open(BytesIO(result)) as new:
            assert new.getexif()[315]==author and new.getexif()[33432]==notice
            assert new.size==old.size and new.tobytes()==old.tobytes()
    path.write_bytes(result)

def probe(path):
    out=subprocess.check_output(['ffprobe','-v','error','-show_data_hash','sha256','-show_packets',
          '-show_entries','format_tags=artist,copyright:packet=pts_time,duration_time,data_hash',
          '-select_streams','v:0','-of','json',str(path)])
    result=json.loads(out)
    packets=result['packets']
    assert len(packets)==600 and all(p['data_hash'].startswith('SHA256:')for p in packets)
    return result['format'].get('tags',{}),packets

def film(path,work):
    tags,frames=probe(path)
    if tags.get('copyright')==rights and tags.get('artist')==author:return
    assert not tags.get('copyright') and not tags.get('artist')
    new=work/path.name
    subprocess.run(['ffmpeg','-hide_banner','-v','error','-xerror','-n','-i',str(path),'-c','copy',
        '-movflags','+faststart','-metadata','artist='+author,'-metadata','copyright='+rights,str(new)],check=True)
    updated,after=probe(new)
    assert updated['copyright']==rights and updated['artist']==author and frames==after
    new.replace(path)

def apply():
    photos=sorted(dest.glob('*.jpg'))
    films=sorted(dest.glob('?-motion.mp4'))
    assert len(photos)==16 and len(films)==3
    for path in photos:photo(path)
    work=base/'_work/boards'
    work.mkdir(parents=True,exist_ok=True)
    with tempfile.TemporaryDirectory(dir=work) as folder:
        for path in films:film(path,Path(folder))
    print(len(photos),'credited stills,',len(films),'credited films')

if __name__=='__main__':apply()
