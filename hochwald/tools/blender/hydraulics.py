"""Reconstructed assembly. Port legend pp.9–10, functional topology p.43.

Routing between the documented components is illustrative. Names of the paths and
anchor IDs are shared with the state data and the thermal pass.
"""
from craft import *


def vessel(g,name,p,r,h,finish):
    x,y,z=p
    t=h/2
    lathe(g,name,finish,p,[(-t,.64*r),(-t+.05*r,.81*r),(-t+.13*r,.92*r),
        (-t+.23*r,.984*r),(-t+.33*r,r),(t-.36*r,r),(t-.19*r,.96*r),
        (t-.09*r,.86*r),(t-.025*r,.65*r),(t,.42*r)],k=detail(72,32,20),b=1.2)
    for zp in (z-.31*h,z+.34*h):
        ring(g,'Schweißnaht',finish,(x,y,zp),r+1.9,3,4,'z',1.2)
    anchor(g,(x,y-r,z))


def compressor():
    g='compressor'
    x,y=242,-46
    vessel(g,'Rollkolbenkompressor',(x,y,264),92,376,'lacquer')
    for j in range(3):
        a=j*tau/3-.5*pi
        foot=(x+98*cos(a),y+98*sin(a))
        rounded(g,'Anschweißfuß','frame',(x+81*cos(a),y+81*sin(a),80),(66,48,5),10,b=1.2).rotation_quaternion=Quaternion((0,0,1),a)
        cyl(g,'Schwingungsdämpfer','gasket',(*foot,63),17,32,b=1.5)
        cyl(g,'Unterlegscheibe','titanium',(*foot,83),16,2)
        hexnut(g,(*foot,89),'z',9,10,'chrome')
        cyl(g,'Gewinde','titanium',(*foot,96),5,7)
    rounded(g,'Klemmenschutz','polymer',(191,-123,321),(65,83,45),12,'-y',1.8)
    for z in (293,349):
        cyl(g,'Klemmschraube','titanium',(191,-146,z),4,2,'y')
    tube(g,'Zuleitung','gasket',[(173,-138,344),(171,-156,491),(152,-161,646),(150,-65,770)],6,33)
    for x1 in (219,266):
        cyl(g,'Stutzen','copper',(x1,-46,452),14,26,b=1)
        fitting(g,(x1,-46,463),'z',12)
    # Part of the removable acoustic jacket peels away with the compressor assembly.
    g='jacket'
    angles=[-.15+i*3.48/44 for i in range(45)]
    profile=[(r*cos(a),r*sin(a)) for r,seq in [(105,angles),(94,angles[::-1])] for a in seq]
    extrude(g,'Schalldämmung','foam',(x,y,259),profile,333,b=1.2)
    for z in (175,335):
        tube(g,'Halteband','gasket',[(x+106*cos(a),y+106*sin(a),z) for a in angles],3.7,0)
    anchor(g,(247,59,260))
    vessel('collector','Kältemittelsammler',(291,139,220),57,309,'lacquer')
    vessel('separator','Kältemittelabscheider',(228,100,429),33,207,'titanium')
    for x,z in [(274,385),(308,385),(216,539),(240,539)]:
        fitting('collector' if z<400 else 'separator',(x,139 if z<400 else 100,z),'z',8)


def exchanger():
    g='exchanger'
    anchor(g,(458,-48,360))
    # Vertical plate stack. Four ports on the narrow end. Alternating brazed lips.
    x,y,z=455,32,364
    rounded(g,'Plattenpaket','titanium',(x,y,z),(94,444,144),12,'-y',1.6)
    for i in range(detail(48,24,16)):
        yy=-38+i*detail(3,6,9)
        rounded(g,'Lötfuge','braze' if i%2 else 'tin',(x,yy,z),(96,446,1.35),12,'-y',.5,True)
    for yy in (-43,107):
        rounded(g,'Endplatte','tin',(x,yy,z),(96,446,6),12,'-y',1.6)
    for xx in (432,478):
        for zz in (175,553):
            finish='brass' if xx>450 else 'copper'
            rad=17 if xx>450 else 12
            cyl(g,'Plattenanschluss',finish,(xx,-54,zz),rad,20,'y',1)
            ring(g,'Lötbund','braze',(xx,-47,zz),rad+3,4,4,'y')
            if xx>450:hexnut(g,(xx,-64,zz),'y',20,13)
    for zz in (220,478):
        box(g,'Spannband','chrome',(455,32,zz),(99,148,8),1)
    # A thin insulation panel with relief for the pipe spigots.
    box(g,'Isoliermatte','foam',(455,114,364),(98,10,446),1.6)
    box(g,'Isoliermatte','foam',(402,32,364),(8,151,446),1.6)


def valves():
    g='reverse'
    p=(256,8,603)
    anchor(g,p)
    lathe(g,'4-Wege-Umschaltventil','brass',p,
          [(-77,19),(-70,24),(-65,24),(-61,22),(61,22),(65,24),(70,24),(77,19)],'x',b=.93)
    for x in (194,318):
        ring(g,'Kappe','copper',(x,8,603),23.6,3,4,'x')
    for x,z in [(216,577),(256,577),(296,577),(256,630)]:
        fitting(g,(x,8,z),'z',11)
    cyl(g,'Pilotventil','chrome',(260,-32,637),9,104,'x')
    rounded(g,'Magnetspule','polymer',(280,-32,637),(37,33,37),6,'z')
    for x in (183,329):
        tube(g,'Kapillare','copper',[(x,8,604),(x,-30,604),(x,-32,637),(x+(33 if x==183 else -33),-32,637)],2,8)
    g='expansion'
    anchor(g,(158,-62,534))
    cyl(g,'Ventilgehäuse','brass',(158,-62,503),19,59)
    for z in (489,522):
        hexnut(g,(158,-62,z),r=22,h=8)
    lathe(g,'Schrittmotor','chrome',(158,-62,550),[(-24,17),(-17,23),(17,23),(21,19)],b=.87)
    cyl(g,'Stellspule','wire',(158,-62,553),24,24)
    box(g,'Stecker','silk',(158,-88,552),(31,19,21),1.7)
    for i in range(4):
        tube(g,'Steuerleitung',['gasket','amber','signal','wire'][i],[(149+6*i,-96,552),
             (149+6*i,-112,556),(134+6*i,-119,612),(134+6*i,-123,723)],1.9,19)
    for z in (476,510):
        fitting(g,(158,-62,z),'z',10)


def probe(key,name,p,d,pressure=False):
    axis=Vector(d).normalized()
    g='sensors'
    pos=Vector(p)
    anchor(key,tuple(pos+axis*37))
    cyl(g,name,'brass',pos+axis*9,6.5,22,axis)
    hexnut(g,pos+axis*18,axis,10,9,'brass')
    cyl(g,'Messkörper','chrome',pos+axis*30,10,16,axis)
    cyl(g,'Kappe','polymer' if pressure else 'brass',pos+axis*44,9,15,axis)
    if pressure:
        cyl(g,'Kontakt','wire',pos+axis*54,6,7,axis)


def circuit():
    # The four paths terminate at real connection locations on the reconstructed parts.
    # Heating mode: evaporator → reversing valve → separator → compressor → valve
    # → plate exchanger → drier → valve → evaporator. The receiver sits in a
    # parallel low-side branch as shown in the schematic.
    g='pipes'
    sections=[
      ('gasToValve',11,[(184,196,860),(195,165,860),(210,165,653),(156,165,653),(156,5,653),(256,8,653),(256,8,617)]),
      ('suction',10,[(256,8,586),(256,8,550),(257,100,550),(240,100,550),(240,100,520)]),
      ('toCompressor',11,[(216,100,520),(216,100,558),(219,60,558),(219,-46,514),(219,-46,452)]),
      ('hotGas',9,[(266,-46,452),(266,-46,487),(266,-158,487),(317,-158,487),(317,-158,590),(216,-158,590),(216,-158,538),(216,8,538),(216,8,585)]),
      ('toPlate',9,[(296,8,586),(296,8,550),(370,8,550),(370,-96,553),(432,-96,553),(432,-51,553)]),
      ('liquid',7,[(432,-52,175),(432,-129,175),(367,-129,175),(367,-129,110),(367,-189,110),(135,-189,110),(135,-189,473),(158,-189,473),(158,-62,473),(158,-62,491)]),
      ('flash',9,[(158,-62,509),(158,56,509),(157,56,74),(157,122,75)]),
      ('receiverIn',7,[(274,139,375),(274,139,496),(195,139,496),(195,165,673)]),
      ('receiverOut',7,[(308,139,375),(308,139,566),(252,139,566),(252,100,550)])]
    for key,r,path in sections:
        tube(g,key,'copper',path,r,26,route=key)
        for u,v in ((path[0],path[1]),(path[-1],path[-2])):
            axis=(Vector(v)-Vector(u)).normalized()
            fitting(g,Vector(u)+axis*13,axis,r)
    for a,b,r in [((266,-66,487),(266,-142,487),16),((157,56,150),(157,56,335),15),
                  ((156,149,653),(156,56,653),16),((195,165,690),(195,165,828),15)]:
        segment(g,'Rohrisolierung','foam',a,b,r)
    for p,axis in [((135,-189,301),'z'),((158,24,509),'y')]:
        cyl(g,'Filter','copper',p,16,77,axis,1.7)
        for s in (-1,1):
            cyl(g,'Filterkappe','brass',Vector(p)+AXIS[axis]*s*37,13,11,axis)
    anchor('drier',(135,-189,301))
    anchor('filterBack',(158,24,509))
    probe('switchHigh','Druckwächter im Hochdruckbereich',(317,-158,547),(-1,0,0),True)
    probe('serviceHigh','Wartungsanschluss im Hochdruckbereich',(317,-158,516),(1,0,0))
    probe('pressureHigh','Drucksensor im Hochdruckbereich',(251,-158,590),(0,0,1),True)
    probe('serviceLow','Wartungsanschluss im Niederdruckbereich',(219,-46,501),(0,-1,0))
    probe('pressureLow','Drucksensor im Niederdruckbereich',(216,100,551),(0,1,0),True)
    cyl(g,'Temperatursensor am Verdampfer','titanium',(157,56,395),11,29)


def water():
    g='pump'
    anchor(g,(417,-185,367))
    p=(417,-133,367)
    # Volute, clamping ring, motor can and connector block.
    lathe(g,'Heizungspumpe','titanium',p,[(-53,38),(-38,53),(-17,58),(-10,54),
          (2,51),(8,51)],'-y',b=1.3)
    cyl(g,'Pumpenkopf','polymer',(417,-151,367),57,50,'-y',1.4)
    for yy in (-135,-171):
        ring(g,'Spannring','tin',(417,yy,367),58,4,4)
    cyl(g,'Pumpenfront','frame',(417,-178,367),46,4,'-y')
    cyl(g,'Kappe','chrome',(417,-182,367),19,6,'-y')
    box(g,'Schlitz','gasket',(417,-185.1,367),(24,1,3),.4,fine=True)
    for i in range(4):
        a=pi*.25+i*pi*.5
        hexnut(g,(417+37*cos(a),-181,367+37*sin(a)),'-y',4.5,6,'chrome')
    rounded(g,'Anschluss','polymer',(480,-141,367),(27,71,47),6,'-y',1.25)
    g='water'
    tube(g,'Warmwasser vom Plattenpaket','brass',[(478,-60,553),(478,-107,553),(417,-107,553),
        (417,-107,413)],15,30,route='hotWater')
    tube(g,'Heizungsvorlauf','brass',[(417,-108,320),(417,-108,267),(379,-108,267),(379,-108,122),
        (379,88,122),(396,88,122),(396,237,122)],16,22,route='supply')
    tube(g,'Heizungsrücklauf','brass',[(486,237,122),(479,-103,122),(478,-103,175),(478,-60,175)],16,24,route='return')
    for a,b in [((486,105,122),(486,197,122)),((379,-108,169),(379,-108,243)),
                ((379,16,122),(379,75,122)),((417,-107,449),(417,-107,506))]:
        segment(g,'Dämmung','foam',a,b,20)
    for z in (296,424,511):
        hexnut(g,(417,-108,z),r=22,h=14)
    cyl(g,'Schnellentlüfter','brass',(417,-108,599),23,72,'z',1.6)
    cyl(g,'Ventilkappe','polymer',(417,-108,641),11,13)
    anchor('vent',(417,-108,600))
    cyl(g,'Sicherheitsventil','brass',(384,-108,553),16,58,'x')
    hexnut(g,(365,-108,553),'x',20,16)
    cyl(g,'Drehkappe','signal',(347,-108,553),17,22,'x')
    anchor('relief',(348,-108,553))
    tube(g,'Ablaufschlauch Sicherheitsventil','gasket',
         [(380,-108,551),(380,-44,545),(358,-42,480),(358,-42,55)],8,22)
    anchor('hose',(358,-42,353))
    probe('waterPressure','Drucksensor im Heizkreis',(417,-108,531),(0,-1,0),True)
    cyl(g,'Durchflusssensor','frame',(486,43,122),22,64,'y')
    box(g,'Sensorkopf','polymer',(486,43,145),(32,30,18),1.6)
    for y in (4,82):
        hexnut(g,(486,y,122),'y',24,15)
    anchor('flow',(486,43,149))
    cyl(g,'Filter','brass',(417,-108,463),18,38)
    anchor('filterFront',(417,-108,463))


def build():
    compressor()
    exchanger()
    valves()
    circuit()
    water()
