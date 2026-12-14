"""Inspect text right on the photographs. A design check, separate from a site audit."""
import sys
import json
import numpy as np
from filming import load,snap,sync_playwright
from proof import BASE,ART

# Sample actual glyph interiors. Paint twice to distinguish text from the art underneath.
# Preserve the original background, label halo and any SVG strokes.
READ=r"""()=>{
 const out=[];
 const walk=document.createTreeWalker(document.querySelector('main'),NodeFilter.SHOW_TEXT);
 while(walk.nextNode()){
  const node=walk.currentNode;
  const s=node.nodeValue.trim();
  if(!s||node.parentNode.closest('defs,title,desc,style'))continue;
  const e=node.parentNode, d=getComputedStyle(e);
  const c=e instanceof SVGElement ? d.fill : d.color;
  if(!c.startsWith('rgb'))continue;
  const range=new Range();
  range.selectNodeContents(node);
  const px=parseFloat(d.fontSize),bold=Number(d.fontWeight)>=700;
  for (const rect of range.getClientRects()){
   if(rect.width>0 && rect.height>0)
    out.push({color:c.match(/\d+/g).slice(0,3).map(Number),large:px>=24||(bold&&px>=18.667),
     text:s.slice(0,60),box:[rect.left,rect.top,rect.right,rect.bottom].map(Math.round)});
  }
 }
 return out;
}"""
table=np.arange(256)/255
LINEAR=np.where(table<=.04045,table/12.92,((table+.055)/1.055)**2.4)


def light(rgb):
    return LINEAR[rgb]@np.array([.2126,.7152,.0722])+.05


def capture(page):
    boxes=page.evaluate(READ)
    layers=[]
    for paint in ['black','white','transparent']:
        css=f'main *{{-webkit-text-fill-color:{paint}!important}} main svg text{{fill:{paint}!important}}'
        tag=page.add_style_tag(content=css)
        layers.append(snap(page)[:,:,::-1])
        tag.evaluate('el=>el.remove()')
    black,white,ground=layers
    mask=(white[:,:,0].astype(int)-black[:,:,0])>175
    report=[]
    for b in boxes:
        x,y,r,d=b['box']
        assert min(x,y)>=-1 and r<=1921 and d<=1081,(b['text'],b['box'])
        pixels=ground[y:d,x:r][mask[y:d,x:r]]
        if not len(pixels):continue
        ratios=light(pixels)/light(b['color'])
        values=np.maximum(ratios,1/ratios)
        report.append(dict(label=b['text'],x=x,y=y,large=b['large'],min=round(float(values.min()),3),
            lower=round(float(np.quantile(values,.01)),3),pixels=len(pixels)))
    assert report
    return report


def run(names):
    evidence={}
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path='/usr/bin/chromium')
        for name in names:
            page=load(browser,name)
            rows=capture(page)
            fails=[p for p in rows if p['min']<(3 if p['large'] else 4.5)]
            stats={size:min([r['min'] for r in rows if r['large']==large],default=None)
                for size,large in [('normal',False),('large',True)]}
            print(name,len(rows),'runs',stats,len(fails),[(f['label'][:23],f['min'],f['lower'],f['x'],f['y']) for f in fails[:8]],flush=True)
            evidence[name]=dict(measuredRuns=len(rows),minimum=stats,review=fails)
            (ART/'proof'/(name+'-copy.json')).write_text(json.dumps(rows,ensure_ascii=False,indent=2))
            page.close()
        browser.close()
    assert all(not data['review'] for data in evidence.values()),'Review the contrast at the reported positions'
    if len(names)==12:
        (BASE/'docs/qa/legibility.json').write_text(json.dumps(evidence,ensure_ascii=False,indent=2)+'\n')


if __name__=='__main__':
    run(sys.argv[1:] or [k+'-'+page for k in 'ABC' for page in ['hero','spread','cycle','type']])
