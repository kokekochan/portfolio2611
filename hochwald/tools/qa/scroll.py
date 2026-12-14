"""Run a repeatable native scroll trace and record local Event Timing samples."""
import gzip,json,os,sys,statistics
from pathlib import Path
from playwright.sync_api import sync_playwright
from realtime import base,flags,routes
# Keep the standard 4x stress trace. A second pass shows the normal desktop settings.
desktop='--desktop' in sys.argv
throttle=1 if desktop else 4
root=Path(os.getenv('TRACE_DIR','docs/qa/scroll-desktop' if desktop else 'docs/qa/scroll'))
root.mkdir(parents=True,exist_ok=True)
watch=r'''{
  const log=window.sample={tasks:[],shifts:[],events:[],frames:[],slow:[]};
  const mark=(kind,fn,extra={})=>new PerformanceObserver(list=>{
    for(const entry of list.getEntries())fn(entry);
  }).observe({type:kind,buffered:true,...extra});
  mark('longtask',e=>log.tasks.push([e.startTime,e.duration]));
  mark('layout-shift',e=>{if(!e.hadRecentInput)log.shifts.push([e.startTime,e.value,e.sources.map(i=>[i.node?.id,i.node?.className,i.node?.nodeName])])});
  mark('long-animation-frame',e=>log.slow.push([e.startTime,e.duration,e.renderStart,e.styleAndLayoutStart,
    e.scripts.map(s=>[s.invoker,s.sourceURL.split('/').pop(),s.sourceFunctionName,s.duration,s.forcedStyleAndLayoutDuration])]));
  mark('event',e=>{if(e.interactionId)log.events.push([e.startTime,e.duration,e.interactionId,e.name,e.target?.id||e.target?.parentNode?.className])},{durationThreshold:16});
}'''
travel=r'''()=>new Promise(resolve=>{
    const log=window.sample,canvas=document.querySelector('#stage-3d canvas');
    const start=scrollY, distance=Math.floor(document.querySelector('#technik').offsetHeight*.62);
    const duration=6400;
    log.run={from:start,to:start+distance};
    let begin;
    function frame(stamp){
      if(!begin){log.begin=performance.now();begin=stamp}
      const t=Math.min(1,(stamp-begin)/duration);
      scrollTo({top:start+Math.round(t*distance),behavior:'instant'});
      log.frames.push([+stamp.toFixed(2),scrollY,canvas?+canvas.dataset.frames:null]);
      if(t<1)requestAnimationFrame(frame);
      else requestAnimationFrame(()=>{log.end=performance.now();resolve()});
    }
    requestAnimationFrame(frame)
})'''
def sample(browser,site,w,force=False):
    errors=[]
    key=site+'-'+str(w)+('-forced-gl' if force else '')
    p=browser.new_page(viewport=dict(width=w,height=844 if w==390 else 900),is_mobile=w<600,has_touch=w<600)
    p.set_default_timeout(50000)
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.on('console',lambda msg:errors.append(msg.text) if msg.type=='error' else None)
    p.add_init_script(watch)
    cdp=p.context.new_cdp_session(p)
    cdp.send('Emulation.setCPUThrottlingRate',{'rate':throttle})
    p.goto(base+routes[site]+('?gpu=gl#technik' if force else ''),timeout=90000)
    p.evaluate('document.fonts.ready')
    if force:p.wait_for_selector('#stage-3d.live canvas')
    p.wait_for_timeout(650)
    if force:p.evaluate(travel)
    else:
        distance=p.evaluate("""()=>{
          const log=window.sample;
          log.begin=performance.now();
          log.run={from:scrollY,to:document.documentElement.scrollHeight-innerHeight};
          function frame(stamp){
            log.frames.push([+stamp.toFixed(2),scrollY,null]);
            if(!log.end)requestAnimationFrame(frame);
          }
          requestAnimationFrame(frame);
          return log.run.to;
        }""")
        cdp.send('Input.synthesizeScrollGesture',dict(x=w//2,y=405,yDistance=-(distance+110),
            speed=round(distance/9.2),gestureSourceType='mouse',preventFling=True))
        finish=p.evaluate("()=>{sample.end=performance.now();return [scrollY,document.documentElement.scrollHeight-innerHeight]}")
        print('to',distance,finish)
        assert abs(finish[0]-finish[1])<10,finish
    p.wait_for_timeout(520)
    if not force:
        p.locator('#funktion').evaluate("e=>e.scrollIntoView()")
        p.wait_for_selector('#funktion[data-ready]')
        for sel in ['.level [data-choice=basic]','.level [data-choice=pro]','.subviews [data-choice=diagram]',
             '.station-nav [data-choice="2"]','.flow-control [data-choice="45"]','.site-options [data-choice="1"]',
             '.examples [data-choice="0"]','.adjust summary','.head-tools [data-consult]','.consult-topics [data-choice="1"]']:
            p.locator(sel).click()
            p.wait_for_timeout(175)
        p.keyboard.press('Escape')
        p.wait_for_timeout(250)
    data=p.evaluate('window.sample')
    p.close()
    assert not errors,errors[:3]
    during=[v for ms,v in data['tasks'] if data['begin']<=ms<=data['end']]
    frames=data['frames']
    deltas=sorted(b[0]-a[0]for a,b in zip(frames,frames[1:]))
    seconds=(frames[-1][0]-frames[0][0])/1000
    assert seconds>6 and len(deltas)>=2
    perf={'route':key,'file':key+'.json.gz','seconds':round(seconds,2),'intervals':len(deltas),
        'rafPerSecond':round(len(deltas)/seconds,2),'p50Ms':round(statistics.median(deltas),2),
        'p95Ms':round(deltas[int(.95*(len(deltas)-1))],2),'maxFrameMs':round(max(deltas),2),
        'scrollTasksOver50Ms':[n for n in during if n>50],
        'noInputShiftSum':round(sum(r[1] for r in data['shifts']),6),
        'maxInteractionMs':None if force else max((x[1] for x in data['events']),default=0),
        'observedInteractions':len(set(x[2] for x in data['events']))}
    if force:
        perf['renderedFramesPerSecond']=round((frames[-1][2]-frames[0][2])/seconds,2)
        assert perf['renderedFramesPerSecond']>0
    print(perf,flush=True)
    (root/perf['file']).write_bytes(gzip.compress(json.dumps(data).encode(),mtime=0))
    return perf
if __name__=='__main__':
    records=[]
    with sync_playwright() as pw:
        command=os.getenv('CHROMIUM','/usr/bin/chromium')
        args=[a for a in sys.argv[1:]if a!='--desktop']
        sites=args[0] if args else 'ABC'
        if sites!='-':
            browser=pw.chromium.launch(executable_path=command,args=['--disable-gpu'])
            for k in sites:
                for width in map(int,os.getenv('SCROLL_WIDTHS','1440' if desktop else '390,1440').split(',')):records.append(sample(browser,k,width))
            browser.close()
        if not desktop and ('A' in sites or sites=='-') and not os.getenv('SKIP_GPU_TRACE'):
            browser=pw.chromium.launch(executable_path=command,args=flags)
            records.append(sample(browser,'A',1440,True))
            browser.close()
    (root/'summary.json').write_text(json.dumps({
        'browser':browser.version,'cpuThrottle':throttle,'units':'Frame time in ms. Frame arrays contain rAF timestamp, vertical offset and optional renderer count.',
        'method':'CDP scroll gestures to each page end on headless Chromium without a hardware GPU. Only the 4x pass includes a forced GL diagnostic using warmed SwiftShader and rAF-driven native scrolling during disassembly. Long tasks count only during scroll. Event Timing follows trusted button and keyboard interactions after that scroll. Durations under the 16 ms reporting floor may be absent. This is a local INP proxy, not a field metric.',
        'traces':records},indent=1)+'\n')
