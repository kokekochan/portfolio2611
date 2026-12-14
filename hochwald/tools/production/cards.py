"""Capture actual browser hero layouts. The second set contains no installer identity."""
import os
from io import BytesIO
from pathlib import Path
from PIL import Image
from playwright.sync_api import sync_playwright
site=os.getenv('DEMO_URL','http://127.0.0.1:3200/')

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.getenv('CHROME','/usr/bin/chromium'))
    for code,route in zip('abc',['','pruefstand/','atelier/']):
        for neutral,dst in [(False,Path('assets/images')),(True,Path('heatpump/profiles/vwl75/cards'))]:
            dst.mkdir(exist_ok=True,parents=True)
            page=browser.new_page(viewport={'width':1920,'height':1080},reduced_motion='reduce')
            page.goto(site+route+'?gpu=off')
            page.evaluate("document.fonts.ready")
            page.evaluate("""neutral=>{
              const header=document.querySelector('#head .head-tools');
              const credit=document.createElement('span');
              credit.style='font:510 21px Scale,monospace;letter-spacing:-.03em';
              credit.textContent='© Juno Henseler';
              header.replaceChildren(credit);
              if(neutral) {
                const brand=document.querySelector('#head .brand');
                brand.textContent='Konzeptstudie';
                brand.style='font-size:30px;font-weight:600;letter-spacing:-.02em';
                document.querySelector('.hero .intro').textContent='So funktioniert die Wärmepumpe.';
              }
            }""",neutral)
            page.wait_for_timeout(225)
            img=Image.open(BytesIO(page.screenshot())).convert('RGB')
            img.resize((960,540),Image.Resampling.LANCZOS).save(dst/f'demo-{code}.webp',quality=91,method=5)
            page.set_viewport_size(dict(width=1920,height=1008))
            page.wait_for_timeout(175)
            img=Image.open(BytesIO(page.screenshot())).convert('RGB')
            img.resize((1200,630),Image.Resampling.LANCZOS).save(dst/f'card-{code}.jpg',quality=93,optimize=True)
            page.close()
    browser.close()
