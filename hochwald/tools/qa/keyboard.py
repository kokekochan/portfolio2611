"""Keyboard-only walkthroughs on the generated release. Interactions use real keys."""
from pathlib import Path
import os,json,sys
from playwright.sync_api import sync_playwright
from realtime import base,routes,sizes
out=Path('_work/qa/keys')
out.mkdir(parents=True,exist_ok=True)
sizes[320]=568
def walk(b,k,width):
    p=b.new_page(viewport=dict(width=width,height=sizes[width]),reduced_motion='reduce')
    p.set_default_timeout(16000)
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.on('console',lambda msg:errors.append(msg.text[:240]) if msg.type=='error' else None)
    root=base+routes[k]+'index.html?gpu=off&demo=K02'
    p.goto(root)
    p.evaluate('document.fonts.ready')
    visited=[]
    press=p.keyboard.press
    def match(selector):
        return p.evaluate('s=>document.activeElement?.matches(s)',selector)
    def step():
        press('Tab')
        return p.evaluate('''() => {
          const e=document.activeElement,box=e.getBoundingClientRect();
          return [e.tagName,e.id||e.getAttribute("aria-label")||e.textContent.trim().slice(0,39),Math.round(box.width),Math.round(box.height)];
        }''')
    def target(selector,limit=55):
        for i in range(limit):
            if match(selector):return
            visited.append(step())
        raise AssertionError((k,width,selector,visited[-6:]))
    def use(selector,key='Enter'):
        target(selector)
        press(key)
    def capture(name):
        p.screenshot(type='jpeg',quality=84,path=str(out/f'{k}-{width}-{name}.jpg'))
    use('.skip')
    assert match('#inhalt')
    p.goto(root+'&check=1')
    use('.review-stamp button')
    target('#change-design a')
    press('Escape')
    assert match('.review-stamp button')
    if width<=940:
        use('.menu')
        assert match('#nav a')
        press('Escape')
        assert match('.menu')
    use('.hero a.action')
    target('#renderer')
    press('Enter')
    assert p.locator('#renderer').is_disabled()
    use('.story-actions button[data-part=""]')
    p.wait_for_selector('#explorer[open]')
    assert match('#explorer [data-dismiss]')
    use('.tools [data-choice=drawing]')
    use('#inspect-sheet [data-choice="2"]')
    capture('drawing')
    press('Escape')
    assert match('.story-actions button[data-part=""]')
    press('Enter')
    target('.rotate-stage')
    for key in ['ArrowRight','ArrowLeft','=','-']:press(key)
    use('#explode','End')
    use('.model-modes [data-choice=cut]')
    use('#slice','Home')
    target('#query')
    p.keyboard.type('drucksensor')
    press('Enter')
    assert match('[data-part-id]')
    press('Enter')
    assert 'Drucksensor' in p.locator('.selected-part h3').inner_text()
    capture('selected')
    press('Escape')
    p.wait_for_selector('#explorer[open]',state='detached')
    target('.steps button')
    press('ArrowRight')
    assert p.locator('.steps [aria-pressed=true]').get_attribute('data-choice')=='1'
    capture('step')
    press('End')
    assert p.locator('.steps [aria-pressed=true]').get_attribute('data-choice')=='9'
    use('.step-next')
    p.wait_for_selector('#funktion[data-ready]')
    use('.level [data-choice=basic]')
    assert not p.locator('#ph').is_visible()
    use('.level [data-choice=pro]')
    assert p.locator('#ph').is_visible()
    use('.subviews [data-choice=diagram]')
    target('.station-nav button')
    press('ArrowRight')
    assert p.locator('#cycle-temperature').inner_text().startswith('59,2')
    capture('compressor')
    target('#play')
    press('Space')
    p.wait_for_timeout(175)
    assert p.locator('#play').evaluate('e=>e.classList.contains("playing")')
    press('Space')
    assert not p.locator('#play').evaluate('e=>e.classList.contains("playing")')
    use('#scrub','End')
    use('#air','Home')
    use('.flow-control [data-choice="55"]')
    assert p.locator('#air').input_value()=='-20'
    assert 1<float(p.locator('#cop-value').inner_text().replace(',','.'))<4
    use('.context-grid summary')
    use('.reversal [data-choice=ice]')
    use('.site-options [data-choice="2"]')
    use('#volume','ArrowDown')
    use('.sound-method summary')
    use('.examples [data-choice="0"]')
    assert p.locator('#area').input_value()=='130'
    use('#area','End')
    assert p.locator('#area').input_value()=='350'
    use('#insulation','Home')
    use('#fuel [data-choice=gas]')
    use('#jaz','ArrowRight')
    use('.adjust summary')
    use('#gas-price','ArrowLeft')
    use('#reset-cost')
    use('.projection-cost summary')
    use('#year','Home')
    assert p.locator('#year-value').inner_text()=='0'
    use('.cost details.expand:last-child summary')
    for i in range(1,7):use('#faq details:nth-of-type('+str(i)+') summary')
    use('.contact [data-consult]')
    assert match('#consultation [data-dismiss]')
    use('.consult-topics [data-choice="2"]')
    assert p.locator('#advice-link').get_attribute('href')=='#heizkosten'
    capture('consultation')
    press('Escape')
    assert match('.contact [data-consult]')
    use('.site-foot a[href*="quellen.html"]')
    p.wait_for_url('**/quellen.html?demo=K02')
    target('#head .brand')
    press('Alt+Shift+d')
    p.wait_for_selector('#entry')
    assert p.locator('#code').input_value()=='K02'
    use('#entry','End')
    target('.option')
    capture('desk')
    press('Enter')
    p.wait_for_url('**/making-of.html?demo=K02')
    assert p.locator('h1').count()==1
    (out/f'{k}-{width}-walk.json').write_text(json.dumps(visited,ensure_ascii=False,indent=1))
    print(k,width,len(visited),errors[:2],flush=True)
    p.close()
    assert not errors,errors[:3]
    return dict(edition=k,width=width,tabSteps=len(visited),consoleErrors=len(errors))
if __name__=='__main__':
    records=[]
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM','/usr/bin/chromium'),args=['--disable-gpu','--disable-webgl'])
        for key in sys.argv[1] if len(sys.argv)>1 else 'ABC':
            for w in map(int,sys.argv[2].split(',')) if len(sys.argv)>2 else [375,768,1280,1440,320]:
                records.append(walk(browser,key,w))
        browser.close()
        Path(os.getenv('KEYS_REPORT','docs/qa/keyboard.json')).write_text(json.dumps({'browser':browser.version,'keysOnly':True,'runs':records},indent=1)+'\n')
