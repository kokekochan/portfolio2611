"""Orthographic chapter keyframes. Same camera, origins and removal axes in the browser."""
import json
import argparse
import bpy
from bpy_extras.object_utils import world_to_camera_view
from craft import *
from studio import area, camera, world, render_settings
import assembly

W,H=1536,1080
SOURCE=ROOT/'heatpump/profiles/vwl75'
OUT=WORK/'v4/product'


def lights():
    world(.17,1.27)
    area('Seide',(1960,570,1520),(160,0,510),130,(480,1980),'#eafff9')
    area('Kalt',(-1630,430,2080),(-100,0,430),140,(1490,1810),'#e4faff')
    area('Kontur',(600,670,2100),(0,0,400),143,(1900,1090),'#bfdacf')
    area('Front',(-1050,-2850,2100),(-240,-570,350),117,(1190,2180),'#d0eafb')
    area('Weiß',(1160,-2300,760),(240,-100,415),45,(1500,1290),'#fff3e4')


def place(shot):
    assembly.build()
    removed=assembly.COVERS[:shot['panels']]
    focus=shot.get('focus')
    if focus=='pump':assembly.isolate(assembly.PUMP)
    if focus=='inside':assembly.isolate([*assembly.PUMP,*assembly.POWER,*assembly.AIR,'frame'])
    offsets={}
    for key,group in PARTS.items():
        screw=SCREWS.get(key)
        owner=screw['belongs'] if screw else key
        shift=Vector()
        if owner in removed or (owner not in assembly.COVERS and shot.get('open')):
            shift=assembly.group_offset(owner)
        if screw and owner in removed:
            axis=screw['axis']
            shift+=AXIS[axis[-1]]*(65 if len(axis)==1 else -65)
        offsets[key]=shift
        for o in group:o.location+=shift*S
    lights()
    a=math.radians(shot['yaw'])
    b=math.radians(shot['pitch'])
    direction=Vector((cos(b)*sin(a),-cos(b)*cos(a),sin(b)))
    right=Vector((cos(a),sin(a),0))
    up=direction.cross(right)
    bpy.context.view_layer.update()
    deps=bpy.context.evaluated_depsgraph_get()
    boxes=[ob.matrix_world@Vector(p)/S for group in PARTS.values() for src in group if not src.hide_render
        for ob in [src.evaluated_get(deps)] for p in ob.bound_box]
    def extent(axis):
        values=[p.dot(axis) for p in boxes]
        return (max(values)+min(values))*.5,max(values)-min(values)
    u,w=extent(right)
    v,h=extent(up)
    center=right*u+up*v+direction*extent(direction)[0]
    span=max(w,h*W/H)*1.13
    cam=camera(center+direction*6000,center,span=span)
    shot.update(focusMm=[round(c,4) for c in center],span=round(span,4))
    return cam,offsets


def shoot(shot,samples,scale,measure):
    cam,offset=place(shot)
    path=OUT/(shot['id']+'.png')
    s=render_settings(round(W*scale),round(H*scale),samples,True,path)
    bpy.context.view_layer.update()
    pts={}
    for key,p in ANCHORS.items():
        g=key if key in PARTS else 'compressor' if key in ('filterBack','pressureLow','filterFront','drier','vent','flow','relief','hose','waterPressure','pressureHigh','serviceHigh','serviceLow','switchHigh') else 'frame'
        u,v,_=world_to_camera_view(s,cam,vec(Vector(p)+offset[g]))
        pts[key]=[round(u,5),round(1-v,5)]
    shot['pinUV']={key:pts[key] for key in shot['pins']}
    assert all(0<u<1 and 0<v<1 for u,v in shot['pinUV'].values())
    print(shot['id'],shot['span'],shot['pinUV'],flush=True)
    (OUT/(shot['id']+'.json')).write_text(json.dumps(pts))
    if not measure and not path.exists():bpy.ops.render.render(write_still=True)


if __name__=='__main__':
    args=argparse.ArgumentParser()
    args.add_argument('--samples',type=int,default=16)
    args.add_argument('--scale',type=float,default=1)
    args.add_argument('--measure',action='store_true')
    opt=args.parse_args()
    states=json.loads((SOURCE/'poses.json').read_text())
    OUT.mkdir(exist_ok=True,parents=True)
    for shot in states:shoot(shot,opt.samples,opt.scale,opt.measure)
    (SOURCE/'cameras.json').write_text(json.dumps(states,ensure_ascii=False,indent=2)+'\n')
