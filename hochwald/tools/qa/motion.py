"""Inspect every decoded frame and every time step from capture.py."""
from pathlib import Path
import gzip, hashlib, json, math, re, subprocess
import numpy as np
from PIL import Image, ImageDraw

root=Path('docs/qa/recordings')
out=Path('_work/qa/motion')
out.mkdir(exist_ok=True,parents=True)

def contact(name,frames):
    # Consecutive frames around the strongest changes, including every station cut.
    src=Path('_work/capture')/name
    cell=(384,240)
    image=Image.new('RGB',(3*cell[0],len(frames)*(cell[1]+18)),'#182421')
    draw=ImageDraw.Draw(image)
    for i,f in enumerate(frames):
        for j,k in enumerate([f-1,f,f+1]):
            xy=(cell[0]*j,i*(cell[1]+18))
            draw.text(xy,str(k),fill='#faf7e7')
            with Image.open(src/f'{k:04d}.jpg') as im:
                image.paste(im.resize(cell,Image.Resampling.LANCZOS),(xy[0],xy[1]+18))
    image.save(out/(name+'.jpg'),quality=92)

def clip(name,n):
    movie=root/(name+'.mp4')
    meta=json.loads(subprocess.check_output(['ffprobe','-v','error','-select_streams','v:0',
      '-show_entries','stream=width,height,r_frame_rate,nb_frames,duration:frame=best_effort_timestamp_time:format_tags=copyright,artist',
      '-of','json',str(movie)]))
    stream=meta['streams'][0]
    assert (stream['width'],stream['height'],stream['r_frame_rate'],int(stream['nb_frames']))==(1440,900,'60/1',n)
    assert 'Juno Henseler' in meta['format']['tags']['copyright']
    stamps=[float(x['best_effort_timestamp_time']) for x in meta['frames']]
    assert len(stamps)==n and max(abs(t-i/60)for i,t in enumerate(stamps))<.00001
    raw=Path('_work/capture')/name/'frames.json'
    ledger=root/(name+'.frames.json.gz')
    if raw.is_file():
        ledger.write_bytes(gzip.compress(raw.read_bytes(),mtime=0))
    data=json.loads(gzip.decompress(ledger.read_bytes()))
    assert [r[0]for r in data]==list(range(n))
    if name.endswith('assembly'):
        transitions=[f for f,r in enumerate(data) if f>0 and r[1]!=data[f-1][1]]
        assert [data[i][1] for i in [0,*transitions]]==list(range(10))
        assert all(r[3]>0 for r in data)
        assert all(data[f][4]<=.05 for f in transitions)
        extra={'stateChanges':transitions,'maxDraws':max(r[3] for r in data),
               'maxPinAlphaAtSwitch':max(data[f][4]for f in transitions)}
    else:
        assert all(abs(r[1]-4*f/(n-1))<.00051 for f,r in enumerate(data))
        cursor=np.array([[float(v)for v in re.findall(r'[\d.]+',r[-1])] for r in data])
        assert cursor.shape==(n,2) and np.linalg.norm(cursor[-1]-cursor[0])<.1
        jumps=np.linalg.norm(np.diff(cursor,axis=0),axis=1)
        assert max(jumps)<5
        transitions=[i for i in range(1,n) if max(1,math.ceil(data[i][1]))!=max(1,math.ceil(data[i-1][1]))]
        extra={'stationChanges':transitions,'maxCursorDeltaIn600UnitViewBox':round(float(max(jumps)),3)}
    proc=subprocess.Popen(['ffmpeg','-hide_banner','-loglevel','error','-threads','2','-i',str(movie),
        '-vf','scale=720:450:flags=area,format=gray','-f','rawvideo','-'],stdout=subprocess.PIPE)
    previous=None;results=[]
    while True:
        pixels=proc.stdout.read(720*450)
        if not pixels:break
        frame=np.frombuffer(pixels,dtype='uint8').astype('int16')
        assert len(frame)==720*450 and frame.std()>12
        if previous is not None:
            delta=np.abs(frame-previous)
            results.append([round(float(delta.mean()),4),round(float((delta>=32).mean()*100),4)])
        previous=frame
    assert proc.wait()==0 and len(results)==n-1
    (out/(name+'-differences.json')).write_text(json.dumps(results))
    strong=sorted(range(1,n-1),key=lambda f:results[f-1][0],reverse=True)
    review=transitions[:]
    for f in strong:
        if all(abs(r-f)>8 for r in review):review.append(f)
        if len(review)>=len(transitions)+4:break
    if raw.is_file() and (raw.parent/'0000.jpg').exists():contact(name,sorted(review))
    mean,over=np.array(results).T
    assert max(over)<25 and max(mean)<25
    return dict(file=movie.name,sha256=hashlib.sha256(movie.read_bytes()).hexdigest(),
      frames=n,seconds=float(stream['duration']),fps=60,comparedPairs=n-1,**extra,
      largestMeanLumaChange=float(max(mean)),largestAreaChangeOver31Pct=float(max(over)),reviewFrames=sorted(review))
if __name__=='__main__':
    records=[clip('A-'+key,n)for key,n in [('assembly',720),('diagram',1104)]]
    print(records)
    Path('docs/qa/motion-v4.json').write_text(json.dumps({
      'method':'Stepped Chromium at 1440 × 900. Examined presentation time and state at every frame. Compared luma of each adjacent pair after area reduction to 720 × 450. Contact sheets flag station transitions and local peaks for visual inspection. Playback files do not measure real-time frame rate.',
      'clips':records},indent=2,ensure_ascii=False)+'\n')
