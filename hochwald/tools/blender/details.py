"""Fixed-lens study of each transfer surface for the editorial edition."""
import bpy
import argparse
from craft import *
from studio import area, camera, world, render_settings
from directions import photo_pack
import assembly

SHOTS={
    'evap':((-950,896,732),(-476,126,510),86,['evap']),
    'exchanger':((1150,-238,574),(473,48,402),66,['exchanger','water','pipes','sensors','compressor','jacket']),
    'expansion':((-349,-469,603),(158,-62,534),87,assembly.PUMP),
    'valve':((31,-436,851),(256,3,601),93,assembly.PUMP),
    'inverter':((140,-650,1417),(313,2,830),69,[*assembly.POWER,*assembly.PUMP]),
    'fan':((-540,-800,681),(-204,-97,505),47,['fan','motor','shroud','evap']),
    'lid':((53,-958,1190),(-453,-207,941),82,None)
}
def shoot(opt):
    out=WORK/'v4'/('macros' if opt.width>=1000 else 'inspect')
    out.mkdir(exist_ok=True,parents=True)
    for name in opt.names or SHOTS:
        path=out/(name+'.png')
        if path.exists():continue
        pos,focus,lens,selection=SHOTS[name]
        assembly.build()
        if selection:assembly.isolate(selection)
        photo_pack()
        area('Sekundär',(-580,340,1220),focus,21,(455,1620),'#e9faff')
        mineral=shader('backdrop','#cdbda7',.055,.61)
        # Seamless neutral card behind the selected detail.
        normal=(Vector(pos)-Vector(focus)).normalized()
        box('wall','Hintergrund','backdrop',Vector(focus)-normal*2400,(7000,7000,100),0,orient(normal))
        c=camera(pos,focus,lens)
        c.data.dof.use_dof=True
        c.data.dof.focus_distance=(c.location-vec(focus)).length
        c.data.dof.aperture_fstop=13
        render_settings(opt.width,round(opt.width*.84),opt.samples,False,path)
        bpy.ops.render.render(write_still=True)

if __name__=='__main__':
    args=argparse.ArgumentParser()
    args.add_argument('--width',type=int,default=1280)
    args.add_argument('--samples',type=int,default=18)
    args.add_argument('names',nargs='*')
    shoot(args.parse_args())
