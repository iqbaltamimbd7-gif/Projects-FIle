// Wildlife that lives by the lake: deer and cows graze, wander and walk down to the water to drink;
// crocodiles bask on the beach and slide into the lake. All models are CC0 (Quaternius cow,
// Čestmír Dammer's doe); the crocodile is built here from primitives.
import * as THREE from 'three';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';

// bank angles where the herds live; the forest leaves a clearing at each so they can be seen
const DEER_HOMES=[.9,2.0,3.4,4.6,5.6],COW_HOMES=[1.45,2.7,5.1];
export const WILD_HOMES=[...DEER_HOMES,...COW_HOMES];
const TAU=Math.PI*2,V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);

/* ---------- a crocodile: skinned tube along a bone chain, crawling legs, swaying tail ---------- */
function scaleTexture(){
  const c=document.createElement('canvas');c.width=256;c.height=512;const g=c.getContext('2d');
  g.fillStyle='#343b20';g.fillRect(0,0,256,512);
  for(let y=0;y<512;y+=14)for(let x=(y/14%2)*9;x<256;x+=18){const d=Math.abs(x-128)/128;
    g.fillStyle=`rgba(${48+d*70|0},${54+d*62|0},${28+d*34|0},.9)`;g.beginPath();g.ellipse(x,y,8,6,0,0,TAU);g.fill();
    g.strokeStyle='rgba(20,24,10,.6)';g.lineWidth=1.4;g.stroke();}
  // dorsal ridge scutes, a pale belly
  g.fillStyle='rgba(30,34,16,.7)';for(let y=0;y<512;y+=12){g.fillRect(96,y,10,6);g.fillRect(150,y+6,10,6);}
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;return t;}
function crocodile(mat,legMat){
  const L=3.4,N=12,seg=L/N,root=new THREE.Group();
  // cross-section radius along the body (x from tail tip 0 to snout L)
  const prof=x=>{const u=x/L;if(u<.5)return .03+u*.42;if(u<.78)return .24-(u-.5)*.25;return .17-(u-.78)*.55;};
  const geo=new THREE.CylinderGeometry(1,1,L,14,N*3,false);geo.rotateZ(-Math.PI/2);geo.translate(L/2,0,0);
  const pos=geo.attributes.position,skinI=[],skinW=[];
  for(let i=0;i<pos.count;i++){const x=pos.getX(i),r=prof(x);let y=pos.getY(i)*r*1.3,z=pos.getZ(i)*r*.5;if(z<0)z*=.6;pos.setXYZ(i,x,y,z);
    const b=Math.max(0,Math.min(N-1,Math.floor(x/seg))),f=Math.max(0,Math.min(1,x/seg-b));skinI.push(b,Math.min(N-1,b+1),0,0);skinW.push(1-f,f,0,0);}
  geo.computeVertexNormals();geo.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(skinI,4));geo.setAttribute('skinWeight',new THREE.Float32BufferAttribute(skinW,4));
  // map the scales along the body
  const uv=geo.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i),pos.getX(i)/L*4);
  const bones=[];let prev=null;for(let i=0;i<N;i++){const b=new THREE.Bone();b.position.x=i?seg:0;if(prev)prev.add(b);bones.push(b);prev=b;}
  const mesh=new THREE.SkinnedMesh(geo,mat);mesh.add(bones[0]);mesh.bind(new THREE.Skeleton(bones));mesh.position.set(-L*.6,0,.06);
  mesh.castShadow=false;mesh.frustumCulled=false;root.add(mesh);
  // four splayed legs on the bones near the shoulders and hips
  // four legs splayed out sideways and down, like a crocodile's sprawl
  const legGeo=new THREE.CylinderGeometry(.045,.065,.36,6);legGeo.translate(0,.18,0);
  const legs=[];for(const [bi,side] of [[6,1],[6,-1],[8,1],[8,-1]]){const g=new THREE.Group(),leg=new THREE.Mesh(legGeo,legMat);
    leg.rotation.x=side>0?-.85:-(Math.PI-.85);leg.position.set(0,side*.12,0);g.add(leg);
    const foot=new THREE.Mesh(new THREE.SphereGeometry(.07,6,4),legMat);foot.scale.set(1.7,1.1,.45);foot.position.set(.04,side*(.12+.36*Math.cos(.85)),-.36*Math.sin(.85));g.add(foot);
    bones[bi].add(g);legs.push({g,side,front:bi>6});}
  // bulging eyes on top of the head and nostrils at the snout tip
  const eyeM=new THREE.MeshStandardMaterial({color:0x9a8a3a,roughness:.3,metalness:0});
  for(const side of [1,-1]){const e=new THREE.Mesh(new THREE.SphereGeometry(.045,8,6),eyeM);e.position.set(.12,side*.075,.1);bones[9].add(e);
    const n=new THREE.Mesh(new THREE.SphereGeometry(.022,6,4),legMat);n.position.set(.1,side*.03,.03);bones[11].add(n);}
  return {root,bones,legs,L};}

/* ---------- roaming behaviour shared by deer and cows ---------- */
function roamer(o,clips,home,opt){
  const mx=new THREE.AnimationMixer(o.inner),acts={};
  for(const [k,clip] of Object.entries(clips)){if(!clip)continue;acts[k]=mx.clipAction(clip);acts[k].play();acts[k].weight=0;}
  return {o,mx,acts,home,opt,state:'graze',until:Math.random()*8,target:null,cur:'graze',fade:{graze:1}};}

export async function loadWildlife(ctx){
  const {scene,gltf,shorePt,shoreDist,groundH,Z0,mobile,R}=ctx;
  const [deerG,cowG]=await Promise.all(['Deer','Cow'].map(n=>gltf.loadAsync('3d/models/'+n+'.glb')));
  const fit=(g,len)=>{const b=new THREE.Box3().setFromObject(g.scene),s=b.getSize(V());return len/Math.max(s.x,s.y,s.z);};
  function spawn(src,len){const o=SkeletonUtils.clone(src.scene),inner=new THREE.Group(),outer=new THREE.Group();
    o.scale.setScalar(fit(src,len));inner.rotation.x=Math.PI/2;inner.add(o);outer.add(inner);
    o.traverse(c=>{if(c.isMesh){c.castShadow=false;c.layers.set(1);c.material=c.material.clone();Object.assign(c.material,{roughness:.85,metalness:0,opacity:1,transparent:false,depthWrite:true});}});
    ctx.cullable?.(o);scene.add(outer);return {outer,inner:o};}
  const clip=(g,re)=>g.animations.filter(a=>re.test(a.name)).sort((a,b)=>b.duration-a.duration)[0];
  const deerClips={graze:clip(deerG,/idle/i),walk:clip(deerG,/run/i)},cowClips={graze:clip(cowG,/\|Idle$/),walk:clip(cowG,/WalkSlow/)};
  const herd=[];
  // homes at the forest edge, spread round the lake away from the opening view's foreground
  const deerHomes=DEER_HOMES.slice(0,mobile?3:5),cowHomes=COW_HOMES.slice(0,mobile?2:3);
  for(const th of deerHomes)for(let i=0;i<(mobile?1:2);i++){const s=spawn(deerG,1.9),c=shorePt(th+(R()-.5)*.06,4+R()*3);
    herd.push(roamer(s,deerClips,{t:th,c},{speed:2.2,walkScale:.42,len:1.9}));s.outer.position.set(c[0],c[1],groundH(c[0],c[1]));}
  for(const th of cowHomes)for(let i=0;i<(mobile?2:3);i++){const s=spawn(cowG,2.3),c=shorePt(th+(R()-.5)*.08,4.5+R()*3);
    herd.push(roamer(s,cowClips,{t:th,c},{speed:.9,walkScale:1,len:2.3}));s.outer.position.set(c[0],c[1],groundH(c[0],c[1]));}
  for(const a of herd){a.acts.graze.weight=1;a.acts.graze.time=R()*a.acts.graze.getClip().duration;a.outer=a.o.outer;a.yaw=R()*TAU;}
  // crocodiles
  const sm=new THREE.MeshStandardMaterial({map:scaleTexture(),roughness:.5,metalness:0}),lm=new THREE.MeshStandardMaterial({color:0x2c3218,roughness:.7});
  const crocs=[];for(const th of [.35,2.35,4.05].slice(0,mobile?2:3)){const c=crocodile(sm,lm);c.root.traverse(o=>{if(o.isMesh)o.layers.set(1);});scene.add(c.root);
    crocs.push({...c,t:th,u:R(),dir:R()<.5?1:-1,ph:R()*TAU,rest:R()*10});}
  return {herd,crocs,shorePt,shoreDist,groundH,Z0,R,lod:ctx.lod};
}

function blendTo(a,name,dt){a.cur=name;for(const [k,act] of Object.entries(a.acts)){const w=k===name?1:0;act.weight+=(w-act.weight)*Math.min(1,dt*2.5);}}
export function animateWildlife(W,t,dt){
  if(!W)return;const {herd,crocs,shorePt,shoreDist,groundH,Z0,R}=W;
  for(const a of herd){const p=a.outer.position;
    if(a.state==='graze'||a.state==='drink'){a.until-=dt;blendTo(a,'graze',dt);
      if(a.until<=0){// next: a stroll near home, or down to the water for a drink
        if(a.state!=='drink'&&R()<.35){const s=shorePt(a.home.t+(R()-.5)*.06,.7);a.target=[s[0],s[1]];a.next='drink';}
        else{const q=shorePt(a.home.t+(R()-.5)*.07,3+R()*4.5);a.target=[q[0],q[1]];a.next='graze';}  // stroll along the open bank, out of the trees
        a.state='walk';}}
    if(a.state==='walk'){blendTo(a,'walk',dt);if(a.acts.walk)a.acts.walk.timeScale=a.opt.walkScale;
      const dx=a.target[0]-p.x,dy=a.target[1]-p.y,d=Math.hypot(dx,dy),want=Math.atan2(dy,dx);
      let dyaw=((want-a.yaw+Math.PI)%TAU+TAU)%TAU-Math.PI;a.yaw+=dyaw*Math.min(1,dt*2.2);
      const step=Math.min(d,a.opt.speed*dt*(Math.abs(dyaw)<1?1:.3));p.x+=Math.cos(a.yaw)*step;p.y+=Math.sin(a.yaw)*step;
      if(d<.35){a.state=a.next;a.until=a.next==='drink'?7+R()*5:6+R()*12;}}
    p.z=Math.max(groundH(p.x,p.y),Z0+.05)-.04;a.outer.rotation.z=a.yaw+Math.PI/2;
    if(W.lod)W.lod(a.mx,p,dt,a.outer,190);else a.mx.update(dt);}
  for(const c of crocs){
    // crawl back and forth across the waterline: half the time basking on the sand, half swimming
    c.rest-=dt;let moving=c.rest<0;if(moving){c.u+=c.dir*dt*.045;if(c.u>1||c.u<0){c.dir*=-1;c.u=Math.max(0,Math.min(1,c.u));c.rest=6+R()*10;}}
    const off=-4+c.u*7,a=shorePt(c.t,off),b=shorePt(c.t,off+c.dir),x=a[0],y=a[1],gz=groundH(x,y),z=Math.max(gz,Z0-.1);
    c.root.position.set(x,y,z);c.root.rotation.z=Math.atan2(b[1]-y,b[0]-x);
    const k=moving?1:.15;c.ph+=dt*(moving?3.2:.6);
    c.bones.forEach((bn,i)=>{bn.rotation.z=Math.sin(c.ph-i*.55)*(i<6?.16:.05)*k*(i<6?(6-i)/6+.3:1);});
    for(const l of c.legs){const s=Math.sin(c.ph*1+(l.front?0:Math.PI)+(l.side>0?0:Math.PI));l.g.rotation.z=s*.5*k;l.g.position.z=Math.max(0,s)*.04*k;}}
}
