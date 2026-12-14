"""Discard stale pre-quantization transforms without re-encoding the web meshes."""
import json,struct,sys
from pathlib import Path

def compact(data):
    signature,version,size,n,kind=struct.unpack_from('<4sIII4s',data)
    assert (signature,version,size,kind)==(b'glTF',2,len(data),b'JSON')
    model=json.loads(data[20:20+n])
    assert not {'skins','animations'} & model.keys()
    raw=data[28+n:]
    access=model['accessors']
    views=model['bufferViews']
    refs=[]
    for mesh in model['meshes']:
        for primitive in mesh['primitives']:
            assert 'targets' not in primitive
            refs.extend([(primitive,'indices'),*((primitive['attributes'],key) for key in primitive['attributes'])])
    for node in model['nodes']:
        inst=node.get('extensions',{}).get('EXT_mesh_gpu_instancing')
        if inst:refs.extend((inst['attributes'],key)for key in inst['attributes'])
    unused=set(range(len(access)))-{obj[key]for obj,key in refs}
    if not unused:return data
    # The current exporter retains two obsolete 16-screw accessors. Refuse a different layout.
    assert unused=={0,1} and [a['bufferView']for a in access[:2]]==[5,6]
    assert all(a['count']==16 for a in access[:2])
    for obj,key in refs:obj[key]-=2
    for a in access[2:]:
        assert a['bufferView']>=7 and 'sparse' not in a
        a['bufferView']-=2
    assert {im['bufferView']for im in model['images']}==set(range(5))
    def block(view):return view['extensions']['EXT_meshopt_compression']
    start=block(views[5])['byteOffset']
    end=block(views[7])['byteOffset']
    assert end>start and end%4==start%4==0
    before=views[7]['byteOffset']
    for view in views[7:]:
        source=block(view)
        assert view['buffer']==1 and source['buffer']==0 and source['byteOffset']>=end
        view['byteOffset']-=before
        source['byteOffset']-=end-start
    raw=raw[:start]+raw[end:]
    model['buffers'][0]['byteLength']-=end-start
    model['buffers'][1]['byteLength']-=before
    del views[5:7],access[:2]
    packed=json.dumps(model,ensure_ascii=False,separators=(',',':')).encode()
    packed+=b' '*(-len(packed)%4)
    header=struct.pack('<4sIII4s',signature,version,28+len(packed)+len(raw),len(packed),kind)
    return header+packed+struct.pack('<I4s',len(raw),b'BIN\x00')+raw

if __name__=='__main__':
    lod=['desktop','mobile'].index(sys.argv[1])
    source=Path('_work/export')/sys.argv[1]/'unit.glb'
    target=Path(f'assets/models/unit-lod{lod}.glb')
    content=compact(source.read_bytes())
    assert compact(content)==content
    target.write_bytes(content)
