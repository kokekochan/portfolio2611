"""Air side. The impeller turns independently of the venturi and motor support."""
from craft import *
from casing import FAN_X as X, FAN_Z as Z


def rotor():
    g='fan'
    y=-77
    anchor(g,(X,y,Z))
    # Three swept airfoils lofted from root to tip. Twist decreases with radius.
    for blade in range(3):
        nr,nc=detail((24,16),(15,10),(10,7))
        v,f=[],[]
        for side in (-1,1):
            for i in range(nr+1):
                u=i/nr
                for j in range(nc+1):
                    t=j/nc
                    r=48+186*u-9*u**8*(2*t-1)**4
                    half=.60-.24*u+.088*sin(pi*u)
                    angle=blade*tau/3-.65*u**1.65+(2*t-1)*half
                    chord=(2*t-1)*(27+10*sin(u*pi)) + 11*sin(t*pi)
                    thickness=1.6+1.85*(1-u)*sin(t*pi)
                    axial=chord-13*u*u+side*thickness
                    v.append((r*cos(angle),axial,r*sin(angle)))
        pitch=nc+1
        slab=pitch*(nr+1)
        for i in range(nr):
            for j in range(nc):
                a=i*pitch+j
                q=(a,a+1,a+1+pitch,a+pitch)
                f.extend([q,tuple(k+slab for k in q[::-1])])
        rim=list(range(pitch))+[i*pitch+nc for i in range(1,nr+1)]
        rim+=list(range(slab-2,slab-pitch-1,-1))+[i*pitch for i in range(nr-1,0,-1)]
        for a,b in zip(rim,rim[1:]+rim[:1]):
            f.append((a,b,b+slab,a+slab))
        mesh(g,'Laufrad · Flügel','turbine',(X,y,Z),v,f,.87,recalc=True,fine=True)
    lathe(g,'Rotornabe','turbine',(X,y,Z),[(-48,51),(-44,53),(26,54),(37,50),(41,43)],'-y',detail(72,40,28),1)
    ring(g,'Nabenbund','polymer',(X,-119,Z),43,4,8)
    cyl(g,'Verschluss','frame',(X,-124,Z),18,8,'y')
    hexnut(g,(X,-130,Z),'-y',9,7,'tin')
    for j in range(12):
        a=tau*j/12.
        box(g,'Rippe','polymer',(X+30*cos(a),-120,Z+30*sin(a)),(22,4,2.1),.6,
            Quaternion((0,1,0),-a),True)
    g='motor'
    cyl(g,'Ventilatormotor','titanium',(X,1,Z),66,112,'y',1.7)
    for i in range(6):
        ring(g,'Kühlrippe','frame',(X,48-i*10,Z),70,6,3)
    for a in [pi/4,3*pi/4,5*pi/4,7*pi/4]:
        segment(g,'Strebe','frame',(X+39*cos(a),65,Z+39*sin(a)),(X+379*cos(a),-3,Z+379*sin(a)),8)
        segment(g,'Rücksteg','frame',(X+63*cos(a),43,Z+63*sin(a)),(X+379*cos(a),-3,Z+379*sin(a)),5)
    tube(g,'Motorkabel','gasket',[(X,56,Z),(X+72,59,Z),(62,-10,789),(162,-20,811)],4.3)
    anchor('motor',(X,60,Z))


def venturi():
    g='shroud'
    lathe(g,'Luftführung','frame',(X,-96,Z),
          [(-77,271),(-54,255),(-24,244),(32,244),(72,259),(81,277),
           (79,281),(69,265),(32,251),(-24,251),(-52,261),(-73,276)],
          '-y',detail(144,80,54),1,True)
    # Punched front carrier with clear triangular and trapezoidal relief openings.
    ring(g,'Pressring','titanium',(X,-176,Z),291,16,6,'y',1,detail(148,80,54))
    for sign in (-1,1):
        a=X+sign*287
        box(g,'Rahmen','frame',(a,-159,493),(27,36,832),1.6)
        for z in (96,889):
            box(g,'Rahmen','frame',(X,-165,z),(560,31,43),1.5)
            if sign>0:
                segment(g,'Mittelsteg','frame',(X,-160,z),(X,-160,Z+(268 if z>500 else -268)),15)
        for k in (-1,1):
            pa=(X+sign*282,-163,Z+k*357)
            pb=(X+sign*168,-163,Z+k*222)
            delta=Vector(pb)-Vector(pa)
            box(g,'Diagonalsteg','frame',(Vector(pa)+Vector(pb))/2,(30,25,delta.length+14),1.5,orient(delta))
            box(g,'Quersteg','titanium',(a,-160,Z+k*171),(33,26,135),1.35)
        for z in (96,247,509,751,889):
            cyl(g,'Schraubenkopf','chrome',(a,-178,z),5,4,'y',.65,k=12)
    anchor(g,(X,-170,225))


def evaporator():
    g='evap'
    anchor(g,(-168,142,454))
    # 384 repeats at 1.8 mm. Linked foil geometry in Cycles, a normal tile for GL.
    if STUDIO:
        # A corrugated foil blocks straight sight lines while preserving the air channels.
        wave=[(1.6*sin(i*pi/2),-39.5+79*i/12) for i in range(13)]
        poly=wave+[(x+.23,y) for x,y in reversed(wave)]
        foil=extrude(g,'Lamellenpaket · 1,8 mm','fins',(-509,174,457),poly,813)
        mod=foil.modifiers.new('Lamellenraster','ARRAY')
        mod.count=384
        mod.use_relative_offset=False
        mod.use_constant_offset=True
        mod.constant_offset_displace=(.0018,0,0)
    else:
        box(g,'Lamellenpaket · Relief','fins',(-165,174,457),(692,79,813),1.4)
    for z in (49,866):
        box(g,'Sammlerblech','tin',(-165,174,z),(692,86,8),1.4)
    for x in (-502,166):
        box(g,'Wange','titanium',(x,174,457),(3,81,813),1)
    for x in range(-490,169,30):
        box(g,'Registerstütze','titanium',(x,215,457),(2.2,3,804),.5,fine=True)
    # Six parallel meanders feed two vertical headers. Route topology follows Annex B.
    for i in range(6):
        z=75+132*i
        path=[(157,122,z)]
        for j in range(4):
            path += [((197 if j==0 else 202) if j%2==0 else -524,155,z+j*32),
                     (-524 if j%2==0 else 202,155,z+j*32)]
        path.append((184,196,z+96))
        tube(g,'Rohrbogen','copper',path,5.25,16,k=detail(14,8,6),route=f'coil{i}')
    for x,y in [(157,122),(184,196)]:
        cyl(g,'Sammler','copper',(x,y,460),9,830)
        for z in (53,860):
            fitting(g,(x,y,z),'z',9)
    tube(g,'Fühlerleitung','wire',[(170,126,337),(188,121,406),(163,98,474),(151,96,761)],3.3,25)
    cyl(g,'Temperatursensor am Verdampfer','titanium',(170,126,338),6,48)
    anchor('evapSensor',(170,126,338))


def build():
    evaporator()
    venturi()
    rotor()
