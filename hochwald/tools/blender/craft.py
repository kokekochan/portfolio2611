"""Small parametric sheet-metal and plumbing primitives. Public arguments are mm."""
import math
import os
from collections import defaultdict
from pathlib import Path
from math import cos, sin, tau, pi, sqrt
import bpy
import bmesh
from mathutils import Vector, Quaternion

ROOT = Path(__file__).resolve().parents[2]
WORK = ROOT / '_work'
S = .001
LEVEL = os.environ.get('HW_DETAIL', 'studio')
if LEVEL not in ('studio', 'desktop', 'mobile'):
    raise ValueError(LEVEL)
STUDIO, MOBILE = LEVEL == 'studio', LEVEL == 'mobile'
PARTS = defaultdict(list)
MATS = {}
ANCHORS = {}
SCREWS = {}
ROUTES = {}
AXIS = {'x':Vector((1,0,0)), 'y':Vector((0,1,0)), 'z':Vector((0,0,1))}
IDENTITY = Quaternion((1,0,0,0))


def detail(studio, desktop, mobile):
    return studio if STUDIO else mobile if MOBILE else desktop


def vec(xyz):
    return Vector(xyz) * S


def orient(axis):
    if isinstance(axis, Quaternion):
        return axis
    if isinstance(axis, str):
        axis = AXIS[axis[-1]] * (-1 if axis.startswith('-') else 1)
    return AXIS['z'].rotation_difference(Vector(axis).normalized())


def rgb(value):
    """sRGB display swatch to scene-linear."""
    def linear(c):
        return c / 12.92 if c <= .04045 else ((c+.055)/1.055)**2.4
    s = value.lstrip('#')
    return tuple(linear(int(s[i:i+2],16)/255) for i in (0,2,4)) + (1.0,)


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene
    s.unit_settings.system = 'METRIC'
    s.unit_settings.length_unit = 'MILLIMETERS'
    s.render.engine = 'CYCLES'
    s.cycles.device = 'CPU'
    s.render.threads_mode = 'FIXED'
    s.render.threads = int(os.getenv('HW_THREADS', '4'))
    for table in (PARTS, MATS, ANCHORS, SCREWS, ROUTES):
        table.clear()


def shader(name, color, metal, rough, texture=None, scale=3500, variation=.035):
    mat = bpy.data.materials.new(name)
    MATS[name] = mat
    mat.use_nodes = True
    mat.diffuse_color, mat.metallic, mat.roughness = rgb(color), metal, rough
    nodes, link = mat.node_tree.nodes, mat.node_tree.links.new
    bs = nodes.get('Principled BSDF')
    bs.inputs['Base Color'].default_value = mat.diffuse_color
    bs.inputs['Metallic'].default_value = metal
    bs.inputs['Roughness'].default_value = rough
    if name in ('coat','louvre','lacquer'):
        bs.inputs['Coat Weight'].default_value = .21
        bs.inputs['Coat Roughness'].default_value = .33
    if name in ('chrome','titanium','copper','tin'):
        bs.inputs['Anisotropic'].default_value = .22
    if STUDIO and texture:
        tex = nodes.new('ShaderNodeTexCoord')
        noise = nodes.new('ShaderNodeTexNoise')
        noise.inputs['Scale'].default_value = scale
        noise.inputs['Detail'].default_value = 2.
        link(tex.outputs['Object'],noise.inputs['Vector'])
        bump = nodes.new('ShaderNodeBump')
        bump.inputs['Strength'].default_value = texture
        bump.inputs['Distance'].default_value = .00008
        link(noise.outputs['Fac'],bump.inputs['Height'])
        link(bump.outputs[0],bs.inputs['Normal'])
        remap = nodes.new('ShaderNodeMapRange')
        remap.inputs['To Min'].default_value = max(0,rough-variation)
        remap.inputs['To Max'].default_value = min(1,rough+variation)
        link(noise.outputs['Fac'],remap.inputs[0])
        link(remap.outputs[0],bs.inputs['Roughness'])
        if name in ('copper','brass','braze'):
            patina = nodes.new('ShaderNodeTexNoise')
            link(tex.outputs['Object'],patina.inputs['Vector'])
            patina.inputs['Scale'].default_value = 66
            mix = nodes.new('ShaderNodeValToRGB')
            r = mix.color_ramp
            r.elements[0].position, r.elements[0].color = .22,rgb('#79503d' if name=='copper' else '#825637')
            r.elements[1].position, r.elements[1].color = .7,rgb(color)
            link(patina.outputs['Fac'],mix.inputs[0])
            link(mix.outputs[0],bs.inputs['Base Color'])
    return mat


def finishes():
    # RAL 7021 is specified. Display colors and BRDF are an appearance reconstruction.
    shader('coat','#343b40',.32,.37,.31,2800,.095)
    shader('louvre','#3e454a',.19,.435,.39,3200,.12)
    shader('polymer','#181d22',.04,.355,.11)
    shader('turbine','#272c31',.13,.33,.15)
    shader('frame','#42494d',.54,.33,.16)
    shader('gasket','#0f1215',0,.66,.23)
    shader('foam','#252727',.02,.86,.83,1700)
    shader('lacquer','#191f25',.46,.24,.14)
    shader('tin','#abb3b7',.82,.375,.12)
    shader('chrome','#b2b6b8',.95,.23,.055,4600)
    shader('titanium','#6d777e',.86,.34,.15)
    shader('copper','#db8652',.87,.265,.14,3000,.18)
    shader('braze','#a85b3c',.76,.37,.21)
    shader('brass','#cca353',.84,.305,.14,2200)
    shader('board','#12614c',.19,.36,.06)
    shader('silk','#d7daca',.1,.48)
    shader('trace','#418471',.38,.33)
    shader('amber','#d67a2e',.1,.365)
    shader('signal','#953b29',.16,.33)
    shader('wire','#17394a',.1,.39)
    shader('fins','#737c83',.78,.41,.13)


def anchor(key, xyz):
    ANCHORS[key] = list(xyz)


def mesh(group, name, mat, pos, vertices, faces, bevel=0, rot=IDENTITY, smooth=True, recalc=False, fine=False):
    data = bpy.data.meshes.new(name)
    data.from_pydata([vec(p) for p in vertices], [], faces)
    data.update()
    if recalc:
        bm = bmesh.new()
        bm.from_mesh(data)
        bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
        bm.to_mesh(data)
        bm.free()
    obj = bpy.data.objects.new(name, data)
    bpy.context.scene.collection.objects.link(obj)
    PARTS[group].append(obj)
    obj['assembly'] = group
    obj['finish'] = mat
    obj.location = vec(pos)
    obj.rotation_mode='QUATERNION'
    obj.rotation_quaternion=rot
    if mat:
        data.materials.append(MATS[mat])
    if smooth:
        data.polygons.foreach_set('use_smooth', [True]*len(data.polygons))
        data.set_sharp_from_angle(angle=math.radians(47))
    # Tiny edge work is retained for close-ups. The browser variants budget it by size.
    if bevel > 0 and (STUDIO or (not fine and (not MOBILE or bevel>=1.2))):
        b = obj.modifiers.new('Kantenradius','BEVEL')
        b.width = bevel*S
        b.segments = detail(3 if bevel>=1 else 2,2,1)
        b.limit_method='ANGLE'
        b.angle_limit=.62
        b.use_clamp_overlap=True
        b.harden_normals=True
        if smooth:
            w = obj.modifiers.new('Flächennormalen','WEIGHTED_NORMAL')
            w.keep_sharp = True
            w.weight=60
    return obj


def extrude(g,n,m,p,poly,depth,axis='z',b=0,fine=False):
    # The polygon is in the local XY plane, extruded along local Z.
    k=len(poly)
    v=[(x,y,z) for z in (-depth/2,depth/2) for x,y in poly]
    f=[tuple(reversed(range(k))),tuple(range(k,k*2))]
    f += [(i,(i+1)%k,(i+1)%k+k,i+k) for i in range(k)]
    return mesh(g,n,m,p,v,f,b,orient(axis),recalc=True,fine=fine)


def box(g,n,m,p,d,b=1,rot=IDENTITY,fine=False):
    x,y,z=[a/2 for a in d]
    v=[(-x,-y,-z),(x,-y,-z),(x,y,-z),(-x,y,-z),
       (-x,-y,z),(x,-y,z),(x,y,z),(-x,y,z)]
    f=[(3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)]
    return mesh(g,n,m,p,v,f,b,rot,fine=fine)


def round_rect(w,h,r,k=None):
    k=k or detail(8,5,3)
    r=min(r,w/2-.001,h/2-.001)
    return [(x+r*cos(a),y+r*sin(a))
            for i,(x,y) in enumerate([(w/2-r,h/2-r),(-w/2+r,h/2-r),(-w/2+r,-h/2+r),(w/2-r,-h/2+r)])
            for j in range(k+1) for a in [(i+j/k)*pi/2]]


def rounded(g,n,m,p,d,r=8,axis='z',b=.8,fine=False):
    return extrude(g,n,m,p,round_rect(d[0],d[1],r),d[2],axis,b,fine)


def shell(g,n,m,p,sections,axis='z',b=0,closed=False,fine=False):
    """Loft rings in the local XY plane. For hollow shells include the interior wall."""
    k=len(sections[0][1])
    v=[(x,y,z) for z,poly in sections for x,y in poly]
    f=[]
    for j in range(len(sections)-int(not closed)):
        a,b2=j*k,((j+1)*k)%len(v)
        f.extend((a+i,a+(i+1)%k,b2+(i+1)%k,b2+i) for i in range(k))
    if not closed:
        f.extend([tuple(reversed(range(k))),tuple(range(len(v)-k,len(v)))])
    return mesh(g,n,m,p,v,f,b,orient(axis),recalc=True,fine=fine)


def ringpts(r,k):
    return [(r*cos(i*tau/k),r*sin(i*tau/k)) for i in range(k)]


def lathe(g,n,m,p,profile,axis='z',k=None,b=0,hollow=False,fine=False):
    k=k or detail(48,24,12)
    return shell(g,n,m,p,[(z,ringpts(r,k)) for z,r in profile],axis,b,hollow,fine)


def cyl(g,n,m,p,r,h,axis='z',b=.6,k=None,fine=True):
    k=k or (detail(64,48,28) if r>=45 else detail(32,20,12))
    return lathe(g,n,m,p,[(-h/2,r),(h/2,r)],axis,k,b,False,fine and (r<9 or MOBILE))


def ring(g,n,m,p,r,thick,depth,axis='y',b=.5,k=None,fine=True):
    k=k or (detail(160,112,72) if r>100 else detail(50,32,16))
    h=depth/2
    return lathe(g,n,m,p,[(-h,r),(h,r),(h,r-thick),(-h,r-thick)],axis,k,b,True,fine and (r<25 or MOBILE))


def segment(g,n,m,a,z,r,k=None):
    a,z=Vector(a),Vector(z)
    return cyl(g,n,m,(a+z)/2,r,(z-a).length,z-a,.35,k)


def curved_path(path,radius,steps):
    vs=[Vector(p) for p in path]
    out=[vs[0]]
    for a,c,b in zip(vs,vs[1:],vs[2:]):
        u,v=(a-c),(b-c)
        angle=u.angle(v)
        if abs(pi-angle)<.002 or angle<.002:
            out.append(c)
            continue
        d=min(radius/math.tan(angle/2),u.length*.48,v.length*.48)
        u.normalize()
        v.normalize()
        ctr=c+(u+v).normalized()*(d/cos(angle/2))
        vi=c+u*d-ctr
        vj=c+v*d-ctr
        rot=vi.cross(vj).normalized()
        out.extend(ctr+Quaternion(rot,(pi-angle)*i/steps)@vi for i in range(steps+1))
    out.append(vs[-1])
    return out


def tube(g,n,m,path,r,bend=22,k=None,steps=None,route=None):
    """Parallel transport avoids twisting at a vertical bend."""
    k=k or (detail(20,10,7) if r>4 else detail(10,6,5))
    steps=steps or detail(8,4,2)
    pts=curved_path(path,bend,steps) if bend else [Vector(p) for p in path]
    if route:
        ROUTES[route]=[[round(x,3) for x in a] for a in pts]
    v,f=[],[]
    origin=pts[0]
    prev=None
    for i,pt in enumerate(pts):
        tangent=(pts[min(len(pts)-1,i+1)]-pts[max(i-1,0)]).normalized()
        if prev is None:
            u=tangent.orthogonal().normalized()
        else:
            u=prev.rotation_difference(tangent)@u
        normal=tangent.cross(u)
        v.extend(pt-origin+r*(cos(j*tau/k)*u+sin(j*tau/k)*normal) for j in range(k))
        if i:
            a=(i-1)*k
            f.extend((a+j,a+(j+1)%k,a+k+(j+1)%k,a+k+j) for j in range(k))
        prev=tangent
    f.extend([tuple(reversed(range(k))),tuple(range(len(v)-k,len(v)))])
    return mesh(g,n,m,origin,v,f)


def fastener(g,p,axis,stage):
    """16 keyed cover screws. Outward local Z is also the spin axis."""
    i=len(SCREWS)+1
    key=f'fix{i:02}'
    SCREWS[key]={'belongs':g,'axis':axis,'stage':stage,'origin':list(p)}
    k=detail(48,24,12)
    # T20 recess, recessed six-lobed drive, washer, domed head, tapered thread.
    prof=[(-16,.32),(-11,1.9),(-.1,1.9),(0,5.5),(.74,5.5),(1,4.7),(2.65,4.25),(3.25,3.55)]
    sec=[(z,ringpts(r,k)) for z,r in prof]
    socket=[((1.78+.30*cos(6*a))*cos(a),(1.78+.30*cos(6*a))*sin(a)) for a in [tau*j/k for j in range(k)]]
    sec.extend([(3.25,socket),(1.35,socket)])
    shell(key,'T20 · '+g,'titanium',p,sec,axis,0)
    if STUDIO:
        q=orient(axis)
        trace=[Vector(p)+q@Vector((2.02*cos(i*tau/15),2.02*sin(i*tau/15),-.4-i*.115)) for i in range(96)]
        tube(key,'Blechgewinde','titanium',trace,.285,bend=0,k=5)


def hexnut(g,p,axis='z',r=14,h=12,m='brass'):
    return cyl(g,'Überwurfmutter',m,p,r,h,axis,b=.65,k=6)


def fitting(g,p,axis='z',r=10,m='copper'):
    q=orient(axis)
    for dz,rad,length,finish in [(-6,r+1.5,2,'braze'),(0,r+1,11,m),(5.5,r+1.4,1.3,'braze')]:
        if not STUDIO and dz!=0:continue
        cyl(g,'Lötmuffe',finish,Vector(p)+q@Vector((0,0,dz)),rad,length,q,b=.4)
