"""Camera, mechanical transforms and hidden-line proof from the evaluated mesh.
All transforms are in model mm. Every frame runs a depth test, including the screws.
"""
from pathlib import Path
from math import sin,cos,radians,pi
import json
import cv2
import numpy as np
import moderngl as gl
from PIL import Image

ROOT=Path(__file__).resolve().parents[2]
ART=ROOT/'_work/boards'
META=json.loads((ROOT/'assets/models/assembly.json').read_text())
STYLE=json.loads((ROOT/'tools/directions/themes.json').read_text())['B']
PARTS=META['exploded']
AIR=['motor','shroud','evap','fan']
FIX=META['fasteners']
FACING=(0,0,482.5)

VERT='''
#version 330
uniform mat4 place[42];
uniform mat3 basis;
uniform vec3 focus;
uniform vec2 span;
in vec3 xyz,normal;
in float part,finish;
out vec3 local;
flat out float idx;
out float depth;
void main(){
  mat4 m=place[int(part)];
  vec3 p=basis*((m*vec4(xyz,1.)).xyz-focus);
  gl_Position=vec4(2.*p.xy/span,-p.z/8500.,1.);
  local=basis*(mat3(m)*normal);
  idx=part*32.+finish;
  depth=p.z;
}
'''
FILL='''
#version 330
in vec3 local;
flat in float idx;
in float depth;
out vec4 fragColor;
void main(){
  vec3 n=normalize(local);
  fragColor=vec4(n.xy*sign(n.z),idx,depth);
}
'''
QUAD='''
#version 330
out vec2 uv;
void main(){
  vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
  uv=p;
  gl_Position=vec4(p*2.-1.,0.,1.);
}
'''
PEN='''
#version 330
uniform sampler2D field;
uniform vec3 paper,ink,signal;
uniform float pitch,width,highlight;
uniform int selectPart;
in vec2 uv;
out vec4 fragColor;
vec4 data(ivec2 d){
  ivec2 p=clamp(ivec2(gl_FragCoord.xy)+d,ivec2(0),textureSize(field,0)-1);
  return texelFetch(field,p,0);
}
vec3 nrm(vec4 v){return vec3(v.xy,sqrt(max(0.,1.-dot(v.xy,v.xy))));}
float difference(vec4 a,vec4 b,vec2 d){
  if(b.a < -8500.) return 1.;
  vec3 n=nrm(a),m=nrm(b);
  vec3 direction=vec3(d,(b.a-a.a)/pitch);
  // Discontinuity in tangent plane, crease, then a smaller material seam.
  float jump=abs(dot(n,direction))+abs(dot(m,direction));
  float hard=1.-smoothstep(.59,.964,dot(n,m));
  float border=abs(a.b-b.b)>.5?.77:0.;
  return max(max(border,hard),smoothstep(.7,3.8,jump));
}
void main(){
  vec4 a=data(ivec2(0));
  if(a.a < -8500.) {fragColor=vec4(0.);return;}
  vec3 n=nrm(a);
  int part=int(floor(a.b/32.));
  int id=int(mod(a.b,32.));
  float selected=float(part==selectPart)*highlight;
  float grey=.027+.14*(1.-n.z)+.037*max(0.,-n.y)+.018*max(0.,n.x);
  if(id==2||id==3||id==5||id==6||id==7)grey+=.115;
  if(id==11||id==13)grey+=.045;
  if(id==20)grey=.24;
  float edge=0.;
  float thick=0.;
  float thin=0.;
  float middle=0.;
  for(int i=0;i<4;i++){
    ivec2 move=ivec2(int(i==1)-int(i==3),int(i==0)-int(i==2));
    vec4 b=data(move);
    float k=difference(a,b,vec2(move));
    bool outside=b.a < -8500.;
    edge=max(edge,outside?1.:0.);
    thin=max(thin,k);
    vec4 c=data(move*2);
    middle=max(middle,difference(a,c,vec2(move*2)));
    if(data(move*3).a < -8500.)thick=1.;
  }
  float pen=max(max(edge,thin),max(.66*middle*clamp(width*.725,0.,1.),thick*clamp(width-.98,0.,1.)));
  vec3 face=mix(paper,ink,grey);
  face=mix(face,mix(paper,signal,.66),selected);
  vec3 line=mix(ink,signal,selected);
  fragColor=vec4(mix(face,line,pen),1.);
}
'''


def rgb(code):
    return tuple(i/255 for i in bytes.fromhex(code[1:]))


def axes(az,el):
    a,e=radians(az),radians(el)
    return np.array([[cos(a),sin(a),0],[-sin(a)*sin(e),cos(a)*sin(e),cos(e)],
                     [sin(a)*cos(e),-cos(a)*cos(e),sin(e)]],dtype='f')


def rotation(axis,angle):
    v=np.eye(3)['xyz'.index(axis[-1])]*(-1 if axis.startswith('-') else 1)
    x,y,z=v
    return np.eye(3)*cos(angle)+(1-cos(angle))*np.outer(v,v)+sin(angle)*np.array([[0,-z,y],[z,0,-x],[-y,x,0]])


def positions(groups,parts,screws,hide=()):
    matrices=np.stack([np.eye(4,dtype='f') for _ in groups])
    for g,m in zip(groups,matrices):
        spec=FIX.get(g)
        owner=spec['belongs'] if spec else g
        m[:3,3]=np.array(PARTS.get(owner,(0,0,0)))*parts.get(owner,0)
        if spec:
            a=spec['axis']
            u=screws.get((owner,spec['stage']),0)
            p=np.array(spec['origin'])
            direction=np.eye(3)['xyz'.index(a[-1])]*(-1 if a.startswith('-') else 1)
            # Turn at the fixing datum. No bounce or panel rotation.
            rot=rotation(a,u*2*pi*1.35)
            m[:3,:3]=rot
            m[:3,3]+=p-rot@p+direction*65*u
        if g in hide or owner in hide:m[:3,3]=[0,0,50000]
    return matrices


def static(groups,spread=0,hide=()):
    return positions(groups,{g:spread for g in PARTS},{(f['belongs'],f['stage']):spread for f in FIX.values()},hide)


def project(p,focus,w,h,span,az,el):
    x,y,z=axes(az,el)@(np.array(p)-focus)
    return [round(float(w*(.5+x/span)),3),round(float(h*.5-w*y/span),3)]


class Plotter:
    def __init__(self,width,height,ss=2,level='desktop'):
        self.ss=ss
        self.w,self.h=width,height
        self.size=round(width*ss),round(height*ss)
        self.groups=json.loads((ART/'lines'/(level+'.json')).read_text())['groups']
        assert len(self.groups)==42
        ctx=self.ctx=gl.create_standalone_context(backend='egl',require=330)
        draw=self.draw=ctx.program(vertex_shader=VERT,fragment_shader=FILL)
        data=np.load(ART/'lines'/(level+'.npy'),mmap_mode='r')
        self.buf=ctx.buffer(data)
        self.parts=ctx.vertex_array(draw,[(self.buf,'3f 3f 1f 1f','xyz','normal','part','finish')])
        self.field=ctx.texture(self.size,4,dtype='f4')
        self.field.filter=(gl.NEAREST,gl.NEAREST)
        self.depth=ctx.depth_renderbuffer(self.size)
        self.primary=ctx.framebuffer([self.field],self.depth)
        pen=self.pen=ctx.program(vertex_shader=QUAD,fragment_shader=PEN)
        self.screen=ctx.vertex_array(pen,[])
        self.output=ctx.simple_framebuffer(self.size,components=4)
        pen['paper']=rgb(STYLE['base'])
        pen['ink']=rgb(STYLE['ink'])
        pen['signal']=rgb(STYLE['signal'])
        pen['field']=0
        pen['width']=ss

    def render(self,az=0,el=0,span=1250,focus=FACING,offset=None,highlight=None,amount=1.):
        if offset is None:offset=static(self.groups)
        self.draw['place'].write(np.ascontiguousarray(offset.transpose(0,2,1),dtype='f'))
        self.draw['basis'].write(axes(az,el).T.copy())
        self.draw['focus'].value=tuple(focus)
        self.draw['span'].value=(span,span*self.h/self.w)
        self.primary.use()
        self.primary.clear(0,0,0,-9600,depth=1)
        self.ctx.enable_only(gl.DEPTH_TEST)
        self.parts.render()
        self.output.use()
        self.field.use(0)
        self.pen['pitch']=span/self.size[0]
        self.pen['highlight']=amount
        self.pen['selectPart']=self.groups.index(highlight) if highlight else -1
        self.ctx.disable(gl.DEPTH_TEST)
        self.screen.render(gl.TRIANGLES,vertices=3)
        buf=self.output.read(components=4)
        img=np.frombuffer(buf,np.uint8).reshape((self.size[1],self.size[0],4))[::-1]
        if self.ss==1:return img.copy()
        # Color outside the visible surface is zero, so the first reduction is premultiplied.
        pixels=cv2.resize(img,(self.w,self.h),interpolation=cv2.INTER_AREA)
        mask=(pixels[:,:,3]>0)&(pixels[:,:,3]<255)
        rgb=pixels[mask,:3].astype('f')*255./pixels[mask,3:4]
        pixels[mask,:3]=np.clip(rgb+.5,0,255)
        return pixels

    def close(self):
        for item in (self.buf,self.parts,self.field,self.depth,self.primary,self.screen,self.output,self.pen,self.draw):
            item.release()
        self.ctx.release()


def sheet(name,w,h,span,az,el,focus=FACING,extent=0,highlight=None,ss=3,level='desktop'):
    pen=Plotter(w,h,ss,level)
    img=pen.render(az,el,span,focus,static(pen.groups,extent),highlight)
    pen.close()
    out=ART/'plates'
    out.mkdir(exist_ok=True,parents=True)
    file=out/(name+'.png')
    image=Image.fromarray(img)
    image.save(file)
    labels={k:project(np.array(p)+np.array(PARTS.get(k,(0,0,0)))*extent,focus,w,h,span,az,el)
            for k,p in META['anchors'].items()}
    file.with_suffix('.json').write_text(json.dumps(dict(width=w,height=h,anchors=labels)))
    print(file.name,image.getbbox(),labels['fan'],flush=True)


if __name__=='__main__':
    sheet('b-front',1160,1030,1160,0,0)
    sheet('b-side',615,1030,615,90,0)
    sheet('b-top',1160,580,1160,0,90)
    sheet('b-spread',1760,1040,3290,40,18,(0,-245,559),1,'fan',2.5)
