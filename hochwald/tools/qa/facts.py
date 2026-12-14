"""Compare every complete numeric text fragment with separately reviewed evidence."""
from collections import Counter, defaultdict
import csv
from html.parser import HTMLParser
import json
from pathlib import Path
import re
from urllib.parse import urlsplit,unquote

dist=Path('dist').resolve()
observed=defaultdict(set)
links=[]
ids={}
notice='Unabhängige Konzeptstudie. Keine Verbindung zu Vaillant. Vaillant und aroTHERM sind Marken ihrer jeweiligen Inhaber.'

class Copy(HTMLParser):
    def __init__(self,file):
        super().__init__()
        self.file=file.relative_to(dist).as_posix()
        self.skip=False
        ids[self.file]=set()
    def handle_starttag(self,tag,attrs):
        self.skip=tag in ('script','style') or self.skip
        values=dict(attrs)
        if 'id' in values:ids[self.file].add(values['id'])
        if tag=='a' and 'href' in values:links.append((self.file,values['href']))
        if self.skip:return
        for key,v in attrs:
            if key in ('alt','aria-label','title','aria-valuetext','placeholder') or (
                    tag=='meta' and key=='content' and values.get('name') in ['description','copyright']):
                self.handle_data(v)
    def handle_endtag(self,tag):
        if tag in ('script','style'):self.skip=False
    def handle_data(self,text):
        body=' '.join((text or '').split())
        if not self.skip and re.search('[0-9]',body):observed[body].add(self.file)

html=sorted(dist.rglob('*.html'))
assert len(html)==13
for file in html:
    page=file.read_text(encoding='utf8')
    Copy(file).feed(page)
    if file.parent.name!='demo':
        assert notice in page and 'hinweis.html#rechte' in page
        assert 'lang="de"' in page and '<link rel="canonical"' in page
        assert '<meta property="og:image"' in page and '<meta name="twitter:image"' in page
        assert '"@type":"CreativeWork"' in page and '"@type":"Product"' not in page
    assert '© 2026 Juno Henseler' in page and len(re.findall(r'<h1\b',page))==1

file=dist/'assets/models/unit.json'
catalogue=Copy(file)
for part in json.loads(file.read_text(encoding='utf8'))['parts']:
    for field in ('label','fact','description'):catalogue.handle_data(part[field])

local=0
for origin,href in links:
    url=urlsplit(href)
    if url.scheme or url.netloc:
        assert url.scheme=='https',href
        continue
    local+=1
    source=dist/origin
    dest=(source.parent/unquote(url.path)).resolve() if url.path else source
    rel=dest.relative_to(dist).as_posix()
    assert dest.is_file(),(origin,href)
    if url.fragment and dest.suffix=='.html':
        assert unquote(url.fragment) in ids[rel],(origin,href)

with Path('docs/reference/copy.csv').open(encoding='utf8',newline='') as stream:
    ledger={}
    for row in csv.DictReader(stream):
        text=row['Wortlaut']
        assert text not in ledger and row['Nachweis'].strip(),row
        assert row['Kategorie'] in ['Quelle','Modell','Redaktion'],row
        ledger[text]=row['Kategorie']
missing=set(observed)-set(ledger)
stale=set(ledger)-set(observed)
assert not missing and not stale,dict(missing=sorted(missing),stale=sorted(stale))
report=dict(pages=len(html),localLinks=local,distinctFragments=len(observed),
    fragmentsByCategory=dict(Counter(ledger.values())),filesPerFragment=sum(map(len,observed.values())),
    missing=[],stale=[],scope='Static German text, labels, alternate text, part records and local link fragments. Dynamic calculations tested separately.')
print(report)
Path('docs/qa/copy.json').write_text(json.dumps(report,indent=2)+'\n')
