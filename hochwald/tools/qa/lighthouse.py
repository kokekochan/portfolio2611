"""Audit only local production builds. Keep each Lighthouse report in compressed JSON."""
from pathlib import Path
import gzip,json,os,subprocess,sys
from urllib.parse import urlparse

base=os.getenv('DEMO_URL','http://127.0.0.1:4173/')
assert urlparse(base).hostname in ['localhost','127.0.0.1']
routes={'A':'','B':'pruefstand/','C':'atelier/'}
root=Path(os.getenv('LIGHTHOUSE_DIR','docs/qa/lighthouse'))
cache=Path('_work/qa/lighthouse')
root.mkdir(parents=True,exist_ok=True)
cache.mkdir(parents=True,exist_ok=True)
chrome=os.getenv('CHROMIUM','/usr/bin/chromium')
binary=os.getenv('LH_PATH','_work/env/node_modules/.bin/lighthouse')
def audit(site,profile,index):
    stem=f'{site}-{profile}-{index}'
    target=cache/(stem+'.json')
    options=[binary,base+routes[site],'--output=json','--output-path='+str(target.resolve()),'--quiet',
             '--chrome-flags=--headless=new --no-sandbox --disable-dev-shm-usage --disable-gpu']
    if profile=='desktop':options.append('--preset=desktop')
    subprocess.run(options,check=True,timeout=140,
      env={**os.environ,'CHROME_PATH':chrome,'HOME':str(Path('_work/env/benchhome').resolve())})
    raw=target.read_bytes()
    result=json.loads(raw)
    assert 'runtimeError' not in result and result['configSettings']['formFactor']==profile
    assert b'/workspace/' not in raw and b'/home/' not in raw
    audits=result['audits']
    categories=result['categories']
    scores=[round(categories[x]['score']*100)for x in ['performance','accessibility','best-practices','seo']]
    val=lambda name:audits[name]['numericValue']
    network=audits['network-requests']['details']['items']
    urls=[r['url']for r in network if r['url'].startswith('http')]
    assert all(urlparse(url).netloc==urlparse(base).netloc for url in urls)
    assert not any(url.endswith('.glb') or '/vendor/'in url for url in urls)
    # Count the complete audited navigation, including lazy resources requested before idle.
    summary=dict(site=site,device=profile,run=index,report=stem+'.json.gz',scores=scores,
      lcpMs=round(val('largest-contentful-paint')),cls=round(val('cumulative-layout-shift'),5),
      tbtMs=round(val('total-blocking-time')),totalBytes=int(val('total-byte-weight')),
      requests=len(urls),warnings=result.get('runWarnings',[]))
    print(summary,flush=True)
    (root/summary['report']).write_bytes(gzip.compress(raw,compresslevel=9,mtime=0))
    return summary,result['lighthouseVersion']
if __name__=='__main__':
    runs=int(os.getenv('LH_RUNS','3'))
    assert runs%2 and runs>=1
    records=[];medians=[]
    for device in sys.argv[2].split(',') if len(sys.argv)>2 else ['mobile','desktop']:
        for site in sys.argv[1] if len(sys.argv)>1 else 'ABC':
            group=[]
            for n in range(runs):
                row,version=audit(site,device,n+1)
                records.append(row);group.append(row)
            medians.append(sorted(group,key=lambda r:r['lcpMs'])[runs//2])
    (root/'summary.json').write_text(json.dumps({
        'lighthouse':version,'method':'Fresh headless Chromium with GPU disabled. HTTP/1.1 on loopback with gzip. Default simulated throttling. Representative run is the median by LCP for each route and profile.',
        'scoreOrder':['performance','accessibility','best-practices','seo'],
        'representative':medians,'results':records},indent=1)+'\n')
