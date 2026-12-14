"""Check packed container metadata independently of the Three.js loader."""
import hashlib
import json
from pathlib import Path
import struct, csv, io, subprocess, os
from collections import Counter

root=Path(__file__).resolve().parents[2]
validator=os.environ.get('GLTF_TRANSFORM',root/'_work/env/node_modules/.bin/gltf-transform')
ktx=os.environ.get('KTX',root/'_work/env/ktx/bin/ktx')
report=[]
for lod,level in enumerate(('desktop','mobile')):
    packed=root/f'assets/models/unit-lod{lod}.glb'
    size=packed.stat().st_size
    with packed.open('rb') as f:
        magic,version,length,n,chunk=struct.unpack('<4sIII4s',f.read(20))
        assert (magic,version,length,chunk)==(b'glTF',2,size,b'JSON')
        contents=json.loads(f.read(n))
        nbin,kind=struct.unpack('<I4s',f.read(8))
        assert kind==b'BIN\x00'
        offset=f.tell()
        assert offset+nbin==size
        assert '© 2026 Juno Henseler' in contents['asset']['copyright']
        assert set(contents['extensionsUsed'])=={'KHR_texture_basisu','KHR_mesh_quantization','EXT_mesh_gpu_instancing','EXT_meshopt_compression'}
        instances={index for node in contents['nodes']
                   for index in node.get('extensions',{}).get('EXT_mesh_gpu_instancing',{}).get('attributes',{}).values()}
        refs={index for mesh in contents['meshes']for p in mesh['primitives']for index in [p['indices'],*p['attributes'].values()]}
        assert refs|instances==set(range(len(contents['accessors'])))
        assert all(contents['accessors'][i]['count']==16 for i in instances)
        images={t['extensions']['KHR_texture_basisu']['source']for t in contents['textures']}
        assert images==set(range(len(contents['images'])))
        textures={}
        for image in contents['images']:
            key=image['name']
            assert image['mimeType']=='image/ktx2'
            view=contents['bufferViews'][image['bufferView']]
            f.seek(offset+view.get('byteOffset',0))
            assert f.read(12)==b'\xabKTX 20\xbb\r\n\x1a\n'
            fmt,ts,w,h,depth,layers,faces,levels,codec,dfd=struct.unpack('<10I',f.read(40))
            f.seek(offset+view.get('byteOffset',0)+dfd+12)
            scheme={163:'ETC1S',166:'UASTC'}[f.read(1)[0]]
            assert scheme==('ETC1S' if key in ['albedo','orm'] else 'UASTC')
            assert max(w,h)<=[2048,1024][lod] and levels>1
            f.seek(offset+view.get('byteOffset',0))
            subprocess.run([ktx,'validate','-e','-g','--stdin'],input=f.read(view['byteLength']),check=True)
            textures[key]=dict(codec=scheme,w=w,h=h,mips=levels)
        assert set(textures)=={'albedo','orm','powder','fins','circuit'}
    anchor=(root/'assets/models/assembly.json').stat().st_size
    assert size+anchor<=[5_000_000,2_500_000][lod]
    # The Khronos glTF validator bundled with the CLI does not implement these extensions.
    # Check every reported location against actual references. KTX validates all images above.
    raw=subprocess.check_output([validator,'validate',packed,'--format','csv'],text=True)
    diagnostics=list(csv.DictReader(io.StringIO(raw)))
    for row in diagnostics:
        code,msg,ptr=row['code'],row['message'],row['pointer']
        assert int(row['severity'])>=1,row
        if code=='UNSUPPORTED_EXTENSION':
            assert ptr.startswith('/extensionsUsed/') and any(e in msg for e in ('KHR_texture_basisu','EXT_meshopt_compression','EXT_mesh_gpu_instancing')),row
        elif code=='VALUE_NOT_IN_LIST':
            assert 'image/ktx2' in msg and ptr in {f'/images/{i}/mimeType'for i in images},row
        elif code=='IMAGE_UNRECOGNIZED_FORMAT':
            assert ptr in {f'/images/{i}'for i in images},row
        elif code=='UNUSED_OBJECT':
            assert ptr in ({f'/images/{i}' for i in images}|{f'/accessors/{i}'for i in instances}),row
        else:raise AssertionError(row)
    counts=Counter(r['code']for r in diagnostics)
    report.append(dict(file=packed.name,bytes=size,assemblyBytes=anchor,
                       extensionDiagnostics=counts,validatedKTX2=len(textures),
                       sha256=hashlib.sha256(packed.read_bytes()).hexdigest(),textures=textures))
    print(level,size,'+',anchor,'bytes',len(textures),'KTX2 textures')
(root/'docs/qa/packed.json').write_text(json.dumps(report,indent=2)+'\n')
