"""Check packed container metadata independently of the Three.js loader."""
import hashlib
import json
from pathlib import Path
import struct

root=Path(__file__).resolve().parents[2]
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
            textures[key]=dict(codec=scheme,w=w,h=h,mips=levels)
        assert set(textures)=={'albedo','orm','powder','fins','circuit'}
    anchor=(root/'assets/models/assembly.json').stat().st_size
    assert size+anchor<=[5_000_000,2_500_000][lod]
    summary=(root/f'_work/export/{level}/validation.txt').read_text()
    assert all(f'No {category} found.' in summary for category in ('errors','warnings','infos','hints'))
    report.append(dict(file=packed.name,bytes=size,assemblyBytes=anchor,
                       sha256=hashlib.sha256(packed.read_bytes()).hexdigest(),textures=textures))
    print(level,size,'+',anchor,'bytes',len(textures),'KTX2 textures')
(root/'docs/qa/packed.json').write_text(json.dumps(report,indent=2)+'\n')
