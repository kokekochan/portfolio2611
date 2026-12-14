"""Fixed camera plates for an assembled refrigerant circuit with the housing removed."""
from craft import *
from studio import camera,render_settings
from story import lights,SOURCE
import bpy
import assembly
import json
from PIL import Image

dest=WORK/'v4/paths'
dest.mkdir(exist_ok=True,parents=True)
for i,pose in enumerate(json.loads((SOURCE/'paths.json').read_text()),1):
    path=dest/f'path-{i}.png'
    if not path.exists():
        assembly.build()
        assembly.isolate(pose['groups'])
        lights()
        a,b=map(math.radians,[pose['yaw'],pose['pitch']])
        delta=Vector((cos(b)*sin(a),-cos(b)*cos(a),sin(b)))
        p=Vector(pose['focusMm'])
        camera(p+delta*6000,p,span=pose['span'])
        render_settings(1280,1080,12,True,path)
        bpy.ops.render.render(write_still=True)
    Image.open(path).save(ROOT/f'assets/units/path-{i}.webp',quality=90,method=5)
