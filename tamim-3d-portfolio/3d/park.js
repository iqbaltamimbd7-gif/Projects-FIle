// Kids' amusement park with a giant Ferris wheel, plus the night-time sky and lights.
import * as THREE from 'three';

const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
const TAU=Math.PI*2;

/* helpers */
function beam(a,b,r,mat){const d=b.clone().sub(a),m=new THREE.Mesh(new THREE.CylinderGeometry(r,r,d.length(),8),mat);
  m.position.copy(a).addScaledVector(d,.5);m.quaternion.setFromUnitVectors(V(0,1,0),d.normalize());m.castShadow=true;return m;}
function striped(c1,c2,n=12,w=512,h=128){const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');
  for(let i=0;i<n;i++){g.fillStyle=i%2?c2:c1;g.fillRect(i*w/n,0,w/n+1,h);}const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t;}
function glowTexture(){const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d'),gr=g.createRadialGradient(64,64,0,64,64,64);
  gr.addColorStop(0,'rgba(255,255,255,1)');gr.addColorStop(.18,'rgba(255,255,255,.75)');gr.addColorStop(.45,'rgba(255,255,255,.18)');gr.addColorStop(1,'rgba(255,255,255,0)');
  g.fillStyle=gr;g.fillRect(0,0,128,128);const t=new THREE.CanvasTexture(c);return t;}
export const GLOW=glowTexture();

/* every light that only shows at night */
export const nightThings={glows:[],lights:[],bulbs:[],emissive:[]};
export function addGlow(scene,p,color=0xffc98a,size=2.2,intensity=1){
  const m=new THREE.SpriteMaterial({map:GLOW,color,transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending,fog:true});
  const s=new THREE.Sprite(m);s.position.copy(p);s.scale.set(size,size,1);s.renderOrder=3;scene.add(s);nightThings.glows.push({s,k:intensity});return s;}
export function addLamp(scene,p,h=2.6,mat){
  const pole=new THREE.Mesh(new THREE.CylinderGeometry(.06,.08,h,6),mat);pole.rotation.x=Math.PI/2;pole.position.set(p.x,p.y,p.z+h/2);pole.castShadow=true;scene.add(pole);
  const head=new THREE.Mesh(new THREE.SphereGeometry(.18,10,8),new THREE.MeshStandardMaterial({color:0xfff2d0,emissive:0xffd9a0,emissiveIntensity:0,roughness:.3}));
  head.position.set(p.x,p.y,p.z+h+.1);scene.add(head);nightThings.emissive.push({m:head.material,k:3});
  addGlow(scene,head.position.clone(),0xffcf8f,2.6,1);}

/* ---------- the park ---------- */
export function buildPark(ctx){
  const {scene,Z0,grassTex,camDir,parkWalks,extraTrees,web}=ctx;
  const C=V(27,-12,0),PW=32,PH=24,top=.15;
  const park={wheel:null,rotor:null,cabins:[],carousel:null,horses:[],swings:[],bulbs:null,bulbData:[],t:0};
  // island base
  const sh=new THREE.Shape(),r=4,x0=-PW/2,y0=-PH/2;
  sh.moveTo(x0+r,y0);sh.lineTo(-x0-r,y0);sh.quadraticCurveTo(-x0,y0,-x0,y0+r);sh.lineTo(-x0,-y0-r);sh.quadraticCurveTo(-x0,-y0,-x0-r,-y0);
  sh.lineTo(x0+r,-y0);sh.quadraticCurveTo(x0,-y0,x0,-y0-r);sh.lineTo(x0,y0+r);sh.quadraticCurveTo(x0,y0,x0+r,y0);
  const depth=top-(Z0-1.2),base=new THREE.ExtrudeGeometry(sh,{depth,bevelEnabled:true,bevelThickness:.15,bevelSize:.35,bevelSegments:2});
  const g=grassTex;g.repeat.set(.12,.12);g.wrapS=g.wrapT=THREE.RepeatWrapping;
  const topMat=new THREE.MeshStandardMaterial({map:g,color:0x9fbf7a,roughness:.95}),side=new THREE.MeshStandardMaterial({color:0xcfc4ae,roughness:.9});
  const island=new THREE.Mesh(base,[topMat,side]);island.position.set(C.x,C.y,Z0-1.2);island.receiveShadow=true;island.castShadow=true;scene.add(island);
  const paving=new THREE.MeshStandardMaterial({color:0xd8ccb2,roughness:.85});
  const ring=new THREE.Mesh(new THREE.RingGeometry(7,8.6,64),paving);ring.scale.set(1.45,1,1);ring.position.set(C.x,C.y,top+.17);ring.receiveShadow=true;scene.add(ring);
  for(const [w,h,x,y] of [[3,8,-7,8],[26,2.2,0,0]]){const p=new THREE.Mesh(new THREE.PlaneGeometry(w,h),paving);p.position.set(C.x+x,C.y+y,top+.16);p.receiveShadow=true;scene.add(p);}
  // walking loop for visitors
  const loop=[];for(let i=0;i<24;i++){const a=i/24*TAU;loop.push([C.x+Math.cos(a)*7.8*1.45,C.y+Math.sin(a)*7.8,top+.2]);}parkWalks.push(loop);
  // fence
  const fenceM=new THREE.MeshStandardMaterial({color:0xf3efe6,roughness:.5});
  const per=[];for(let i=0;i<=120;i++){const t=i/120;let x,y;const s=t*4;
    if(s<1){x=x0+.6+(PW-1.2)*s;y=y0+.6;}else if(s<2){x=-x0-.6;y=y0+.6+(PH-1.2)*(s-1);}else if(s<3){x=-x0-.6-(PW-1.2)*(s-2);y=-y0-.6;}else{x=x0+.6;y=-y0-.6-(PH-1.2)*(s-3);}
    if(Math.abs(x+7)<2.2&&y>0)continue;per.push([x,y]);}
  const posts=new THREE.InstancedMesh(new THREE.BoxGeometry(.12,.12,.9),fenceM,per.length);const mm=new THREE.Matrix4();
  per.forEach(([x,y],i)=>{mm.makeTranslation(C.x+x,C.y+y,top+.45);posts.setMatrixAt(i,mm);});posts.castShadow=true;scene.add(posts);
  // footbridge to the Web Design Courtyard
  const bz=top+.05,bx=C.x-7,by0=C.y+PH/2-.2,by1=13.6,bl=by1-by0;
  const deck=new THREE.Mesh(new THREE.BoxGeometry(3,bl,.35),new THREE.MeshStandardMaterial({color:0x9a7b5a,roughness:.8}));deck.position.set(bx,(by0+by1)/2,bz);deck.castShadow=deck.receiveShadow=true;scene.add(deck);
  for(const s of [-1,1]){const rail=new THREE.Mesh(new THREE.BoxGeometry(.1,bl,.1),fenceM);rail.position.set(bx+s*1.4,(by0+by1)/2,bz+.85);scene.add(rail);
    for(let i=0;i<=6;i++){const p=new THREE.Mesh(new THREE.BoxGeometry(.1,.1,.75),fenceM);p.position.set(bx+s*1.4,by0+bl*i/6,bz+.5);scene.add(p);}}
  parkWalks.push([[bx-.6,by0-4,top+.2],[bx-.6,by1+1,top+.2]]);parkWalks.push([[bx+.6,by1+1,top+.2],[bx+.6,by0-4,top+.2]]);
  // entrance arch
  const archM=new THREE.MeshStandardMaterial({color:0xd94f3d,roughness:.5});
  for(const s of [-1,1]){const col=new THREE.Mesh(new THREE.CylinderGeometry(.3,.3,4.2,12),archM);col.rotation.x=Math.PI/2;col.position.set(bx+s*2.2,C.y+PH/2-1.4,top+2.1);col.castShadow=true;scene.add(col);}
  const sign=document.createElement('canvas');sign.width=1024;sign.height=192;const sg=sign.getContext('2d');sg.fillStyle='#173f37';sg.fillRect(0,0,1024,192);
  sg.fillStyle='#ffd36b';sg.font='900 96px Arial';sg.textAlign='center';sg.textBaseline='middle';sg.fillText('FUN PARK',512,100);
  const st=new THREE.CanvasTexture(sign);st.colorSpace=THREE.SRGBColorSpace;
  const board=new THREE.Mesh(new THREE.BoxGeometry(5.4,.3,1.05),[archM,archM,new THREE.MeshStandardMaterial({map:st,emissive:0xffffff,emissiveMap:st,emissiveIntensity:.05}),new THREE.MeshStandardMaterial({map:st,emissive:0xffffff,emissiveMap:st,emissiveIntensity:.05}),archM,archM]);
  board.position.set(bx,C.y+PH/2-1.4,top+4.5);board.castShadow=true;scene.add(board);nightThings.emissive.push({m:board.material[2],k:1.2},{m:board.material[3],k:1.2});

  /* ---------- giant Ferris wheel ---------- */
  const R=9.6,H=11.6,WC=V(C.x+10.5,C.y-5.5,top);
  const steel=new THREE.MeshStandardMaterial({color:0xf4f4f2,roughness:.35,metalness:.55});
  const wheel=new THREE.Group();wheel.position.copy(WC);wheel.rotation.z=Math.atan2(camDir.y,camDir.x);scene.add(wheel);   // local x = axle, facing the viewer
  const plat=new THREE.Mesh(new THREE.BoxGeometry(6,15,.45),new THREE.MeshStandardMaterial({color:0x8e8f8a,roughness:.8}));plat.position.z=.22;plat.receiveShadow=true;wheel.add(plat);
  for(const sx of [-1.75,1.75])for(const sy of [-6.2,6.2])wheel.add(beam(V(sx,sy,.4),V(sx*.75,0,H),.22,steel));
  for(const sx of [-1.75,1.75])wheel.add(beam(V(sx,-3.1,H*.5),V(sx,3.1,H*.5),.12,steel));
  wheel.add(beam(V(-2.2,0,H),V(2.2,0,H),.32,steel));
  const rotor=new THREE.Group();rotor.position.z=H;wheel.add(rotor);
  const N=20;
  for(const sx of [-1.05,1.05]){const rim=new THREE.Mesh(new THREE.TorusGeometry(R,.17,8,96),steel);rim.rotation.y=Math.PI/2;rim.position.x=sx;rim.castShadow=true;rotor.add(rim);
    const inner=new THREE.Mesh(new THREE.TorusGeometry(R*.62,.1,6,72),steel);inner.rotation.y=Math.PI/2;inner.position.x=sx;rotor.add(inner);
    for(let i=0;i<N;i++){const a=i/N*TAU;rotor.add(beam(V(sx*.6,0,0),V(sx,Math.cos(a)*R,Math.sin(a)*R),.06,steel));}}
  for(let i=0;i<N;i++){const a=i/N*TAU;rotor.add(beam(V(-1.05,Math.cos(a)*R,Math.sin(a)*R),V(1.05,Math.cos(a)*R,Math.sin(a)*R),.07,steel));}
  const hub=new THREE.Mesh(new THREE.CylinderGeometry(.9,.9,2.6,20),steel);hub.rotation.z=Math.PI/2;rotor.add(hub);
  const cabCols=[0xe74c3c,0xf1c40f,0x3498db,0x2ecc71,0x9b59b6,0xe67e22,0x1abc9c,0xff7eb6];
  for(let i=0;i<N;i++){const a=i/N*TAU,pivot=new THREE.Group();pivot.position.set(0,Math.cos(a)*R,Math.sin(a)*R);rotor.add(pivot);
    const cab=new THREE.Group();const body=new THREE.Mesh(new THREE.BoxGeometry(1.5,1.25,1.05),new THREE.MeshStandardMaterial({color:cabCols[i%cabCols.length],roughness:.45,metalness:.2}));body.position.z=-1.25;body.castShadow=true;
    const win=new THREE.Mesh(new THREE.BoxGeometry(1.52,1.27,.42),new THREE.MeshStandardMaterial({color:0x223344,roughness:.1,metalness:.4,emissive:0xffd59a,emissiveIntensity:0}));win.position.z=-1.05;
    nightThings.emissive.push({m:win.material,k:1.4});
    const roof=new THREE.Mesh(new THREE.BoxGeometry(1.7,1.45,.14),steel);roof.position.z=-.62;const hang=beam(V(0,0,0),V(0,0,-.6),.05,steel);
    cab.add(body,win,roof,hang);pivot.add(cab);park.cabins.push(cab);}
  // light bulbs on the wheel (instanced, recoloured every frame)
  const bulbPts=[];
  for(const sx of [-1.12,1.12]){for(let i=0;i<84;i++){const a=i/84*TAU;bulbPts.push([sx,Math.cos(a)*R,Math.sin(a)*R,i/84]);}
    for(let i=0;i<N;i++){const a=i/N*TAU;for(let k=1;k<=5;k++){const f=k/6;bulbPts.push([sx*(.6+.4*f),Math.cos(a)*R*f,Math.sin(a)*R*f,f]);}}}
  const bulbs=new THREE.InstancedMesh(new THREE.SphereGeometry(.12,6,5),new THREE.MeshBasicMaterial({color:0xffffff,toneMapped:false}),bulbPts.length);
  bulbPts.forEach(([x,y,z],i)=>{mm.makeTranslation(x,y,z);bulbs.setMatrixAt(i,mm);bulbs.setColorAt(i,new THREE.Color(.6,.6,.58));});rotor.add(bulbs);
  park.wheel=wheel;park.rotor=rotor;park.bulbs=bulbs;park.bulbData=bulbPts;
  const hubGlow=new THREE.PointLight(0xff66cc,0,40,2);hubGlow.position.set(0,0,0);rotor.add(hubGlow);nightThings.lights.push({l:hubGlow,k:60});

  /* ---------- carousel ---------- */
  const CC=V(C.x-6.5,C.y-4.5,top);const car=new THREE.Group();car.position.copy(CC);scene.add(car);
  const baseC=new THREE.Mesh(new THREE.CylinderGeometry(4.6,4.8,.5,40),new THREE.MeshStandardMaterial({color:0xb8a27a,roughness:.7}));baseC.rotation.x=Math.PI/2;baseC.position.z=.25;baseC.receiveShadow=true;car.add(baseC);
  const spin=new THREE.Group();car.add(spin);
  const gold=new THREE.MeshStandardMaterial({color:0xd4af37,roughness:.3,metalness:.8});
  const floor=new THREE.Mesh(new THREE.CylinderGeometry(4.3,4.3,.25,40),new THREE.MeshStandardMaterial({color:0x8b1e2d,roughness:.6}));floor.rotation.x=Math.PI/2;floor.position.z=.62;spin.add(floor);
  spin.add(beam(V(0,0,.6),V(0,0,4.6),.35,gold));
  const canopyT=striped('#d93a3a','#fff4e0',16);const canopy=new THREE.Mesh(new THREE.ConeGeometry(4.9,2.1,32,1,true),new THREE.MeshStandardMaterial({map:canopyT,side:THREE.DoubleSide,roughness:.6}));
  canopy.rotation.x=Math.PI/2;canopy.position.z=5.05;canopy.castShadow=true;spin.add(canopy);
  const valance=new THREE.Mesh(new THREE.CylinderGeometry(4.9,4.9,.6,32,1,true),new THREE.MeshStandardMaterial({map:striped('#ffd36b','#d93a3a',32),side:THREE.DoubleSide}));valance.rotation.x=Math.PI/2;valance.position.z=3.75;spin.add(valance);
  const horseCols=[0xffffff,0x8b5a2b,0xf5deb3,0x2f2f2f];
  for(let i=0;i<10;i++){const a=i/10*TAU,px=Math.cos(a)*3.2,py=Math.sin(a)*3.2;spin.add(beam(V(px,py,.7),V(px,py,3.5),.05,gold));
    const h=new THREE.Group();const hm=new THREE.MeshStandardMaterial({color:horseCols[i%4],roughness:.5});
    const body=new THREE.Mesh(new THREE.BoxGeometry(1.1,.35,.42),hm);const neck=new THREE.Mesh(new THREE.BoxGeometry(.28,.26,.6),hm);neck.position.set(.48,0,.32);neck.rotation.y=-.5;
    const head=new THREE.Mesh(new THREE.BoxGeometry(.42,.22,.22),hm);head.position.set(.68,0,.6);
    for(const lx of [-.38,.38])for(const ly of [-.12,.12]){const leg=new THREE.Mesh(new THREE.BoxGeometry(.1,.1,.5),hm);leg.position.set(lx,ly,-.4);h.add(leg);}
    h.add(body,neck,head);h.position.set(px,py,1.6);h.rotation.z=a+Math.PI/2;h.traverse(o=>{if(o.isMesh)o.castShadow=true;});spin.add(h);park.horses.push({h,ph:i*.9});}
  const ringPts=[];for(let i=0;i<48;i++){const a=i/48*TAU;ringPts.push([Math.cos(a)*4.95,Math.sin(a)*4.95,4.05]);}
  const cBulbs=new THREE.InstancedMesh(new THREE.SphereGeometry(.1,6,5),new THREE.MeshBasicMaterial({color:0xffffff,toneMapped:false}),ringPts.length);
  ringPts.forEach(([x,y,z],i)=>{mm.makeTranslation(x,y,z);cBulbs.setMatrixAt(i,mm);cBulbs.setColorAt(i,new THREE.Color(.7,.68,.6));});spin.add(cBulbs);
  park.carousel=spin;park.cBulbs=cBulbs;
  const cl=new THREE.PointLight(0xffc070,0,22,2);cl.position.set(0,0,3);car.add(cl);nightThings.lights.push({l:cl,k:40});

  /* ---------- playground: swings, slide, see-saw ---------- */
  const red=new THREE.MeshStandardMaterial({color:0xe94b3c,roughness:.5}),blue=new THREE.MeshStandardMaterial({color:0x2f7fd6,roughness:.5}),yel=new THREE.MeshStandardMaterial({color:0xf5c518,roughness:.5});
  const SW=V(C.x-11.5,C.y+5,top);
  for(const sx of [-2.6,2.6]){scene.add(beam(V(SW.x+sx,SW.y-1.2,top),V(SW.x+sx,SW.y,top+3),.08,blue));scene.add(beam(V(SW.x+sx,SW.y+1.2,top),V(SW.x+sx,SW.y,top+3),.08,blue));}
  scene.add(beam(V(SW.x-2.7,SW.y,top+3),V(SW.x+2.7,SW.y,top+3),.09,red));
  for(let i=0;i<3;i++){const sw=new THREE.Group();sw.position.set(SW.x-1.6+i*1.6,SW.y,top+3);
    sw.add(beam(V(-.3,0,0),V(-.3,0,-2.3),.02,steel),beam(V(.3,0,0),V(.3,0,-2.3),.02,steel));const seat=new THREE.Mesh(new THREE.BoxGeometry(.75,.35,.08),yel);seat.position.z=-2.35;seat.castShadow=true;sw.add(seat);
    scene.add(sw);park.swings.push({sw,ph:i*1.3});}
  const SL=V(C.x+1,C.y+7,top);
  const tower=new THREE.Mesh(new THREE.BoxGeometry(1.6,1.6,.2),yel);tower.position.set(SL.x,SL.y,top+2.4);scene.add(tower);
  for(const dx of [-.7,.7])for(const dy of [-.7,.7])scene.add(beam(V(SL.x+dx,SL.y+dy,top),V(SL.x+dx,SL.y+dy,top+3.4),.06,blue));
  const roofS=new THREE.Mesh(new THREE.ConeGeometry(1.3,1.1,4),red);roofS.rotation.x=Math.PI/2;roofS.rotation.y=Math.PI/4;roofS.position.set(SL.x,SL.y,top+3.95);scene.add(roofS);
  const slide=new THREE.Mesh(new THREE.BoxGeometry(1,4.6,.1),red);slide.position.set(SL.x+2.6,SL.y,top+1.25);slide.rotation.y=-.52;slide.rotation.z=0;slide.position.x=SL.x+2.75;
  slide.rotation.set(0,.5,0);scene.add(slide);slide.castShadow=true;
  const seesaw=new THREE.Mesh(new THREE.BoxGeometry(4,.35,.12),blue);seesaw.position.set(C.x+6,C.y+7,top+.55);scene.add(seesaw);park.seesaw=seesaw;
  scene.add(beam(V(C.x+6,C.y+7,top),V(C.x+6,C.y+7,top+.5),.12,yel));
  // food stalls
  const awn=[['#2f7fd6','#ffffff'],['#e94b3c','#ffffff'],['#2ecc71','#fff4e0']];
  awn.forEach(([a,b],i)=>{const sx=C.x-2+i*3.4,sy=C.y+9;const k=new THREE.Mesh(new THREE.BoxGeometry(2.4,1.6,1.6),new THREE.MeshStandardMaterial({color:0xf3ead8,roughness:.8}));k.position.set(sx,sy,top+.8);k.castShadow=true;scene.add(k);
    const aw=new THREE.Mesh(new THREE.BoxGeometry(2.8,1.2,.12),new THREE.MeshStandardMaterial({map:striped(a,b,8,256,64)}));aw.position.set(sx,sy-.7,top+1.75);aw.rotation.x=.45;scene.add(aw);
    addGlow(scene,V(sx,sy-.9,top+1.3),0xffe0a0,2.4,.8);});
  // lamps round the loop
  const lampM=new THREE.MeshStandardMaterial({color:0x2c3a3a,roughness:.5,metalness:.4});
  for(let i=0;i<12;i++){const a=i/12*TAU+.1;addLamp(scene,V(C.x+Math.cos(a)*9.4*1.45,C.y+Math.sin(a)*9.4,top),2.8,lampM);}
  const parkLight=new THREE.PointLight(0xffd7a0,0,34,1.6);parkLight.position.set(C.x-2,C.y+2,top+6);scene.add(parkLight);nightThings.lights.push({l:parkLight,k:90});
  // trees for the park (drawn with the forest sprites)
  for(const [x,y] of [[-14.5,-9.5],[-14.5,8.5],[-2,-10],[4,-10],[14.5,9],[9,9.5],[-14.5,-1],[-11,9.8]])extraTrees.push([C.x+x,C.y+y,top,3.6+Math.random()*1.6]);
  park.center=C;park.wheelPos=WC.clone().add(V(0,0,H));
  return park;
}

const hsl=new THREE.Color();
export function animatePark(park,t,dt,night,storm){
  if(!park)return;
  park.rotor.rotation.x+=dt*.085;for(const c of park.cabins)c.rotation.x=-park.rotor.rotation.x+Math.sin(t*1.3+c.id)*.03*(1+storm*3);
  park.carousel.rotation.z+=dt*.45;for(const h of park.horses)h.h.position.z=1.6+Math.sin(t*2.2+h.ph)*.28;
  for(const s of park.swings)s.sw.rotation.x=Math.sin(t*1.6+s.ph)*.45;
  if(park.seesaw)park.seesaw.rotation.x=0,park.seesaw.rotation.y=Math.sin(t*1.1)*.18;
  // bulbs: soft white by day, colour chase at night
  if(night>.02||park.lit!==false){
    const n=park.bulbData.length;
    for(let i=0;i<n;i++){const f=park.bulbData[i][3];
      if(night>.02){hsl.setHSL((f*2+t*.12+(i%2)*.5)%1,.95,.55);const pulse=.7+.3*Math.sin(t*5-f*TAU*3);hsl.multiplyScalar((1.1+2.2*night)*pulse);}else hsl.setRGB(.6,.6,.58);
      park.bulbs.setColorAt(i,hsl);}
    park.bulbs.instanceColor.needsUpdate=true;
    for(let i=0;i<park.cBulbs.count;i++){if(night>.02){hsl.setHSL(((i%6)/6+t*.08)%1,.6,.6);hsl.multiplyScalar(1+2.5*night*((Math.floor(t*4)+i)%3?1:.35));}else hsl.setRGB(.7,.68,.6);park.cBulbs.setColorAt(i,hsl);}
    park.cBulbs.instanceColor.needsUpdate=true;park.lit=night>.02;
  }
}

/* ---------- night sky: gradient dome, stars and a moon ---------- */
export function buildNightSky(scene,center){
  const grp=new THREE.Group();grp.position.set(center.x,center.y,0);scene.add(grp);
  const dome=new THREE.Mesh(new THREE.SphereGeometry(1900,32,16),new THREE.ShaderMaterial({side:THREE.BackSide,transparent:true,depthWrite:false,fog:false,
    uniforms:{uA:{value:0}},
    vertexShader:'varying vec3 vP;void main(){vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:'uniform float uA;varying vec3 vP;void main(){float h=clamp(normalize(vP).z,-.2,1.);vec3 c=mix(vec3(.05,.08,.16),vec3(.004,.008,.025),smoothstep(0.,.55,h));c+=vec3(.04,.05,.09)*exp(-abs(h)*9.);gl_FragColor=vec4(c,uA);}'}));
  dome.renderOrder=-2;grp.add(dome);
  // dense star field, thicker near the horizon where the view usually looks, plus a faint Milky Way band
  const n=9000,band=6000,pos=new Float32Array((n+band)*3),sz=new Float32Array(n+band),ph=new Float32Array(n+band);
  for(let i=0;i<n;i++){const z=Math.pow(Math.random(),1.35)*.97+.03,a=Math.random()*TAU,r=Math.sqrt(1-z*z);pos.set([Math.cos(a)*r*1800,Math.sin(a)*r*1800,z*1800],i*3);
    const u=Math.random();sz[i]=u<.03?4.2:u<.15?2.6+Math.random():1.1+Math.random()*1.3;ph[i]=Math.random()*TAU;}
  const ax=new THREE.Vector3(.35,-.5,.79).normalize(),e1=new THREE.Vector3(1,0,0).cross(ax).normalize(),e2=ax.clone().cross(e1),tmp=new THREE.Vector3();
  for(let i=n;i<n+band;i++){const a=Math.random()*TAU,off=(Math.random()+Math.random()+Math.random()-1.5)*.16;
    tmp.copy(e1).multiplyScalar(Math.cos(a)).addScaledVector(e2,Math.sin(a)).addScaledVector(ax,off).normalize();if(tmp.z<.02)tmp.z=Math.abs(tmp.z)+.02;
    tmp.normalize().multiplyScalar(1800);pos.set([tmp.x,tmp.y,tmp.z],i*3);sz[i]=.8+Math.random()*1.1;ph[i]=Math.random()*TAU;}
  const sg=new THREE.BufferGeometry();sg.setAttribute('position',new THREE.BufferAttribute(pos,3));sg.setAttribute('sz',new THREE.BufferAttribute(sz,1));sg.setAttribute('ph',new THREE.BufferAttribute(ph,1));
  const stars=new THREE.Points(sg,new THREE.ShaderMaterial({transparent:true,depthWrite:false,fog:false,blending:THREE.AdditiveBlending,
    uniforms:{uA:{value:0},uT:{value:0},uPx:{value:1}},
    vertexShader:'attribute float sz,ph;uniform float uT,uPx;varying float vA;void main(){vA=.55+.45*sin(uT*1.7+ph*7.);gl_PointSize=sz*uPx;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:'uniform float uA;varying float vA;void main(){vec2 d=gl_PointCoord-.5;float a=smoothstep(.5,.0,length(d));gl_FragColor=vec4(vec3(.92,.95,1.)*a*vA*uA,1.);}'}));
  stars.renderOrder=-1;grp.add(stars);
  // moon
  const S=512,mc=document.createElement('canvas');mc.width=mc.height=S;const g=mc.getContext('2d'),c0=S/2,R0=S/2-6;
  let sd=11;const rnd=()=>(sd=(sd*16807)%2147483647)/2147483647;
  g.save();g.beginPath();g.arc(c0,c0,R0,0,TAU);g.clip();
  g.fillStyle='#ece6d6';g.fillRect(0,0,S,S);
  for(let i=0;i<900;i++){g.fillStyle=`rgba(${rnd()<.5?255:120},${rnd()<.5?250:115},${rnd()<.5?235:105},${.03+rnd()*.05})`;const r=2+rnd()*9;g.beginPath();g.arc(rnd()*S,rnd()*S,r,0,TAU);g.fill();}
  // the dark seas, roughly where they sit on the near side
  g.filter='blur(7px)';
  for(const [x,y,rx,ry,a] of [[.36,.33,.13,.11,.5],[.55,.34,.08,.07,.45],[.6,.47,.1,.08,.42],[.77,.4,.06,.05,.45],[.25,.5,.15,.2,.35],[.47,.6,.08,.06,.3],[.62,.64,.07,.05,.3],[.33,.7,.06,.05,.25],[.44,.44,.05,.04,.3]]){
    g.fillStyle=`rgba(118,116,112,${a})`;g.beginPath();g.ellipse(x*S,y*S,rx*S,ry*S,rnd()*3,0,TAU);g.fill();}
  g.filter='none';
  for(let i=0;i<140;i++){const x=rnd()*S,y=rnd()*S,r=1.5+Math.pow(rnd(),3)*16;
    g.fillStyle=`rgba(90,88,82,${.18+rnd()*.15})`;g.beginPath();g.arc(x,y,r,0,TAU);g.fill();
    g.strokeStyle=`rgba(255,253,245,${.25+rnd()*.25})`;g.lineWidth=Math.max(1,r*.22);g.beginPath();g.arc(x-r*.12,y-r*.12,r,Math.PI*.8,Math.PI*1.8);g.stroke();}
  // Tycho and its bright rays
  const tx=.47*S,ty=.82*S;g.strokeStyle='rgba(255,255,250,.13)';for(let i=0;i<26;i++){const a=rnd()*TAU,l=40+rnd()*170;g.lineWidth=1+rnd()*2.5;g.beginPath();g.moveTo(tx,ty);g.lineTo(tx+Math.cos(a)*l,ty+Math.sin(a)*l);g.stroke();}
  g.fillStyle='rgba(255,255,250,.7)';g.beginPath();g.arc(tx,ty,6,0,TAU);g.fill();
  // limb darkening and a soft terminator-free full moon glow
  const lg=g.createRadialGradient(c0-30,c0-30,R0*.2,c0,c0,R0);lg.addColorStop(0,'rgba(255,255,255,.12)');lg.addColorStop(.75,'rgba(0,0,0,0)');lg.addColorStop(1,'rgba(40,40,50,.38)');
  g.fillStyle=lg;g.fillRect(0,0,S,S);g.restore();
  const mt=new THREE.CanvasTexture(mc);mt.colorSpace=THREE.SRGBColorSpace;
  const moon=new THREE.Sprite(new THREE.SpriteMaterial({map:mt,color:0xdedacd,transparent:true,opacity:0,fog:false,depthWrite:false,toneMapped:false}));moon.scale.set(175,175,1);
  const halo=new THREE.Sprite(new THREE.SpriteMaterial({map:GLOW,color:0xbcd2ff,transparent:true,opacity:0,fog:false,depthWrite:false,blending:THREE.AdditiveBlending}));halo.scale.set(820,820,1);
  grp.add(halo,moon);
  return {grp,dome,stars,moon,halo,
    place(dir){const p=dir.clone().multiplyScalar(1500);moon.position.copy(p);halo.position.copy(p);},
    set(a,t,px){dome.material.uniforms.uA.value=a;stars.material.uniforms.uA.value=a;stars.material.uniforms.uT.value=t;stars.material.uniforms.uPx.value=px;
      moon.material.opacity=a;halo.material.opacity=a*.3;grp.visible=a>.01;}};
}
