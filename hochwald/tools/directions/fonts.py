"""Pack only original OFL files or licensed Latin subsets. Recheck all German characters."""
from pathlib import Path
import hashlib,json,shutil,sys
from urllib.parse import quote
from urllib.request import urlopen
from fontTools.ttLib import TTFont
from fontTools import subset

HERE=Path(__file__).resolve().parent
SRC=HERE.parents[1]/'_work/fonts'
DEST=HERE/'fonts'
URL='https://raw.githubusercontent.com/google/fonts/main/ofl/'
MANIFEST=DEST/'sources.json'
EXPECTED=json.loads(MANIFEST.read_text()) if MANIFEST.exists() else {}
REQUIRED='ÄÖÜäöüß„“– −°'
FILES=[
    ('onest','Onest[wght].ttf','onest'),
    ('bricolagegrotesque','BricolageGrotesque[opsz,wdth,wght].ttf','bricolage'),
    ('ibmplexsans','IBMPlexSans[wdth,wght].ttf','plex'),
    ('sourcecodepro','SourceCodePro[wght].ttf','source-code'),
    ('sourceserif4','SourceSerif4[opsz,wght].ttf','source-serif'),
    ('sourceserif4','SourceSerif4-Italic[opsz,wght].ttf','source-serif-italic')
]


def sha(file):
    return hashlib.sha256(file.read_bytes()).hexdigest()


def source(family,name):
    f=SRC/family/name
    url=URL+family+'/'+quote(name)
    if not f.exists():
        f.parent.mkdir(parents=True,exist_ok=True)
        f.write_bytes(urlopen(url,timeout=25).read())
    return f,url


def check(f):
    font=TTFont(f)
    glyphs=font.getBestCmap()
    assert all(ord(c) in glyphs for c in REQUIRED),f
    assert font['hmtx'][glyphs[0x202f]][0]>0
    return font


if __name__=='__main__':
    DEST.mkdir(parents=True,exist_ok=True)
    records={}
    for family,filename,label in FILES:
        src,url=source(family,filename)
        license_file,_=source(family,'OFL.txt')
        ofl=license_file.read_text().strip()
        assert 'SIL OPEN FONT LICENSE Version 1.1' in ofl, family
        lic=DEST/(family+'-OFL.txt')
        lic.write_text('\n'.join(line.rstrip() for line in ofl.splitlines())+'\n')
        reserved='Reserved Font Name' in ofl.split('\n')[0]
        dest=DEST/(label+('.ttf' if reserved else '.woff2'))
        if label in EXPECTED:assert sha(src)==EXPECTED[label]['sha256'],label
        if 'verify' not in sys.argv:
            if reserved:
                shutil.copyfile(src,dest)
            else:
                subset.main([str(src),'--output-file='+str(dest),'--flavor=woff2',
                  '--unicodes=U+0000-024F,U+0300-036F,U+1E00-1EFF,U+2000-206F,U+20AC,U+2100-22FF',
                  '--layout-features=*','--name-IDs=*','--name-languages=*'])
        font=check(dest)
        records[label]=dict(family=font['name'].getDebugName(16) or font['name'].getDebugName(1),
           file=dest.name,url=url,sha256=sha(src),license='SIL OFL 1.1',notice=lic.name,
           form='unmodified TTF' if reserved else 'Latin subset, WOFF2',tested=REQUIRED)
        print(dest.name,dest.stat().st_size,records[label]['family'],flush=True)
    MANIFEST.write_text(json.dumps(records,ensure_ascii=False,indent=2)+'\n')
