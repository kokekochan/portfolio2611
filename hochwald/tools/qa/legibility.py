"""Sample text against real imagery and all header fills, including the review ribbon."""
from pathlib import Path
import io,json,os,sys
import numpy as np
from PIL import Image
from playwright.sync_api import sync_playwright
from realtime import base,routes,sizes
sizes[320]=568

work=Path('_work/qa/glyphs')
work.mkdir(parents=True,exist_ok=True)
linears=np.arange(256)/255
linears=np.where(linears<=.04045,linears/12.92,((linears+.055)/1.055)**2.4)
def light(rgb):
    return linears[rgb]@np.array([.2126,.7152,.0722])+.05

read=r"""selector=>{
  const boxes=[];
  for(const container of document.querySelectorAll(selector)){
    const nodes=document.createTreeWalker(container,NodeFilter.SHOW_TEXT);
    while(nodes.nextNode()){
      const node=nodes.currentNode,el=node.parentElement,text=node.nodeValue.trim();
      if(!text||el.closest('defs,title,desc,style,svg,.sr,[hidden],button:disabled'))continue;
      const d=getComputedStyle(el);
      if(d.visibility!=='visible'||!d.color.startsWith('rgb'))continue;
      const range=new Range();
      range.selectNodeContents(node);
      for(const r of range.getClientRects()){
        if(!r.width||!r.height||r.right<=0||r.top>=innerHeight||r.left>=innerWidth||r.bottom<=0)continue;
        const box=[Math.max(0,r.left),Math.max(0,r.top),Math.min(innerWidth,r.right),Math.min(innerHeight,r.bottom)];
        boxes.push({text:text.slice(0,32),box:box.map(Math.round),font:parseFloat(d.fontSize),
           rgb:d.color.match(/\d+/g).slice(0,3).map(Number)});
      }
    }
  }
  return boxes;
}"""
def sample(p,scope,key):
    p.evaluate('document.fonts.ready')
    p.wait_for_timeout(145)
    boxes=p.evaluate(read,scope)
    assert boxes,key
    # Change glyph fill only. Keep the actual shadows, borders, paper, photos and overlays.
    colors=[]
    for paint in ['black','white','transparent']:
        tag=p.add_style_tag(content=f':is({scope}),:is({scope}) *'+'{-webkit-text-fill-color:'+paint+'!important}')
        image=Image.open(io.BytesIO(p.screenshot(type='png'))).convert('RGB')
        colors.append(np.asarray(image))
        tag.evaluate('el=>el.remove()')
    black,white,bg=colors
    interior=white[:,:,0].astype(int)-black[:,:,0]>150
    groups=[]
    for row in boxes:
        x,y,r,d=row['box']
        sampled=bg[y:d,x:r][interior[y:d,x:r]]
        if not len(sampled):continue
        ratios=light(sampled)/light(row['rgb'])
        contrast=np.maximum(ratios,1/ratios)
        groups.append({**row,'min':round(float(contrast.min()),3),'count':len(contrast),
                       'lowerPct':round(float(np.quantile(contrast,.01)),3)})
    assert groups,key
    (work/(key+'.json')).write_text(json.dumps(groups,ensure_ascii=False,indent=1)+'\n')
    flags=[v for v in groups if v['min']<4.5 or v['font']<11]
    report={'view':key,'runs':len(groups),'minContrast':min(v['min']for v in groups),
            'minPx':min(v['font']for v in groups),'review':flags}
    print(key,len(groups),report['minContrast'],report['minPx'],[(a['text'],a['min'])for a in flags][:5],flush=True)
    return report

def check(b,site,w):
    p=b.new_page(viewport=dict(width=w,height=sizes[w]),reduced_motion='reduce')
    p.set_default_timeout(20000)
    p.goto(base+routes[site]+'?gpu=off')
    p.evaluate("Promise.all([...document.querySelectorAll('.hero img')].map(e=>e.decode()))")
    prefix=f'{site}-{w}-'
    reports=[sample(p,'#head,.hero',prefix+'entry')]
    if site=='C':
        p.locator('.light').click()
        p.wait_for_selector('.light[aria-pressed=false]')
        reports.append(sample(p,'#head,.hero',prefix+'light'))
    p.goto(base+routes[site]+'?gpu=off&demo=P01')
    reports.append(sample(p,'#head',prefix+'marked'))
    if w<940:
        p.locator('.menu').click()
        reports.append(sample(p,'#head',prefix+'menu'))
        p.locator('.menu').click()
    p.locator('#haus').evaluate('el=>el.scrollIntoView()')
    if site!='B':p.locator('.residence').evaluate('el=>el.decode()')
    reports.append(sample(p,'#head,.house-copy',prefix+'scroll'))
    p.close()
    return reports

if __name__=='__main__':
    records=[]
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM','/usr/bin/chromium'),args=['--disable-gpu'])
        for site in sys.argv[1] if len(sys.argv)>1 else 'ABC':
            for width in map(int,sys.argv[2].split(',')) if len(sys.argv)>2 else [320,375,768,1280,1440]:
                records.extend(check(browser,site,width))
        version=browser.version
        browser.close()
    Path(os.getenv('GLYPH_REPORT','docs/qa/headers.json')).write_text(json.dumps({
        'browser':version,'method':'Sample HTML text by comparing black, white and unpainted glyphs in still screenshots. Test the original computed ink against rendered background pixels under glyphs with coverage above 150/255. Flag ratios below 4.5 and fonts smaller than 11 CSS px. Excludes disabled controls and SVG. Interactive charts and focus require separate checks.',
        'views':len(records),'runs':sum(v['runs'] for v in records),'cases':records},indent=1,ensure_ascii=False)+'\n')
    assert all(not r['review'] for r in records),'Inspect flagged labels and pixels in _work/qa/glyphs'
