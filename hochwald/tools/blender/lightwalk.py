"""Independent light contributions for the Atelier 10 s proof.

Each exposure lights actual geometry. Animate the lamp intensities in linear space
before the same AgX display transform. The camera, normals, shadows and focal plane
stay fixed within each cut.
"""
from directions import *
import sys

CONFIG={
 # lamp X, Y, Z in mm. Individual vertical softboxes are cross-dimmed.
 'c-hero':dict(size=(1536,864),target=(0,0,500),dims=(438,1820),watts=112,
               y=-1690,z=960,xs=[-1560,-630,190,816,1420,2080,2840]),
 'c-ring':dict(size=(1536,864),target=(-204,-225,505),dims=(226,1320),watts=86,
               y=-1220,z=772,xs=[-777,-225,72,329,640,953,1420]),
 'c-macro':dict(size=(1113,954),target=(353,-65,510),dims=(212,1260),watts=42,
               y=-788,z=754,xs=[-1090,-731,-412,-111,208,545,913])
}


def series(shot,samples,folder):
    assembly.build()
    cam=setup(shot)
    # All pre-existing cards are in the base pass. Disable the studio sky.
    for obj in bpy.context.scene.objects:
        if obj.type=='LIGHT':obj.hide_render=True
    # Daylight still sees the window flags in its separate base pass.
    for flag in PARTS.get('flags',[]):flag.hide_render=True
    world(0)
    cfg=CONFIG[shot]
    dest=OUT/(folder or ('strip' if shot=='c-hero' else 'light'))
    dest.mkdir(parents=True,exist_ok=True)
    s=render_settings(*cfg['size'],samples,shot=='c-macro')
    s.render.image_settings.file_format='OPEN_EXR'
    s.render.image_settings.color_mode='RGBA'
    s.render.image_settings.color_depth='16'
    s.render.image_settings.exr_codec='ZIP'
    s.render.use_persistent_data=True
    lamp=area('Wanderlicht',(0,cfg['y'],cfg['z']),cfg['target'],cfg['watts'],cfg['dims'],'#fff1dd',115)
    for i,x in enumerate(cfg['xs']):
        file=dest/(shot+'-'+str(i)+'.exr')
        if file.exists():continue
        lamp.location.x=x*S
        aim(lamp,cfg['target'])
        # Maintain the solid angle contribution at the optical center.
        length=(lamp.location-vec(cfg['target'])).length
        lamp.data.energy=cfg['watts']*(length/((cfg['target'][1]-cfg['y'])*S))**1.25
        s.render.filepath=str(file)
        bpy.ops.render.render(write_still=True)
    s.render.use_persistent_data=False


if __name__=='__main__':
    args=argparse.ArgumentParser()
    args.add_argument('shots',nargs='*')
    args.add_argument('--samples',type=int,default=10)
    args.add_argument('--folder')
    options=args.parse_args()
    for shot in options.shots or CONFIG:
        series(shot,options.samples,options.folder)
