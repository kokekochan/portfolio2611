"""Audit decoded motion proofs. Scan every frame at native size, store review strips locally."""
import hashlib
import json
import subprocess
import re
import sys
import cv2
import numpy as np
from proof import BASE, ART, DEST
from filming import FPS, LENGTH, MASTERS, YUV

# First and last timestamps of planned fades, inclusive of their bordering frames.
CUTS={'A':[(4.54,5.16)],'B':[],'C':[(3.80,4.),(6.71,6.93)]}
FOCUS={
 'A':[(41,(883,211,1425,784)),(172,(949,202,1660,765)),(292,(340,175,1690,906)),
      (361,(77,580,481,868)),(415,(75,588,515,877)),(448,(1413,284,1800,680))],
 'B':[(45,(103,135,1259,356)),(165,(393,150,1220,860)),(270,(168,200,1120,853)),
      (314,(438,280,912,821)),(342,(459,120,916,555)),(393,(97,162,1006,874)),
      (472,(341,174,977,767)),(542,(283,180,1188,874))],
 'C':[(130,(842,103,1700,931)),(235,(475,200,1569,912)),(349,(218,100,1472,918)),
      (409,(0,202,1532,946)),(544,(116,226,837,988))]
}


def metadata(path):
    info=json.loads(subprocess.check_output(['ffprobe','-v','error','-select_streams','v:0',
      '-show_entries','stream=codec_name,width,height,avg_frame_rate,r_frame_rate,nb_frames,duration,pix_fmt,color_space:frame=best_effort_timestamp_time',
      '-of','json',str(path)]))
    stream=info['streams'][0]
    assert (stream['width'],stream['height'])==(1920,1080)
    assert stream['codec_name']=='h264' and stream['pix_fmt']=='yuv420p'
    assert stream['r_frame_rate']==stream['avg_frame_rate']==f'{FPS}/1'
    assert float(stream['duration'])==10. and int(stream['nb_frames'])==LENGTH
    timestamps=np.array([float(x['best_effort_timestamp_time']) for x in info['frames']])
    assert len(timestamps)==LENGTH
    error=float(np.max(np.abs(timestamps-np.arange(LENGTH)/FPS)))
    assert error<1e-6
    content=path.read_bytes()
    assert len(content)<=5_000_000
    assert 0<content.find(b'moov')<content.find(b'mdat')
    return dict(**stream,bytes=len(content),sha256=hashlib.sha256(content).hexdigest(),
        maxTimestampErrorSeconds=round(error,9),fastStart=True)


def sheet(frames,cols,w,h,file):
    rows=-(-len(frames)//cols)
    out=np.full((rows*(h+20),cols*w,3),32,dtype=np.uint8)
    for k,(i,im) in enumerate(frames):
        x=k%cols*w
        y=k//cols*(h+20)
        a,b=im.shape[:2]
        s=min((h-2)/a,(w-2)/b)
        a,b=round(a*s),round(b*s)
        left=x+(w-b)//2
        top=y+(h-a)//2
        out[top:top+a,left:left+b]=cv2.resize(im,(b,a),interpolation=cv2.INTER_AREA)
        cv2.putText(out,f'{i:03d}   {i/FPS:.3f}s',(x+6,y+h+14),cv2.FONT_HERSHEY_SIMPLEX,.40,(235,235,235),1,cv2.LINE_AA)
    cv2.imwrite(str(file),out,[cv2.IMWRITE_JPEG_QUALITY,94])


def compare(key,folder):
    """Compare every decoded H.264 frame with its uncompressed YUV 4:2:0 reference."""
    log=folder/'ssim.log'
    transform=f'[0:v]{YUV}[ref];[1:v][ref]ssim=stats_file=ssim.log'
    subprocess.run(['ffmpeg','-hide_banner','-v','error','-xerror','-threads','2','-framerate',str(FPS),
        '-i',str(MASTERS/key/'%04d.png'),'-threads','2','-i',str(DEST/(key+'-motion.mp4')),
        '-filter_complex',transform,'-an','-f','null','-'],cwd=folder,check=True)
    values=np.array([float(v) for v in re.findall(r'All:([0-9.]+)',log.read_text())])
    assert len(values)==LENGTH
    return dict(mean=round(float(values.mean()),6),minimum=round(float(values.min()),6),
                minimumFrame=int(np.argmin(values)))


def review(key):
    path=DEST/(key+'-motion.mp4')
    report=metadata(path)
    folder=ART/'decoded'/key
    folder.mkdir(exist_ok=True,parents=True)
    report['ssimToUncompressedYUV420']=compare(key,folder)
    stream=cv2.VideoCapture(str(path))
    assert stream.isOpened()
    previous=None
    baseline=None
    steps=[]
    changes=[]
    frame_width=[]
    captions=[]
    timeline=[]
    shots={idx:[] for idx,_ in FOCUS[key]}
    for i in range(LENGTH):
        read,frame=stream.read()
        assert read and frame.shape==(1080,1920,3)
        grey=cv2.cvtColor(frame,cv2.COLOR_BGR2GRAY)
        frame_width.append(float(grey.std()))
        if previous is not None:
            delta=cv2.absdiff(grey,previous)
            steps.append(float(delta.mean()))
            changes.append(int(np.count_nonzero(delta>12)))
        if key in ['A','B']:
            # Upper-left brand between cuts. Lens and orthographic drawing stay below it.
            region=grey[35:94,70:297]
            if baseline is None:baseline=region.copy()
            captions.append(float(cv2.absdiff(region,baseline).mean()))
        previous=grey
        if i%10==0 or i==LENGTH-1:
            thumb=cv2.resize(frame,(480,270),interpolation=cv2.INTER_AREA)
            timeline.append((i,thumb))
        for idx,(x,y,r,d) in FOCUS[key]:
            if idx-4<=i<idx+4:shots[idx].append((i,frame[y:d,x:r].copy()))
    assert not stream.read()[0]
    stream.release()
    assert len(steps)==LENGTH-1 and min(frame_width)>6
    if captions:assert max(captions)<3.,max(captions)
    sheet(timeline,6,320,180,folder/'timeline.jpg')
    for idx,frames in shots.items():sheet(frames,4,375,243,folder/f'frames-{idx}.jpg')
    t=np.arange(1,LENGTH)/FPS
    continuous=np.ones(LENGTH-1,dtype=bool)
    for start,end in CUTS[key]:continuous&=((t<start-.02)|(t>end+.02))
    assert np.min(np.array(frame_width)[1:][continuous])>14
    v=np.array(steps)
    peaks=np.argsort(np.where(continuous,v,-1))[::-1][:6]
    # Detect a large single-frame jump between two similar exposures.
    abrupt=[]
    for j in np.nonzero(continuous)[0]:
        neighbours=v[max(0,j-3):j+4]
        if v[j]>2 and v[j]>max(3.,np.median(neighbours)*2.5):
            abrupt.append(int(j+1))
    (folder/'samples.json').write_text(json.dumps(dict(meanDifference=steps,changedPixels=changes,
        stddev=frame_width,markDifference=captions)))
    report.update(decodedFrames=LENGTH,transitions=len(steps),crossfadesSeconds=CUTS[key],
      maxMeanLumaDeltaOutsideFades=round(float(v[peaks[0]]),3),peakFrames=(peaks+1).tolist(),
      minLumaStdDev=round(min(frame_width),3),minLumaStdDevOutsideFades=round(np.min(np.array(frame_width)[1:][continuous]),3),abruptFrames=abrupt,
      labelMeanAbsoluteDeltaMax=round(max(captions),3) if captions else None,
      consecutiveFramesReviewedAround=list(shots))
    if key=='B':report['geometry']=json.loads((ART/'films/B.json').read_text())
    (folder/'review.json').write_text(json.dumps(report,indent=2)+'\n')
    print(key,'change peaks',report['maxMeanLumaDeltaOutsideFades'],report['peakFrames'],
          'abrupt',abrupt,'mark',report['labelMeanAbsoluteDeltaMax'],flush=True)
    return report


if __name__=='__main__':
    keys=sys.argv[1:] or list(CUTS)
    reports={k:review(k) for k in keys}
    if set(keys)==set(CUTS):
        (BASE/'docs/qa/motion.json').write_text(json.dumps(reports,indent=2)+'\n')
