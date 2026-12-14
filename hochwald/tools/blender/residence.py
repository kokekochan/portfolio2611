"""A fictional Black Forest house. Positions and receiver in mm also drive the acoustic sketch."""
import argparse
from collections import defaultdict
import json
import random
import bpy
from bpy_extras.object_utils import world_to_camera_view
from craft import *
from studio import area, camera, world, render_settings
from directions import mineral
import assembly

MODEL=json.loads((ROOT/'heatpump/profiles/vwl75/house.json').read_text())
DIR=WORK/'v4/house'
rng=random.Random(176)
rand=rng.uniform
def block(m,p,size,bevel=3,q=IDENTITY):
    return box('house',m,m,p,size,bevel,q)

def swatches(night):
    for name,color in dict(ash='#544940',cedar='#a57f5d',heart='#856248',lintel='#272a29',
                            zinc='#3f4749',eave='#22272a',smoke='#384446',bronze='#a97e4a',
                            panes='#575849',light='#756454',pine='#26332b',needle='#435948',
                            fir='#38463c',canopy='#4b5c44',spike='#726d44',reed='#bea26d',
                            leaf='#666f46',flax='#aca06e',paver='#acaba3',twig='#43382a').items():
        metal=.56 if name in ('zinc','bronze','eave') else .09
        shader(name,color,metal,.38 if metal>.3 else .65)
    for name,power,hue in [('light',3.6,'#ffb465'),('panes',1.23,'#ffac5c')]:
        bd=MATS[name].node_tree.nodes['Principled BSDF']
        bd.inputs['Metallic'].default_value=.6
        bd.inputs['Roughness'].default_value=.14
        bd.inputs['Emission Color'].default_value=rgb(hue)
        bd.inputs['Emission Strength'].default_value=power*(1 if night else .23)
    mineral('slate','#6b695e','#403e38',.94,.55,10)
    mineral('gravel','#bab7ac','#77716a',.74,.61,33)
    mineral('plaster','#e9e3ca','#b3ac9d',.87,.3,4)
    mineral('moss','#657145','#2a382c',.98,.7,1.4)
    mineral('bark','#65513b','#2d2722',.94,.6,19)

def window(x,y,z,w,h,panes=2,side=False,room=False):
    def trim(m,a,b,c,d,e,f):
        if side:block(m,(x+b,y+a,z+c),(e,d,f))
        else:block(m,(x+a,y+b,z+c),(d,e,f))
    trim('lintel',0,-43,0,w+75,80,h+70)
    for i in range(panes):
        px=(i+.5-panes*.5)*w/panes
        trim('light' if i%2==0 and room else 'panes',px,-88,0,w/panes-55,12,h-80)
        if i:
            trim('eave',px-w/(panes*2),-95,0,45,56,h)
        for k in range(5):
            trim('bronze',px-w/(panes*2)+68+k*17,-95,0,6,9,h-90)
    for dx in (-1,1):
        trim('lintel',dx*w/2,-116,0,55,115,h+68)
        trim('lintel',0,-132,dx*h/2,w+110,165,52)
    trim('zinc',0,-160,-h*.5-29,w+134,250,27)
    if room:
        trim('smoke',0,-96,0,w,18,29)
    # Partly drawn interior blinds. Every pane retains a few bright slits.
    for i in range(5 if room else 8):
        trim('ash',0,-109,h/2-51-i*44,w-42,21,10+i*2)
    if z<1800 and not side:
        trim('bronze',52,-168,-160,17,33,551)
        for k in (-390,71):trim('bronze',52,-138,k,17,69,18)
    if side:return
    area('Fenster',(x,y-212,z),(x,y-2110,0),40*w*h/1e6,(w,h),'#ffb265',120)

def house():
    block('slate',(500,2920,250),(10900,5940,510),20)
    block('plaster',(500,2925,1660),(10900,5850,2630),8)
    block('ash',(500,2925,4160),(10900,5850,2370))
    block('eave',(500,2950,2930),(11000,6010,110))
    # Vertical larch boards with a 10 mm open joint.
    for i in range(109):
        block(rng.choice(('cedar','heart','heart','cedar')),(-4900+i*100,-19,4165),(90,38,2356),1.2)
    for i in range(59):
        block(rng.choice(('cedar','heart')),(-4974,50+i*100,4165),(39,90,2356),1.2)
    # Pitched roof, raised standing seams, soffit, flashing, gutter.
    extrude('house','Giebel','heart',(500,0,0),[(-5340,0),(-5340,5850),(-7390,2925)],10900,'x',7)
    for i in range(58):
        y=i*100+61
        h=2025*(1-abs(y-2925)/2925)
        block('cedar',(-4973,y,5340+h/2),(34,90,h),1.3)
    pitch=math.atan2(2050,2925)
    for sign in (-1,1):
        q=Quaternion(AXIS['x'],-sign*pitch)
        y=2925+sign*1660
        z=7480-1660*math.tan(pitch)
        length=3320/cos(pitch)
        block('zinc',(500,y,z),(11640,length,191),6,q)
        block('eave',(-5326,y,z),(42,length+17,226),2,q)
        for x in range(-5300,6301,400):
            block('zinc',(x,y,z+139),(19,length+5,37),2,q)
        cyl('house','Rinne','zinc',(500,y+sign*1630,5050),73,11640,'x',4,22)
    block('eave',(500,2925,7590),(11658,163,70),12)
    for x in [-4700,5690]:
        cyl('house','Fallrohr','zinc',(x,-129,2530),48,5010,'z',2,14)
    block('eave',(3990,4150,6900),(598,586,2490),12)
    block('zinc',(3990,4150,8188),(682,683,108),8)
    # Front wing forms the second reflecting plane.
    block('heart',(4455,-1350,1460),(3010,2940,2920))
    for k in range(30):
        block(rng.choice(('heart','cedar')),(3000+k*100,-2842,1500),(87,55,2810))
        block(rng.choice(('heart','cedar')),(2925,-2750+k*100,1500),(47,87,2810))
    block('eave',(4455,-1382,2965),(3265,3160,220),5)
    block('slate',(4455,-1382,3070),(3165,3060,80),2)
    window(MODEL['window'][0],0,MODEL['window'][2],2100,1550,2,room=True)
    window(890,0,4290,2620,1550,3)
    window(4210,0,4290,1580,1550)
    window(-3770,0,1680,1300,2240)
    window(410,0,2060,1460,535)
    window(4480,-2830,1550,2060,2290,3,room=True)
    for y in (1350,4090):window(-4970,y,1720,1950,2180,2,True,True)
    window(-4970,2925,4630,1900,2450,2,True)
    block('plaster',(4460,-3375,220),(3540,1070,447),12)
    block('slate',(4460,-4230,135),(3540,680,278),7)
    block('plaster',(4460,-4810,70),(3540,498,140),7)

# Cluster vegetation into a handful of meshes. Each spray is a short drooping
# frond with a raised tip, and has two planes for light from different angles.
facesets=defaultdict(list)
def spray(mat,o,t,width,w,tilt):
    tip=o+t
    m=o+t*.52-AXIS['z']*tilt
    facesets[mat].append((o,m+w*width,tip,m-w*width))
    facesets[mat].append((o,m+AXIS['z']*width,tip,m-AXIS['z']*width*.7))
def spruce(x,y,h):
    lathe('forest','Stamm','bark',(x,y,0),[(0,h*.017),(h*.61,h*.008),(h,2)],'z',9)
    for i in range(37):
        f=(i+1)/38
        top=Vector((x,y,h*(.12+f*.88)))
        length=(1-f)**.7*h*.239
        for arm in range(10):
            a=arm*tau/10+i*2.4+rand(-.22,.22)
            u=Vector((cos(a),sin(a),0))
            v=Vector((-sin(a),cos(a),0))
            vec0=u*length*rand(.55,1.1)-AXIS['z']*length*rand(.15,.55)
            spray('pine',top,vec0,h*.008,v,length*.1)
            for k in range(7):
                o=top+vec0*k/7
                for d in (-1,1):
                    end=u*rand(.19,.35)+v*d*rand(.06,.24)+AXIS['z']*rand(-.26,.14)
                    mat=rng.choice(('needle','fir','fir','pine','canopy'))
                    spray(mat,o,end*length*(1-k/14),rand(.010,.026)*h,v,length*.043)

def clump(x,y,h):
    for i in range(60):
        a=rand(0,tau)
        u=Vector((cos(a),sin(a),0))
        v=Vector((-sin(a),cos(a),0))
        root=Vector((x,y,0))+u*rand(0,h*.16)
        tip=root+AXIS['z']*h*rand(.42,1.19)+u*rand(.1,.77)*h
        mid=root*.5+tip*.5+AXIS['z']*h*.21
        width=rand(7,21)
        facesets[rng.choice(('flax','leaf','spike','reed'))].append((root-v*width,mid-v*width,tip,mid+v*width))
def landscape():
    block('slate',(0,0,-328),(15600,14500,554),44)
    block('moss',(0,0,-52),(15520,14420,104),18)
    block('gravel',(-360,-735,4),(5980,1870,17),9)
    block('gravel',(-1600,-4860,3),(2510,1790,18),9)
    for x in range(4):
        for y in range(5):
            block('paver',(3270+x*733,-5275-y*406,15),(720,397,39))
    for x in range(4):
        for y in range(9):block('gravel',(-5190-x*592,129+y*592,24),(576,576,54))
    for k in range(7):block('slate',(-4120,-530-k*972,23),(915,832,54))
    for x,y,h in [(-6410,5550,8410),(-6940,3980,4360),(-6570,-70,5140),(-5600,-1120,2870),
                  (-6860,-2940,3110),(6910,4770,7300),(6720,1770,5540),(7100,-2170,3640),
                  (1870,6470,8690),(-1950,6490,7550),(-4260,6650,6110)]:spruce(x,y,h)
    for _ in range(320):
        x,y=rand(-7540,7450),rand(-7100,5660)
        if (x<-4980 and (x<-6280 or y<-230)) or x>6260 or (y<-3310 and x<2430 and
                (x<-4670 or (-3300<x<-3100) or (x>-290 and y<-4370) or y<-6600)):
            clump(x,y,rand(185,610))
    for k in range(28):clump(rand(690,2700),rand(-3560,-2310),rand(128,416))
    for mat,leaves in facesets.items():
        vs=[p for quad in leaves for p in quad]
        fs=[(i,i+1,i+2,i+3) for i in range(0,len(vs),4)]
        mesh('forest','Nadeln',mat,(0,0,0),vs,fs,smooth=False)
    facesets.clear()

def shoot(opt):
    assembly.build()
    night=opt.light=='evening'
    swatches(night)
    product=[o for k in PARTS for o in PARTS[k]]
    house()
    landscape()
    block('plaster',(0,0,55),(1540,835,110),8)
    product+=PARTS['house'][-1:]
    for x in (-370,370):
        block('gasket',(x,0,120),(154,576,20),5)
        product.append(PARTS['house'][-1])
    world(.07 if night else .43,1.55)
    strength=.59 if night else 2.6
    area('Himmel',(-9000,3500,14200),(0,0,2000),4500*strength,(8400,5900),'#cdf5ff' if night else '#fff7ed')
    area('Streiflicht',(11000,4500,14900),(0,0,1900),3900*strength,(5500,8900),'#b6dace' if night else '#e6f4ff')
    area('Vorn',(-3900,-10400,7400),(-430,-450,0),1260*strength,(4700,6800),'#dcf7ff')
    area('Schneise',(5300,-14200,11800),(0,0,0),780 if night else 9210,(970,980),'#ffefcc')
    target=Vector((0,-390,2910))
    cam=camera(target+Vector((-11900,-30100,14400)),target,span=21350)
    path=DIR/('draft-2' if opt.width<1024 else opt.light)
    path.mkdir(exist_ok=True,parents=True)
    placed=Vector()
    for pos in MODEL['sites']:
        at=Vector((*pos['center'],0))
        for ob in product:ob.location+=vec(at-placed)
        if not placed.length:
            for ob in product[:-3]:ob.location.z+=MODEL['platformHeight']*S
        placed=at
        filename=path/(pos['id']+'.png')
        s=render_settings(opt.width,round(opt.width*.8),opt.samples,True,filename)
        bpy.context.view_layer.update()
        def uv(xyz):
            x,y,_=world_to_camera_view(s,cam,vec(xyz))
            return [round(x,5),round(1-y,5)]
        pins={'source':uv(at+Vector((0,0,MODEL['sourceHeight']))),'window':uv(MODEL['window'])}
        print(pos['id'],pins,flush=True)
        filename.with_suffix('.json').write_text(json.dumps(pins))
        if not filename.exists():bpy.ops.render.render(write_still=True)
        if opt.one:break

if __name__=='__main__':
    args=argparse.ArgumentParser()
    args.add_argument('--width',type=int,default=1440)
    args.add_argument('--samples',type=int,default=14)
    args.add_argument('--light',choices=['evening','day'],default='evening')
    args.add_argument('--one',action='store_true')
    shoot(args.parse_args())
