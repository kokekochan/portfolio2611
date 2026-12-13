"""Illustrative low-voltage layouts. Only generic reference designators are printed."""
from craft import *


def board(group,label,x,y,z,w,h,expansion=False):
    anchor(group,(x,y,z))
    rounded(group,label,'board',(x,y,z),(w,h,2.2),4,'-y',.45)
    # The rear is on the other side of a folded support tray.
    for sx in (-1,1):
        for sz in (-1,1):
            a,c=x+sx*(w/2-7),z+sz*(h/2-7)
            cyl(group,'Distanzhalter','brass',(a,y+5,c),3,10,'y',.35,k=10)
            cyl(group,'Befestigung','tin',(a,y-2.6,c),3.8,3,'y',.45,k=10)
    if STUDIO:
        for i in range(16):
            p=x-w*.38+i*2.7
            t=z-(16+i*1.7)
            tube(group,'Leiterzug','trace',[(p,y-1.21,z+23),(p,y-1.21,t+6),(p+6,y-1.21,t),
                     (x+w*.31-i*1.6,y-1.21,t)],.39,1.3,5,2)
        for t,dx,dz in [('X1',-w*.31,h*.16),('K2',w*.21,h*.18),('C4',w*.27,-h*.19)]:
            data=bpy.data.curves.new('Beschriftung','FONT')
            data.body=t
            data.size=.0065
            obj=bpy.data.objects.new('Bestückungsdruck',data)
            bpy.context.scene.collection.objects.link(obj)
            data.materials.append(MATS['silk'])
            obj['assembly']=group
            obj['finish']='silk'
            obj.location=vec((x+dx,y-1.2,z+dz))
            obj.rotation_euler[0]=pi/2
            PARTS[group].append(obj)
    for i in range(4 if expansion else 2):
        a=x-w*.28+i*15
        cyl(group,'Elko','wire',(a,y-12,z+8),6.2,22,'y',.6,k=detail(20,12,8))
        cyl(group,'Kopf','tin',(a,y-23,z+8),5,1.2,'y',.32,k=detail(16,10,8))
        if STUDIO:
            box(group,'Prägung','titanium',(a,y-23.7,z+8),(8,.22,.52),0)
    for i in range(3 if expansion else 2):
        a=x+w*.15+i*19
        box(group,'Relais','polymer',(a,y-10,z+6),(17,18,23),1,fine=True)
        if not MOBILE:
            box(group,'Index','silk',(a,y-19.2,z+11),(10,.6,1.1),0)
    box(group,'Mikrocontroller','gasket',(x,y-3.5,z-12),(23,4,23),.85,fine=True)
    if not MOBILE:
        for j in range(11):
            for d in (-1,1):
                box(group,'Pin','tin',(x-10+j*2,y-2.1,z-12+13*d),(.71,1.2,4.2),.2,fine=True)
    for row,dy in enumerate((-1,1)):
        for i in range(3):
            a=x+w*(i-1)*.28
            c=z+dy*(h/2-14)
            box(group,'Klemmleiste','silk' if row else 'wire',(a,y-6,c),(w*.23,12,16),.83,fine=True)
            count=9 if expansion else 6
            for j in range(count):
                dx=(j-(count-1)/2)*w*.22/count
                box(group,'Steckplatz','gasket',(a+dx,y-12.5,c),(w*.15/count,1.5,9),.43,fine=True)
                if STUDIO:
                    box(group,'Kontakt','brass',(a+dx,y-13.4,c+2),(2,.6,4),.15,fine=True)


def build():
    g='electronics'
    box(g,'Montagewanne','tin',(318,-95,797),(374,3,226),1.2)
    for x in (132,504):
        box(g,'Falz','titanium',(x,-130,797),(3,72,225),.95)
    for z in (686,908):
        box(g,'Lasche','titanium',(318,-130,z),(373,72,3),1.16)
    board('hmu','Leiterplatte HMU',258,-123,770,217,129,True)
    board('installer','Leiterplatte INSTALLER BOARD',429,-121,791,102,171)
    for z in (860,889):
        box(g,'Kabelkanal','gasket',(258,-112,z),(224,28,21),1.6)
        for j in range(11):
            box(g,'Leitungsklemme','titanium',(161+j*19,-132,z),(16,19,18),.96,fine=True)
    g='inverter'
    anchor(g,(339,36,882))
    rounded(g,'INVERTER · Kühlkörper','titanium',(337,30,876),(333,207,18),6,b=1.6)
    for i in range(detail(42,32,21)):
        x=180+i*detail(7.6,10,15)
        box(g,'Kühlrippe','tin',(x,29,854),(2,195,32),.7,fine=True)
    rounded(g,'Baugruppe INVERTER','board',(338,29,888),(317,189,2),5,b=.6)
    for i in range(4):
        cyl(g,'Kondensator','polymer',(210+44*i,66,911),18,43,'z',1.25)
        cyl(g,'Kopf','tin',(210+44*i,66,933),14,1.2,'z')
    for i in range(6):
        box(g,'Leistungsstufe','polymer',(210+i*45,-15,901),(34,40,22),1.15,fine=True)
        if not MOBILE:
            for j in range(3):
                box(g,'Kontakt','brass',(199+45*i+9*j,-42,893),(4,16,5),.68,fine=True)
    for i in (0,1):
        ring(g,'Drossel','copper',(394+i*58,66,902),24,13,26,'z',.9)
    # Connector tails and retaining bands. Colors distinguish power, control and sensor looms.
    for i,col in enumerate(('gasket','amber','wire','gasket','signal','wire')):
        x=198+i*16
        tube('loom','Kabelbaum',col,[(x,-134,720),(x,-174,709),(x+40,-180,683-i*1.8),
            (482+i*3,-175,677-i*3.1),(482+i*3,-30,674-i*3.1),(482+i*3,65,674-i*3.1),
            (482+i*3,65,840)],2.8,19)
    for x in (368,445):
        box('loom','Bündelung','polymer',(x,-175,672),(5,22,25),1.5,fine=True)
    for i in range(4):
        tube('loom','Durchführung','gasket',[(401+16*i,-123,864),(401+16*i,-169,892),
         (476+i*6,-170,923),(477+i*6,84,925),(477+i*6,156,867),(475+i*6,225,852)],3,22)
    anchor('loom',(380,-175,677))
