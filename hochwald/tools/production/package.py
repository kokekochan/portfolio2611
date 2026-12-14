"""Make local delivery archives from reviewed files. No push, upload, checkout or credentials."""
import argparse,hashlib,subprocess,zipfile
from pathlib import Path,PurePosixPath

root=Path(__file__).resolve().parents[2]
work=root/'_work'
hand=work/'handoff'
submission=root/'docs/submission'
cache=work/'portable'
films=['Hochwald-P01.mp4','A-Waermebild-P01.mp4','B-Pruefstand-P01.mp4','C-Atelier-P01.mp4']
def digest(file):
    return hashlib.sha256(file.read_bytes()).hexdigest()
def receipt(files):
    return ''.join(f'{digest(file)}  {name}\n' for name,file in sorted(files.items()))
def save(path,data):
    if path.exists():
        if path.read_bytes()!=data:raise FileExistsError(f'Choose a new destination. File exists: {path}')
    else:
        with path.open('xb') as f:f.write(data)
def archive(output,entries):
    assert entries and len({name.lower()for name in entries})==len(entries)
    # Pin timestamps for reproducible archives. They are not authorship evidence.
    with zipfile.ZipFile(output,'x',compression=zipfile.ZIP_DEFLATED,compresslevel=7) as dest:
        for name,source in sorted(entries.items()):
            parts=PurePosixPath(name).parts
            assert not name.startswith('/') and '\\' not in name
            assert not set(parts).intersection({'..','.git','_quellen','private','_work','__pycache__','node_modules'})
            if isinstance(source,Path):
                assert source.resolve()==source and source.is_file() and source.is_relative_to(root)
                data=source.read_bytes()
            else:data=source
            info=zipfile.ZipInfo(name,(2026,12,14,0,0,0))
            info.external_attr=0o100644<<16
            method=zipfile.ZIP_STORED if name.endswith(('.mp4','.webp','.jpg','.png','.woff2')) else zipfile.ZIP_DEFLATED
            dest.writestr(info,data,compress_type=method,compresslevel=7)
    with zipfile.ZipFile(output) as check:assert check.testzip() is None
    print(output.name,len(entries),output.stat().st_size,flush=True)
    return output
def tracked(*paths):
    raw=subprocess.check_output(['git','ls-files','-z','--',*paths],cwd=root)
    return {entry:root/entry for entry in raw.decode().strip('\0').split('\0') if entry}
def offline_files(path):
    assert path.is_relative_to(hand) and path.parent==hand and path.name.startswith('Hochwald-Offline')
    entries={p.relative_to(path).as_posix():p for p in path.rglob('*') if p.is_file()}
    record=entries.pop('SHA256SUMS')
    assert all(c in entries for c in ('START.html','RIGHTS.txt','index.html','pruefstand/index.html','atelier/index.html'))
    assert receipt(entries)==record.read_text()
    assert all(p.suffix in ('.js','.css','.txt','.html','.svg','.webp','.png','.jpg')for p in entries.values())
    assert all(not name.startswith(('assets/models/','assets/vendor/'))for name in entries)
    entries['SHA256SUMS']=record
    return entries
def launcher(command):
    return ('@echo off\r\nsetlocal\r\ncd /d "%~dp0" || exit /b 1\r\n'
        'node -e "process.exit(Number(process.versions.node.split(\'.\')[0]) >= 20 ? 0 : 1)"\r\n'
        'if errorlevel 1 (\r\n  echo Bitte zuerst Node.js 20 oder neuer installieren.\r\n  pause\r\n  exit /b 1\r\n)\r\n'
        'echo Oeffnen Sie den angezeigten Link im Browser. Beenden mit Strg+C.\r\n'
        'node '+command+'\r\nif errorlevel 1 pause\r\n').encode('ascii')
def kit_files():
    parts=tracked('.gitignore','AGENTS.md','README.md','RIGHTS.txt','package.json','assets','heatpump',
                  'site','scripts','tools','docs/PITCH.md','docs/PITCH.pdf','docs/REVIEW.md','docs/reference','docs/qa/r290.json','docs/qa/REVIEW.md')
    for file in ['key','navigation.js','demo.js','visit.js']:
        parts['kit-offline/'+file]=cache/file
    parts['START-DEMO.cmd']=launcher('scripts/heatpump.mjs demo hochwald')
    parts['START-STUDIO.cmd']=launcher('scripts/studio.mjs')
    parts['START.txt']=(root/'heatpump/START.txt').read_bytes().replace(b'\n',b'\r\n')
    assert 'assets/models/unit-lod0.glb' in parts and 'package.json' in parts and 'scripts/studio.mjs' in parts
    return parts

if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('folder',type=Path,help='The exact folder containing the verified START.html')
    parser.add_argument('--dest',type=Path,default=hand,help='New archive output under _work/')
    parser.add_argument('--media',action='store_true',help='Also package the reviewer copy, the film set and the submission draft')
    opt=parser.parse_args()
    output=opt.dest.resolve()
    assert output.is_relative_to(work.resolve())
    output.mkdir(exist_ok=True,parents=True)
    portable=offline_files(opt.folder.resolve())
    kit=kit_files()
    paths=[]
    paths.append(archive(output/'Hochwald-Offline.zip',portable))
    paths.append(archive(output/'Hochwald-Owner-Kit.zip',kit))
    if opt.media:
        assert digest(submission/films[0])==digest(hand/films[0])
        videos={name:hand/name for name in films}
        videos['RIGHTS.txt']=root/'RIGHTS.txt'
        paths.append(archive(output/'Hochwald-Films.zip',videos))
        prepared={file.name:file for file in submission.glob('*.jpg')}
        assert len(prepared)==6
        for name in ['README.md','SHA256SUMS',films[0]]:prepared[name]=submission/name
        prepared['RIGHTS.txt']=root/'RIGHTS.txt'
        paths.append(archive(output/'Hochwald-Submission.zip',prepared))
        proof=hand/'Hochwald-P01.pdf'
        assert proof.read_bytes().startswith(b'%PDF-')
        view={proof.name:proof,films[0]:hand/films[0],'RIGHTS.txt':root/'RIGHTS.txt'}
        paths.append(archive(output/'Hochwald-P01.zip',view))
        for name in [*films,proof.name]:
            dest=output/name
            if dest!=hand/name:save(dest,(hand/name).read_bytes())
            paths.append(dest)
    save(output/'SHA256SUMS',receipt({f.name:f for f in paths}).encode())
    print(output/'SHA256SUMS')
