import bpy, math, random, sys, json
from mathutils import Vector
from bpy_extras.object_utils import world_to_camera_view
from math import sin,cos,pi
random.seed(18)
b=bpy
b.ops.wm.read_factory_settings(use_empty=True)
s=b.context.scene
colors={}
def mat(h):
 if h in colors:return colors[h]
 m=b.data.materials.new(h); m.diffuse_color=(*[int(h[i:i+2],16)/255 for i in (0,2,4)],1)
 m.use_nodes=True; p=m.node_tree.nodes.get('Principled BSDF'); p.inputs['Base Color'].default_value=(*[(int(h[i:i+2],16)/255)**2.2 for i in (0,2,4)],1);p.inputs['Roughness'].default_value=.72
 colors[h]=m;return m
cache={}
def obj(key,verts,faces,loc,col,scale=(1,1,1),rot=0):
 k=(key,col)
 if k not in cache:
  me=b.data.meshes.new(key);me.from_pydata(verts,[],faces);me.materials.append(mat(col));cache[k]=me
 o=b.data.objects.new(key,cache[k]);s.collection.objects.link(o);o.location=loc;o.scale=scale;o.rotation_euler.z=rot;return o
def box(x,y,z,a,c,d,col,rot=0):
 # base z
 v=[(-.5,-.5,0),(.5,-.5,0),(.5,.5,0),(-.5,.5,0),(-.5,-.5,1),(.5,-.5,1),(.5,.5,1),(-.5,.5,1)]
 return obj('box',v,[(3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)],(x,y,z),col,(a,c,d),rot)
def cyl(x,y,z,r,h,col,n=12,top=1,rot=0):
 v=[(cos(i*2*pi/n)*f,sin(i*2*pi/n)*f,k) for k,f in [(0,1),(1,top)] for i in range(n)]
 return obj(f'cyl{n}-{top}',v,[tuple(reversed(range(n))),tuple(range(n,2*n))]+[(i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n)],(x,y,z),col,(r,r,h),rot)
def ball(x,y,z,r,col,sc=(1,1,1)):
 k=('ball',col)
 if k not in cache:
  b.ops.mesh.primitive_ico_sphere_add(subdivisions=2,radius=1);o=b.context.object;o.data.materials.append(mat(col));cache[k]=o.data
 else:
  o=b.data.objects.new('ball',cache[k]);s.collection.objects.link(o)
 o.location=(x,y,z);o.scale=[r*q for q in sc];o.rotation_euler.z=random.random()*4;return o
def beam(v1,v2,r,col):
 v1=Vector(v1);v2=Vector(v2);o=cyl(*v1,r,(v2-v1).length,col,8);o.rotation_euler=(v2-v1).to_track_quat('Z','Y').to_euler()
def polygon(points,z,h,col,key):
 n=len(points);v=[(x,y,q) for q in [0,h] for x,y in points];return obj(key,v,[tuple(range(n-1,-1,-1)),tuple(range(n,2*n))]+[(i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n)],(0,0,z),col)
cream='f6dfb5'; stone='d9bf94';terra='b86340';wood='90613d';dark='284d4b';glass='4c8587';green='506c41';gold='d7a14c'
# sea
water=box(0,0,-1.55,210,210,.45,'78afab')
m=mat('78afab'); nodes=m.node_tree.nodes;links=m.node_tree.links
tex=nodes.new('ShaderNodeTexNoise');tex.inputs['Scale'].default_value=21;tex.inputs['Detail'].default_value=3
coord=nodes.new('ShaderNodeTexCoord');links.new(coord.outputs['Generated'],tex.inputs['Vector']);ramp=nodes.new('ShaderNodeValToRGB')
ramp.color_ramp.elements[0].color=(.15,.38,.36,1);ramp.color_ramp.elements[1].color=(.43,.64,.56,1);links.new(tex.outputs['Fac'],ramp.inputs[0]);links.new(ramp.outputs[0],nodes.get('Principled BSDF').inputs['Base Color'])
# island foundation + perimeter limestone
outline=[(-10,-4.2),(-8.2,-6),(6.7,-6),(10,-3.7),(10,4),(7.9,6.7),(-7.8,6.7),(-10,4.5)]
polygon(outline,-1.12,.90,'ad9980','quay');polygon(outline,-.23,.23,'ecdbb4','paving')
for (x,y),(u,v) in zip(outline,outline[1:]+outline[:1]):
 length=math.hypot(u-x,v-y);n=round(length/.82)
 for i in range(n):
  f=(i+.5)/n; box(x+(u-x)*f,y+(v-y)*f,-.17,length/n-.024,.25,.20,'f8eacc',math.atan2(v-y,u-x))
# tiny plaza cobbles in herringbone-like pattern surrounding inner garden
for row in range(14):
 for col in range(21):
  x=-7.7+col*.75+(row%2)*.37;y=-4.9+row*.7
  if random.random()<.28:box(x,y,.002,.65,.31,.008,random.choice(['e2ceaa','f3e4c5','e6d4af']))
# house doors/windows front and side
def window(x,y,z,w,h,side=False):
 def panel(px,zz,aa,hh,dep,cc,ofs):
  if side:box(x+ofs,y+px,zz,dep,aa,hh,cc)
  else:box(x+px,y-ofs,zz,aa,dep,hh,cc)
 panel(0,z,w+.14,h+.15,.14,cream,.01);panel(0,z+.08,w,h,.12,dark,.10);panel(0,z+.14,w-.12,h-.11,.05,glass,.18)
 panel(0,z+.12,.075,h-.04,.07,cream,.22);panel(0,z+h*.69,w,.07,.07,cream,.22);panel(0,z-.035,w+.28,.095,.25,stone,.08)
def planter(x,y,r=.42):
 cyl(x,y,.01,r*.81,.53,'bc704e',12,1.19);cyl(x,y,.46,r*1.03,.12,'d88a61');ball(x,y,.78,r*.88,'6f8349',(1,1,1.1))
def tree(x,y,r=1):
 cyl(x,y,.015,r*.76,.18,'d7c59a',16);cyl(x,y,.17,r*.63,.10,'7f8b54');cyl(x,y,.25,.12*r,1.7*r,'846342',8,.69)
 for dx,dy,dz,r2 in [(-.42,0,1.87,.86),(.38,.12,2.02,.9),(.02,0,2.7,.8)]:
  ball(x+dx*r,y+dy*r,dz*r,r*r2,random.choice(['728545','85904a','a5a453']),(1,.93,1.08))
def cypress(x,y,h=3):
 cyl(x,y,.03,.105,.62,wood);ball(x,y,.58+h*.43,.52,'3f7351',(1,1,h/1.08))
# left atelier
lx,ly=-5.15,-.65;w=4.8;d=3.45
box(lx,ly,0,w+.3,d+.28,.23,stone);box(lx,ly,.23,w,d,2.65,'e3af73')
for xx in [-7.13,-6.00,-4.05,-3.17]:window(xx,ly-d/2,.68,.55,1.27)
box(-5.06,ly-d/2-.13,.23,.81,.16,1.88,dark);box(-5.06,ly-d/2-.23,.48,.53,.06,1.37,glass)
for yy in [-1.65,-.30,.75]:window(lx+w/2,yy,.65,.63,1.40,True)
box(lx,ly,2.85,w+.25,d+.25,.17,cream)
for j in range(3):
 yy=ly-1.13+j*1.13
 for xx,ww in [(lx,w+.21)]:
  vs=[(-ww/2,-.55,0),(ww/2,-.55,0),(ww/2,.55,0),(-ww/2,.55,0),(-ww/2,.55,.66),(ww/2,.55,.66)]
  obj('sawtooth',vs,[(0,3,2,1),(0,1,5,4),(1,2,5),(2,3,4,5),(3,0,4)],(xx,yy,3.04),'698e85')
 for k in range(8):
  xx=lx-w*.45+k*.62; box(xx,yy+.57,3.08,.50,.07,.48,glass)
 for k in range(11):
  xx=lx-w/2+k*w/10;beam((xx,yy-.55,3.07),(xx,yy+.55,3.74),.023,'bbbe9f')
# studio tools outdoor display boards
for i in range(2):
 x=-6.65+i*1.22;y=-3.12
 for dx in [-.30,.30]:beam((x+dx,y-.2,.01),(x+dx*.65,y,1.26),.034,wood);beam((x+dx,y+.32,.01),(x+dx*.65,y,1.26),.034,wood)
 box(x,y-.04,.47,.74,.07,.73,cream);box(x-.02,y-.09,.58,.52,.02,.42,'78a3a0');box(x+.07,y-.115,.58,.18,.01,.24,'c27e51')
# rear semi circular domed observatory and annex
ox,oy=-.7,3.65
box(ox,oy,0,3.8,3,.22,stone);box(ox,oy,.22,3.55,2.80,2.35,'c18961');box(ox,oy,2.56,3.88,3.04,.21,cream)
for xx in [ox-1.12,ox,ox+1.12]:window(xx,oy-1.42,.65,.60,1.23)
for yy in [oy-.85,oy+.65]:window(ox+1.79,yy,.67,.65,1.28,True)
cyl(ox,oy,2.76,1.45,.58,cream,24);cyl(ox,oy,3.23,1.51,.18,'84654a',24)
for i in range(24):
 a=2*pi*i/24;box(ox+1.445*cos(a),oy+1.445*sin(a),2.87,.036,.055,.29,wood,a)
for j in range(9):
 a1=pi/2*j/9;a2=pi/2*(j+1)/9;r1=1.53*cos(a1);r2=1.53*cos(a2);z1=1.36*sin(a1);z2=1.36*sin(a2)
 cyl(ox,oy,3.4+z1,r1,z2-z1,'669c8c',24,r2/r1)
 for k in range(12):
  a=2*pi*k/12;beam((ox+r1*cos(a),oy+r1*sin(a),3.4+z1),(ox+r2*cos(a),oy+r2*sin(a),3.4+z2),.019,'94b19a')
cyl(ox,oy,4.72,.065,.42,gold);ball(ox,oy,5.1,.1,'d7ad4b')
# restaurant, hip roof terracotta and hand-laid lines
rx,ry=5.25,1.02;w=4.25;d=3.35
box(rx,ry,0,w+.25,d+.25,.19,'d2b48d');box(rx,ry,.19,w,d,2.62,'f0c8a5');box(rx,ry,2.76,w+.25,d+.25,.17,cream)
rw=w+.65;rd=d+.57
v=[(-rw/2,-rd/2,0),(rw/2,-rd/2,0),(rw/2,rd/2,0),(-rw/2,rd/2,0),(-rw*.25,0,1.08),(rw*.25,0,1.08)]
obj('hip',v,[(0,1,5,4),(1,2,5),(2,3,4,5),(3,0,4),(3,2,1,0)],(rx,ry,2.89),'bf6953')
for sy in [-1,1]:
 for j in range(22):
  t=j/21;xx=rx-rw/2+t*rw;endx=rx+(t-.5)*rw*.5;beam((xx,ry+sy*rd/2,2.91),(endx,ry,3.99),.032,'d0815e')
beam((rx-rw*.25,ry,3.99),(rx+rw*.25,ry,3.99),.075,'b96348')
box(rx+1.2,ry+.5,3.2,.42,.49,1.07,'d89e80');box(rx+1.2,ry+.5,4.25,.52,.59,.11,cream)
for xx in [rx-1.35,rx,rx+1.35]:window(xx,ry-d/2,.39,.86,1.62)
for yy in [ry-.89,ry+.68]:window(rx+w/2,yy,.50,.73,1.45,True)
for j in range(16):
 xx=rx-w/2+(j+.5)*w/16;y=ry-d/2-.56;color=cream if j%2 else 'b95343'
 o=box(xx,y,2.13,w/16+.004,1.16,.08,color);o.rotation_euler.x=.27
 box(xx,y-.565,1.91,w/16+.004,.07,.15,color)
for xx in [rx-w/2+.09,rx+w/2-.09]:beam((xx,ry-d/2-1.08,.05),(xx,ry-d/2-1.08,2.10),.038,green)
# cafe chairs, outdoor umbrellas
def chair(x,y,angle):
 box(x,y,.36,.40,.39,.07,'ac6845',angle)
 for dx in [-.14,.14]:
  for dy in [-.13,.13]:
   X=x+dx*cos(angle)-dy*sin(angle);Y=y+dx*sin(angle)+dy*cos(angle);box(X,Y,.02,.045,.045,.35,dark)
 box(x-.17*sin(angle),y+.17*cos(angle),.40,.40,.065,.26,'bd7855',angle)
for i,(x,y) in enumerate([(3.2,-2.38),(5.0,-2.72),(6.8,-2.11),(7.9,.02)]):
 cyl(x,y,.015,.23,.075,dark);cyl(x,y,.08,.06,.53,dark);cyl(x,y,.61,.40,.09,'e0b878',24);cyl(x+.09,y,.7,.065,.15,cream);ball(x+.09,y,.88,.092,green)
 chair(x-.57,y,pi/2);chair(x+.57,y,-pi/2)
 if i in (0,2):
  cyl(x,y,.7,.032,1.27,wood);cyl(x,y,1.91,.77,.31,random.choice(['d8a947','c99e4a']),10,.05);ball(x,y,2.22,.045,cream)
for x,y in [(-8.1,1.8),(-4.6,4.65),(1.45,5.15),(8.15,3.9),(-7.85,-3.3),(2.3,3.6)]:tree(x,y,random.uniform(.77,1.08))
for x,y in [(-7.5,3.05),(-5.6,4.7),(2.2,4.8),(8.53,2.5),(-8.6,-1.0)]:cypress(x,y,random.uniform(2.1,3.24))
for x,y in [(-2.47,-1.95),(-6.93,-2.88),(3.02,-.85),(7.5,-.8),(.8,2.15),(-2.74,2)]:planter(x,y,.32)
# central fountain
fx,fy=-.75,-1.38
cyl(fx,fy,.03,1.07,.21,stone,24);cyl(fx,fy,.24,1,.16,cream,24);cyl(fx,fy,.40,.86,.025,'72a79e',24)
cyl(fx,fy,.42,.27,.53,'b99672',12,.67);cyl(fx,fy,.94,.44,.13,cream,16,1.33);cyl(fx,fy,1.08,.14,.31,stone,12,.6);ball(fx,fy,1.43,.115,cream)
# benches and streetlamps
for x,y in [(-3.08,-4.40),(.70,-4.35),(1.78,1.21)]:
 for i in range(3):box(x,y+i*.10,.39,1.1,.082,.075,wood)
 for j in [-.41,.41]:
  box(x+j,y+.1,.035,.08,.35,.37,dark);box(x+j,y+.24,.40,.065,.08,.38,dark)
 box(x,y+.25,.68,1.13,.07,.12,wood)
for x,y in [(-7.25,-4.58),(2.05,-3.85),(8.47,.42),(-3.12,1.78)]:
 cyl(x,y,.015,.14,.18,dark);cyl(x,y,.14,.055,1.60,dark,10,.80);cyl(x,y,1.72,.105,.07,dark);ball(x,y,1.93,.19,'ffedbf',(.83,.83,1.17));cyl(x,y,2.07,.18,.105,dark,8,.1)
# dock stairs and boats
for i in range(4):box(2,-6.05-.25*i,-.16-.16*i,2.8,.36,.2,stone)
for i in range(15):box(2.1+(i-7)*.36,-7.12,-.69,.345,1.10,.13,wood)
for x in [-.43,2.1,4.59]:
 for y in [-7.56,-6.69]:cyl(x,y,-1.12,.095,.7,'916c4f',9)
def boat(x,y,rot,sc=1):
 def part(xx,yy,z,aa,bb,hh,color):
  return box(x+(xx*cos(rot)-yy*sin(rot))*sc,y+(xx*sin(rot)+yy*cos(rot))*sc,z,aa*sc,bb*sc,hh*sc,color,rot)
 pts=[(-1.2,-.30),(.59,-.38),(1.2,0),(.59,.38),(-1.2,.30)]
 pts=[(x+(X*cos(rot)-Y*sin(rot))*sc,y+(X*sin(rot)+Y*cos(rot))*sc) for X,Y in pts];polygon(pts,-1.06,.25*sc,'bf6547','boat'+str(x));part(-.10,0,-.81,1.76,.53,.06,cream)
 part(-.20,0,-.75,.56,.42,.31,'a6c1ad');part(-.20,0,-.49,.65,.50,.06,cream)
boat(2.80,-8.24,.05,.92);boat(-11.0,1.8,-.60,.76)
# people
for x,y,angle,cc in [(-4.42,-3.58,.2,'b26c42'),(1.47,-2.40,.5,'d9a155'),(4.60,-4.00,2,'698b91'),(-2,1.45,2,'8d5b51'),(6.04,-2.74,3,'8d9b70')]:
 for q in [-.072,.072]:
  cyl(x+q,y,.03,.041,.26,'3d524c',7);box(x+q,y-.03,.02,.094,.135,.052,'574b3e')
 cyl(x,y,.28,.14,.25,cc,10,.72);ball(x,y,.66,.102,'bf8c68',(1,1,1.15));ball(x,y+.012,.716,.100,'5c4c38',(1,1,.7))
# delicate water streaks
for j in range(300):
 x=random.uniform(-31,31);y=random.uniform(-27,27)
 if -10.4<x<10.1 and -6.4<y<6.9:continue
 box(x,y,-1.091,random.uniform(.11,.64),.018,.006,random.choice(['a4c8b7','89bab1','a9cabc']),-.28)
# The waterfront district grows along the old quay. Units in metres, Z up.
def island(x,y,w,d,ch,ground,key):
 pts=[(x-w/2+ch,y-d/2),(x+w/2-ch,y-d/2),(x+w/2,y-d/2+ch),(x+w/2,y+d/2-ch),(x+w/2-ch,y+d/2),(x-w/2+ch,y+d/2),(x-w/2,y+d/2-ch),(x-w/2,y-d/2+ch)]
 polygon(pts,-1.12,.86,'af9d87',key+'quay');polygon(pts,-.26,.26,ground,key+'ground')
 for (xa,ya),(xb,yb) in zip(pts,pts[1:]+pts[:1]):
  ll=math.hypot(xb-xa,yb-ya);nn=max(1,round(ll/1.15))
  for j in range(nn):
   t=(j+.5)/nn;box(xa+t*(xb-xa),ya+t*(yb-ya),-.16,ll/nn-.025,.19,.19,'e8d4b1',math.atan2(yb-ya,xb-xa))
island(-19,7.5,13.8,26,2.05,'decba4','market')
island(19,7.4,13.9,26.2,2.05,'d8cba5','garden')
island(0,18.05,17.3,8.65,1.48,'e6ceb0','oldtown')
def label(txt,x,y,z,size,col):
 cu=b.data.curves.new('sign lettering','FONT');cu.body=txt;cu.align_x='CENTER';cu.align_y='CENTER';cu.size=size;cu.extrude=.007;cu.materials.append(mat(col))
 ob=b.data.objects.new('lettering',cu);s.collection.objects.link(ob);ob.location=(x,y,z);ob.rotation_euler.x=pi/2
 b.context.view_layer.objects.active=ob;ob.select_set(True);b.ops.object.convert(target='MESH');ob.select_set(False)
def segment(x1,y1,x2,y2,z,width,height,col):
 return box((x1+x2)/2,(y1+y2)/2,z,math.hypot(x2-x1,y2-y1),width,height,col,math.atan2(y2-y1,x2-x1))
def walkway(x1,y1,x2,y2,width):
 dx=x2-x1;dy=y2-y1;ll=math.hypot(dx,dy);nx=-dy/ll;ny=dx/ll;nn=int(ll/.55)
 segment(x1,y1,x2,y2,-.36,width,.35,'916d51')
 for i in range(nn):
  t=(i+.5)/nn;box(x1+t*dx,y1+t*dy,0,ll/nn-.018,width,.07,'cda67d',math.atan2(dy,dx))
 for ss in [-1,1]:
  bx=nx*(width*.5-.045)*ss;by=ny*(width*.5-.045)*ss
  segment(x1+bx,y1+by,x2+bx,y2+by,.60,.072,.075,'7c8064')
  for j in range(max(2,int(ll/1.3))+1):
   f=j/max(2,int(ll/1.3));cyl(x1+f*dx+bx,y1+f*dy+by,-.77,.055,1.47,'7c6a50')
walkway(-13.45,-2.8,-9.7,-2.8,1.6);walkway(9.45,-2.85,13.5,-2.85,1.6)
walkway(-1.9,6.6,-1.9,8.82,1.5);walkway(-1.9,12.81,-1.9,14.02,1.5)
# two main roadways and perpendicular connectors. Front highway 4 lanes.
asphalt='606d6c';line='e8e1bd';pave='dad1b8'
def deck(x,y,w,h):
 box(x,y,-.35,w,h,.43,'aa9b88');box(x,y,.08,w,h,.10,pave)
deck(0,10.8,50.5,4.65);deck(0,18.3,43,2.75)
box(0,10.8,.18,50.5,3.44,.07,asphalt)
box(0,18.3,.18,43,1.94,.07,asphalt)
for xx in [-19,19]:
 deck(xx,14.63,2.75,7.75);box(xx,14.63,.18,2.10,7.7,.078,asphalt)
 for yy in [11.5,12.55,13.6,14.65,15.7,16.75,17.8]:box(xx,yy,.265,.046,.53,.012,line)
# Mark road edges and lane divisions; leave junctions open.
for yy in [9.18,12.42]:
 for a,e in [(-25.25,-20.23),(-17.78,17.78),(20.23,25.25)]:box((a+e)/2,yy,.258,e-a,.044,.013,line)
for yy in [10.72,10.88]:box(0,yy,.255,50.0,.038,.013,'d5b375')
for i in range(-24,25):
 for yy in [9.96,11.64,18.3]:
  if abs(i) in [18,19,20] or (yy>15 and abs(i)>21):continue
  box(i,yy,.262,.48,.035,.012,line)
for x in [-21.0,17.1]:
 for i in range(13):box(x,9.29+i*.252,.272,.38,.095,.014,'ece8d4')
for x in [-24.25,24.25]: # road end turnarounds at water's edge
 cyl(x,10.8,.18,1.28,.09,asphalt,20);cyl(x,10.8,.27,.42,.08,pave,20);cyl(x,10.8,.35,.31,.10,'9ba77b',20)
# Highway bridge over the inner channel with pilings and graceful white railings.
for y in [8.55,13.05,17.02,19.58]:
 for x in [-10.4,-5.4,0,5.4,10.4]:
  if y>16 and abs(x)<8.7:continue
  box(x,y,-1.12,.42,.36,1.31,'ad9f8b')
 for l,r in ([(-12.6,-2.8),(-1.0,12.6)] if y<15 else [(-12.6,-8.3),(8.3,12.6)]):
  segment(l,y,r,y,.63,.09,.065,cream)
  for j in range(round(r-l)+1):
   xx=l+j/round(r-l)*(r-l);box(xx,y,.18,.065,.09,.50,'eee3cc')
for x in [-22,-14,-7,2,10,22]:
 y=12.76;cyl(x,y,.19,.051,1.60,'596d63');beam((x,y,1.74),(x,y-.29,1.94),.034,'596d63');box(x,y-.36,1.89,.17,.32,.055,'f4e0a4')
for x in [-19,19]:
 y=9.0;cyl(x,y,.18,.062,1.08,dark);box(x,y,1.19,.23,.19,.49,dark)
 for j,color in enumerate(['9b513d','c7a55f','69926d']):ball(x,y-.106,1.55-.13*j,.043,color)
def gable(x,y,w,d,h,col,roof):
 box(x,y,.02,w,d,h,col);box(x,y,h-.10,w+.16,d+.16,.18,cream)
 v=[(-w/2-.20,-d/2-.20,0),(w/2+.20,-d/2-.20,0),(w/2+.20,d/2+.20,0),(-w/2-.20,d/2+.20,0),(-w/2-.20,0,.90),(w/2+.20,0,.90)]
 obj('gable'+str(x)+str(y),v,[(0,1,5,4),(1,2,5),(2,3,4,5),(3,0,4)],(x,y,h+.05),roof)
 for j in range(max(7,int(w/.26))):
  xx=x-w/2+j*w/(max(7,int(w/.26))-1)
  for sg in [-1,1]:beam((xx,y+sg*(d/2+.20),h+.09),(xx,y,h+.97),.031,'bb9475')
 beam((x-w/2-.2,y,h+.96),(x+w/2+.2,y,h+.96),.059,'b38b65')
 for j in range(max(2,round(w/1.20))):
  xx=x-w*.36+j*w*.72/(max(2,round(w/1.2))-1);window(xx,y-d/2-.02,.52,.52,1.18)
 window(x+w/2,y,.56,.67,1.18,True)
# Market hall with open courtyard, clock and pergola stalls. 
gable(-20.8,4.16,6.9,2.85,2.45,'e0a275','9a765c')
box(-20.8,2.66,1.76,4.38,.19,.52,'3c6c60');label('HARBOUR MARKET',-20.8,2.545,2.014,.315,'f3e2bc')
cyl(-20.8,4.16,3.34,.40,.71,cream,8);cyl(-20.8,4.16,4.05,.51,.49,'6c917e',8,.025)
def stall(x,y,k):
 w=1.92;d=1.48
 for sx in [-1,1]:
  for sy in [-1,1]:box(x+sx*.82,y+sy*.51,.02,.068,.068,1.44,wood)
 box(x,y-.26,.22,w-.08,.84,.54,'a97245');box(x,y-.26,.73,w,.92,.12,'d4a978')
 for i in range(9):
  X=x-w/2+(i+.5)*w/9;color=cream if i%2==0 else k
  for sy in [-1,1]:
   o=box(X,y+sy*.40,1.62,w/9+.005,.86,.065,color);o.rotation_euler.x=-sy*.31
  box(X,y-.806,1.38,w/9+.001,.07,.18,color)
 for j in range(3):
  xx=x-.57+j*.56;box(xx,y-.35,.85,.47,.50,.125,'b7915e')
  for row in range(2):
   for col in range(3):
    ball(xx-.14+col*.14,y-.48+row*.17,1,.089,['b65f36','aeba67','dca740'][j],(.95,1,.84))
for i,(x,y) in enumerate([(-23.6,.60),(-20.9,.57),(-18.25,.44),(-22.35,-2.1),(-19.24,-2.45),(-15.5,1.68)]):stall(x,y,['af5c49','759589','d0a04c'][i%3])
for x in [-23.5,-21.35,-18.6,-16.0]:
 for j in range(2):
  box(x+.53*j,6.22,.01,.46,.54,.39,'b48954');box(x+.53*j,6.22,.41,.44,.51,.06,'d0a370')
for x,y in [(-24.0,2.65),(-14.2,4.4),(-15.1,-3.1),(-23.1,-3.95),(-22,7.42),(-14.6,7.85)]:tree(x,y,.83)
# Sunken garden with rotunda, walking lanes and a bus depot shelter.
for x,y,w,d in [(17.8,1.3,6.7,3.2),(22.8,.7,2.2,6.1),(16.9,5.4,5.6,1.8),(21.8,5,2.7,2.3)]:
 box(x,y,.006,w,d,.095,'96aa79')
for xx in [15.7,16.9,18.1,19.3,20.5,21.7]:box(xx,3.67,.006,1.12,1.06,.015,'e6d6b5')
def pavilion(x,y):
 cyl(x,y,.02,1.8,.23,stone,12);cyl(x,y,.24,1.57,.13,cream,12)
 for j in range(8):
  a=2*pi*j/8;xx=x+cos(a)*1.32;yy=y+sin(a)*1.32;cyl(xx,yy,.35,.073,1.69,'f0d3a1')
 cyl(x,y,2.02,1.64,.14,cream,8);cyl(x,y,2.15,1.95,1.04,'709783',8,.15);cyl(x,y,3.17,.27,.17,gold,8,.35);ball(x,y,3.39,.11,gold)
pavilion(18.0,1.4)
for x,y,sz in [(14.2,-.3,1.02),(14.5,2.5,.98),(22.5,-1.5,1.11),(22.5,1.3,1.12),(21.75,5.5,1),(15.6,5.6,.81),(24.0,4.8,.95)]:tree(x,y,sz)
for i in range(22):
 x=15.2+(i%11)*.5;y=-2.31+(i//11)*.36;ball(x,y,.25,.26,'718844',(1,1,.78));ball(x,y,.37,.145,['c48071','e8b55d','dab0aa'][i%3])
# Bus shelters, a station building and clock in transit district.
gable(21.99,15.05,3.90,2.70,2.20,'d9b57f','698c85')
box(21.99,13.62,1.71,2.46,.15,.46,'3d6c64');label('FERRY STATION',21.99,13.53,1.94,.22,cream)
for cx in [13.85,16.0]:
 for xx in [cx-.82,cx+.82]:
  box(xx,13.24,.19,.07,.07,1.10,dark)
 box(cx,13.66,1.30,2.10,.95,.12,'498375')
 box(cx,13.83,.55,1.55,.18,.10,'aa7753')
 box(cx,13.98,.32,1.58,.09,.82,'9fbdaf')
cyl(12.64,13.19,.20,.055,1.48,dark);box(12.64,13.19,1.51,.40,.13,.50,'377a74');label('BUS',12.64,13.112,1.76,.119,cream)
# A pair of low-rise townhouses on the old town island.
for i,(x,w,h,col,rcol) in enumerate([(-6.7,2.5,2.52,'e3c28e','a66753'),(-3.75,2.7,3.0,'c89279','707b73'),(-.55,3.1,2.64,'aac2a5','b1765a'),(2.8,3.08,3.28,'ead5a7','8f7970'),(6.24,2.82,2.66,'bb846a','92735a')]):
 gable(x,16.12,w,2.4,h,col,rcol)
 if i%2:box(x-.64,16.3,h+.25,.32,.36,1.05,terra)
 for j in range(3):box(x-.74+j*.70,14.80,.09,.46,.26,.40,wood);ball(x-.74+j*.70,14.8,.56,.23,green)
for x in [-7.64,-5.25,-2.2,.9,4.35,7.7]:
 cypress(x,20.17,2.4+random.random())
for x,y in [(-23.8,15.95),(-22.4,14.65),(-14.75,16.03),(-14.7,14.37),(15.48,16.30),(24.2,17.00)]:tree(x,y,.82)
# People by the market and park
def figure(x,y,col):
 for dx in [-.075,.075]:cyl(x+dx,y,.03,.045,.29,dark,7)
 cyl(x,y,.28,.142,.29,col,9,.78);ball(x,y,.68,.12,'be8c6c');ball(x,y+.012,.741,.108,'685038',(1,1,.71))
for x,y,col in [(-22,-.86,'728694'),(-22.64,-.49,'d49a56'),(-17.29,-1.21,'9a6d68'),(-20.10,1.45,'578a79'),(-14,0,'a97e4d'),(17.70,4.04,'b57666'),(18.38,-1.0,'b28f55'),(13.45,13.41,'799194'),(15.73,13.31,'bb8255'),(21.15,-2.89,'78909b')]:figure(x,y,col)

# Penang-inspired art quarter, across the blue design bridge.
web_district_objects=set(s.objects)
island(.05,-20.30,16.40,12.30,1.90,'e7c5a4','artquarter')
# Painted floor mosaic and pedestrian approach to the covered five-foot way.
for length,xx,yy,ww in [(7.2,-3.70,-17.80,1.90),(10.65,1.00,-21.90,1.60)]:
 if xx<0:box(xx,yy,.012,ww,length,.042,'dfb48d')
 else:box(xx,yy,.012,length,ww,.042,'dfb48d')
for j in range(15):
 xx=-4.5+j*.73
 for i in [-1,1]:
  box(xx,-21.9+i*.7,.057,.22,.22,.013,'608d87',pi/4)
# Carved arcade arch. Each voussoir is a solid tapered stone in the mesh.
def arch(x,y,base,r,thick,depth,col):
 for k in range(12):
  lo=pi*k/12;hi=pi*(k+1)/12
  quad=[(r*cos(lo),r*sin(lo)),((r+thick)*cos(lo),(r+thick)*sin(lo)),((r+thick)*cos(hi),(r+thick)*sin(hi)),(r*cos(hi),r*sin(hi))]
  vv=[(a,yy,zz) for yy in [-depth/2,depth/2] for a,zz in quad]
  obj('arch'+str((k,r,thick,depth)),vv,[(0,1,2,3),(7,6,5,4),(3,2,6,7),(1,0,4,5),(0,3,7,4),(2,1,5,6)],(x,y,base),col)
def shutter(x,y,z):
 box(x,y,z,.42,.115,.93,'356762');box(x,y-.072,z+.09,.34,.035,.77,'4d8c81')
 for k in range(6):box(x,y-.099,z+.15+k*.104,.33,.027,.035,'8db9a0')
def shophouse(x,y,w,h,col,rcol,cream2):
 front=y-1.53
 box(x,y,.05,w,3.06,h,col)
 # Clay-trimmed arcade is a full open-sided shaded gallery.
 box(x,front-.57,.08,w,1.14,.12,'d6a378');box(x,front-.56,2.15,w,1.28,.18,cream2)
 r=w*.202
 for k in [-1,1]:
  X=x+k*w*.245
  box(X,front-.05,.24,.75,.09,1.40,'305d58');box(X,front-.108,.40,.49,.04,.99,'739b90')
  arch(X,front-1.12,1.51,r,.14,.26,cream2)
  for side in [-1,1]:
   P=X+side*(r+.066);box(P,front-1.12,.18,.145,.24,1.40,cream2);box(P,front-1.12,.18,.24,.32,.20,'c49f73');box(P,front-1.12,1.46,.25,.32,.10,cream2)
  # paired louvered shutters flanking recessed upper windows
  for z in ([2.69,4.44] if h>5.5 else [2.72]):
   box(X,front-.052,z,.63,.125,1.02,'2f625f');box(X,front-.128,z+.09,.47,.045,.87,'759f9d')
   shutter(X-.47,front-.10,z+.05);shutter(X+.47,front-.10,z+.05)
   box(X,front-.17,z-.09,1.21,.27,.10,cream2);box(X,front-.10,z+1.05,1.23,.19,.095,cream2)
 for z in [2.33,h-.09]:box(x,y,z,w+.15,3.21,.12,cream2)
 # Painted frieze, stepped parapet and ridge over roof.
 box(x,front-.09,h+.08,w+.12,.26,.46,col)
 for k in range(5):
  xx=x+(k-2)*w*.17;o=box(xx,front-.24,h+.21,.18,.05,.18,rcol);o.rotation_euler.y=pi/4
 box(x,front-.09,h+.51,w+.27,.30,.11,cream2)
 for j in range(3):
  box(x,front-.075,h+.60+j*.16,w*(.65-.165*j),.24,.16,[rcol,col,cream2][j])
 box(x,y+.14,h+.04,w-.05,2.56,.11,rcol)
 for j in range(13):
  xx=x-w*.46+j*w*.92/12;box(xx,y+.13,h+.15,.045,2.48,.04,'ba8869')
 for yy in [y-.65,y+.56]:
  window(x+w/2,yy,2.76,.56,.91,True)
shophouse(-.62,-18.42,3.53,4.38,'e5a68c','a86a58','ffe0b0')
shophouse(2.52,-17.32,2.67,4.65,'e2cb95','6c9b87','ffebc6')
shophouse(5.34,-16.94,2.84,6.17,'a2b4a2','5c897e','f6dea8')
# Bold hand-painted motifs on a freestanding graphic wall, and a stepped gallery.
box(-6.05,-17.51,.03,2.52,2.73,2.76,'cf8c74')
box(-6.05,-17.55,2.74,2.72,2.91,.14,'fed9ae')
for j in range(3):box(-6.05,-18.84,2.87+j*.18,2.65-.55*j,.36,.18,['75a097','f4bd81','e9d4a2'][j])
box(-6.05,-18.90,.50,1.90,.10,1.73,'f4cd9d')
for j in range(5):
 x=-6.78+j*.36
 box(x,-18.97,.55,.26,.055,1.49-j*.21,['2b706f','cd735c','e2ad53','416b68','b96d59'][j])
label('PRINT GALLERY',-.63,-20.105,2.45,.275,'184b4e')
# Garden, street-level gallery plinths and daybeds along the waterfront.
for x,y in [(1.0,-24.0),(3.8,-23.75),(5.83,-21.40),(-5.30,-22.15)]:
 cyl(x,y,.035,.49,.20,'e0bb98',16);cyl(x,y,.22,.36,.20,'e9caa1',12)
 ball(x,y,.77,.36,'398780',(.55,1,1.4));ball(x+.12,y,.99,.20,'c97859')
def palm(x,y,h,n=7):
 # Curved trunk and folded, pointed fronds with pinnate leaflets.
 basep=Vector((x,y,.16));top=Vector((x+.18,y+.07,h))
 for j in range(8):
  p=basep.lerp(top,j/8);q=basep.lerp(top,(j+1)/8)
  beam(p,q,.15-.04*j/8,'a4865a');cyl(*p,.158-.03*j/8,.032,'8d7653',10)
 for k in range(n):
  a=2*pi*k/n+.27;rad=Vector((cos(a),sin(a),0));tang=Vector((-sin(a),cos(a),0))
  end=top+rad*1.63+Vector((0,0,-.38));mid=top+rad*.73+Vector((0,0,.42))
  beam(top,mid,.047,'759353');beam(mid,end,.035,'62874e')
  for j in range(6):
   u=(j+.48)/6;p=top.lerp(mid,u*2) if u<.5 else mid.lerp(end,(u-.5)*2)
   width=.34*sin(pi*(.10+.81*u))+.055
   for side in [-1,1]:
    tip=p+tang*side*width+rad*(.15+.18*u)+Vector((0,0,-.18));p2=p+rad*.21
    points=[tuple(p-top),tuple(tip-top),tuple(p2-top)]
    obj('palm-leaf'+str((x,y,k,j,side)),points,[(0,1,2),(2,1,0)],top,['3e7854','548b5c','739454'][(j+k)%3])
 for j in range(3):ball(x+.2+random.uniform(-.11,.11),y+random.uniform(-.12,.12),h-.16,.11,'946d45')
for x,y,h in [(-6.35,-21.15,3.75),(5.95,-23.40,4.24),(-2.46,-24.37,3.77),(6.75,-19.66,4.10)]:palm(x,y,h)
for x,y in [(-2.62,-19.65),(1.12,-19.17),(3.95,-18.55),(6.50,-18.20)]:planter(x,y,.29)
for x,y,col in [(-3.62,-15.7,'8c7361'),(-2.76,-21.55,'d6a65a'),(2.67,-22.20,'778b75'),(-4.98,-20.11,'a86459')]:figure(x,y,col)

# Place the entire Penang quarter beyond the open-water channel as one authored district.
art_offset=Vector((-9.55,-31.70,0.))
for element in set(s.objects)-web_district_objects:
 element.location+=art_offset

# Build a solid, cobalt-blue deck which rises only a step above the two promenades.
web_landing=Vector((-3.70,-5.72,.10))
art_landing=Vector((-3.70,-14.45,.10))+art_offset
direction=(web_landing-art_landing).normalized()
crosswise=Vector((-direction.y,direction.x,0.))
deck_center=(web_landing+art_landing)*.5;deck_width=5.20
deck_length=(web_landing-art_landing).length
def deck_strip(a,e,offset,width,z,height,color):
 start=a+crosswise*offset;end=e+crosswise*offset
 return segment(start.x,start.y,end.x,end.y,z,width,height,color)
deck_strip(art_landing,web_landing,0,deck_width,-.68,.68,'284b65')
deck_strip(art_landing,web_landing,0,deck_width,.0,.10,'175ca2')
for side in [-1,1]:
 deck_strip(art_landing,web_landing,side*2.28,.48,.10,.025,'3e83b2')
 deck_strip(art_landing,web_landing,side*2.0,.055,.105,.012,'ecf6ef')
 deck_strip(art_landing,web_landing,side*2.56,.090,.10,.16,'8db9c4')
 deck_strip(art_landing,web_landing,side*2.54,.055,.49,.05,'5992aa')
 for k in range(16):
  anchor=art_landing.lerp(web_landing,k/15)+crosswise*side*2.54
  cyl(anchor.x,anchor.y,.21,.040,.325,'4883a2',8)
for k in range(1,8):
 p=art_landing.lerp(web_landing,k/8)
 for side in [-1,1]:
  anchor=p+crosswise*side*1.92
  cyl(anchor.x,anchor.y,-1.12,.24,.67,'67848b',12,.88)
# Physically flat white road paint. Compensate for foreshortening within the plane so the
# cap letters retain a clear silhouette in the starting orthographic view.
painted_run=deck_length-9.65;letter_height=3.1
paint_center=deck_center+direction*2.65
def paint_bridge_title():
 from mathutils import Matrix
 from pathlib import Path
 view_dir=Vector((36.,-56.925,40.95)).normalized()
 view_right=Vector((-view_dir.y,view_dir.x,0)).normalized();view_up=view_dir.cross(view_right)
 baseline_2d=Vector((view_right.dot(direction),view_up.dot(direction)))
 cross_2d=Vector((view_right.dot(crosswise),view_up.dot(crosswise)))
 upright=crosswise-direction*cross_2d.dot(baseline_2d)/baseline_2d.length_squared
 cu=b.data.curves.new('bridge road paint','FONT');cu.body='GRAPHICS DESIGN - WEB DESIGN';cu.align_x='CENTER';cu.align_y='CENTER'
 fontpath=Path('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf')
 if fontpath.is_file():cu.font=b.data.fonts.load(str(fontpath))
 cu.materials.append(mat('ffffff'));ob=b.data.objects.new('painted bridge lettering',cu);s.collection.objects.link(ob)
 b.ops.object.select_all(action='DESELECT');ob.select_set(True);b.context.view_layer.objects.active=ob;b.ops.object.convert(target='MESH');ob.select_set(False)
 verts=ob.data.vertices;left=min(v.co.x for v in verts);right=max(v.co.x for v in verts);low=min(v.co.y for v in verts);high=max(v.co.y for v in verts)
 for v in verts:
  u=(v.co.x-(left+right)*.5)*painted_run/(right-left)
  n=(v.co.y-(low+high)*.5)*letter_height/(high-low)
  v.co=direction*u+upright*n
 ob.location=(paint_center.x,paint_center.y,.125)
paint_bridge_title()
deck_label_center=Vector((paint_center.x,paint_center.y,.125))
deck_label_ends=[list(deck_label_center-direction*painted_run*.5),list(deck_label_center+direction*painted_run*.5)]

# lighting
s.world=b.data.worlds.new('Sky');s.world.use_nodes=True;s.world.node_tree.nodes['Background'].inputs[0].default_value=(.82,.88,1,1);s.world.node_tree.nodes['Background'].inputs[1].default_value=.62
b.ops.object.light_add(type='AREA', location=(-10,-14,23));light=b.context.object;light.data.energy=4250;light.data.shape='DISK';light.data.size=9;light.data.color=(1,.88,.68);light.rotation_euler=((Vector((0,0,0))-light.location).to_track_quat('-Z','Y')).to_euler()
b.ops.object.light_add(type='SUN',location=(0,0,10));sun=b.context.object;sun.data.energy=2.1;sun.data.angle=.15;sun.data.color=(1,.91,.77);sun.rotation_euler=(.58,-.52,-.12)
b.ops.object.camera_add(location=(36.49,-70.045,42.35));c=b.context.object;target=Vector((.49,-13.12,1.40));c.rotation_euler=(target-c.location).to_track_quat('-Z','Y').to_euler();c.data.type='ORTHO';c.data.ortho_scale=88.4;s.camera=c
s.render.engine='CYCLES';s.cycles.samples=18;s.cycles.use_denoising=False;s.render.resolution_x=2200;s.render.resolution_y=1320;s.render.resolution_percentage=100;s.render.threads_mode='FIXED';s.render.threads=6
s.view_settings.view_transform='AgX';s.view_settings.look='AgX - Medium High Contrast'
b.context.view_layer.update()
def proj(xyz):
 p=world_to_camera_view(s,c,Vector(xyz));return [round(p.x,4),round(1-p.y,4)]

from pathlib import Path
import array
dest=Path(__file__).resolve().parents[1]/'public'
dest.mkdir(parents=True,exist_ok=True)
pins=[(lx,ly,3.8),(rx,ry,4.10),(ox,oy,5.12),(-20.8,4.16,4.60),(21.99,15.05,3.35),(2.8,16.12,4.45),tuple(Vector((2.52,-17.32,5.50))+art_offset)]
prom=[(-5,-3.75,.02),(-2.5,-3.7,.02),(.9,-3.2,.02),(3.2,-3.7,.02),(5,-3.8,.02)]
def route(points,z):return [[x,y,z] for x,y in points]
roads=[
 route([(-18.50,9.56),(17.73,9.56),(18.64,9.90),(19.43,10.87),(19.50,11.58),(19.50,17.84),(19.21,18.43),(18.66,18.75),(-18.94,18.75),(-19.32,18.36),(-19.50,17.91),(-19.50,10.86),(-19.26,10.03)],.28),
 route([(18.08,12.03),(-17.92,12.03),(-18.29,12.25),(-18.48,12.72),(-18.48,17.41),(-18.15,17.75),(-17.76,17.85),(17.82,17.85),(18.19,17.70),(18.47,17.19),(18.47,12.61),(18.32,12.25)],.28)
]
walks=[
 route([(-22.6,-1.0),(-17.0,-1.0),(-16,-2.8),(-13.2,-2.8),(-9.65,-2.8),(-8.9,-3.15),(-9.65,-2.6),(-13.2,-2.55),(-17.1,-2.55),(-18,-.8),(-22.6,-.75)],.08),
 route([(7.55,-3.40),(9.4,-2.85),(13.48,-2.85),(15,-3.16),(20.38,-3.1),(21.70,-2.83),(20.37,-3.36),(15,-3.43),(13.46,-3.12),(9.4,-3.06)],.08),
 route([(12.7,13.28),(17.2,13.28),(17.5,14.13),(16.56,15.44),(16.1,15.7),(15.58,15.26),(17.12,14.04),(16.96,13.53),(12.85,13.53)],.22),
 route([(-7.2,14.15),(-2,14.15),(-1.9,12.83),(-1.9,12.68),(1.5,12.69),(-1.65,12.91),(-1.65,14.41),(-7.2,14.41)],.22)
]
data={'target':list(target),'camera':list(c.location),'span':c.data.ortho_scale,'resolution':[2200,1320],'pinsWorld':pins,'pinsImage':[proj(p) for p in pins],'promenade':prom,'roads':roads,'walks':walks,'bridges':[route([(-13.45,-2.8),(-9.7,-2.8)],.08),route([(9.45,-2.85),(13.5,-2.85)],.08)]}
# Keep the map character, pedestrian circuit and interactive paint aligned to the geometry.
art_corridor=Vector((-3.70,-21.80,.10))+art_offset
art_door=Vector((-.62,-21.80,.10))+art_offset
data['designBridge']=[[-5,-3.75,.02],[-3.70,-4.65,.10],list(web_landing),list(web_landing.lerp(art_landing,.25)),list(deck_center),list(web_landing.lerp(art_landing,.75)),list(art_landing),list(art_corridor),list(art_door)]
data['designSign']=list(deck_label_center)
data['deckLabelEnds']=deck_label_ends
data['deckWidth']=deck_width
data['deckLetterHeight']=letter_height
pedestrian_lane=crosswise*2.24
walks.append([[-4.25,-4.50,.10],list(web_landing+pedestrian_lane),list(art_landing+pedestrian_lane),list(art_landing+Vector((0,-1.05,0))),list(art_corridor),list(art_door),list(art_corridor+Vector((.48,0,0))),list(art_landing+Vector((.52,-1.05,0))),list(art_landing-pedestrian_lane),list(web_landing-pedestrian_lane),[-3.50,-4.48,.10]])
(dest/'district.json').write_text(json.dumps(data,indent=2))
client_data = dict(data)
client_data['aspect'] = data['resolution'][0] / data['resolution'][1]
client_data['webEntry'] = len(data['designBridge']) - 1
client_data['promenade'] = list(reversed(data['designBridge'][1:])) + list(data['promenade'])
(dest/'map-data.js').write_text('const MAP='+json.dumps(client_data,separators=(',',':'))+';\n')

out=array.array('f')
for o in s.objects:
 if o.type!='MESH':continue
 me=o.data;me.calc_loop_triangles()
 world=o.matrix_world;norm=world.to_3x3().inverted_safe().transposed()
 color=me.materials[0].name
 rgb=[int(color[n:n+2],16)/255 for n in (0,2,4)]
 for tri in me.loop_triangles:
  normal=norm@me.polygons[tri.polygon_index].normal;normal.normalize()
  for vid in tri.vertices:
   p=world@me.vertices[vid].co;out.extend((*p,*normal,*rgb))
with open(dest/'world.bin','wb') as f:out.tofile(f)

# Render a conservative orthographic scene depth buffer for moving overlays.
import numpy as np
dw,dh=1000,600
mesh=np.frombuffer(out,dtype=np.float32).reshape((-1,3,9))[:,:,:3]
cam=np.array(c.location)-np.array(target);cam/=np.linalg.norm(cam)
vright=np.cross([0.,0.,1.],cam);vright/=np.linalg.norm(vright);vup=np.cross(cam,vright)
v=mesh-np.array(target)
px=dw*.5+v@vright*(dw/c.data.ortho_scale)
py=dh*.5-v@vup*(dw/c.data.ortho_scale)
pz=v@cam*128
depth=np.full((dh,dw),-32000,dtype=np.int16)
for x,y,z in zip(px,py,pz):
 x0=max(0,int(np.floor(x.min())));x1=min(dw,int(np.ceil(x.max()))+1)
 y0=max(0,int(np.floor(y.min())));y1=min(dh,int(np.ceil(y.max()))+1)
 if x1<=x0 or y1<=y0:continue
 ax,bx=x[1:]-x[0];ay,by=y[1:]-y[0];det=ax*by-ay*bx
 if abs(det)<1e-8:continue
 yy,xx=np.ogrid[y0:y1,x0:x1]
 xx=xx+.5-x[0];yy=yy+.5-y[0]
 u=(xx*by-yy*bx)/det;t=(ax*yy-ay*xx)/det
 hit=(u>=0)&(t>=0)&(u+t<=1)
 region=depth[y0:y1,x0:x1]
 vals=np.rint(z[0]+u*(z[1]-z[0])+t*(z[2]-z[0]))
 np.maximum(region, np.where(hit,vals,-32000).astype(np.int16),out=region)
depth.tofile(dest/'terrain-depth.bin')

s.render.image_settings.file_format='WEBP';s.render.image_settings.quality=90
s.render.filepath=str(dest/'world.webp')
b.ops.render.render(write_still=True)

s.render.resolution_x=5500;s.render.resolution_y=3300
s.render.threads=8;s.cycles.samples=14
s.render.image_settings.quality=88
s.render.filepath=str(dest/'detail.webp')
b.ops.render.render(write_still=True)
