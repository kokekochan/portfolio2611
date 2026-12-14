"""Encode heat-transfer zones and shading separately, for all 108 operating points."""
from ast import literal_eval
import argparse
import bpy
import json
from craft import *
from studio import area,camera,world,render_settings
from directions import ROW, THEMES, setup,coords,studio_pack
from thermal import apply
import assembly

OUT=WORK/'v4/thermal'
OUT.mkdir(exist_ok=True,parents=True)
W,H=1160,1200

def render(shot):
    assembly.build()
    coil=shot.startswith('coil')
    if coil:
        assembly.isolate(['evap'])
        cam=camera((-1150,-1440,845),(-168,146,448),span=1260)
    if shot=='coil':
        studio_pack()
        settings=render_settings(W,H,12,True,OUT/'coil.png')
        bpy.ops.render.render(write_still=True)
        bpy.context.scene.render.image_settings.media_type='IMAGE'
        return
    if coil:
        for obj in PARTS['evap']:
            if obj['finish']=='fins':obj.hide_render=True
        apply(ROW,THEMES['A']['ramp'])
        world(0)
    else:
        cam=setup('a-pack-heat')
    props={s['T']:i+1 for i,s in enumerate(ROW['states'])}
    props[ROW['flow']]=5
    constants={}
    for m in bpy.data.materials:
        if 'thermal_code' not in m:continue
        tag=m['thermal_code']
        if tag.startswith('#'):
            k=constants.setdefault(tag,10+len(constants))
        elif tag.startswith('('):
            k={17:6,5:7,3:8}[len(literal_eval(tag))]
        else:k=props[float(tag)]
        m.pass_index=k
        n=m.node_tree.nodes
        link=m.node_tree.links.new
        shade=next(node for node in n if node.type=='EMISSION')
        gain=shade.inputs['Strength'].links[0].from_socket
        position=next(node for node in n if node.type=='NEW_GEOMETRY')
        z=n.new('ShaderNodeSeparateXYZ')
        link(position.outputs['Position'],z.inputs[0])
        field=n.new('ShaderNodeCombineXYZ')
        link(gain,field.inputs[0]);link(z.outputs[2],field.inputs[1])
        link(field.outputs[0],shade.inputs['Color'])
        m.node_tree.links.remove(shade.inputs['Strength'].links[0])
        shade.inputs['Strength'].default_value=1
    settings=render_settings(W,H,6,True,OUT/(shot+'.exr'))
    settings.cycles.max_bounces=1
    settings.view_layers[0].use_pass_material_index=True
    fmt=settings.render.image_settings
    fmt.media_type='MULTI_LAYER_IMAGE'
    fmt.file_format='OPEN_EXR_MULTILAYER';fmt.color_mode='RGBA';fmt.color_depth='32'
    fmt.exr_codec='ZIP'
    anchors=coords(cam,W,H)
    (OUT/(shot+'.json')).write_text(json.dumps({'inks':constants,'anchors':anchors}))
    bpy.ops.render.render(write_still=True)
    bpy.context.scene.render.image_settings.media_type='IMAGE'

if __name__=='__main__':
    args=argparse.ArgumentParser()
    args.add_argument('shots',nargs='*')
    for shot in args.parse_args().shots or ('pack-map','coil-map','coil'):
        render(shot)
