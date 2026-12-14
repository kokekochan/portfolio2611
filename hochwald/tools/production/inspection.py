"""Export the WebGL 2 model tools as transparent plates for the no-GPU path."""
from pathlib import Path
from base64 import b64decode
from playwright.sync_api import sync_playwright
import os

DEST=Path(__file__).resolve().parents[2]/'assets/inspection'
DEST.mkdir(exist_ok=True)
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.getenv('CHROME','/usr/bin/chromium'),
        args=['--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-dev-shm-usage'])
    for style in ('plate','A'):
        page=browser.new_page(viewport=dict(width=1024,height=720))
        page.on('pageerror',lambda e: print(e,flush=True))
        page.goto(os.getenv('DEMO_URL','http://127.0.0.1:3200/')+'?gpu=off')
        parts=page.evaluate("""async edition=>{
          const meta=await (await fetch('assets/models/unit.json')).json();
          const {createRenderer}=await import('./assets/js/renderer.js');
          const {fallbackTool}=await import('./assets/js/mechanics.js');
          const rig=await createRenderer(meta,2,'gl',edition,()=>{throw Error('Context lost')});
          const slot=document.createElement('div');
          slot.style='position:fixed;inset:0;z-index:2000';
          document.body.append(slot);
          window.draw=(...args)=>{
            rig.render(slot,fallbackTool(meta,...args));
            return rig.canvas.toDataURL('image/webp',.865).split(',')[1];
          };
          return meta.parts.map(p=>p.id);
        }""",style)
        actions=[('isolate-'+p,['isolate',p]) for p in parts] if style=='plate' else []
        if style=='A':
            actions+=[('xray',['xray'])]
            actions+=[('cut-'+str(i),['cut',None,s]) for i,s in enumerate([-205,-155,-105,-55,0,55,105,155,205])]
        for name,args in actions:
            data=b64decode(page.evaluate('args=>window.draw(...args)',args))
            assert data[8:12]==b'WEBP' and len(data)>2000,(name,len(data))
            (DEST/(name+'.webp')).write_bytes(data)
            print(name,len(data),flush=True)
        page.close()
    browser.close()
