// Four glass skyscrapers on the Web Design Courtyard plaza, one per web project.
import * as THREE from 'three';
import {nightThings,addGlow,addLamp} from './park.js?v=4';

const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
const FLOOR=.6,PANEL=1.1;
let seed=7;const R=()=>(seed=(seed*16807)%2147483647)/2147483647;

// local (island) footprints of the old low buildings that the towers replace
export const TOWER_CUT=[-11.2,-4.6,10.2,7.2,.75];
// staggered so that all four read separately from the opening view
const SPECS=[
  {c:[-8.3,.5],w:4.6,d:4.6,floors:32,glass:'#4f7d93',tint:0x9cc4d6,crown:0x46e0ff,set:27},
  {c:[2.1,-1.7],w:4.4,d:4.2,floors:28,glass:'#7a6a55',tint:0xd9c3a2,crown:0xffc35a,set:0},
  {c:[-3,4.6],w:4.2,d:4.2,floors:40,glass:'#5a7590',tint:0xb8cde0,crown:0xff5ad7,set:34,spire:4.5},
  {c:[7.3,3.5],r:2.3,floors:36,glass:'#3f6a62',tint:0x9fd2c2,crown:0x7dff8a,set:0,round:true}];

function canvas(w,h,draw){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);return c;}
// one floor, four glass panels: spandrel band, mullions and a sky-ish gradient
function facadeTex(glass){
  const c=canvas(256,64,(g,w,h)=>{const gr=g.createLinearGradient(0,0,0,h);gr.addColorStop(0,'#dfe9ef');gr.addColorStop(.25,glass);gr.addColorStop(1,'#1c2a33');
    g.fillStyle=gr;g.fillRect(0,0,w,h);g.fillStyle='rgba(255,255,255,.08)';for(let i=0;i<4;i++)g.fillRect(i*64+6,4,10,h*.62);
    g.fillStyle='#2b3238';g.fillRect(0,h*.78,w,h*.22);g.fillStyle='#8d979c';g.fillRect(0,h*.78,w,2);
    g.fillStyle='#262c30';for(let i=0;i<=4;i++)g.fillRect(i*64-2,0,4,h);});
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=4;return t;}
// sixteen floors of random office lights for the night
function litTex(){
  const c=canvas(256,1024,(g,w,h)=>{g.fillStyle='#000';g.fillRect(0,0,w,h);
    for(let f=0;f<16;f++){const on=R()<.18?0:.45+R()*.5;for(let p=0;p<4;p++){if(R()>on)continue;const warm=R()<.75;
      g.fillStyle=warm?`rgb(255,${200+R()*30|0},${130+R()*40|0})`:`rgb(${190+R()*30|0},${215+R()*25|0},255)`;g.globalAlpha=.55+R()*.45;
      g.fillRect(p*64+4,f*64+4,56,64*.72);}}g.globalAlpha=1;});
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;return t;}
function podiumTex(){
  const c=canvas(256,64,(g,w,h)=>{g.fillStyle='#d8d0c0';g.fillRect(0,0,w,h);g.fillStyle='#22303a';g.fillRect(0,h*.18,w,h*.66);
    g.fillStyle='#b9ae98';for(let i=0;i<=4;i++)g.fillRect(i*64-4,0,8,h);g.fillStyle='rgba(255,255,255,.12)';for(let i=0;i<4;i++)g.fillRect(i*64+10,h*.2,8,h*.6);});
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;return t;}
function signTex(text){
  const c=canvas(1024,160,(g,w,h)=>{g.font='800 92px "DM Sans",Arial,sans-serif';g.textAlign='center';g.textBaseline='middle';
    let s=92;while(g.measureText(text).width>w*.94&&s>40){s-=4;g.font=`800 ${s}px "DM Sans",Arial,sans-serif`;}
    g.shadowColor='rgba(0,0,0,.55)';g.shadowBlur=8;g.fillStyle='#ffffff';g.fillText(text,w/2,h/2+4);});
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t;}

const FACADE=new Map(),LIT=[litTex(),litTex(),litTex()],POD=podiumTex();
function glassMat(spec,wid,floors,k){
  if(!FACADE.has(spec.glass))FACADE.set(spec.glass,facadeTex(spec.glass));
  const map=FACADE.get(spec.glass).clone(),em=LIT[k%3].clone();map.needsUpdate=em.needsUpdate=true;
  map.repeat.set(wid/(4*PANEL),floors);em.repeat.set(wid/(4*PANEL),floors/16);em.offset.y=R();
  const m=new THREE.MeshStandardMaterial({map,color:spec.tint,metalness:.55,roughness:.12,envMapIntensity:1.35,emissive:0xffffff,emissiveMap:em,emissiveIntensity:0});
  nightThings.emissive.push({m,k:1.25});return m;}
const roofMat=new THREE.MeshStandardMaterial({color:0x5d646a,roughness:.8}),plantMat=new THREE.MeshStandardMaterial({color:0x8a9196,roughness:.6,metalness:.3});
const pave=new THREE.MeshStandardMaterial({color:0xe9e3d6,roughness:.85});

// built Y-up so every side face keeps its texture upright, then stood up in the Z-up world;
// mats are given as [+x,-x,+y,-y,top,bottom]
function box(w,d,h,mats){const g=new THREE.BoxGeometry(w,h,d);g.rotateX(Math.PI/2);g.translate(0,0,h/2);
  return new THREE.Mesh(g,Array.isArray(mats)?[mats[0],mats[1],mats[4],mats[5],mats[3],mats[2]]:mats);}
function prism(r,h,mats){const g=new THREE.CylinderGeometry(r,r,h,8,1);g.rotateX(Math.PI/2);g.rotateZ(Math.PI/8);g.translate(0,0,h/2);return new THREE.Mesh(g,mats);}

export function buildTowers({scene,web,projects,hits}){
  const O=V(...web.origin),s=web.scale,out=[];
  // fresh paving over the cleared plaza
  const [x1,y1,x2,y2]=TOWER_CUT,sh=new THREE.Shape(),ch=2.2;
  sh.moveTo(x1+ch,y1);sh.lineTo(x2-ch,y1);sh.lineTo(x2,y1+ch);sh.lineTo(x2,y2-ch);sh.lineTo(x2-ch,y2);sh.lineTo(x1+ch,y2);sh.lineTo(x1,y2-ch);sh.lineTo(x1,y1+ch);sh.closePath();
  const plaza=new THREE.Mesh(new THREE.ShapeGeometry(sh),pave);plaza.position.set(O.x,O.y,O.z+.04*s);plaza.scale.setScalar(s);plaza.receiveShadow=true;scene.add(plaza);
  SPECS.forEach((sp,k)=>{
    const p=projects[k];if(!p)return;
    const g=new THREE.Group();g.position.set(O.x+sp.c[0]*s,O.y+sp.c[1]*s,O.z+.04*s);g.scale.setScalar(s);scene.add(g);
    const w=sp.round?sp.r*2:sp.w,d=sp.round?sp.r*2:sp.d,podH=2.6,H=sp.floors*FLOOR;
    // podium with shop fronts and a canopy
    const pw=w+1.1,pd=d+1.1,pm=POD.clone();pm.needsUpdate=true;pm.repeat.set(pw/(4*1.3),1);
    const podMat=new THREE.MeshStandardMaterial({map:pm,roughness:.55,metalness:.1});
    const pod=sp.round?prism(sp.r+.6,podH,[podMat,roofMat,roofMat]):box(pw,pd,podH,[podMat,podMat,podMat,podMat,roofMat,roofMat]);g.add(pod);
    const can=box(pw+.5,pd+.5,.12,new THREE.MeshStandardMaterial({color:0xf1ece2,roughness:.5}));can.position.z=podH*.42;g.add(can);
    // shaft (with an optional setback near the top)
    const low=sp.set?sp.set*FLOOR:H,addShaft=(ww,dd,hh,z,fl)=>{const per=sp.round?ww*Math.PI*.97:ww;
      const gm=glassMat(sp,per,fl,k),gm2=sp.round?gm:glassMat(sp,dd,fl,k+1);
      const m=sp.round?prism(ww/2,hh,[gm,roofMat,roofMat]):box(ww,dd,hh,[gm2,gm2,gm,gm,roofMat,roofMat]);m.position.z=z;g.add(m);return m;};
    const parts=[addShaft(w,d,low,podH,sp.set||sp.floors)];
    let topZ=podH+low,tw=w,td=d;
    if(sp.set){tw=w*.78;td=d*.78;parts.push(addShaft(tw,td,H-low,topZ,sp.floors-sp.set));topZ+=H-low;}
    // slab lines every few floors catch the light
    for(let f=8;f<sp.floors;f+=8){const z=podH+f*FLOOR;if(sp.set&&z>podH+low-.2)break;const b=sp.round?prism(sp.r+.06,.16,plantMat):box(w+.12,d+.12,.16,plantMat);b.position.z=z;g.add(b);}
    // crown: parapet, LED ring, plant rooms
    const cm=new THREE.MeshStandardMaterial({color:0x222a30,emissive:sp.crown,emissiveIntensity:.15,roughness:.4});nightThings.emissive.push({m:cm,k:2.6});
    const crown=sp.round?prism(tw/2+.08,.55,[cm,roofMat,roofMat]):box(tw+.16,td+.16,.55,[cm,cm,cm,cm,roofMat,roofMat]);crown.position.z=topZ;g.add(crown);
    const pr=box(tw*.5,td*.45,1.1,plantMat);pr.position.set(-tw*.12,td*.1,topZ+.55);g.add(pr);
    const pr2=box(tw*.25,td*.25,.7,plantMat);pr2.position.set(tw*.22,-td*.15,topZ+.55);g.add(pr2);
    let tip=topZ+1.6;
    if(sp.spire){const sg=new THREE.CylinderGeometry(.05,.22,sp.spire,8);sg.rotateX(Math.PI/2);sg.translate(0,0,sp.spire/2);const spire=new THREE.Mesh(sg,plantMat);spire.position.z=topZ+1.6;g.add(spire);tip=topZ+1.6+sp.spire;}
    addGlow(scene,V(g.position.x,g.position.y,g.position.z+tip*s+.15),0xff3030,1.4,1);
    // project name across the top of the face that looks at the visitor
    const sm=new THREE.MeshBasicMaterial({map:signTex(p.title.toUpperCase()),transparent:true,depthWrite:false,toneMapped:false,color:0xf4f7fa});
    const sw=Math.min(tw*.94,5.2),sign=new THREE.Mesh(new THREE.PlaneGeometry(sw,sw*160/1024),sm);
    sign.rotation.x=Math.PI/2;sign.position.set(0,-(sp.round?tw/2*Math.cos(Math.PI/8):td/2)-.05,topZ-.75);g.add(sign);
    nightThings.emissive.push({m:{set emissiveIntensity(v){sm.color.setScalar(.82+v*.18);}},k:1});
    g.traverse(o=>{if(o.isMesh&&o!==sign){o.castShadow=true;o.receiveShadow=true;}});
    for(const m of [pod,...parts]){m.userData.project=p;m.userData.island=web;hits.push(m);}
    // lamps on the plaza corners
    const cx=g.position.x,cy=g.position.y,lz=g.position.z;
    for(const [dx,dy] of [[-1,-1],[1,-1]])addLamp(scene,V(cx+dx*(w/2+1.1)*s,cy+dy*(d/2+1.1)*s,lz),2.4*s,plantMat);
    out.push({project:p,group:g,mid:[g.position.x,g.position.y,g.position.z+(podH+H*.45)*s],top:[g.position.x,g.position.y,g.position.z+(tip+1.2)*s]});
  });
  return out;
}
