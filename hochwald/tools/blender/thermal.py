"""False-colour cutaway. These are fluid states, never measured skin temperatures."""
from craft import *


def apply(row,ramp):
    """Expose the fluid path on selected surfaces and mute everything else.

    The compressor section runs through the sampled pressure curve. The height of the
    plate exchanger indicates de-superheating, condensation and subcooling. Both
    mappings are schematics. Lightness contours supply depth. Read values at pins.
    """
    s1,s2,s3,s4=row['states']
    t1,t2,t3,t4=(s['T'] for s in row['states'])
    tmax=5*math.ceil(t2/5)
    tmin=5*math.floor(t4/5)
    palette=[rgb(k) for k in ramp]
    cache={}
    def thermal(t):
        f=max(0,min(1,(t-tmin)/(tmax-tmin)))*(len(palette)-1)
        j=min(len(palette)-2,int(f))
        return tuple(v+(w-v)*(f-j) for v,w in zip(palette[j],palette[j+1]))
    def material(signal):
        if signal in cache:return cache[signal]
        mat=bpy.data.materials.new(str(signal))
        mat['thermal_code']=str(signal)
        mat.use_nodes=True
        nodes=mat.node_tree.nodes
        link=mat.node_tree.links.new
        geo=nodes.new('ShaderNodeNewGeometry')
        layer=nodes.new('ShaderNodeLayerWeight')
        layer.inputs['Blend'].default_value=.31
        shade=nodes.new('ShaderNodeMapRange')
        shade.inputs['To Min'].default_value=.98
        shade.inputs['To Max'].default_value=.39
        link(layer.outputs['Facing'],shade.inputs[0])
        occ=nodes.new('ShaderNodeAmbientOcclusion')
        occ.inputs['Distance'].default_value=.076
        occ.samples=6
        ao=nodes.new('ShaderNodeMapRange')
        ao.inputs['To Min'].default_value=.26
        ao.inputs['To Max'].default_value=1.
        link(occ.outputs[1],ao.inputs[0])
        gain=nodes.new('ShaderNodeMath')
        gain.operation='MULTIPLY'
        link(ao.outputs[0],gain.inputs[0])
        link(shade.outputs[0],gain.inputs[1])
        emit=nodes.new('ShaderNodeEmission')
        link(gain.outputs[0],emit.inputs['Strength'])
        if isinstance(signal,tuple):
            # Piecewise-linear field in world elevation (mm).
            z=nodes.new('ShaderNodeSeparateXYZ')
            link(geo.outputs['Position'],z.inputs[0])
            sz=nodes.new('ShaderNodeMapRange')
            sz.inputs['From Min'].default_value=signal[0][0]/1000
            sz.inputs['From Max'].default_value=signal[-1][0]/1000
            link(z.outputs['Z'],sz.inputs[0])
            temp=nodes.new('ShaderNodeValToRGB')
            r=temp.color_ramp
            for i,(height,t) in enumerate(signal):
                k=(height-signal[0][0])/(signal[-1][0]-signal[0][0])
                e=r.elements[0] if not i else r.elements[-1] if i==len(signal)-1 else r.elements.new(k)
                e.color=thermal(t)
            link(sz.outputs[0],temp.inputs[0])
            link(temp.outputs[0],emit.inputs[0])
        elif isinstance(signal,str):
            emit.inputs[0].default_value=rgb(signal)
        else:
            emit.inputs[0].default_value=thermal(signal)
        link(emit.outputs[0],nodes['Material Output'].inputs[0])
        cache[signal]=mat
        return mat
    values=[t1]+[t for p,t,h,x in row['traces'][1]]+[t2]
    values=tuple((82+i*361/(len(values)-1),t) for i,t in enumerate(values))
    plate=((162,t3),(197,row['cond']),(453,row['cond']),(504,(t2+row['cond'])/2),(553,t2))
    cores={'compressor':values,'exchanger':plate,'separator':t1,'expansion':t4,
           'evap':((55,t4),(760,t4),(855,t1)),'pump':row['flow']}
    sections={'gasToValve':t1,'suction':t1,'toCompressor':t1,'hotGas':t2,'toPlate':t2,
              'liquid':t3,'flash':t4,'Heizungsvorlauf':row['flow'],
              'Warmwasser vom Plattenpaket':row['flow'],'Heizungsrücklauf':row['returnC']}
    for g,objects in PARTS.items():
        for o in objects:
            if o.hide_render:continue
            n=o.name.split('.')[0]
            m=o['finish']
            tag=sections.get(n,cores.get(g,'#301e4b'))
            if m in ('board','trace','fins','tin','chrome') and isinstance(tag,str):tag='#503665'
            if m in ('gasket','foam','polymer','wire'):tag='#18112e'
            if n in ('Druckwächter im Hochdruckbereich','Drucksensor im Hochdruckbereich'):tag=t2
            if g=='evap' and m=='fins':tag=t4
            if g=='compressor' and n=='Stutzen':tag=t1 if o.location.x<.245 else t2
            if g=='expansion' and n not in ('Ventilgehäuse','Filter'):tag='#512d70'
            if g=='reverse':tag='#6b3b76'
            if g=='water' and m=='brass':tag=row['flow']
            if g=='pipes' and n=='Filter':tag=t3 if o.location.y<0 else t4
            if g=='sensors':tag='#8d538e' if m=='brass' else '#3f2957'
            o.data.materials[0]=material(tag)
