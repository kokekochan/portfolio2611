"""Validate the actual KTX2 + meshopt payloads with intercepted local requests."""
from pathlib import Path
from PIL import Image, ImageStat
import json
from playwright.sync_api import sync_playwright
from fixtures import fixtures,ORIGIN,CHROME
ROOT=Path(__file__).resolve().parents[2]
QA=ROOT/'_work/qa'
QA.mkdir(parents=True,exist_ok=True)
results=[]
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=CHROME,args=['--enable-unsafe-swiftshader',
        '--enable-unsafe-webgpu','--use-angle=swiftshader','--disable-dev-shm-usage',
        '--enable-features=Vulkan','--use-vulkan=swiftshader'])
    for api in ('gl','gpu'):
      for lod,opened in [(0,False),(1,False),(0,True),(1,True)]:
        key=f'{api}-lod{lod}-{"open" if opened else "closed"}'
        page=browser.new_page(viewport={'width':940,'height':810})
        errors=[]
        page.on('pageerror',lambda e: errors.append(str(e)))
        page.on('console',lambda msg:errors.append(msg.text) if msg.type=='error' else None)
        page.on('response',lambda r: errors.append(str(r.status)+' '+r.url) if r.status>=400 else None)
        fixtures(page)
        page.goto(f'{ORIGIN}tools/qa/model.html?api={api}&lod={lod}'+('&open' if opened else ''))
        for _ in range(220):
            result=page.evaluate('window.result')
            if result or errors: break
            page.wait_for_timeout(350)
        if errors:print(key, errors[:4],flush=True)
        assert not errors and result, key
        print(key,result,flush=True)
        page.screenshot(path=QA/f'{key}.png')
        contrast=ImageStat.Stat(Image.open(QA/f'{key}.png').convert('L')).stddev[0]
        assert contrast>18 and not errors,(key,contrast,errors)
        result.update(contrast=round(contrast,2),case=key,bytes=(ROOT/f'assets/models/unit-lod{lod}.glb').stat().st_size)
        results.append(result)
        assert result['revision']=='187' and result['fasteners']==16
        assert result['draws']<=result['renderCalls']<=[120,60][lod] and result['triangles']<=[350000,120000][lod]
        assert result['bytes']<=[5_000_000,2_500_000][lod]
        for field,xyz in [('min',[-.55325,0,-.266]),('max',[.55325,.965,.261])]:
            for a,b in zip(result[field],xyz):assert abs(a-b)<.00025,(field,a,b)
        page.close()
    browser.close()
assert {r['backend'] for r in results}=={'WebGPU','WebGL2'},'Backend missing'
(ROOT/'docs/qa/geometry.json').write_text(json.dumps(results,indent=2)+'\n')
