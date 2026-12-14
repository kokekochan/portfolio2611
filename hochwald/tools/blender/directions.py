"""Original, non-interactive art-direction plates. All cameras see the measured assembly."""
import argparse
import json
import bpy
from bpy_extras.object_utils import world_to_camera_view
from craft import *
from studio import area, camera, world, render_settings, aim
import assembly

OUT=WORK/'boards'
THEMES=json.loads((ROOT/'tools/directions/themes.json').read_text())
DATA=json.loads((ROOT/'assets/data/r290.json').read_text())
ROW=next(row for row in DATA['cycles'] if row['air']==7 and row['flow']==35)
A,B,C,D=ROW['states']
SUBJECT=(0,0,475)
HERO_A=((-1290,-3080,1110),(0,0,492),48,-.17)
HERO_C=((-2080,-3580,1430),(0,0,427),54,-.174)


def hero(config):
    eye,look,lens,shift=config
    c=camera(eye,look,lens,shift=shift)
    c.data.shift_y=-.027 if config==HERO_A else -.008
    return c


def mineral(name,light,dark,matte=.62,grain=.28,scale=3):
    """Plaster and poured aggregate. Long-wave pigment and fine surface grain."""
    mat=shader(name,light,.015,matte)
    nodes=mat.node_tree.nodes
    link=mat.node_tree.links.new
    bs=nodes['Principled BSDF']
    coord=nodes.new('ShaderNodeTexCoord')
    prior=None
    for freq,strength in [(scale,.07),(720,grain)]:
        tex=nodes.new('ShaderNodeTexNoise')
        tex.inputs['Scale'].default_value=freq
        tex.inputs['Detail'].default_value=5
        tex.inputs['Roughness'].default_value=.67
        link(coord.outputs['Object'],tex.inputs['Vector'])
        bump=nodes.new('ShaderNodeBump')
        bump.inputs['Strength'].default_value=strength
        bump.inputs['Distance'].default_value=.00018
        link(tex.outputs['Fac'],bump.inputs['Height'])
        if prior:link(prior,bump.inputs['Normal'])
        else:
            ramp=nodes.new('ShaderNodeValToRGB')
            lo,hi=ramp.color_ramp.elements
            lo.color=rgb(dark)
            hi.color=rgb(light)
            lo.position=.22
            hi.position=.8
            link(tex.outputs['Fac'],ramp.inputs[0])
            link(ramp.outputs[0],bs.inputs['Base Color'])
        prior=bump.outputs[0]
    link(prior,bs.inputs['Normal'])
    return mat


def night():
    world(.045,2.4)
    area('Silber',(-1320,250,1760),(0,0,390),96,(1350,1600),'#e0fbff')
    area('Schneide',(1140,300,1120),(210,0,625),71,(295,1680),'#c3fff4')
    area('Oberlicht',(-220,-1160,2580),(0,0,480),65,(1190,520),'#e3f6ff')
    area('Spiegel',(440,-2240,1180),(0,0,560),28,(1600,1520),'#e1fff7')


def night_set():
    mineral('Zement','#132a22','#0b1c16',.64,.58,5.1)
    # A seamless sweep across the rear of the set. Room for a grazing light behind the case.
    cove=[(-8400,0)]+[(810+1170*sin(i*pi/40),1170-1170*cos(i*pi/40)) for i in range(21)]
    cove.extend([(1980,5200),(2320,5200),(2320,-130),(-8400,-130)])
    # Local X of an extrusion along X corresponds to negative Z.
    extrude('stage','Hohlkehle','Zement',(0,0,0),[(-z,y) for y,z in cove],16000,'x')
    area('Streiflicht',(42,606,825),(550,1980,750),26,(850,1110),'#a6f1cc',122)
    area('Horizont',(366,667,210),(600,1170,0),7,(1600,105),'#83c8ba',140)


def day():
    world(.117,2.1)
    area('Atlas',(-1490,-890,1760),(0,0,511),14,(1430,2000),'#ffedd4')
    area('Rechts',(1430,550,1350),(200,0,450),27,(410,1940),'#fff4e6')
    area('Wandreflex',(280,-1860,2210),(0,0,450),16,(2310,1610),'#f8f8ff')


def day_set():
    mineral('Kalk','#e4dfd4','#cec8b9',.82,.48,5.)
    mineral('Boden','#c4bcb0','#9c9489',.53,.61,4)
    box('stage','Fläche','Boden',(0,0,-88),(27000,24000,176),0)
    box('stage','Wand','Kalk',(0,1210,2940),(22000,180,5890),1.4)
    PARTS['stage'][0].location.z-=.105
    PARTS['stage'][1].location.z-=.105
    mineral('Sockel','#d5cfbf','#b8ae98',.72,.5,4.2)
    box('stage','Sockel','Sockel',(0,205,-55),(1660,1320,110),3)
    for x in (300,1860,3420):
        box('stage','Fuge','Boden',(x,1118,2380),(2,3,4760),.8)
    # Real flags between a large light card and the wall. Keep the camera unobstructed.
    for a,b in [(-4200,760),(2110,2260),(2960,7500)]:
        flag=box('flags','Fensterleibung','gasket',((a+b)/2,-1270,2240),(b-a,33,6330),0)
        flag.visible_camera=False
        flag.visible_glossy=False
        flag.rotation_quaternion=Quaternion((0,1,0),-.35)
    area('Sonne',(3250,-2950,3790),(0,585,358),337,(185,210),'#ffead2',95)


def studio_pack():
    world(.37,2.4)
    area('Gassenlicht',(-1760,-600,1730),(0,0,530),126,(1520,1910),'#edfcff')
    area('Rechts',(1820,970,1800),(140,0,510),187,(535,2140),'#fff0d9')
    area('Norden',(350,-3320,1640),(0,0,350),101,(1900,2100),'#e9f2ff')
    area('Kante',(80,440,2800),(0,0,300),185,(2340,800),'#f4fcff')


def photo_pack():
    world(.33,.9)
    area('Softbox',(-910,-900,1710),(305,0,472),49,(680,1360),'#ffefd8')
    area('Schirm',(815,491,822),(302,-80,370),30,(290,1420),'#ffe9d0')
    area('Spiegel',(1090,-590,1100),(300,0,412),21,(810,1460),'#fff7ef')
    area('Vorne',(35,-1380,795),(244,0,513),21,(140,1120),'#e0edff')


def setup(shot):
    if shot=='a-hero':
        night()
        night_set()
        return hero(HERO_A)
    if shot=='a-heat':
        from thermal import apply
        # Remove the fins as well as the fan to expose the six tube registers.
        assembly.isolate(['evap','frame',*assembly.PUMP,*assembly.POWER])
        for o in PARTS['evap']:
            if o['finish']=='fins':o.hide_render=True
        apply(ROW,THEMES['A']['ramp'])
        world(0)
        return hero(HERO_A)
    if shot in ('a-spread','c-spread'):
        if shot.startswith('a'):
            world(.195,1.27)
            area('Seide',(1960,570,1520),(160,0,510),130,(480,1980),'#eafff9')
            area('Kalt',(-1630,430,2080),(-100,0,430),140,(1490,1810),'#e4faff')
            area('Kontur',(600,670,2100),(0,0,400),143,(1900,1090),'#bfdacf')
            area('Front',(-1050,-2850,2100),(-240,-570,350),117,(1190,2180),'#d0eafb')
        else:studio_pack()
        assembly.spread()
        return camera((3650,-4390,2370),(0,-255,655),span=3380)
    if shot=='a-pack':
        assembly.isolate(assembly.PUMP)
        night()
        area('Spiegel',(-180,-760,705),(280,0,300),17,(102,1250),'#efefff')
        area('Kupfer',(760,320,880),(305,0,410),24,(180,960),'#ffd5ae')
        return camera((794,-1590,799),(317,-18,446),68)
    if shot=='a-pack-heat':
        from thermal import apply
        assembly.isolate(assembly.PUMP)
        apply(ROW,THEMES['A']['ramp'])
        world(0)
        return camera((794,-1590,799),(317,-18,446),68)
    if shot=='c-hero':
        day()
        day_set()
        return hero(HERO_C)
    if shot=='c-pack':
        assembly.isolate(assembly.PUMP)
        photo_pack()
        return camera((1150,-1470,870),(318,-14,451),68)
    if shot=='c-macro':
        assembly.isolate(assembly.PUMP)
        photo_pack()
        c=camera((1040,-895,819),(281,-67,481),91)
        c.data.dof.use_dof=True
        c.data.dof.focus_distance=(c.location-vec((290,-160,495))).length
        c.data.dof.aperture_fstop=8
        return c
    if shot=='c-ring':
        day()
        c=camera((-840,-1110,833),(-193,-212,478),61)
        c.data.dof.use_dof=True
        c.data.dof.focus_distance=(c.location-vec((-252,-217,556))).length
        c.data.dof.aperture_fstop=5.6
        return c
    raise KeyError(shot)


def coords(cam,w,h):
    scene=bpy.context.scene
    bpy.context.view_layer.update()
    def project(p):
        a,b,d=world_to_camera_view(scene,cam,vec(p))
        return [round(a*w,2),round((1-b)*h,2),round(d*1000,1)]
    points={g:project(p) for g,p in ANCHORS.items()}
    for key,p in dict(outlet=(287,-158,487),cross=(317,-158,565),gas=(261,-158,590),
                  liquid=(212,-189,110),inlet=(219,-46,497),coil=(-203,155,503),
                  fanR=(59,-225,505),fanL=(-467,-225,505),fanT=(-204,-225,768),
                  center=(0,0,485),hot=(317,-158,530),peak=(239,-158,590),
                  frontMin=(-550,-225,0),frontMax=(550,-225,965)).items():
        points[key]=project(p)
    for g,p in ANCHORS.items():
        points['apart-'+g]=project(Vector(p)+assembly.group_offset(g))
    points['paths']={n:[project(p) for p in path] for n,path in ROUTES.items()}
    return points


def shoot(name,width=1920,height=1080,scale=1,samples=12,folder='plates'):
    if name in ('a-spread','c-spread'):width,height=1920,1190
    if name in ('c-pack','a-pack','a-pack-heat'):width,height=1160,1200
    if name=='c-macro':width,height=1260,1080
    assembly.build()
    cam=setup(name)
    dest=OUT/folder
    dest.mkdir(parents=True,exist_ok=True)
    full=name in ('a-hero','c-hero','c-ring')
    s=render_settings(round(scale*width),round(scale*height),samples,not full,dest/(name+'.png'))
    if name.endswith('-heat'):
        s.view_settings.view_transform='Standard'
        s.view_settings.look='None'
        s.cycles.max_bounces=1
    bounds=coords(cam,width,height)
    (dest/(name+'.json')).write_text(json.dumps(dict(width=width,height=height,anchors=bounds)))
    print('shoot',name,'coords',bounds['grille'],bounds['hot'],bounds['compressor'],flush=True)
    bpy.ops.render.render(write_still=True)
    if name in ('c-hero','c-ring','c-macro'):
        s.render.image_settings.file_format='OPEN_EXR'
        s.render.image_settings.color_mode='RGBA'
        s.render.image_settings.color_depth='16'
        s.render.image_settings.exr_codec='ZIP'
        bpy.data.images['Render Result'].save_render(str(dest/(name+'.exr')),scene=s)


if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('shots',nargs='+')
    parser.add_argument('--scale',type=float,default=1)
    parser.add_argument('--samples',type=int,default=16)
    parser.add_argument('--folder',default='plates')
    args=parser.parse_args()
    for shot in args.shots:
        shoot(shot,scale=args.scale,samples=args.samples,folder=args.folder)
