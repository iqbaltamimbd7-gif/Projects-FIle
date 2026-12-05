"""Three handcrafted standalone creative neighborhoods. Origin is centered in the ground plane."""
def paving(x0,x1,y0,y1,tone):
 for j in range(round((y1-y0)/.7)):
  for i in range(round((x1-x0)/.87)):
   if (i+3*j)%7 in (0,1):
    box(x0+i*.87+.3*(j%2),y0+j*.7,.006,.74,.54,.012,tone)
def quay_rail(x,y,length):
 for i in range(int(length)+1):cyl(x+i*length/int(length),y,.01,.052,.55,'7b887d',9)
 box(x+length/2,y,.50,length,.063,.056,'849284')
def sign_panel(x,y,z,title,w,background='355e59'):
 box(x,y,z,w,.11,.49,background);label(title,x,y-.067,z+.26,.245,'ffebcf')
def planter_box(x,y,length,palette):
 box(x,y,.015,length,.47,.39,'ae8c64')
 for j in range(round(length/.32)):
  xx=x-length*.43+j*length*.86/max(1,round(length/.32)-1)
  ball(xx,y,.53,.24,palette[j%len(palette)],(1.11,.85,.75))
def make_print():
 island(0,0,16.0,12.0,1.80,'dfcbb0','pressyard');paving(-6,4,-4.7,-2.1,'e8d6b6')
 # An old brick letterpress factory. Three steep north-light roof ridges and cast-iron lintels.
 x=-.50;y=1.15;w=7.0;d=4.0;base=3.31;brick='b9775c';iron='536f65'
 box(x,y,.02,w+.34,d+.34,.22,stone);box(x,y,.24,w,d,3.00,brick)
 for k in range(7):
  xx=x-w/2+.26+k*(w-.52)/6;box(xx,y-d/2-.065,.24,.21,.20,2.87,'c58a6b');box(xx,y-d/2-.115,2.67,.31,.21,.16,'e3c29e')
 for k in range(5): window(x-2.73+k*1.35,y-d/2-.01,.79,.80,1.43)
 for k in range(3): window(x+w/2,y-1.42+k*1.30,.77,.68,1.46,True)
 box(x,y,3.15,w+.27,d+.27,.19,'f0ccb1')
 for j in range(3):
  X=x-w/2+(j+.5)*w/3;ww=w/3;dd=d+.25
  vs=[(-ww/2,-dd/2,0),(ww/2,-dd/2,0),(ww/2,dd/2,0),(-ww/2,dd/2,0),(ww/2,-dd/2,.88),(ww/2,dd/2,.88)]
  obj('factory roof',vs,[(0,1,4),(0,4,5,3),(1,2,5,4),(2,3,5),(0,3,2,1)],(X,y,base),'738a80')
  for jj in range(9):
   yy=y-dd*.46+jj*dd*.92/8;beam((X-ww*.5,yy,base+.01),(X+ww*.5,yy,base+.90),.034,'9cada0')
  for jj in range(4):
   yy=y-dd*.36+jj*dd*.72/3;box(X+ww*.5+.018,yy,base+.12,.042,.76,.58,'9fc6bd')
 sign_panel(x,y-d/2-.13,2.59,'INK & PAPER',3.5,'394e48')
 # Buff-brick chimney with deep flue and banded crown.
 box(-5.14,2.98,.0,.99,.99,.35,'aa785c')
 cyl(-5.14,2.98,.34,.44,4.71,'bc876a',12,.70);cyl(-5.14,2.98,4.91,.42,.20,'d4a786',12);cyl(-5.14,2.98,5.10,.37,.17,'ac7659',12);cyl(-5.14,2.98,5.27,.25,.03,'534c43',12)
 for zz in [1.53,2.93,4.3]:cyl(-5.14,2.98,zz,.405-(zz-1.53)*.028,.067,iron,12)
 # An actual tabletop press with long steel rollers, feed table and flywheel.
 px,py=3.95,-2.53
 box(px,py,.03,2.80,1.27,.16,'c8af89');box(px,py,.19,1.30,.97,.74,'46796e')
 for xx in [px-.55,px+.55]:box(xx,py, .90,.15,.94,.54,'4e8175')
 for yy,zz,co in [(py-.22,1.08,'6f776a'),(py+.14,1.32,'a77c4d')]:
  beam((px-.66,yy,zz),(px+.66,yy,zz),.17,co)
 box(px+1.05,py, .92,.74,.84,.085,wood);box(px+1.04,py,.999,.45,.61,.023,'fff0c8')
 for rad in [.46,.36]:
  objw=cyl(px-.75,py,1.02,rad,.075,'425f55',32);objw.rotation_euler.y=pi/2
 for j in range(7):
  a=j*2*pi/7;beam((px-.8,py,1.02),(px-.8,py+.40*cos(a),1.02+.40*sin(a)),.026,'baa27b')
 for i,co in enumerate(['c4a335','a75869','4b8190']):
  xx=-4.91+i*1.29;gallery_graph(xx,-2.00,.52,1.09,1.49,[co,'e8c399','58747c','d19766'])
  beam((xx,-1.77,.01),(xx,-1.97,2.05),.052,wood)
 for x,y,r in [(-6.0,.1,.92),(5.6,1.86,.94),(4.45,3.98,.84),(-3.92,4.72,.72)]:tree(x,y,r)
 planter_box(-3.8,-3.3,2.0,['829056','9c9d61']);bench(1.3,-4.2);lamp(5.99,-3.63);cypress(-6.82,2.11,2.7)
 figure(-1.90,-2.69,'719388');figure(2.2,-2.05,'c49169');quay_rail(-6.8,-4.91,2.7)

def make_photo():
 island(0,0,15.8,12.2,2.0,'d9d5c7','photoquay')
 # A small modernist light pavilion, with an octagonal glass exhibit room and a roof lantern.
 cx=-.42;cy=1.36;r=2.65
 cyl(cx,cy,.04,r+.53,.23,'b7b7ac',32);cyl(cx,cy,.27,r+.29,.13,'e0d7c2',32)
 cyl(cx,cy,.4,r,2.26,'698e93',12)
 for j in range(12):
  a=j*2*pi/12;tx=cx+r*cos(a);ty=cy+r*sin(a)
  cyl(tx,ty,.40,.079,2.36,'d4d5c8',9)
  a2=(j+1)*2*pi/12
  for z in [.65,2.17]:
   beam((tx,ty,z),(cx+r*cos(a2),cy+r*sin(a2),z),.038,'aec1b9')
 cyl(cx,cy,2.65,r+.31,.20,'dfd5bd',12);cyl(cx,cy,2.84,r+.46,.29,'648780',12,.92)
 cyl(cx,cy,3.13,r*.86,.16,'829d95',12,.65)
 cyl(cx,cy,3.28,1.22,.38,'c4c8ba',12,.99);cyl(cx,cy,3.64,1.59,.60,'7caaa4',12,.18);cyl(cx,cy,4.22,.30,.12,'d0bd91',12,.36)
 for j in range(12):
  a=2*pi*j/12;beam((cx+1.59*cos(a),cy+1.59*sin(a),3.67),(cx+.28*cos(a),cy+.28*sin(a),4.23),.028,'cbd0bc')
 # Inner-image aperture sculpture faces the visitor; a seven-blade iris around a smoky lens.
 ex,ey=-.42,-1.34
 box(ex,ey,.07,3.15,.25,.23,'d0bfaa');box(ex,ey,.28,2.75,.28,2.05,'587175')
 def disc(y,z,r,h,col,n=40):
  o=cyl(ex,y,z,r,h,col,n);o.rotation_euler.x=pi/2
 disc(ey-.13,1.36,.96,.19,'d9cead');disc(ey-.32,1.36,.85,.15,'425c64');disc(ey-.47,1.36,.71,.07,'779398')
 for k in range(7):
  a=2*pi*k/7;pts=[(.62*cos(a+t),.62*sin(a+t)) for t in [0,.83]]
  p=[(pts[0][0],0,pts[0][1]),(pts[1][0],0,pts[1][1]),(.29*cos(a+.98),0,.29*sin(a+.98)),(.29*cos(a+.11),0,.29*sin(a+.11))]
  obj('iris'+str(k),p,[(0,1,2,3),(3,2,1,0)],(ex,ey-.55,1.36),['516a6b','52646a','536970'][k%3])
 disc(ey-.557,1.36,.28,.025,'334854')
 # The waterfront combines a photo walk, stone seating and freestanding framed prints.
 for i,(xx,yy) in enumerate([(-4.81,-1.66),(-4.0,-2.80),(3.34,-2.73),(4.78,-1.60)]):
  box(xx,yy,.04,1.04,.43,.13,'b9b5aa');box(xx,yy,.16,.09,.12,.66,'586d6c')
  gallery_graph(xx,yy-.05,.73,1.32,1.02,[['90aaa0','e3c4a3','a88377','789191'],['bc9aa0','788c92','d8ba8d','73928c'],['8da8a1','c6a787','8b8e8a','b98369'],['c4b1aa','7b9894','ac918c','6a7e86']][i])
 for xx,yy in [(3.21,2.17),(-4.47,2.55),(4.62,.80),(-1.98,4.81)]:cypress(xx,yy,random.uniform(2.15,3.0))
 tree(5.26,2.61,.99);tree(-5.31,.12,.87);bench(3.1,-4.33);bench(-3.15,-4.37)
 for xx in [-5.62,5.50]:lamp(xx,-3.64,1.82)
 for j in range(4):
  box(-1.00+j*.66,-4.16,.012,.52,1.18,.04,'bfcabe')
 planter_box(3.82,3.96,2.32,['738460','9ca185']);figure(1.74,-2.84,'9e7780');figure(-1.52,-3.8,'688a88')

def make_packaging():
 island(0,0,16.4,12.8,2.1,'dfceaa','boxquay');paving(-5,5,-4.36,-1.43,'efdbb7')
 # Separate folded roof panels meet in a sharp diagonal fold above tall studio glazing.
 x,y=.12,1.35;w,d=6.52,3.73
 box(x,y,.02,w+.45,d+.4,.23,'bea484');box(x,y,.25,w,d,2.75,'b68d66')
 for i in range(5):
  xx=x-2.54+i*1.27;box(xx,y-d*.5-.06,.44,.98,.1,1.97,'446d6a')
  box(xx,y-d*.5-.124,.54,.83,.035,1.76,'91afa1')
  box(xx,y-d*.5-.147,1.66,.88,.05,.05,'e8cc98')
 for j in range(2):window(x+w*.5,y-.93+j*1.7,.73,.98,1.42,True)
 box(x,y,2.97,w+.32,d+.36,.19,'e9cfa2')
 pts=[(-3.55,-2.10,.0),(3.55,-2.10,.03),(3.55,2.10,.62),(-3.55,2.10,.57),(-1.08,-.04,1.66),(1.67,.55,.70)]
 for j,(face,col) in enumerate([((0,1,4),'e4b688'),((1,5,4),'cf9369'),((1,2,5),'d7a57f'),((2,3,4,5),'8da79a'),((3,0,4),'b87d58')]):
  obj('fold'+str(j),pts,[face,tuple(reversed(face))],(x,y,3.14),col)
 for a,bx in [(0,4),(1,4),(1,5),(2,5),(3,4),(4,5)]:
  aa=Vector(pts[a])+Vector((x,y,3.16));bb=Vector(pts[bx])+Vector((x,y,3.16));beam(aa,bb,.025,'e7c99f')
 sign_panel(x,y-d/2-.10,2.47,'FOLD HOUSE',3.18)
 # Timber sample pergola with folding cartons, sleeves and rolled paper on open shelves.
 xx,yy=-4.93,-.06
 for dx in [-1,1]:
  for dy in [-.72,.72]:box(xx+dx,yy+dy,.015,.10,.10,2.04,'a47c53')
 for k in range(8):box(xx-.97+k*.28,yy,2.04,.13,1.76,.12,'b79060')
 for z in [.39,.94]:box(xx,yy,z,1.87,.73,.11,'a5815c')
 for i in range(3):
  for k in range(2):
   x1=xx-.60+i*.56;z=.49+k*.56;box(x1,yy,z,.42,.45,.33,['c19d68','629884','d09568'][(i+k)%3]);box(x1,yy-.24,z+.09,.15,.025,.12,'f4d5a4')
 # Sculptural oversize mockup of an open die-cut carton and two folded flaps.
 sx,sy=3.77,-2.55
 box(sx,sy,.03,1.95,1.60,.22,'c4ab83')
 for dx in [-.60,.60]:box(sx+dx,sy,.26,.085,.95,1.06,'c1815d')
 for dy in [-.45,.45]:box(sx,sy+dy,.26,1.28,.08,1.05,'dfb37e')
 for dx in [-1,1]:
  p=[(dx*.60,-.46,1.30),(dx*.60,.46,1.30),(dx*1.01,.46,1.57),(dx*1.01,-.46,1.57)]
  obj('cartonwing'+str(dx),p,[(0,1,2,3),(3,2,1,0)],(sx,sy,0),'efc998')
 box(sx,sy-.50,.52,.39,.03,.32,'6e9280')
 for i in range(3):cyl(-2.72+i*.38,-2.21,.04,.155,.60+.23*i,['ab8665','caa978','e2c29a'][i],16)
 for xx,yy,rr in [(-6.35,2.72,1.02),(-2.18,4.57,.92),(5.15,3.23,1.04),(5.86,-.12,.84)]:tree(xx,yy,rr)
 for xx,yy in [(4.1,4.35),(-6,1.23)]:cypress(xx,yy,2.62)
 planter_box(-2.31,-3.25,2.56,['859261','ab9d63']);bench(1.40,-4.29);lamp(-5.7,-3.7);lamp(5.85,-3.27)
 figure(-.81,-2.05,'8da392');figure(1.87,-2.79,'a27d69')
