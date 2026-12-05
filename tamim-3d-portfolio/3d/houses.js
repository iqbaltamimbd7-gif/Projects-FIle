// Malaysian kampung-style family houses for the Old Town strip of the web island: plastered walls,
// clay-tile hip roofs, arched verandas, window grilles, car porches, boundary walls with gates.
// Everything is built here (no downloads); facades are painted on canvases, lit windows glow at night.
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
// strip of the web island (local units, Z up) cleared of the old terrace houses
export const HOUSE_CUTS=[[-8.6,13.75,8.2,17.0,.08],[-8.6,17.0,8.2,17.62,.4]];

let seed=7;const rnd=()=>{seed=(seed*16807)%2147483647;return (seed-1)/2147483646;};
const PX=110;
export {box,hipRoof,facade,tileTexture,texOf,rnd,V};   // canvas pixels per unit

/* ---------- canvas helpers ---------- */
function canvas(w,h){const c=document.createElement('canvas');c.width=Math.max(8,Math.min(1024,Math.round(w*PX)));c.height=Math.max(8,Math.min(1024,Math.round(h*PX)));return c;}
function texOf(c,srgb=true){const t=new THREE.CanvasTexture(c);if(srgb)t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t;}
function plaster(g,W,H,col){
  g.fillStyle=col;g.fillRect(0,0,W,H);
  // soft mottling and rain streaks: tropical plaster is never one flat colour
  for(let i=0;i<W*H/900;i++){const x=rnd()*W,y=rnd()*H,r=4+rnd()*22;g.fillStyle=`rgba(${rnd()<.5?'255,255,255':'60,55,45'},${.015+rnd()*.03})`;g.beginPath();g.arc(x,y,r,0,7);g.fill();}
  for(let i=0;i<W/14;i++){const x=rnd()*W,y=rnd()*H*.4,l=H*(.1+rnd()*.35),gr=g.createLinearGradient(0,y,0,y+l);gr.addColorStop(0,'rgba(70,64,52,.10)');gr.addColorStop(1,'rgba(70,64,52,0)');g.fillStyle=gr;g.fillRect(x,y,1+rnd()*3,l);}}
// a window with frame, glass, sill and the ubiquitous steel grille
function windowAt(g,e,x,y,w,h,o){
  const f=Math.max(3,w*.07);g.fillStyle=o.frame;g.fillRect(x-f,y-f,w+2*f,h+2*f);
  const gr=g.createLinearGradient(x,y,x+w,y+h);gr.addColorStop(0,'#3b4a52');gr.addColorStop(.45,'#1d2a31');gr.addColorStop(.55,'#4a5a62');gr.addColorStop(1,'#202c33');g.fillStyle=gr;g.fillRect(x,y,w,h);
  // curtains behind some panes
  if(rnd()<.6){g.fillStyle=['#d9c9a8','#c7b9d0','#e2d3b4','#b8c8c0'][Math.floor(rnd()*4)];g.globalAlpha=.55;g.fillRect(x+2,y+2,w*.28,h-4);g.fillRect(x+w*.72-2,y+2,w*.28,h-4);g.globalAlpha=1;}
  g.strokeStyle=o.frame;g.lineWidth=Math.max(2,w*.04);g.beginPath();g.moveTo(x+w/2,y);g.lineTo(x+w/2,y+h);g.moveTo(x,y+h*.32);g.lineTo(x+w,y+h*.32);g.stroke();
  // grille
  g.strokeStyle=o.grille;g.lineWidth=Math.max(1.5,w*.022);g.beginPath();
  for(let k=1;k<6;k++){const xx=x+w*k/6;g.moveTo(xx,y);g.lineTo(xx,y+h);}g.moveTo(x,y+h/2);g.lineTo(x+w,y+h/2);g.stroke();
  for(let k=0;k<3;k++){g.beginPath();g.arc(x+w*(k+.5)/3,y+h/2,w*.07,0,7);g.stroke();}
  g.fillStyle='rgba(0,0,0,.25)';g.fillRect(x-f,y+h+f,w+2*f,f*.6);g.fillStyle=o.trim;g.fillRect(x-f*1.6,y+h+f*.4,w+3.2*f,f*1.1);
  if(e&&rnd()<o.lit){e.fillStyle=rnd()<.5?'#ffcf8a':'#ffe2b0';e.fillRect(x,y,w,h);}}
function doorAt(g,e,x,y,w,h,o){
  g.fillStyle=o.frame;g.fillRect(x-4,y-4,w+8,h+4);g.fillStyle=o.door;g.fillRect(x,y,w,h);
  g.strokeStyle='rgba(0,0,0,.35)';g.lineWidth=2;for(const [a,b] of [[.08,.45],[.55,.92]])g.strokeRect(x+w*.12,y+h*a,w*.32,h*(b-a)),g.strokeRect(x+w*.56,y+h*a,w*.32,h*(b-a));
  // folding steel grille door in front
  g.strokeStyle=o.grille;g.lineWidth=2;g.beginPath();for(let k=0;k<=8;k++){g.moveTo(x+w*k/8,y);g.lineTo(x+w*k/8,y+h);}g.stroke();
  if(e&&rnd()<o.lit*.7){e.fillStyle='rgba(255,200,130,.55)';e.fillRect(x,y,w,h);}}
// open arched veranda/loggia: dark recess, columns, white balustrade
function arcadeAt(g,e,x,y,w,h,n,o){
  const cw=w/n;for(let i=0;i<n;i++){const ax=x+i*cw+cw*.1,aw=cw*.8,r=aw/2;
    const gr=g.createLinearGradient(0,y,0,y+h);gr.addColorStop(0,'#2d2a26');gr.addColorStop(1,'#57514a');g.fillStyle=gr;
    g.beginPath();g.moveTo(ax,y+h);g.lineTo(ax,y+r);g.arc(ax+r,y+r,r,Math.PI,0);g.lineTo(ax+aw,y+h);g.closePath();g.fill();
    // a glimpse of the wall and window inside
    g.fillStyle='rgba(225,215,195,.18)';g.fillRect(ax+aw*.25,y+r*.9,aw*.5,h-r*1.2);
    if(e&&rnd()<o.lit){e.fillStyle='rgba(255,196,120,.6)';e.beginPath();e.moveTo(ax,y+h);e.lineTo(ax,y+r);e.arc(ax+r,y+r,r,Math.PI,0);e.lineTo(ax+aw,y+h);e.closePath();e.fill();}
    g.strokeStyle=o.trim;g.lineWidth=Math.max(3,cw*.05);g.beginPath();g.moveTo(ax,y+h);g.lineTo(ax,y+r);g.arc(ax+r,y+r,r,Math.PI,0);g.lineTo(ax+aw,y+h);g.stroke();}
  // balustrade
  const by=y+h*.62,bh=h*.38;g.fillStyle=o.trim;g.fillRect(x,by,w,bh*.12);g.fillRect(x,y+h-bh*.1,w,bh*.1);
  for(let k=0;k<w/9;k++){const xx=x+k*9+2;g.fillStyle=o.trim;g.beginPath();g.ellipse(xx+2.5,by+bh*.55,3,bh*.3,0,0,7);g.fill();}
  if(o.grilleFront){g.strokeStyle=o.grille;g.lineWidth=2;g.beginPath();for(let k=0;k<w/7;k++){g.moveTo(x+k*7,y+h*.2);g.lineTo(x+k*7,by);}g.stroke();}}
// paint one wall face: openings are [type,x,yFromBottom,w,h,(n)] in units
function bricks(g,W,H,sx){const bh=Math.max(4,sx*.09),bw=bh*2.6;g.fillStyle='#8f4a32';g.fillRect(0,0,W,H);
  for(let y=0,r=0;y<H;y+=bh,r++)for(let x=-(r%2)*bw/2;x<W;x+=bw){const l=38+rnd()*14;g.fillStyle=`hsl(${10+rnd()*10},${42+rnd()*14}%,${l*.62}%)`;g.fillRect(x+1,y+1,bw-2,bh-2);}
  g.fillStyle='rgba(225,210,190,.35)';for(let y=0;y<H;y+=bh)g.fillRect(0,y,W,1);
  for(let i=0;i<W/10;i++){const x=rnd()*W,gr=g.createLinearGradient(0,0,0,H*.5);gr.addColorStop(0,'rgba(20,15,10,.18)');gr.addColorStop(1,'rgba(20,15,10,0)');g.fillStyle=gr;g.fillRect(x,0,2+rnd()*5,H*.5);}}
function shutterWin(g,e,x,y,w,h,o){windowAt(g,e,x+w*.22,y,w*.56,h,{...o,grille:'rgba(0,0,0,0)'});
  for(const sx of [x,x+w*.78]){g.fillStyle=o.shutter;g.fillRect(sx,y-2,w*.2,h+4);g.fillStyle='rgba(0,0,0,.28)';for(let k=0;k<h;k+=5)g.fillRect(sx+2,y+k,w*.2-4,1.5);}
  g.fillStyle=o.trim;g.fillRect(x-4,y-h*.14,w+8,h*.1);}
function steelWin(g,e,x,y,w,h,o){g.fillStyle='#d8cfc0';g.fillRect(x-5,y-5,w+10,h+10);g.fillStyle='#283238';g.fillRect(x,y,w,h);
  const gr=g.createLinearGradient(x,y,x+w,y+h);gr.addColorStop(0,'rgba(150,175,185,.35)');gr.addColorStop(.5,'rgba(30,40,45,0)');gr.addColorStop(1,'rgba(150,175,185,.25)');g.fillStyle=gr;g.fillRect(x,y,w,h);
  g.strokeStyle='#1c2226';g.lineWidth=2.5;g.beginPath();for(let k=1;k<4;k++){g.moveTo(x+w*k/4,y);g.lineTo(x+w*k/4,y+h);}for(let k=1;k<6;k++){g.moveTo(x,y+h*k/6);g.lineTo(x+w,y+h*k/6);}g.stroke();
  if(e&&rnd()<o.lit){e.fillStyle='rgba(255,214,150,.8)';e.fillRect(x,y,w,h);}}
function signAt(g,e,x,y,w,h,text,o){g.fillStyle=o.signBg||'#1f3d37';g.fillRect(x,y,w,h);g.strokeStyle=o.signFg||'#e9dcc0';g.lineWidth=Math.max(2,h*.05);g.strokeRect(x+h*.1,y+h*.1,w-h*.2,h-h*.2);
  g.fillStyle=o.signFg||'#efe3c8';g.font=`600 ${Math.round(h*.52)}px Georgia,serif`;g.textAlign='center';g.textBaseline='middle';g.fillText(text,x+w/2,y+h*.54,w*.9);
  if(e){e.fillStyle='#ffe9c0';e.font=g.font;e.textAlign='center';e.textBaseline='middle';e.fillText(text,x+w/2,y+h*.54,w*.9);}}
function facade(w,h,o,open){
  const c=canvas(w,h),e=canvas(w,h),g=c.getContext('2d'),ge=e.getContext('2d'),W=c.width,H=c.height,sx=W/w,sy=H/h;
  if(o.brick)bricks(g,W,H,sx);else plaster(g,W,H,o.wall);ge.fillStyle='#000';ge.fillRect(0,0,W,H);
  if(o.pilasters)for(const px of o.pilasters){const X=(px+w/2)*sx;g.fillStyle=o.trim;g.fillRect(X-.09*sx,0,.18*sx,H);g.fillStyle='rgba(0,0,0,.12)';g.fillRect(X+.09*sx,0,.03*sx,H);}
  if(o.cornice){g.fillStyle=o.trim;g.fillRect(0,0,W,.22*sy);g.fillStyle='rgba(0,0,0,.2)';g.fillRect(0,.22*sy,W,.04*sy);}
  // storey band and dark skirting
  if(o.band)for(const z of o.band){g.fillStyle=o.trim;g.fillRect(0,H-(z+.06)*sy,W,.1*sy);g.fillStyle='rgba(0,0,0,.18)';g.fillRect(0,H-(z-.04)*sy,W,.03*sy);}
  g.fillStyle=o.skirt;g.fillRect(0,H-.16*sy,W,.16*sy);
  for(const [t,x,z,ww,hh,n] of open){const X0=(x-ww/2)*sx+W/2,Y0=H-(z+hh)*sy;
    if(t==='shut'){shutterWin(g,ge,X0,Y0,ww*sx,hh*sy,o);continue;}if(t==='steel'){steelWin(g,ge,X0,Y0,ww*sx,hh*sy,o);continue;}if(t==='sign'){signAt(g,ge,X0,Y0,ww*sx,hh*sy,n,o);continue;}const X=(x-ww/2)*sx+W/2,Y=H-(z+hh)*sy;
    if(t==='win')windowAt(g,ge,X,Y,ww*sx,hh*sy,o);else if(t==='door')doorAt(g,ge,X,Y,ww*sx,hh*sy,o);else if(t==='arch')arcadeAt(g,ge,X,Y,ww*sx,hh*sy,n||3,o);
    else if(t==='ac'){g.fillStyle='#eeeeea';g.fillRect(X,Y,ww*sx,hh*sy);g.fillStyle='#9a9a96';for(let k=0;k<5;k++)g.fillRect(X+4,Y+4+k*hh*sy/6,ww*sx-8,2);}
    else if(t==='vent'){g.fillStyle='rgba(40,40,40,.55)';for(let k=0;k<6;k++)g.fillRect(X,Y+k*hh*sy/6,ww*sx,hh*sy/12);}}
  const m=new THREE.MeshStandardMaterial({map:texOf(c),roughness:.86,metalness:0,emissive:0xffffff,emissiveMap:texOf(e),emissiveIntensity:0});
  return m;}
function tileTexture(base){
  const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d'),rows=6,cols=7,rh=256/rows,cw=256/cols;
  g.fillStyle=base;g.fillRect(0,0,256,256);
  for(let r=0;r<rows;r++)for(let k=0;k<cols+1;k++){const x=k*cw-(r%2)*cw/2,y=r*rh,j=(rnd()-.5)*26;
    const gr=g.createLinearGradient(0,y,0,y+rh);gr.addColorStop(0,`rgba(${255},${235},${215},${.10+rnd()*.06})`);gr.addColorStop(.7,'rgba(0,0,0,0)');gr.addColorStop(1,'rgba(20,8,4,.42)');
    g.fillStyle=`rgba(${j>0?255:0},${j>0?230:0},${j>0?200:0},${Math.abs(j)/160})`;g.fillRect(x+1,y,cw-2,rh);g.fillStyle=gr;g.fillRect(x+1,y,cw-2,rh);
    g.fillStyle='rgba(20,10,6,.35)';g.fillRect(x,y,1.5,rh);
    // the rounded profile of each tile
    const sh=g.createLinearGradient(x,0,x+cw,0);sh.addColorStop(0,'rgba(0,0,0,.18)');sh.addColorStop(.4,'rgba(255,255,255,.06)');sh.addColorStop(1,'rgba(0,0,0,.16)');g.fillStyle=sh;g.fillRect(x,y,cw,rh);}
  // moss and grime in places
  for(let i=0;i<40;i++){g.fillStyle=`rgba(${40+rnd()*30},${45+rnd()*25},${25},${.05+rnd()*.08})`;g.beginPath();g.arc(rnd()*256,rnd()*256,3+rnd()*14,0,7);g.fill();}
  const t=texOf(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;return t;}

/* ---------- geometry ---------- */
// box built Y-up then stood up, so every wall's texture reads upright; mats: [+x,-x,top,bottom,front(-y),back(+y)]
function box(w,d,h,mats){const g=new THREE.BoxGeometry(w,h,d);g.rotateX(Math.PI/2);g.translate(0,0,h/2);
  return new THREE.Mesh(g,mats);}
// hip roof over a W x D eave rectangle, ridge running along the longer side; UVs in units along the slope
function hipRoof(W,D,h,mat,trimMat){
  const along=W>=D,a=along?W:D,b=along?D:W,r=(a-b)/2,P=[],U=[];
  const tri=(p,q,s,uv)=>{P.push(...p,...q,...s);U.push(...uv);};
  const slope=Math.hypot(b/2,h);
  // in a frame where x runs along the ridge
  const E=[[-a/2,-b/2,0],[a/2,-b/2,0],[a/2,b/2,0],[-a/2,b/2,0]],R1=[-r,0,h],R2=[r,0,h];
  tri(E[0],E[1],R2,[-a/2,0,a/2,0,r,slope]);tri(E[0],R2,R1,[-a/2,0,r,slope,-r,slope]);     // front
  tri(E[2],E[3],R1,[a/2,0,-a/2,0,-r,slope]);tri(E[2],R1,R2,[a/2,0,-r,slope,r,slope]);     // back
  const sl2=Math.hypot(a/2-r,h);tri(E[1],E[2],R2,[-b/2,0,b/2,0,0,sl2]);tri(E[3],E[0],R1,[-b/2,0,b/2,0,0,sl2]);
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));
  if(!along)g.rotateZ(Math.PI/2);g.computeVertexNormals();
  const grp=new THREE.Group(),roof=new THREE.Mesh(g,mat);roof.castShadow=true;grp.add(roof);
  // ridge and hip caps
  const cap=(p,q)=>{const A=V(...p),B=V(...q),L=A.distanceTo(B),c=new THREE.Mesh(new THREE.CylinderGeometry(.055,.055,L,6),trimMat);c.position.copy(A).add(B).multiplyScalar(.5);
    c.quaternion.setFromUnitVectors(V(0,1,0),B.clone().sub(A).normalize());grp.add(c);};
  const rot=p=>along?p:[-p[1],p[0],p[2]];
  cap(rot(R1),rot(R2));for(const [e,rr] of [[E[0],R1],[E[1],R2],[E[2],R2],[E[3],R1]])cap(rot(e),rot(rr));
  return grp;}

/* ---------- one house ---------- */
const STYLES={
  // photo 1: two storeys, white, arched upper loggia, brown tiles
  loggia:{wall:'#f1efe8',trim:'#fbfaf5',skirt:'#5b5348',frame:'#f6f4ee',grille:'#2b2b2b',door:'#6b4a33',roof:'#6f5d52',lit:.55,storeys:2},
  // photo 2: wide single-storey bungalow, red tiles, arched veranda behind a white grille fence
  bungalow:{wall:'#f3f1ea',trim:'#ffffff',skirt:'#2f3230',frame:'#ffffff',grille:'#e9e9e6',door:'#7b5238',roof:'#b2452c',lit:.5,storeys:1,grilleFront:true},
  // a cream two-storey with a red roof and side car porch
  terrace:{wall:'#efe4c8',trim:'#fbf6e8',skirt:'#6c5c46',frame:'#ffffff',grille:'#3a3a3a',door:'#5d4030',roof:'#a8432d',lit:.5,storeys:2},
};
function buildHouse(kind,w,d,ctx){
  const o=STYLES[kind],G=new THREE.Group(),FH=o.storeys===1?1.2:1.08,H=FH*o.storeys,plinth=.14;
  const trimMat=new THREE.MeshStandardMaterial({color:o.trim,roughness:.7});
  const roofMat=new THREE.MeshStandardMaterial({map:tileTexture(o.roof),roughness:.78,metalness:0});roofMat.map.repeat.set(1.6,1.6);
  const capMat=new THREE.MeshStandardMaterial({color:new THREE.Color(o.roof).multiplyScalar(.8),roughness:.7});
  const base=box(w+.12,d+.12,plinth,new THREE.MeshStandardMaterial({color:0x8d877c,roughness:.9}));G.add(base);
  // facades
  const front=[],back=[],side=[];
  if(kind==='loggia'){
    front.push(['door',-w*.18,.0,.42,.78],['win',w*.2,.3,.62,.5],['win',-w*.38,.3,.34,.5],['arch',-w*.05,FH+.05,w*.62,.82,3],['win',w*.36,FH+.28,.34,.48]);
    side.push(['win',-d*.2,.3,.5,.48],['win',-d*.2,FH+.28,.5,.48],['ac',d*.26,FH+.62,.32,.2],['vent',d*.25,.35,.24,.16]);}
  else if(kind==='bungalow'){
    front.push(['arch',-w*.08,.02,w*.7,.98,4],['win',w*.38,.3,.5,.52]);
    side.push(['win',-d*.15,.3,.55,.52],['ac',d*.22,.75,.32,.2]);}
  else{
    front.push(['door',w*.05,.0,.42,.78],['win',-w*.28,.3,.62,.5],['win',w*.33,.3,.38,.5],['win',-w*.25,FH+.28,.62,.5],['win',w*.25,FH+.28,.62,.5]);
    side.push(['win',0,.3,.5,.48],['win',0,FH+.28,.5,.48],['ac',d*.3,FH+.6,.3,.2]);}
  back.push(['win',-w*.25,.3,.5,.48],['win',w*.25,.3,.35,.4]);if(o.storeys>1)back.push(['win',0,FH+.28,.55,.48]);
  const band=o.storeys>1?[FH]:null,OO={...o,band};
  const fM=facade(w,H,OO,front),bM=facade(w,H,OO,back),sM=facade(d,H,OO,side),s2=facade(d,H,OO,side.map(a=>[...a.slice(0,1),-a[1],...a.slice(2)]));
  const topM=new THREE.MeshStandardMaterial({color:0xd8d4ca,roughness:.9});
  const body=box(w,d,H,[sM,s2,topM,topM,fM,bM]);body.position.z=plinth;body.castShadow=true;body.receiveShadow=true;G.add(body);
  for(const m of [fM,bM,sM,s2])ctx.nightThings.emissive.push({m,k:.85});
  // eaves: soffit, white fascia board, then the tiled hip roof
  const ov=.32,ew=w+ov*2,ed=d+ov*2,rz=plinth+H;
  const soff=box(ew,ed,.06,trimMat);soff.position.z=rz;G.add(soff);
  const fas=box(ew+.04,ed+.04,.12,trimMat);fas.position.z=rz-.04;G.add(fas);
  const roof=hipRoof(ew,ed,Math.min(ew,ed)*.36,roofMat,capMat);roof.position.z=rz+.06;G.add(roof);
  // a lower front porch roof over the bungalow veranda (a small hip tied into the main one)
  if(kind==='bungalow'){const pw=w*.74,pr=hipRoof(pw+.4,.95,.38,roofMat,capMat);pr.position.set(-w*.08,-d/2-.2,plinth+H-.05);G.add(pr);
    for(let i=0;i<5;i++){const c=box(.12,.12,H-.05,trimMat);c.position.set(-w*.08-pw/2+i*pw/4,-d/2-.48,plinth);G.add(c);}}
  if(kind==='loggia'){// a slim balcony slab under the loggia
    const s=box(w*.66,.34,.07,trimMat);s.position.set(-w*.05,-d/2-.15,plinth+FH);G.add(s);}
  return G;}

/* ---------- yard: lawn, drive, boundary wall with grille and gate, porch with a parked car ---------- */
function grilleTexture(){const c=document.createElement('canvas');c.width=256;c.height=64;const g=c.getContext('2d');g.strokeStyle='#f4f4f0';g.lineWidth=3;
  g.beginPath();for(let x=4;x<256;x+=16){g.moveTo(x,0);g.lineTo(x,64);}g.moveTo(0,4);g.lineTo(256,4);g.moveTo(0,60);g.lineTo(256,60);g.stroke();
  g.lineWidth=2;for(let x=12;x<256;x+=32){g.beginPath();g.arc(x,32,9,0,7);g.stroke();}
  const t=texOf(c);t.wrapS=THREE.RepeatWrapping;return t;}
function groundTex(kind){const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d');
  if(kind==='lawn'){g.fillStyle='#5f8a3a';g.fillRect(0,0,256,256);for(let i=0;i<5000;i++){g.fillStyle=`hsla(${80+rnd()*30},${35+rnd()*25}%,${22+rnd()*22}%,.55)`;g.fillRect(rnd()*256,rnd()*256,1.5,2+rnd()*4);}}
  else{g.fillStyle='#b9aa92';g.fillRect(0,0,256,256);for(let y=0;y<256;y+=32)for(let x=(y/32%2)*16;x<256;x+=32){g.fillStyle=`hsl(${28+rnd()*10},${18+rnd()*12}%,${56+rnd()*10}%)`;g.fillRect(x+1,y+1,30,30);}
    g.fillStyle='rgba(0,0,0,.18)';for(let i=0;i<30;i++){g.beginPath();g.ellipse(80+rnd()*90,rnd()*256,6+rnd()*14,3+rnd()*6,0,0,7);g.fill();}}
  const t=texOf(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;return t;}

export function buildHouses({scene,web,nightThings,vehicleKit}){
  seed=7;const O=V(...web.origin),s=web.scale,root=new THREE.Group();root.position.copy(O);root.scale.setScalar(s);scene.add(root);
  const ctx={nightThings};
  const wallMat=new THREE.MeshStandardMaterial({color:0xf2f1ec,roughness:.85}),copeMat=new THREE.MeshStandardMaterial({color:0x3a3d3b,roughness:.7}),
    grM=new THREE.MeshStandardMaterial({map:grilleTexture(),alphaTest:.5,side:THREE.DoubleSide,roughness:.5,metalness:.3}),
    lawnT=groundTex('lawn'),paveT=groundTex('pave'),lawnM=new THREE.MeshStandardMaterial({map:lawnT,roughness:.95}),paveM=new THREE.MeshStandardMaterial({map:paveT,roughness:.9}),
    gateM=new THREE.MeshStandardMaterial({color:0xb9bcbc,roughness:.35,metalness:.7}),leaf=new THREE.MeshStandardMaterial({color:0x3d6b2c,roughness:.9,flatShading:true}),
    potM=new THREE.MeshStandardMaterial({color:0xb06a3c,roughness:.8});
  const kit=vehicleKit();   // parked cars: lights stay off
  const YF=13.85,YB=17.0;   // front boundary line, back of the plots
  // plots: [x0,x1,house kind,house width,porch side]
  const plots=[[-8.4,-2.85,'bungalow',4.3,0],[-1.15,3.35,'loggia',3.0,1],[3.45,8.0,'terrace',3.0,-1]];
  for(const [x0,x1,kind,hw,porch] of plots){
    const pw=x1-x0,cx=(x0+x1)/2,hd=kind==='bungalow'?2.2:2.45,hy=YB-hd/2-.05,hx=porch?cx-porch*(pw-hw)/2+porch*.05:cx;
    // lawn and drive
    const lawn=new THREE.Mesh(new THREE.PlaneGeometry(pw,YB-YF),lawnM);lawn.position.set(cx,(YF+YB)/2,.03);lawn.receiveShadow=true;root.add(lawn);
    lawnT.repeat.set(pw/2,1);
    const dx=porch?hx+porch*(hw/2+.68):cx,dw=porch?1.25:pw*.5,drive=new THREE.Mesh(new THREE.PlaneGeometry(dw,YB-YF-.02),paveM);drive.position.set(dx,(YF+YB)/2,.045);drive.receiveShadow=true;root.add(drive);
    const h=buildHouse(kind,hw,hd,ctx);h.position.set(hx,hy,.02);root.add(h);
    // boundary: low wall + grille panels + pillars, a sliding gate across the drive
    const segs=[[x0+.05,dx-dw/2],[dx+dw/2,x1-.05]];
    for(const [a,b] of segs){if(b-a<.1)continue;const L=b-a,m=(a+b)/2;
      const wl=box(L,.12,.28,wallMat);wl.position.set(m,YF,.02);root.add(wl);const cp=box(L+.02,.16,.04,copeMat);cp.position.set(m,YF,.3);root.add(cp);
      const gr=new THREE.Mesh(new THREE.PlaneGeometry(L,.32),grM.clone());gr.material.map=grM.map.clone();gr.material.map.repeat.set(L/1.2,1);gr.material.map.needsUpdate=true;gr.rotation.x=Math.PI/2;gr.position.set(m,YF,.5);root.add(gr);
      for(const px of [a,b]){const p=box(.2,.2,.72,wallMat);p.position.set(px,YF,.02);root.add(p);const pc=box(.24,.24,.05,copeMat);pc.position.set(px,YF,.74);root.add(pc);}}
    const gate=new THREE.Mesh(new THREE.PlaneGeometry(dw,.6),new THREE.MeshStandardMaterial({map:grM.map.clone(),alphaTest:.5,side:THREE.DoubleSide,color:0xc8cccc,metalness:.6,roughness:.35}));
    gate.material.map.repeat.set(dw/.7,1);gate.material.map.needsUpdate=true;gate.rotation.x=Math.PI/2;gate.position.set(dx+dw*.35,YF-.06,.34);root.add(gate);
    // side walls between plots
    for(const sx of [x0+.05,x1-.05]){const L=YB-YF,sw=box(.1,L,.5,wallMat);sw.position.set(sx,(YF+YB)/2,.02);root.add(sw);}
    // car porch: flat slab on slim columns with a parked car beneath
    if(porch){const px=dx,py=hy-.1,slab=box(1.35,2.2,.1,wallMat);slab.position.set(px,py,1.25);slab.castShadow=true;root.add(slab);
      const sf=box(1.42,2.27,.08,new THREE.MeshStandardMaterial({color:0xd9d5cc,roughness:.8}));sf.position.set(px,py,1.33);root.add(sf);
      for(const yy of [py-1.0]){const c=box(.1,.1,1.25,wallMat);c.position.set(px+porch*.6,yy,.02);root.add(c);}
      const car=new THREE.Group(),type=kind==='loggia'?'suv':'sedan',col=kind==='loggia'?0xd7d9dc:0x7a1d22;
      for(const [part,geo] of Object.entries(kit.types[type])){const mm=part==='paint'?kit.mats.paint.clone():kit.mats[part];if(part==='paint')mm.color.setHex(col);car.add(new THREE.Mesh(geo,mm));}
      car.userData.keep=true;car.rotation.z=Math.PI/2;car.scale.setScalar(.95);car.position.set(px,py-.1,.05);root.add(car);}
    // shrubs and potted plants along the front wall, a small tree in the corner
    for(let i=0;i<4;i++){const x=x0+.3+rnd()*(pw-.6);if(Math.abs(x-dx)<dw/2+.15)continue;
      const b=new THREE.Mesh(new THREE.IcosahedronGeometry(.16+rnd()*.1,0),leaf);b.position.set(x,YF+.25+rnd()*.25,.14);b.scale.z=.8;root.add(b);}
    for(let i=0;i<3;i++){const x=hx-hw/2+.3+i*.35,p=new THREE.Mesh(new THREE.CylinderGeometry(.07,.05,.14,8),potM);p.rotation.x=Math.PI/2;p.position.set(x,hy-hd/2-.2,.1);root.add(p);
      const l=new THREE.Mesh(new THREE.IcosahedronGeometry(.1,0),leaf);l.position.set(x,hy-hd/2-.2,.24);root.add(l);}
    const tx=porch?x0+.35+(porch<0?pw-.7:0):x1-.4,trunk=box(.07,.07,.9,new THREE.MeshStandardMaterial({color:0x6b5240,roughness:.9}));trunk.position.set(tx,YF+.45,.02);root.add(trunk);
    for(let k=0;k<3;k++){const c=new THREE.Mesh(new THREE.IcosahedronGeometry(.32-k*.05,1),leaf);c.position.set(tx+(rnd()-.5)*.2,YF+.45+(rnd()-.5)*.2,.95+k*.22);c.castShadow=true;root.add(c);}
  }
  // the lane between the plots, paved down to the footbridge
  const lane=new THREE.Mesh(new THREE.PlaneGeometry(1.6,YB-YF+.1),paveM);lane.position.set(-2.0,(YF+YB)/2,.04);root.add(lane);
  // fold the many small single-material parts into one mesh per material (few draw calls on phones)
  root.updateMatrixWorld(true);const inv=root.matrixWorld.clone().invert(),groups=new Map(),drop=[];
  root.traverse(c=>{if(!c.isMesh||Array.isArray(c.material))return;let p=c.parent;while(p&&p!==root){if(p.userData.keep)return;p=p.parent;}
    const g=(c.geometry.index?c.geometry.toNonIndexed():c.geometry.clone());for(const k of Object.keys(g.attributes))if(!['position','normal','uv'].includes(k))g.deleteAttribute(k);
    if(!g.attributes.uv)g.setAttribute('uv',new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count*2),2));
    g.clearGroups();g.applyMatrix4(inv.clone().multiply(c.matrixWorld));const key=c.material;if(!groups.has(key))groups.set(key,{list:[],shadow:false});
    const e=groups.get(key);e.list.push(g);e.shadow||=c.castShadow;drop.push(c);});
  for(const c of drop)c.parent.remove(c);
  for(const [mat,{list,shadow}] of groups){const m=new THREE.Mesh(mergeGeometries(list),mat);m.castShadow=shadow;root.add(m);}
  root.traverse(c=>{if(c.isMesh){c.receiveShadow=true;}});
  return root;}
