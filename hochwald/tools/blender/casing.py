"""Outer sheetwork, outlet, fasteners, rear services and mounting base."""
from craft import *

FAN_X, FAN_Z = -204,505


def side(s):
    g='right' if s>0 else 'left'
    # Continuous one-millimetre folded return around both vertical corners.
    def profile(r):
        arc=lambda y,i: [(s*(527+r*cos(a)),y+r*sin(a)) for a in
                         [(i+j/10)*pi/2 for j in range(11)]]
        return [(s*508,-202-r)]+arc(-202,-1)+arc(202,0)+[(s*508,202+r)]
    poly=profile(23)+profile(22)[::-1]
    extrude(g,'Seitenblech · 1 mm','coat',(0,0,493.5),poly,897,b=.42)
    for z in (45.5,941.5):
        box(g,'Abkantung','coat',(s*537,0,z),(24,403,1),.43,fine=True)
    for y in (-181,181):
        fastener(g,(s*534,y,942),'z',0)
    for y in (-218,218):
        box(g,'Falz','coat',(s*508,y,493.5),(1,12,896),.42,fine=True)


def lid():
    sections=[(-22,round_rect(1098,448,24)),(-21,round_rect(1100,450,24)),
              (-4,round_rect(1100,450,24)),(-1,round_rect(1097,447,23)),
              (0,round_rect(1094,444,22))]
    inside=[(-1,round_rect(1093,443,21)),(-4,round_rect(1098,448,23)),
            (-21,round_rect(1098,448,23)),(-22,round_rect(1096,446,23))]
    # A thin solid top with a turned-down edge, open from beneath.
    shell('lid','Deckelrand','coat',(0,0,965),sections+inside,closed=True,b=.32)
    rounded('lid','Deckel','coat',(0,0,964.5),(1094,444,1),22,b=.42)
    rounded('lid','Dichtband','gasket',(0,0,942.5),(1093,443,2.1),22,b=.6)
    for s in (-1,1):
        fastener('lid',(s*550,5,952),'x' if s>0 else '-x',0)


def front():
    g='front'
    box(g,'Frontblech','coat',(307.5,-224.5,493.5),(397,1,897),.45)
    for z in (45.5,941.5):
        box(g,'Abkantung','coat',(307.5,-211.5,z),(397,25,1),.45,fine=True)
    for x in (109.5,505.5):
        box(g,'Rückkantung','coat',(x,-210,493.5),(1,28,896),.45,fine=True)
    for x in (144,471):
        fastener(g,(x,-213,942),'z',0)
    # A blank, unprinted area in place of any trademark or data plate.
    rounded(g,'Neutrale Fläche','coat',(428,-225.5,887),(90,21,1.25),3,'-y',.45)
    for x in (107,507):
        box('frame','Schattenfuge','gasket',(x,-218,492.5),(5,5,898),.8,fine=True)


def outlet():
    g='grille'
    x0,z0=FAN_X,FAN_Z
    # Open a circular field through the horizontal ribs. Preserve the island at the hub.
    x1,x2=-506.5,107
    box(g,'Rücklage','gasket',(-200,-194,135),(611,2,172),1, fine=True)
    box(g,'Rücklage','gasket',(-200,-194,858),(611,2,161),1, fine=True)
    for i in range(24):
        lo,hi=45.4+37.5*i,45.4+37.5*i+32
        hi=min(hi,941)
        def edge(r,y):return sqrt(max(0,r*r-(y-z0)**2))
        if hi<z0-260 or lo>z0+260:
            box(g,'Lamelle','louvre',((x1+x2)/2,-216,(hi+lo)/2),(x2-x1,17,hi-lo),1.25)
            continue
        # No joint across the full-width strip tangent to the circular opening.
        ys=[max(lo,z0-260)+(min(hi,z0+260)-max(lo,z0-260))*j/8 for j in range(9)]
        if lo<z0-260 or hi>z0+260:
            low=lo<z0-260
            edge_y=lo if low else hi
            vs=[(x1,edge_y),(x2,edge_y),(x2,hi if low else lo)]
            qs=ys[::-1] if low else ys
            vs += [(x0+edge(260,y),y) for y in qs]
            vs += [(x0-edge(260,y),y) for y in qs[-2::-1]]
            vs += [(x1,hi if low else lo)]
            extrude(g,'Lamelle · Tangente','louvre',(0,-216,0),vs,17,'-y',1.25)
            continue
        for s,limit in [(-1,x1),(1,x2)]:
            v=[(limit,lo)]+[(x0+s*edge(260,y),y) for y in ys]+[(limit,hi)]
            extrude(g,'Lamelle · Anschnitt','louvre',(0,-216,0),v,17,'-y',1.25)
        if hi>=z0-74 and lo<=z0+74:
            q=[max(z0-73.8,lo)+(min(z0+73.8,hi)-max(z0-73.8,lo))*j/8 for j in range(9)]
            if q[-1]>q[0]:
                v=[(x0-edge(74,y),y) for y in q]+[(x0+edge(74,y),y) for y in q[::-1]]
                extrude(g,'Lamelle · Mitte','louvre',(0,-216,0),v,17,'-y',1.1)
    # Recessed leak-light baffles are also visible from the back in the exploded view.
    for s in (-1,1):
        x=x1 if s==-1 else x2
        q=[z0-264+528*j/48 for j in range(49)]
        v=[(x,z0-269)]+[(x0+s*sqrt(max(0,250**2-(y-z0)**2)),y) for y in q]+[(x,z0+269)]
        extrude(g,'Blende','polymer',(0,-200,0),v,6,'-y',.8,fine=True)
    for x in (x1+2,x2-2):
        box(g,'Fassung','polymer',(x,-207,493),(4,30,897),1.15)
    for z in (46,940):
        box(g,'Querfalz','polymer',(-200,-204,z),(614,34,4),1.2)
    for z in [125,304,483,662,841]:
        fastener(g,(113,-203,z),'-y',0)
        box(g,'Lasche','polymer',(114,-201,z),(24,2,24),.9)
    for x in (-478,-196,79):
        fastener(g,(x,-207,942),'z',1)
    p=(x0,-216,z0)
    lathe(g,'Düsenring','polymer',p,[(-12,263),(-6,263),(3,262),(9,253),(9,250),(-13,249)],
          '-y',detail(180,112,72),.7,True)
    ring(g,'Nabenring','polymer',p,87,15,19,'-y',.8,detail(120,76,48))
    cyl(g,'Nabenschatten','gasket',(x0,-203,z0),75,4,'-y',.8)
    # Bridges tie adjacent stepped rings. They alternate in azimuth, avoiding a wagon wheel.
    radii=[87+i*16.4 for i in range(11)]
    for i,r in enumerate(radii):
        if i not in (0,10):
            ring(g,'Schutzring','polymer',(x0,-214,z0),r+1.5,3.0,20,'-y',.82,detail(168,96,60))
        if i==10:break
        count=8 if i<4 else 16
        for j in range(count):
            angle=tau*(j+.5*(i%2))/count
            mid=r+8.2
            box(g,'Steg','polymer',(x0+mid*cos(angle),-209,z0+mid*sin(angle)),
                (17,12,2.8),.75,Quaternion((0,1,0),-angle),True)


def chassis():
    g='frame'
    rounded(g,'Bodenwanne','frame',(0,0,44),(1090,440,4),21,b=1.3)
    for i in range(10):
        a=i*tau/10
        x,y=-100+100*cos(a),132.5+100*sin(a)
        if y>180:continue
        box(g,'Sicke','titanium',(x,y,41),(123,16,4),1.8,Quaternion((0,0,1),a),True)
    for r,h,z in [(46,9,38),(33,11,30),(19,7,23)]:
        cyl(g,'Kondensatablauf','titanium',(-100,132.5,z),r,h)
    cyl(g,'Öffnung','gasket',(-100,132.5,19),13,2)
    for s in (-1,1):
        x=s*370
        # Both ends have open mounting slots. Long pitch 477, short pitch 360.
        footprint=[(-37,-261),(-8,-261),(-8,-238.5),(-6,-233),(0,-231),(6,-233),
                   (8,-238.5),(8,-261),(37,-261),(37,261),(8,261),(8,238.5),
                   (6,233),(0,231),(-6,233),(-8,238.5),(-8,261),(-37,261)]
        extrude(g,'Montageschiene','frame',(x,0,1.75),footprint,3.5,b=.85)
        # A local Z extrusion rotated onto X has local X pointing down.
        for t in (-1,1):
            section=[(-3,-260),(-12,-258),(-41,-180),(-41,180),(-12,258),(-3,260)]
            extrude(g,'Schienenwange','frame',(x+t*35.5,0,0),section,2.8,'x',.9)
            for y in (-180,180):
                cyl(g,'Bohrung','gasket',(x+t*37,y,21),6.6,1,'x',0,k=12)
        box(g,'Schienensattel','frame',(x,0,41),(71,360,3),1.1)
        for y in (-180,180):
            ring(g,'Auflager','gasket',(x,y,6),17,8,7,'z',.6)
            cyl(g,'Lochachse','gasket',(x,y,3.6),7,1,'z',.1)
            for i in (-1,1):
                hexnut(g,(x+47*i,y,49),'z',7,6,'titanium')
        for y in (-190,190):
            box(g,'Eckstütze','frame',(s*522,y,493),(23,19,895),1.7)
            for z in (52,927):
                box(g,'Montagelasche','tin',(s*511,y,z),(54,22,10),1.3)
        box(g,'Längsträger','frame',(s*513,0,927),(22,398,28),1.3)
    for y in (-182,184):
        box(g,'Querriegel','frame',(0,y,926),(1058,23,26),1.3)
    box(g,'Trennblech','frame',(117,0,493),(2,386,886),.8)
    box(g,'Trennsteg','titanium',(114,-181,494),(21,9,887),1.4)
    for z in range(80,930,107):
        cyl(g,'Niet','chrome',(114,-187,z),4,2,'y',.55,k=12)


def rear():
    g='frame'
    box(g,'Rückwand','coat',(346,223.5,495),(365,3,894),1.2)
    box(g,'Wärmetauscherleiste','coat',(-186,218,906),(692,10,72),1.5)
    box(g,'Rückwandfalz','coat',(-518,219,457),(22,9,827),1.4)
    # Recessed terminal cover bottom lip, rear plane y=266 mm.
    rounded(g,'Abdeckung der elektrischen Anschlüsse','coat',(385,232,645),(246,563,16),16,'y',1.5)
    rounded(g,'Dichtung','gasket',(385,241,645),(232,540,5),18,'y',1.2)
    rounded(g,'Abdeckung','coat',(385,253,645),(226,532,26),15,'y',2)
    for x in (265,505,174,-510):
        for z in ([110,365,635,891] if x in (174,-510) else [381,643,912]):
            cyl(g,'Befestigung','titanium',(x,230 if x>200 else 225,z),4.8,6,'y',.52,k=12)
    box(g,'Temperatursensor am Lufteintritt','polymer',(133,234,838),(61,22,18),1.6)
    cyl(g,'Fühler','tin',(92,234,838),4,27,'x')
    anchor('airSensor',(97,234,838))
    anchor('rearCover',(385,266,645))
    rounded(g,'Durchführung','polymer',(441,226,113),(145,79,6),6,'y',1)
    for x,key in [(396,'supply'),(486,'return')]:
        anchor(key,(x,248,122))
        ring(g,'Gummitülle','gasket',(x,231,122),27,11,8,'y')
        hexnut(g,(x,238,122),'y',24,10)
        ring(g,'G 1 1/4','brass',(x,245,122),20.96,4.7,19,'y')
        if not MOBILE:
            for j in range(6):
                ring(g,'Gewindegang','brass',(x,242+2.25*j,122),21.28,1.6,.9,'y',.25,detail(36,16,10))
        cyl(g,'Anschlussöffnung','gasket',(x,237,122),16.7,1,'y',.35)


def build():
    chassis()
    rear()
    lid()
    side(1)
    front()
    outlet()
    side(-1)
    for key,p in {'lid':(0,0,965),'right':(550,0,492),'front':(307,-225,492),
                  'grille':(FAN_X,-225,FAN_Z),'left':(-550,0,492),'base':(-370,-239,2)}.items():
        anchor(key,p)
