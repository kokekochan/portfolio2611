"""Assign an inspection ID at the source, before material batching and meshopt."""
import numpy as np
from craft import *
import web
import assembly

def piece(group,i):
    stride=4 if MOBILE else 10
    sets={
        'frame':{'rearCover':range(72,75),'airSensor':range(89,91),'supply':range(92,92+stride),'return':range(92+stride,92+stride*2)},
        'water':{'feed':[0,1,4,5,6,7,8,9],'inlet':[2,3],'vent':[10,11],'relief':[12,13,14],'hose':[15],'flow':range(16,20),'filterFront':[20]},
        'sensors':{'switchHigh':range(0,5),'serviceHigh':range(5,9),'pressureHigh':range(9,14),
                   'serviceLow':range(14,18),'pressureLow':range(18,23),'waterPressure':range(23,28)},
        'evap':{'evapSensor':[39,40]},
        'pipes':{'filterBack':range(34,37)}
    }
    for key,ids in sets[group].items():
        if i in ids:return key
    return group

assembly.build()
deps=bpy.context.evaluated_depsgraph_get()
out=WORK/'v4'/'pieces'/LEVEL
out.mkdir(exist_ok=True,parents=True)
for group,n in [('frame',102 if MOBILE else 114),('water',21),('sensors',28),('evap',41),('pipes',38)]:
    obs=PARTS[group]
    assert len(obs)==n,(group,len(obs))
    sources=defaultdict(list)
    for i,ob in enumerate(obs):
        d=bpy.data.meshes.new_from_object(ob.evaluated_get(deps))
        d.calc_loop_triangles()
        pos=np.asarray([web.gl(ob.matrix_world @ v.co) for v in d.vertices])
        centers=pos[[list(t.vertices) for t in d.loop_triangles]].mean(axis=1)
        sources[piece(group,i)].extend(centers)
    np.savez(out/(group+'.npz'),**sources)
