"""Match every review credit to the marked screenshots. Also check timestamps, metadata and delivery format."""
import hashlib
import json
import subprocess
import sys
from pathlib import Path
import numpy as np
from PIL import Image

pack=Path('docs/submission')
studio=Path('_work/handoff')
movies={'ABC':'Hochwald-P01.mp4','A':'A-Waermebild-P01.mp4','B':'B-Pruefstand-P01.mp4','C':'C-Atelier-P01.mp4'}
x,y,w,h=28,0,386,32
frames=1800

def digest(f):
    return hashlib.sha256(f.read_bytes()).hexdigest()

def norm(pixels):
    pixels=pixels.astype('float32').reshape(-1)
    pixels-=pixels.mean()
    magnitude=np.sqrt(np.sum(pixels**2))
    assert magnitude>1
    return pixels/magnitude

def stills():
    items=sorted(pack.glob('*.jpg'))
    assert len(items)==6
    marks={}
    for k,file in zip('AAABCC',items):
        with Image.open(file) as im:
            assert im.size==(1440,900)
            data=im.getexif()
            assert data[315]=='Juno Henseler' and 'Juno Henseler' in data[33432] and 'P01' in data[270]
            samples=np.array(im.crop((x,y,x+w,y+h)).convert('L'))
            assert samples.std()>24
            mark=norm(samples)
            assert np.sum(mark*marks.setdefault(k,mark))>.993,file.name
    return marks,{i.name:digest(i)for i in items}

def movie(key,marks):
    file=studio/movies[key]
    if key=='ABC':
        if not file.exists():file=pack/file.name
        assert digest(pack/file.name)==digest(file)
    meta=json.loads(subprocess.check_output(['ffprobe','-threads','2','-v','error',
        '-show_entries','stream=codec_name,width,height,nb_frames,duration,pix_fmt,r_frame_rate:format_tags=artist,copyright,title:frame=best_effort_timestamp_time',
        '-of','json',str(file)]))
    stream=meta['streams'][0]
    assert len(meta['streams'])==1 and stream['codec_name']=='h264' and stream['pix_fmt']=='yuv420p'
    assert [stream[k]for k in ('width','height','r_frame_rate','nb_frames')]==[1440,900,'60/1',str(frames)]
    stamps=[float(x['best_effort_timestamp_time'])for x in meta['frames']]
    assert len(stamps)==frames and max(abs(t-i/60)for i,t in enumerate(stamps))<.00001
    tags=meta['format']['tags']
    assert tags['artist']=='Juno Henseler' and tags['title']==f'Hochwald · {key} · P01'
    assert '© 2026 Juno Henseler · P01 · Nur zur Ansicht'==tags['copyright']
    raw=file.read_bytes()
    assert float(stream['duration'])==30 and 0<raw.index(b'moov')<raw.index(b'mdat')
    cmd=['ffmpeg','-xerror','-v','error','-threads','2','-i',str(file),'-filter_threads','1',
         '-vf',f'crop={w}:{h}:{x}:{y},format=gray','-f','rawvideo','-']
    scores=[]
    with subprocess.Popen(cmd,stdout=subprocess.PIPE) as p:
        for i in range(frames):
            label=key if key!='ABC' else 'A' if i<960 else 'B' if i<1320 else 'C'
            data=p.stdout.read(w*h)
            assert len(data)==w*h
            sample=norm(np.frombuffer(data,dtype='uint8'))
            scores.append(float(np.sum(sample*marks[label])))
        assert p.stdout.read(1)==b'' and p.wait()==0
    assert min(scores)>.94,(file.name,min(scores),scores.index(min(scores)))
    return dict(name=file.name,sha256=digest(file),frames=frames,fps=60,seconds=30,
                checkedLabels=len(scores),lowestCorrelation=round(min(scores),5))

if __name__=='__main__':
    marks,photos=stills()
    selected=sys.argv[1:] or list(movies)
    videos=[]
    for key in selected:
        videos.append(movie(key,marks))
        print(videos[-1],flush=True)
    if selected==list(movies):
        Path('docs/qa/media.json').write_text(json.dumps({
            'method':'Read EXIF, validate the H.264 stream, MP4 tags, 60 Hz timestamps and first metadata position. Compare the top-left credit against the matching design screenshot by normalized grayscale correlation for each decoded frame. This tests that the same visible label is present. It cannot stop copying.',
            'photos':photos,'movies':videos
        },indent=2,ensure_ascii=False)+'\n')
