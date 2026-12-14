"""Export evaluated, split-normal triangles for the orthographic drawing proof."""
from craft import *
import assembly
import json
import numpy as np


def export():
    assembly.build()
    deps=bpy.context.evaluated_depsgraph_get()
    dest=WORK/'boards/lines'
    dest.mkdir(parents=True,exist_ok=True)
    records=[]
    groups=list(PARTS)
    for idx,(key,obs) in enumerate(PARTS.items()):
        for ob in obs:
            node=ob.evaluated_get(deps)
            mesh=node.data if node.type=='MESH' else node.to_mesh()
            mesh.calc_loop_triangles()
            n=len(mesh.loop_triangles)
            faces=np.empty((n,3),dtype=np.int32)
            loops=np.empty_like(faces)
            vertices=np.empty((len(mesh.vertices),3),dtype=np.float32)
            normals=np.empty((len(mesh.loops),3),dtype=np.float32)
            mesh.vertices.foreach_get('co',vertices.ravel())
            mesh.corner_normals.foreach_get('vector',normals.ravel())
            mesh.loop_triangles.foreach_get('vertices',faces.ravel())
            mesh.loop_triangles.foreach_get('loops',loops.ravel())
            transform=np.array(node.matrix_world,dtype=np.float32)
            local=transform[:3,:3].T
            xyz=(vertices@local+transform[:3,3])/S
            nrm=normals@local
            batch=np.empty((3*n,8),dtype=np.float32)
            batch[:,:3]=xyz[faces.ravel()]
            batch[:,3:6]=nrm[loops.ravel()]
            batch[:,6]=idx
            batch[:,7]=list(MATS).index(ob['finish'])
            records.append(batch)
    triangles=np.concatenate(records)
    np.save(dest/(LEVEL+'.npy'),triangles)
    (dest/(LEVEL+'.json')).write_text(json.dumps(dict(groups=groups,materials=list(MATS))))
    print(LEVEL,len(triangles)//3,'triangles in',len(groups),'draw groups',flush=True)


if __name__=='__main__':export()
