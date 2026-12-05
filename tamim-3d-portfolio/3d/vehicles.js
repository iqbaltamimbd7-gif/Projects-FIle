// Detailed traffic: sedans, SUVs and buses built from real proportions (instanced),
// with glass, wheels, and head/tail lights that glow at night.
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

// side profile (x along the car, z up) extruded across its width; returns a Z-up geometry
function profile(pts,width,bevel=.03){
  const s=new THREE.Shape();s.moveTo(pts[0][0],pts[0][1]);for(const p of pts.slice(1))s.lineTo(p[0],p[1]);s.closePath();
  const g=new THREE.ExtrudeGeometry(s,{depth:width-bevel*2,bevelEnabled:true,bevelThickness:bevel,bevelSize:bevel,bevelSegments:2,curveSegments:4});
  g.rotateX(Math.PI/2);g.translate(0,(width-bevel*2)/2,0);return g;}
function boxAt(w,d,h,x,y,z){const g=new THREE.BoxGeometry(w,d,h);g.translate(x,y,z);return g;}
function wheelsAt(xs,y,r,w){const out=[];for(const x of xs)for(const sy of [-1,1]){const g=new THREE.CylinderGeometry(r,r,w,14);g.translate(x,sy*y,r);out.push(g);}return mergeGeometries(out);}
const strip=g=>{for(const k of Object.keys(g.attributes))if(!['position','normal'].includes(k))g.deleteAttribute(k);return g.index?g.toNonIndexed():g;};
const merge=list=>mergeGeometries(list.map(strip));

function sedan(suv){
  const W=suv?.74:.7,lift=suv?.05:0,
    body=suv?[[-.82,.14],[.82,.14],[.84,.26],[.8,.4],[.42,.44],[-.8,.45],[-.84,.3]]:[[-.8,.12],[.8,.12],[.82,.22],[.76,.33],[.4,.36],[-.62,.37],[-.8,.32]],
    cab=suv?[[-.78,.44],[.4,.44],[.2,.74],[-.74,.76]]:[[-.58,.36],[.38,.35],[.16,.56],[-.34,.57]];
  const paint=merge([profile(body.map(([x,z])=>[x,z+lift]),W),boxAt(suv?1.02:.52,W*.86,.025,suv?-.27:-.09,0,(suv?.76:.57)+lift)]);
  const glass=merge([profile(cab.map(([x,z])=>[x,z+lift]),W*.9,.02)]);
  const wheels=merge([wheelsAt(suv?[-.52,.52]:[-.5,.5],W*.43,suv?.17:.14,.12)]);
  const head=merge([boxAt(.03,.14,.05,suv?.83:.81,W*.32,(suv?.34:.26)+lift),boxAt(.03,.14,.05,suv?.83:.81,-W*.32,(suv?.34:.26)+lift)]);
  const tail=merge([boxAt(.03,.16,.05,suv?-.85:-.81,W*.33,(suv?.38:.29)+lift),boxAt(.03,.16,.05,suv?-.85:-.81,-W*.33,(suv?.38:.29)+lift)]);
  return {paint,glass,wheels,head,tail};}
function bus(){
  const W=.82,L=1.5;
  const paint=merge([profile([[-L,.16],[L,.16],[L,.92],[L-.06,.98],[-L+.04,.98],[-L,.92]],W),boxAt(1.2,W*.7,.08,-.2,0,1.02)]);
  const glass=merge([boxAt(2.7,W+.012,.3,-.1,0,.68),boxAt(.02,W*.86,.42,L+.006,0,.62)]);
  const wheels=merge([wheelsAt([-1.0,1.05],W*.42,.17,.14)]);
  const head=merge([boxAt(.03,.14,.06,L+.01,W*.32,.3),boxAt(.03,.14,.06,L+.01,-W*.32,.3)]);
  const tail=merge([boxAt(.03,.12,.12,-L-.01,W*.36,.36),boxAt(.03,.12,.12,-L-.01,-W*.36,.36)]);
  return {paint,glass,wheels,head,tail};}

export function vehicleKit(){
  const mats={
    paint:new THREE.MeshStandardMaterial({roughness:.28,metalness:.55,envMapIntensity:1.2}),
    glass:new THREE.MeshStandardMaterial({color:0x1a242c,roughness:.08,metalness:.85,envMapIntensity:1.4}),
    wheels:new THREE.MeshStandardMaterial({color:0x1b1b1d,roughness:.75}),
    head:new THREE.MeshStandardMaterial({color:0xf4f1e8,emissive:0xfff2d2,emissiveIntensity:.1,roughness:.2}),
    tail:new THREE.MeshStandardMaterial({color:0x8a1010,emissive:0xff1a10,emissiveIntensity:.15,roughness:.3})};
  return {mats,types:{sedan:sedan(false),suv:sedan(true),bus:bus()}};}
