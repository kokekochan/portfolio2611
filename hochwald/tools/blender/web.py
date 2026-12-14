"""Bake the Cycles finish field and write material-batched glTF for the two web LODs.

The lookup is indexed by per-vertex baked AO (U) and a finish band (V).
Curvature and short-range interior visibility move the sample *within* that
band. The delivered channels remain standard glTF occlusion/roughness/metallic.
"""
from collections import defaultdict
import json
import numpy as np
from PIL import Image, ImageDraw
from craft import *
import assembly

OUT=WORK/'export'/LEVEL
PIVOTS={}
VARIANTS=['base','powder','fins','circuit']
TILE=256 if MOBILE else 512


def bake_node():
    m=bpy.data.materials.new('AO · Kante · Wand')
    m.use_nodes=True
    n=m.node_tree.nodes
    link=m.node_tree.links.new
    geo=n.new('ShaderNodeNewGeometry')
    col=n.new('ShaderNodeCombineXYZ')
    for interior in (False,True):
        a=n.new('ShaderNodeAmbientOcclusion')
        a.inside=interior
        a.only_local=True
        a.inputs['Distance'].default_value=.009 if interior else .048
        a.samples=4
        link(a.outputs['AO'],col.inputs[2 if interior else 0])
    link(geo.outputs['Pointiness'],col.inputs[1])
    em=n.new('ShaderNodeEmission')
    link(col.outputs[0],em.inputs[0])
    link(em.outputs[0],n.get('Material Output').inputs[0])
    return m


def exposure_node():
    # Separate closed-case visibility. Fade this to 1 when opening the model.
    m=bpy.data.materials.new('Gehäuseschatten')
    m.use_nodes=True
    n=m.node_tree.nodes
    link=m.node_tree.links.new
    a=n.new('ShaderNodeAmbientOcclusion')
    a.inputs['Distance'].default_value=.44
    a.samples=8
    em=n.new('ShaderNodeEmission')
    link(a.outputs['AO'],em.inputs[0])
    link(em.outputs[0],n.get('Material Output').inputs[0])
    return m


def bake():
    """Ray trace each rigid group separately. Otherwise moving panels carry shadows."""
    samples=8
    scene=bpy.context.scene
    scene.cycles.samples=samples
    scene.render.bake.target='VERTEX_COLORS'
    mat=bake_node()
    parts,proxies={},{}
    deps=bpy.context.evaluated_depsgraph_get()
    for g,obs in PARTS.items():
        if g in SCREWS and g!='fix01':continue
        vs,faces,batches=[],[],[]
        for ob in obs:
            d=bpy.data.meshes.new_from_object(ob.evaluated_get(deps))
            offset=len(vs)
            batches.append((ob,d,offset))
            if g in SCREWS:vs.extend(v.co[:] for v in d.vertices)
            else:vs.extend((ob.matrix_world @ v.co)[:] for v in d.vertices)
            faces.extend(tuple(offset+i for i in p.vertices) for p in d.polygons)
        parts[g]=batches
        data=bpy.data.meshes.new('Baking '+g)
        data.from_pydata(vs,[],faces)
        data.update()
        data.materials.append(mat)
        data.color_attributes.active_color=data.color_attributes.new(name='Surface',type='FLOAT_COLOR',domain='POINT')
        proxy=bpy.data.objects.new('Baking '+g,data)
        proxies[g]=proxy
    for ob in list(bpy.context.scene.objects):ob.hide_render=True
    for proxy in proxies.values():
        scene.collection.objects.link(proxy)
        proxy.select_set(True)
    bpy.context.view_layer.objects.active=proxy
    bpy.context.view_layer.update()
    assert bpy.ops.object.bake(type='EMIT',target='VERTEX_COLORS')=={'FINISHED'}
    baked={}
    for g,proxy in proxies.items():
        data=proxy.data
        a=np.zeros((len(data.vertices),4),dtype='float32')
        data.color_attributes['Surface'].data.foreach_get('color',a.ravel())
        assert np.isfinite(a).all() and a[:,0].max()>.01,(g,a.max(axis=0))
        baked[g]=a[:,:3].copy()
    closed=exposure_node()
    for g,proxy in proxies.items():
        proxy.data.materials[0]=closed
        if g in SCREWS:
            proxy.select_set(False)
            proxy.hide_render=True
    bpy.context.view_layer.update()
    assert bpy.ops.object.bake(type='EMIT',target='VERTEX_COLORS')=={'FINISHED'}
    for g,proxy in proxies.items():
        visibility=np.ones((len(proxy.data.vertices),4),dtype='float32')
        if g not in SCREWS:
            proxy.data.color_attributes['Surface'].data.foreach_get('color',visibility.ravel())
            assert np.isfinite(visibility).all(),g
        baked[g]=np.column_stack([baked[g],visibility[:,0]])
    np.savez_compressed(OUT/'bake.npz',**baked)
    return parts,baked


def normal(height,name,gain):
    du=(np.roll(height,1,1)-np.roll(height,-1,1))*gain
    dv=(np.roll(height,-1,0)-np.roll(height,1,0))*gain
    value=np.stack([du,dv,np.ones_like(du)],axis=-1)
    value/=np.linalg.norm(value,axis=-1,keepdims=True)
    pixels=np.rint(127.5*value+127.5).astype('uint8')
    Image.fromarray(pixels).save(OUT/(name+'.png'))


def textures():
    # 32 reserved finish bands. Pad each gradient to contain the mip footprint.
    dim=512 if MOBILE else 1024
    color=np.zeros((dim,128,3),dtype='uint8')
    orm=color.copy()
    band=dim//32
    for i,(name,mat) in enumerate(MATS.items()):
        c=np.array(mat.diffuse_color[:3])
        srgb=np.where(c<.0031308,12.92*c,c**(1/2.4)*1.055-.055)
        for j in range(band):
            v=max(-1,min(1,3*(j/(band-1)-.5)))
            variation=v*(.14 if name in ('copper','brass','braze') else .035)
            color[i*band+j,:,:]=np.clip(np.rint(255*srgb*(1+variation)),0,255)
            orm[i*band+j,:,0]=np.clip(np.rint((np.arange(128)-5)*255/117),0,255)
            orm[i*band+j,:,1]=int(np.clip(255*(mat.roughness-v*.072),0,255))
            orm[i*band+j,:,2]=round(255*mat.metallic)
    for name,pixels in [('albedo',color),('orm',orm)]:Image.fromarray(pixels).save(OUT/(name+'.png'))
    rng=np.random.default_rng(3581)
    normal(rng.standard_normal((TILE,TILE)).astype('float32'),'powder',.066)
    y,x=np.mgrid[0:TILE,0:TILE]
    normal(np.cos(x*tau*32/TILE)+.04*np.sin(y*tau*5/TILE),'fins',1.45)
    # Layout of the component-side circuit traces underneath the modeled ICs.
    field=Image.new('L',(512,512))
    draw=ImageDraw.Draw(field)
    for i in range(16):
        for k in (-1,1):
            x1=143+i*12
            y1=256+k*(75+i*5)
            draw.line([(x1,256),(x1,y1),(x1+39,y1+34*k),(461-i*5,y1+34*k)],fill=130,width=3)
            draw.ellipse((x1-4,252,x1+4,260),fill=235)
    for i in range(18):
        for y1 in (52,460):
            x1=39+i*25
            draw.rectangle((x1-7,y1-9,x1+7,y1+9),fill=200)
    normal(np.asarray(field.resize((TILE,TILE)),dtype='float32')/255,'circuit',.86)


def gl(v):
    return [v[0],v[2],-v[1]]


def surface(g,o):
    if o['finish'] in ('coat','louvre'):return 'powder'
    if o['finish']=='fins':return 'fins'
    if o['finish']=='board':return 'circuit'
    return 'base'


def primitive(g,batches,field,kind):
    pos,nor,tan,uv,uv1,shade=[],[],[],[],[],[]
    for ob,d,offset in batches:
        off=vec(PIVOTS.get(g,(0,0,0)))
        finish=ob['finish']
        band=list(MATS).index(finish)
        q=IDENTITY if g in SCREWS else ob.rotation_quaternion
        dim=ob.dimensions
        d.calc_loop_triangles()
        cache={}
        for tri in d.loop_triangles:
            if tri.area<1e-14:continue
            # Stable UV projection for tangent-space details on the main faces.
            fn=q@tri.normal
            dominant=max(range(3),key=lambda j:abs(fn[j]))
            for corner in tri.loops:
                key=(corner,dominant)
                if key not in cache:
                    i=d.loops[corner].vertex_index
                    a=d.vertices[i].co
                    point=a if g in SCREWS else ob.matrix_world@a-off
                    n=q@d.corner_normals[corner].vector
                    if n.length<.5:n=fn
                    ao,edge,thin,visible=[float(k) for k in field[offset+i]]
                    albedo=1-(1-ao)*(.28 if finish in ('coat','louvre','polymer') else .46)
                    variation=min(.29,max(-.29,(edge-.535)*1.6+(thin-.18)*.14))
                    if finish in ('copper','brass'):variation+=.029*sin(121*point.x+92*point.z)
                    attrs=[gl(point),gl(n.normalized()),[(5.5+117*albedo)/128,(band+.5+variation)/32]]
                    if kind!='base':
                        u,v=((1,2),(0,2),(0,1))[dominant]
                        uv_a=point[u]/.113
                        uv_b=point[v]/.113
                        if kind=='fins':uv_a=point[u]/(.0018*32)
                        if kind=='circuit':
                            uv_a=.5+(point[u]-ob.location[u])/max(.001,dim[u])
                            uv_b=.5+(point[v]-ob.location[v])/max(.001,dim[v])
                        tu=AXIS["xyz"[u]]
                        tv=AXIS["xyz"[v]]
                        tu=(tu-n*tu.dot(n)).normalized()
                        if tu.length<.5:tu=n.orthogonal().normalized()
                        hand=1 if n.cross(tu).dot(tv)>=0 else -1
                        attrs+=[[uv_a,uv_b],gl(tu)+[hand]]
                    # Back-lit fins behind the outlet need a deeper recess than the paint.
                    if finish in ('coat','louvre'):shadow=1
                    elif g in SCREWS:shadow=1
                    else:shadow=max(.025,min(1,1.38*visible**1.7))
                    attrs.append([shadow])
                    cache[key]=attrs
                data=cache[key]
                shade.append(data[-1])
                pos.append(data[0]);nor.append(data[1]);uv.append(data[2])
                if kind!='base':uv1.append(data[3]);tan.append(data[4])
    attrs={'POSITION':pos,'NORMAL':nor,'TEXCOORD_0':uv,'_CLOSED':shade}
    if uv1:attrs.update(TEXCOORD_1=uv1,TANGENT=tan)
    return attrs


def encode(parts,baked):
    names=['albedo','orm','powder','fins','circuit']
    data={'asset':{'version':'2.0','generator':'Hochwald · bpy 5.3.1',
                   'copyright':'© 2026 Juno Henseler (Karaya). All rights reserved for protected contributions. See RIGHTS.txt.'},'scene':0,
          'scenes':[{'nodes':[]}],'buffers':[], 'nodes':[], 'meshes':[], 'accessors':[],
          'bufferViews':[],'materials':[],'textures':[{'source':i} for i in range(len(names))],
          'images':[{'uri':k+'.png','name':k} for k in names]}
    for kind in VARIANTS:
        m={'name':kind,'pbrMetallicRoughness':{'baseColorTexture':{'index':0},
                'metallicRoughnessTexture':{'index':1}},'occlusionTexture':{'index':1}}
        if kind!='base':m['normalTexture']={'index':names.index(kind),'texCoord':1,'scale':.66 if kind=='powder' else 1.}
        data['materials'].append(m)
    buf=bytearray()
    def write(ar,sem):
        arr=np.array(ar,dtype='<f4')
        assert np.isfinite(arr).all(),sem
        view={'buffer':0,'byteOffset':len(buf),'byteLength':arr.nbytes,'target':34962}
        data['bufferViews'].append(view)
        acc={'bufferView':len(data['bufferViews'])-1,'componentType':5126,'count':len(arr),'type':'SCALAR' if arr.shape[1]==1 else f'VEC{arr.shape[1]}'}
        if sem=='POSITION':acc.update(min=arr.min(0).tolist(),max=arr.max(0).tolist())
        data['accessors'].append(acc)
        buf.extend(arr.tobytes())
        return len(data['accessors'])-1
    mesh_id={}
    for g,batches in parts.items():
        by_kind=defaultdict(list)
        for batch in batches:by_kind[surface(g,batch[0])].append(batch)
        mesh_id[g]=len(data['meshes'])
        mesh={'name':g,'primitives':[]}
        for kind,batch in by_kind.items():
            arrays=primitive(g,batch,baked[g],kind)
            mesh['primitives'].append({'attributes':{k:write(v,k) for k,v in arrays.items()},
                                       'material':VARIANTS.index(kind)})
        data['meshes'].append(mesh)
    for g,obs in PARTS.items():
        node={'name':g,'mesh':mesh_id['fix01' if g in SCREWS else g]}
        if g in SCREWS:
            q=obs[0].rotation_quaternion
            node['rotation']=[q.x,q.z,-q.y,q.w]
            node['translation']=gl(obs[0].location)
        elif g in PIVOTS:
            # Quantization may recenter a mesh. Keep its axis on a separate parent.
            child=len(data['nodes'])
            node['name']=g+'Rotor'
            data['nodes'].append(node)
            node={'name':g,'translation':gl(vec(PIVOTS[g])),'children':[child]}
        data['scenes'][0]['nodes'].append(len(data['nodes']))
        data['nodes'].append(node)
    data['buffers'].append({'uri':'mesh.bin','byteLength':len(buf)})
    (OUT/'mesh.bin').write_bytes(buf)
    (OUT/'source.gltf').write_text(json.dumps(data,ensure_ascii=False))


if __name__=='__main__':
    assert LEVEL in ('desktop','mobile')
    OUT.mkdir(exist_ok=True,parents=True)
    assembly.build()
    assembly.report()
    PIVOTS['fan']=ANCHORS['fan']
    textures()
    parts,baked=bake()
    encode(parts,baked)
    print('Wrote',OUT)
