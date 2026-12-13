"""Generate the three levels of the VWL reconstruction. Run this with bpy 5.3.1."""
import json
from craft import *
import casing
import air
import electrics
import hydraulics
import studio

FACTS=json.loads((ROOT/'docs/reference/geraet.json').read_text())
COVERS=[part['id'] for part in FACTS['covers']]
PUMP=['compressor','jacket','collector','separator','exchanger','reverse','expansion','pipes','sensors','pump','water']
POWER=['electronics','inverter','installer','hmu','loom']
AIR=['fan','shroud','motor','evap']
OFFSETS={
    'lid':(0,0,290),'right':(956,0,0),'left':(-505,0,0),
    'grille':(0,-1760,0),'front':(0,-1590,0),'shroud':(0,-463,0),
    'fan':(0,-333,0),'motor':(0,-180,0),'evap':(0,277,0),
    **{k:(565,-170,0) for k in PUMP},**{k:(483,-60,305) for k in POWER},
}


def build():
    reset()
    finishes()
    casing.build()
    air.build()
    hydraulics.build()
    electrics.build()
    bpy.context.view_layer.update()
    assert len(SCREWS)==16 and set(COVERS+PUMP+POWER+AIR+['frame']+list(SCREWS))==set(PARTS)


def group_offset(g,overrides=None):
    if overrides and g in overrides:return Vector(overrides[g])
    return Vector(OFFSETS.get(g,(0,0,0)))


def spread(amount=1,overrides=None):
    for g,objects in PARTS.items():
        spec=SCREWS.get(g)
        movement=group_offset(spec['belongs'] if spec else g,overrides)
        if spec:
            a=spec['axis']
            movement+=AXIS[a[-1]]*(-1 if a.startswith('-') else 1)*65
        for o in objects:o.location+=movement*S*amount


def isolate(groups):
    for name,obs in PARTS.items():
        for o in obs:o.hide_render=name not in groups


def measure():
    # Report case separately from rails, threads and protruding service covers.
    deps=bpy.context.evaluated_depsgraph_get()
    def bounds(groups):
        verts=[ob.matrix_world @ Vector(x) for g in groups for o in PARTS[g]
               for ob in [o.evaluated_get(deps)] for x in ob.bound_box]
        return [[round(f(p[i]/S for p in verts),4) for i in range(3)] for f in (min,max)]
    def named(n):
        return [o for objs in PARTS.values() for o in objs if o.name.split('.')[0]==n]
    def distance(objs,axis):
        pos=[o.location[axis]/S for o in objs]
        return max(pos)-min(pos)
    case=bounds(COVERS)
    full=bounds(PARTS.keys())
    rear=max((o.matrix_world@Vector(v))[1]/S for o in named('Abdeckung') for v in o.bound_box)
    rails=named('Montageschiene')
    centers=[o.location.x/S for o in rails]
    ports=named('G 1 1/4')
    drain=named('Öffnung')[0].location/S
    # Slot centerlines use the pair of endpoints of each open semicircular end.
    endpoints=[v.co.y/S for v in rails[0].data.vertices if abs(abs(v.co.x/S)-8)<.001 and abs(v.co.y/S)<250]
    pitch=max(endpoints)-min(endpoints)
    env,mt,pt=[FACTS[k] for k in ['envelope','mounts','ports']]
    refs=[
      ('width',env['widthMm'],case[1][0]-case[0][0]),
      ('height',env['heightMm'],case[1][2]-full[0][2]),
      ('depth',env['depthMm'],case[1][1]-case[0][1]),
      ('rear_extension',env['rearProjectionMm'],rear-case[1][1]),
      ('rail_pitch',mt['spanMm'],distance(rails,0)),
      ('edge_to_rail',mt['outerOffsetMm'],min(centers)-case[0][0]),
      ('large_mount_pitch',mt['largePitchMm'],pitch),
      ('small_mount_pitch',mt['smallPitchMm'],distance(named('Lochachse'),1)),
      ('drain_offset_x',mt['drainFromLeftMm'],drain.x-min(centers)),
      ('drain_offset_y',mt['drainFromRearMm'],pitch/2-drain.y),
      ('pipe_height',pt['zMm'],ports[0].location.z/S-full[0][2]),
      ('return_height',pt['zMm'],ports[1].location.z/S-full[0][2]),
      ('pipe_offset',pt['offsetMm'],ports[0].location.x/S-max(centers)),
      ('pipe_pitch',pt['spacingMm'],distance(ports,0))]
    result={}
    for name,expected,value in refs:
        rel=abs(value/expected-1)
        assert abs(value-expected)<=2 and rel<=.01,(name,expected,value)
        result[name]=dict(expected=expected,mm=round(value,3),deviationPct=round(100*rel,5))
    for part in FACTS['covers']:
        for i,count in enumerate(part['screws']):
            assert len([s for s in SCREWS.values() if s['belongs']==part['id'] and s['stage']==i])==count
    stats={}
    for g,obs in PARTS.items():
        stats[g]=sum(len(o.evaluated_get(deps).data.loop_triangles) for o in obs if o.type=='MESH')
    return {'level':LEVEL,'axes':'x right, y rear, z up, mm','housing':case,
            'overall':full,'measurements':result,'triangles':sum(stats.values()),'groups':stats}


def metadata():
    return dict(units='mm',axes=['right','rear','up'],anchors=ANCHORS,fasteners=SCREWS,
                covers=FACTS['covers'],exploded=OFFSETS,routes=ROUTES)


def report():
    data=measure()
    path=WORK/'render'
    path.mkdir(parents=True,exist_ok=True)
    (path/(LEVEL+'-dimensions.json')).write_text(json.dumps(data,indent=2)+'\n')
    print(LEVEL, 'triangles', data['triangles'], 'observed bounds', data['overall'],flush=True)
    print(data['groups'],flush=True)
    if STUDIO:
        (ROOT/'docs/reference/dimensions.json').write_text(json.dumps(data,indent=2)+'\n')
        meta=metadata()
        (path/'assembly.json').write_text(json.dumps(meta,indent=2,ensure_ascii=False)+'\n')
        release=ROOT/'assets/models'
        release.mkdir(parents=True,exist_ok=True)
        (release/'assembly.json').write_text(json.dumps(meta,ensure_ascii=False,separators=(',',':'))+'\n')


def proofs():
    studio.neutral()
    for name,eye,span,w,h,look in [
        ('front',(0,-3500,482.5),1280,1280,1080,(0,0,482.5)),
        ('right',(3500,0,482.5),1080,720,1080,(0,0,482.5)),
        ('rear',(0,3500,482.5),1280,1280,1080,(0,0,482.5)),
        ('top',(0,0,3500),1280,1280,720,(0,0,482.5)),
        ('bottom',(0,0,-3500),1280,1280,720,(0,0,482.5))]:
        cam=studio.camera(eye,look,span=span)
        if name=='bottom':cam.rotation_euler=(pi,0,0)
        if name=='top':cam.rotation_euler=(0,0,0)
        studio.render_settings(w,h,8,True,WORK/f'render/ortho-{name}.png')
        bpy.ops.render.render(write_still=True)


def calibration():
    studio.neutral()
    studio.camera((-1470,-2800,1150),(0,0,490),78)
    studio.render_settings(940,810,16,True,WORK/'render/calibrate.png')
    bpy.ops.render.render(write_still=True)


def preview():
    studio.neutral()
    spread()
    studio.camera((3650,-4390,2370),(0,-255,655),span=3380)
    studio.render_settings(1380,900,8,True,WORK/'render/exploded.png')
    bpy.ops.render.render(write_still=True)


if __name__=='__main__':
    import sys
    build()
    report()
    if 'save' in sys.argv:
        bpy.ops.wm.save_as_mainfile(filepath=str(WORK/'hochwald.blend'),compress=True)
    if 'proofs' in sys.argv:proofs()
    if 'preview' in sys.argv:preview()
    if 'calibrate' in sys.argv:calibration()
