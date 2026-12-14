"""Exercise the source, pitch and fallback views. Raw frames stay in ignored work folders."""
import json,os,sys
from pathlib import Path
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright
from realtime import base,routes,sizes
work=Path('_work/qa/gallery')
sizes.update({320:568,390:844,1024:768})
def exercise(browser,key,w):
    out=work/f'{key}-{w}'
    out.mkdir(exist_ok=True,parents=True)
    p=browser.new_page(viewport=dict(width=w,height=sizes[w]),reduced_motion='reduce')
    p.set_default_timeout(12000)
    p.set_default_navigation_timeout(18000)
    errors=[]
    states=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.on('console',lambda msg:errors.append(msg.text[:240]) if msg.type=='error' else None)
    p.on('response',lambda r:errors.append([r.status,r.url]) if r.status>=400 else None)
    p.on('request',lambda r:errors.append('external '+r.url) if r.url.startswith('http') and urlparse(r.url).netloc!=urlparse(base).netloc else None)
    def enter(path='index.html',query='?demo=P01&gpu=off'):
        p.goto(base+routes[key]+path+query)
        p.evaluate('document.fonts.ready')
        assert p.locator('h1').count()==1
        assert 'Juno Henseler' in p.locator('meta[name=copyright]').get_attribute('content')
    def snap(name,full=False,area=None):
        if area:move(area)
        p.wait_for_timeout(42)
        r=p.evaluate('''() => {
          const $$=s=>[...document.querySelectorAll(s)];
          const bad=[],boxes=$$('#pins button').map(e=>e.getBoundingClientRect());
          for(const [i,a] of boxes.entries())for(const b of boxes.slice(i+1)){
            if(a.right>b.left+.5&&a.left<b.right-.5&&a.top<b.bottom-.5&&a.bottom>b.top+.5)bad.push("overlapping pins");
          }
          if(document.documentElement.scrollWidth>innerWidth)bad.push("horizontal overflow");
          if($$('.step-copy').length&&$$('.step-copy:not([hidden])').length!==1)bad.push('multiple assembly captions');
          for(const e of $$('dialog[open],.projection,.track,.playback,.conditions,.readout,.station-nav,.tools,.steps,.review-stamp')){
            if(e.offsetWidth&&e.scrollWidth-e.clientWidth>3)bad.push([e.className||e.id,e.scrollWidth-e.clientWidth]);
          }
          for(const e of $$('h1,h2,h3,p,strong,button,summary,header .brand,.option-name')){
            if(!e.classList.contains("sr")&&e.offsetWidth&&e.clientWidth&&!e.closest('[hidden]')&&e.scrollWidth>e.clientWidth+4
              &&getComputedStyle(e).overflowX==='hidden')bad.push(['clipped',e.innerText.slice(0,40)]);
          }
          if(document.querySelector('#funktion[data-ready]')){
            const wrong=document.querySelector('#funktion').dataset.reading==='pro'?'.basic':'.pro';
            if($$('#funktion '+wrong).some(e=>e.getClientRects().length))bad.push('reading levels overlap');
          }
          return bad;
        }''')
        if r:errors.append([name,r])
        p.screenshot(type='jpeg',quality=87,path=str(out/(name+'.jpg')),full_page=full)
        states.append(name)
    def move(sel):
        p.locator(sel).first.evaluate('el=>el.scrollIntoView({block:"start",behavior:"instant"})')
    def click(sel):
        p.locator(sel).first.evaluate('el=>el.click()')
    def choose(group,value):
        click(group+f' [data-choice="{value}"]')
    def set_value(sel,value):
        p.locator(sel).evaluate('''(e,v)=>{e.value=v;for(const name of ["input","change"])e.dispatchEvent(new Event(name,{bubbles:true}))}''',str(value))
    def ready(name):
        p.wait_for_function('''s=>{const el=document.querySelector(s);return el?.complete&&el.naturalWidth>0}''',arg=name)
        p.locator(name).first.evaluate("img=>img.decode()")
    # The desk has three separate, locally linked entry points.
    if key=='A':
        enter('demo/index.html')
        for i in 'abc':ready('.variant-'+i+' img')
        snap('desk',True)
        p.locator('#code').fill('N12')
        p.locator('#entry').select_option('explosion')
        assert p.locator('.option').count()==3
        assert all('demo=N12&step=9#technik' in href for href in p.locator('.option').evaluate_all('a=>a.map(e=>e.href)'))
    enter(query='?demo=N12&gpu=off&step=9#technik')
    p.wait_for_selector('.step-copy[data-shot="9"]:not([hidden])')
    assert p.locator('.step-copy:not([hidden])').count()==1
    ready('#layers img[src$="/spread.webp"]')
    snap('direct-assembly')
    enter()
    headline=p.locator('h1').inner_text()
    snap('start')
    click('.review-stamp button')
    snap('switch')
    click('.review-stamp button')
    if w<940:
        click('.menu');snap('menu');click('.menu')
    if key=='A':
        click('#infrared');snap('infrared');click('#infrared')
    elif key=='B':
        for i in [1,2]:choose('.hero .view-controls',i);snap('plan'+str(i))
    else:
        click('.light')
        p.wait_for_selector('.light[aria-pressed=false]')
        snap('light')
    move('#technik')
    for i,pose in enumerate(['closed','lid','right','front','grille','left','core','pack','back','spread']):
        choose('.steps',i)
        p.wait_for_function("id=>document.querySelector('#layers img.current')?.src.endsWith('/'+id+'.webp')",arg=pose)
        snap(f'step-{i}')
    click('[data-part="drawing"]')
    p.wait_for_selector('#explorer[open]')
    p.wait_for_selector('#inspect-sheet .view-controls')
    for view in range(3):
        choose('#inspect-sheet',view)
        snap('sheet-'+str(view))
    choose('.tools','model')
    p.wait_for_selector('.selected-part h3')
    assert p.locator('[data-part-id]').count()==37
    choose('.model-modes','isolate')
    parts=p.locator('[data-part-id]').evaluate_all('bs=>bs.map(e=>e.dataset.partId)')
    for part in parts:
        click('[data-part-id="'+part+'"]')
        ready('.inspection-fallback img[src$="/isolate-'+part+'.webp"]')
        snap('part-'+part)
    choose('.model-modes','cut')
    for i,pos in enumerate([-205,-155,-105,-55,0,55,105,155,205]):
        set_value('#slice',pos)
        ready('.inspection-fallback img[src$="/cut-'+str(i)+'.webp"]')
        snap('cut-'+str(i))
    choose('.model-modes','xray')
    ready('.inspection-fallback img[src$="/xray.webp"]')
    snap('xray')
    click('#reset-model')
    set_value('#explode',100)
    ready('.inspection-fallback img[src$="/spread.webp"]')
    snap('reset-spread')
    p.locator('#query').fill('Drucksensor')
    assert p.locator('[data-part-id]:visible').count()==3
    snap('query')
    p.locator('#query').fill('xyz123')
    assert p.locator('.no-results').is_visible()
    snap('empty-query')
    p.keyboard.press('Escape')
    p.keyboard.press('Escape')
    p.wait_for_selector('#explorer[open]',state='detached')
    move('#funktion')
    p.wait_for_selector('#funktion[data-ready]')
    for level in ['basic','pro']:
        choose('.level',level)
        for mode in p.locator('.subviews button').evaluate_all('a=>a.map(b=>b.dataset.choice)'):
            choose('.subviews',mode)
            for i in range(1,5):
                choose('.station-nav',i)
                if mode=='thermal':p.wait_for_selector('.thermal-key:not([hidden])')
                if mode=='route':p.wait_for_selector('.route-shot[data-station="'+str(i)+'"]')
                if mode=='photo':ready('.editorial-plate img')
                name=level+'-'+mode+str(i)
                snap(name,area='#funktion')
                if w<=720:snap(name+'-shot',area='.shot')
    choose('.subviews','diagram')
    choose('.station-nav',2)
    for air,flow in [(-20,55),(15,45),(7,35)]:
        set_value('#air',air)
        choose('.flow-control',flow)
        snap('point-'+str(air),area='#funktion')
        if w<=1000:snap('chart-'+str(air),area='.conditions')
    assert '59,2' in p.locator('#cycle-temperature').inner_text()
    p.eval_on_selector_all('.context-grid details','ds=>ds.forEach(e=>e.open=true)')
    snap('information',area='.context-grid')
    for state in ['heat','ice','cool']:
        choose('.reversal',state)
        snap('valve-'+state,area='.reversal')
    move('#haus')
    for idx,site in enumerate(['free','wall','corner']):
        choose('.site-options',idx)
        if key!='B':ready('.residence[src$="-'+site+'.webp"]')
        snap('house-'+site)
        if w<=720:snap('window-'+site,area='.scene')
    p.locator('#volume').select_option(index=1)
    click('.sound-method summary');snap('sound',area='.sound-method')
    for i in range(3):
        choose('.examples',i)
        snap('home-'+str(i),area='#heizkosten')
        if w<=720:snap('cost-'+str(i),area='.difference')
    click('.adjust summary')
    set_value('#area',350);set_value('#gas-price',1);set_value('#tariff',65)
    snap('rates',area='.adjust')
    click('#reset-cost')
    p.eval_on_selector_all('.cost details','ds=>ds.forEach(e=>e.open=true)')
    for year in [0,10,20]:
        set_value('#year',year)
        snap('year-'+str(year),area='.projection-cost' if w>720 else '.projection-figure')
    for name in ['assumptions','service','questions','contact']:
        snap(name,area='section.contact' if name=='contact' else '.'+name)
    snap('footer',area='.site-foot')
    for i,section in enumerate(p.locator('#faq details').all()):
        section.locator('summary').click()
        section.evaluate("e=>e.scrollIntoView({block:'center'})")
        snap('faq-'+str(i))
        section.locator('summary').click()
    click('.contact [data-consult]')
    for i in range(3):
        choose('.consult-topics',i)
        snap('consult-'+str(i))
    p.keyboard.press('Escape')
    assert headline==p.locator('h1').inner_text()
    if w in [1440,375]:
        (out/'reading.txt').write_text(p.locator('body').aria_snapshot())
    for name in ['making-of','quellen','hinweis']:
        enter(name+'.html')
        p.eval_on_selector_all('details','ds=>ds.forEach(e=>e.open=true)')
        p.eval_on_selector_all('img','ims=>Promise.all(ims.map(im=>{im.loading="eager";return im.decode()}))')
        snap(name,True)
    p.close()
    print(key,w,len(states),'issues',len(errors),str(errors[:2])[:240],flush=True)
    result={'edition':key,'width':w,'captures':len(states),'issues':errors}
    (out/'review.json').write_text(json.dumps(result,indent=2,ensure_ascii=False))
    return result

if __name__=='__main__':
    records=[]
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM','/usr/bin/chromium'),args=['--disable-gpu','--disable-webgl'])
        for key in sys.argv[1] if len(sys.argv)>1 else 'ABC':
            for w in map(int,sys.argv[2].split(',')) if len(sys.argv)>2 else [375,768,1280,1440]:
                records.append(exercise(browser,key,w))
        browser.close()
        Path(os.getenv('GALLERY_REPORT','docs/qa/visual.json')).write_text(json.dumps({
         'platform':'Chromium, reduced motion, graphics API disabled','browser':browser.version,'runs':records},indent=2,ensure_ascii=False)+'\n')
        assert not any(r['issues'] for r in records)
