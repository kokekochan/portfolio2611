"""Cycles shoot, in metre-scaled Blender space. Studio assets are never distributed."""
from craft import *
from mathutils import Matrix

def aim(o,p):
    o.rotation_euler = (vec(p)-o.location).to_track_quat('-Z','Y').to_euler()


def camera(eye,look,lens=62,span=None,shift=0):
    data=bpy.data.cameras.new('Kamera')
    o=bpy.data.objects.new('Kamera',data)
    bpy.context.scene.collection.objects.link(o)
    o.location=vec(eye)
    aim(o,look)
    data.lens=lens
    data.sensor_width=36
    data.clip_start=.005
    if span:
        data.type='ORTHO'
        data.ortho_scale=span*S
    data.shift_x=shift
    bpy.context.scene.camera=o
    return o


def area(name,xyz,target,power,dims,color='#ffffff',spread=170):
    data=bpy.data.lights.new(name,'AREA')
    o=bpy.data.objects.new(name,data)
    bpy.context.scene.collection.objects.link(o)
    o.location=vec(xyz)
    data.energy=power
    data.color=rgb(color)[:3]
    data.shape='RECTANGLE'
    data.size=dims[0]*S
    data.size_y=dims[1]*S
    data.spread=math.radians(spread)
    aim(o,target)
    return o


def world(strength=.22,rotation=0.,flat='#43474c'):
    scene=bpy.context.scene
    world=bpy.data.worlds.new('Studio')
    world.use_nodes=True
    scene.world=world
    tree=world.node_tree
    bg=tree.nodes['Background']
    bg.inputs['Strength'].default_value=strength
    if (ROOT/'_quellen/studio_small_09_1k.hdr').exists() and strength>0:
        hdri=tree.nodes.new('ShaderNodeTexEnvironment')
        hdri.image=bpy.data.images.load(str(ROOT/'_quellen/studio_small_09_1k.hdr'),check_existing=True)
        coord=tree.nodes.new('ShaderNodeTexCoord')
        mapping=tree.nodes.new('ShaderNodeMapping')
        mapping.inputs['Rotation'].default_value[2]=rotation
        tree.links.new(coord.outputs['Generated'],mapping.inputs['Vector'])
        tree.links.new(mapping.outputs[0],hdri.inputs[0])
        tree.links.new(hdri.outputs[0],bg.inputs['Color'])
    else:
        bg.inputs[0].default_value=rgb(flat)
    return world


def render_settings(w,h,samples=10,film=True,path=None):
    s=bpy.context.scene
    s.render.engine='CYCLES'
    s.render.resolution_x=w
    s.render.resolution_y=h
    s.render.resolution_percentage=100
    s.render.film_transparent=film
    s.render.image_settings.file_format='PNG'
    s.render.image_settings.color_mode='RGBA' if film else 'RGB'
    s.render.image_settings.color_depth='8'
    s.render.image_settings.compression=18
    s.cycles.samples=samples
    s.cycles.use_adaptive_sampling=samples>=8
    s.cycles.adaptive_threshold=.033 if samples<20 else .015
    s.cycles.use_denoising=True
    s.cycles.denoiser='OPENIMAGEDENOISE'
    s.cycles.max_bounces=5
    s.cycles.diffuse_bounces=2
    s.cycles.glossy_bounces=3
    s.cycles.sample_clamp_indirect=5
    s.cycles.seed=19
    s.view_settings.view_transform='AgX'
    s.view_settings.look='AgX - Medium High Contrast'
    if path:
        s.render.filepath=str(path)
    return s


def neutral():
    world(.27,1.4)
    area('Fenster',(-1800,-1200,2350),(0,0,320),130,(1450,1900),'#e6f4ff')
    area('Leiste',(1250,350,1850),(0,0,540),225,(800,1500),'#fff3df')
    area('Füllung',(620,-2780,850),(200,0,400),67,(1410,1590),'#ebf3ff')


def pattern():
    import casing
    reset()
    finishes()
    casing.build()
    neutral()
    camera((-1470,-2800,1150),(0,0,490),78)
    shader('sweep','#a7aaad',.05,.48)
    box('set','Boden','sweep',(0,0,-12),(18000,18000,24),0)
    render_settings(940,810,6,False,WORK/'render/casing.png')
    bpy.ops.render.render(write_still=True)

if __name__=='__main__':
    pattern()
