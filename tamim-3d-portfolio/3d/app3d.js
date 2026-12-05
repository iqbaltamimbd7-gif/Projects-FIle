// The Project Courtyard: realistic 3D lake and islands (Three.js, Z-up world).
import * as THREE from 'three';
import {MapControls} from 'three/addons/controls/MapControls.js';
import {Water} from 'three/addons/objects/Water.js';
import {RGBELoader} from 'three/addons/loaders/RGBELoader.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
import {buildPark,animatePark,buildNightSky,nightThings,addGlow} from './park.js?v=4';
import {buildTowers,TOWER_CUT} from './towers.js?v=2';
import {prepareMerge} from './perf.js?v=1';
import {buildHouses,HOUSE_CUTS} from './houses.js?v=3';
import {buildLandmarks,LANDMARK_CUTS,isFoliage} from './landmarks.js?v=3';
import {vehicleKit} from './vehicles.js?v=1';
import {plantGrass} from './grass.js?v=4';
import {loadWildlife,animateWildlife,WILD_HOMES} from './wildlife.js?v=5';

THREE.Object3D.DEFAULT_UP.set(0,0,1);
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
const Z0=-1.15, TAU=Math.PI*2;
const mobile=matchMedia('(pointer:coarse)').matches||Math.min(innerWidth,innerHeight)<560;
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const hint=s=>{id('hint').textContent=s;};
const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t);};
let seed=7;const R=()=>{seed=(seed*16807)%2147483647;return (seed-1)/2147483646;};

/* ---------- loading progress ---------- */
let loadTotal=0,loadDone=0;
function track(p){loadTotal++;return p.finally(()=>{loadDone++;});}
// the loading card counts up smoothly towards real progress (creeping while big files arrive), then fades away
let shownPct=0,doneSince=0,lastTick=0;window.__load=()=>[loadDone,loadTotal,Math.floor(shownPct)];
(function loaderTick(now){const L=id('loader');if(!L)return;const all=loadTotal&&loadDone===loadTotal,dt=Math.min(.5,(now-(lastTick||now))/1000);lastTick=now;
  if(all&&!doneSince)doneSince=now;else if(!all)doneSince=0;
  const real=loadTotal?loadDone/loadTotal*100:0,target=all&&now-doneSince>300?100:Math.min(97,Math.max(real,shownPct+dt*2));
  shownPct=Math.min(target,shownPct+Math.max(dt*6,(target-shownPct)*(1-Math.exp(-dt*3.5))));
  const v=Math.floor(shownPct);id('loadpct').textContent=v;id('loadbar').style.width=v+'%';
  if(v>=100){setTimeout(()=>L.classList.add('done'),250);return;}requestAnimationFrame(loaderTick);})(0);

/* ---------- renderer, scene, camera ---------- */
const canvas=id('gl');
const renderer=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});
// phones: render near the panel's native resolution (about 1080 px across), the way Chrome's desktop mode does
const PR_MAX=mobile?Math.min(devicePixelRatio||1,Math.max(1.15,1080/Math.min(innerWidth,innerHeight))):Math.min(devicePixelRatio||1,1.5),PR_MIN=mobile?Math.min(PR_MAX,1.6):Math.min(PR_MAX,.85);
let pixelRatio=PR_MAX;
const portrait=()=>innerHeight>innerWidth*1.1;renderer.setPixelRatio(pixelRatio);
renderer.setSize(innerWidth,innerHeight,false);
renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=.92;
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFShadowMap;renderer.shadowMap.autoUpdate=false;
const reshadow=()=>{renderer.shadowMap.needsUpdate=true;};
const scene=new THREE.Scene();
scene.environmentRotation.set(Math.PI/2,0,0);scene.backgroundRotation.set(Math.PI/2,0,0);
const HAZE=new THREE.Color(0xb9cdd2),GLOOMC=new THREE.Color(0x77848a),NIGHTFOG=new THREE.Color(0x0b1322),NIGHTC=new THREE.Color(0x9fb6ff),MOONW=new THREE.Color(.55,.6,.75),NIGHTW=new THREE.Color(0x06222a);let lastNight=0;scene.fog=new THREE.Fog(HAZE.clone(),420,1300);
const camera=new THREE.PerspectiveCamera(portrait()?50:38,innerWidth/innerHeight,1,4000);camera.up.set(0,0,1);camera.layers.enable(1);
const controls=new MapControls(camera,canvas);
controls.enableDamping=true;controls.dampingFactor=.08;controls.screenSpacePanning=false;
controls.minDistance=12;controls.maxDistance=340;controls.maxPolarAngle=1.42;controls.minPolarAngle=.12;
controls.zoomSpeed=1.1;controls.rotateSpeed=.55;controls.panSpeed=1.1;

const sunDir=V(-.42,-.55,.72).normalize(),moonDir=V(.3,.5,.6).normalize(),lightDir=V();
const sun=new THREE.DirectionalLight(0xfff0d8,2.7);sun.castShadow=true;
sun.shadow.mapSize.set(mobile?1024:2048,mobile?1024:2048);sun.shadow.bias=-.0004;sun.shadow.normalBias=.04;
scene.add(sun,sun.target);
const hemi=new THREE.HemisphereLight(0xd8ecff,0x4b5a3a,.35);scene.add(hemi);

/* ---------- world layout (same coordinates as the 2D map) ---------- */
let W=null,stops=[],focus=null,meshes=[],pins=[],active=false,towerHits=[];
// opening view (landscape): over the fun park towards the towers, the wheel on the right
const OPEN={p:[49.8,-59.6,28],t:[7.1,3.1,13]};
function buildWorld(){
  const b0=homeAxes[0],l=Math.hypot(b0[0],b0[1]),e1=[b0[0]/l,b0[1]/l];let e2=[-e1[1],e1[0]];
  if(e2[0]*-homeAxes[2][0]+e2[1]*-homeAxes[2][1]<0)e2=[-e2[0],-e2[1]];
  let loU=1e9,hiU=-1e9,loV=1e9,hiV=-1e9;
  for(const i of islands){const [x1,y1,x2,y2]=i.meta.bounds,a=globalPoint(i,[x1,y1,0]),b=globalPoint(i,[x2,y2,0]);
    for(const [x,y] of [[a[0],a[1]],[a[0],b[1]],[b[0],a[1]],[b[0],b[1]]]){const u=x*e1[0]+y*e1[1],v=x*e2[0]+y*e2[1];loU=Math.min(loU,u);hiU=Math.max(hiU,u);loV=Math.min(loV,v);hiV=Math.max(hiV,v);}}
  if(!islands.length){loU=loV=-30;hiU=hiV=30;}
  const cu=(loU+hiU)/2,cv=(loV+hiV)/2,hu=(hiU-loU)/2,hv=(hiV-loV)/2;
  W={e1,e2,C:[e1[0]*cu+e2[0]*cv,e1[1]*cu+e2[1]*cv],A:hu*1.1+18,B:hv*1.15+22};
}
const shoreR=t=>1+.055*Math.sin(3*t+1.3)+.035*Math.sin(5*t+.4)+.022*Math.sin(9*t+2.1)+.012*Math.sin(17*t);
function polar(x,y){const dx=x-W.C[0],dy=y-W.C[1],u=(dx*W.e1[0]+dy*W.e1[1])/W.A,v=(dx*W.e2[0]+dy*W.e2[1])/W.B;return {d:Math.hypot(u,v),t:Math.atan2(v,u)};}
// signed distance (world units, approx.) from the shoreline; negative = lake
function shoreDist(x,y){const p=polar(x,y);return (p.d-shoreR(p.t))*Math.min(W.A,W.B);}
function shorePt(t,off=0){const k=shoreR(t)+off/Math.min(W.A,W.B),u=Math.cos(t)*W.A*k,v=Math.sin(t)*W.B*k;return [W.C[0]+W.e1[0]*u+W.e2[0]*v,W.C[1]+W.e1[1]*u+W.e2[1]*v];}
function hash(x,y){const s=Math.sin(x*127.1+y*311.7)*43758.5453;return s-Math.floor(s);}
function vnoise(x,y){const ix=Math.floor(x),iy=Math.floor(y),fx=x-ix,fy=y-iy,ux=fx*fx*(3-2*fx),uy=fy*fy*(3-2*fy);
  const a=hash(ix,iy),b=hash(ix+1,iy),c=hash(ix,iy+1),d=hash(ix+1,iy+1);return a+(b-a)*ux+(c-a)*uy+(a-b-c+d)*ux*uy;}
function fbm(x,y){let s=0,a=.5,f=1;for(let i=0;i<4;i++){s+=a*vnoise(x*f,y*f);f*=2.03;a*=.5;}return s;}
function groundH(x,y){
  const s=shoreDist(x,y);
  if(s<0)return Z0-.35-Math.min(7,-s*.22);
  const beach=Z0-.32+Math.min(s,7)*.2;
  const hills=(fbm(x*.012,y*.012)-.35)*16*smooth(12,90,s)+smooth(30,220,s)*5;
  return beach+Math.max(0,s-7)*.035+Math.max(0,hills)+fbm(x*.08,y*.08)*.35*smooth(2,9,s);
}

/* ---------- textures ---------- */
const texLoader=new THREE.TextureLoader();
function tex(url,srgb=true,rep=true){return track(texLoader.loadAsync(url).then(t=>{if(srgb)t.colorSpace=THREE.SRGBColorSpace;if(rep){t.wrapS=t.wrapT=THREE.RepeatWrapping;}t.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());return t;}));}

/* ---------- islands ---------- */
async function loadMesh(kind){
  const buf=await (await fetch('3d/mesh/'+kind+'.mesh')).arrayBuffer(),h=new DataView(buf);
  const mn=[0,1,2].map(k=>h.getFloat32(k*4,true)),mx=[0,1,2].map(k=>h.getFloat32(12+k*4,true)),N=h.getUint32(24,true);
  const q=new Uint16Array(buf,28,N*3),off=28+N*6+((4-(N*6)%4)%4),n=new Int8Array(buf,off,N*3),c=new Uint8Array(buf,off+N*3,N*3);
  const pos=new Float32Array(N*3),col=new Float32Array(N*3);
  for(let i=0;i<N*3;i++){const k=i%3;pos[i]=mn[k]+q[i]/65535*(mx[k]-mn[k]);const v=c[i]/255;col[i]=v*v;}
  let P=pos,Nn=n,Cc=col;
  const cuts=kind==='web'?[TOWER_CUT,...HOUSE_CUTS]:(LANDMARK_CUTS[kind]||[]);
  if(cuts.length){const keep=[];
    for(let t=0;t<N;t+=3){let cx=0,cy=0,mz=-9;for(let v=0;v<3;v++){const j=(t+v)*3;cx+=pos[j]/3;cy+=pos[j+1]/3;mz=Math.max(mz,pos[j+2]);}
      const cut=cuts.find(([a1,b1,a2,b2,z])=>cx>a1&&cx<a2&&cy>b1&&cy<b2&&mz>z);
      if(!cut||kind!=='web'&&(isFoliage(c[t*3],c[t*3+1],c[t*3+2])||(cut[5]||[]).some(([kx,ky,kr])=>Math.hypot(cx-kx,cy-ky)<kr)))keep.push(t);}
    P=new Float32Array(keep.length*9);Nn=new Int8Array(keep.length*9);Cc=new Float32Array(keep.length*9);
    keep.forEach((t,o)=>{P.set(pos.subarray(t*3,t*3+9),o*9);Nn.set(n.subarray(t*3,t*3+9),o*9);Cc.set(col.subarray(t*3,t*3+9),o*9);});}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));
  g.setAttribute('normal',new THREE.BufferAttribute(Nn,3,true));g.setAttribute('color',new THREE.BufferAttribute(Cc,3));
  g.computeBoundingSphere();g.computeBoundingBox();return g;
}
const islandMat=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.78,metalness:0,envMapIntensity:.8});
const islandNight={value:0};
islandMat.onBeforeCompile=sh=>{sh.uniforms.uNight=islandNight;
  sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vWP;').replace('#include <begin_vertex>','#include <begin_vertex>\nvWP=(modelMatrix*vec4(position,1.)).xyz;');
  sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nuniform float uNight;varying vec3 vWP;')
    .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
      vec3 vc=vColor;
      float glass=step(vc.r,.055)*step(.04,vc.g)*step(vc.g,.13)*step(.04,vc.b)*step(vc.b,.13)*step(abs(vc.g-vc.b),.035);
      float hh=fract(sin(dot(floor(vWP*vec3(1.1,1.1,1.6)),vec3(12.9898,78.233,37.719)))*43758.5453);
      totalEmissiveRadiance+=uNight*glass*vec3(1.,.7,.38)*(hh>.22?1.6+hh*2.2:.05);
      totalEmissiveRadiance+=uNight*vc*.035;`);};

/* ---------- bridges ---------- */
function bridgeTexture(name,len,width){
  const c=document.createElement('canvas');c.width=2048;c.height=Math.max(96,Math.min(512,Math.round(2048*width/len)));
  const g=c.getContext('2d');g.fillStyle='#5d6466';g.fillRect(0,0,c.width,c.height);
  for(let i=0;i<5000;i++){g.fillStyle=`rgba(${R()<.5?255:0},${R()<.5?255:0},${R()<.5?255:0},${.03+R()*.05})`;g.fillRect(R()*c.width,R()*c.height,2,2);}
  g.fillStyle='#d8d2bd';g.fillRect(0,c.height*.1,c.width,c.height*.03);g.fillRect(0,c.height*.87,c.width,c.height*.03);
  g.font='bold '+Math.floor(c.height*.42)+'px Arial, sans-serif';g.fillStyle='rgba(245,238,214,.88)';g.textAlign='center';g.textBaseline='middle';
  g.fillText(name,c.width/2,c.height*.52,c.width*.6);
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t;
}
function addBridge(r){
  const a=V(...r.start),b=V(...r.end),d=b.clone().sub(a),len=Math.hypot(d.x,d.y),ang=Math.atan2(d.y,d.x),w=r.width,z=Math.max(a.z,b.z,Z0+.9);
  const grp=new THREE.Group();grp.position.set((a.x+b.x)/2,(a.y+b.y)/2,z);grp.rotation.z=ang;
  const concrete=new THREE.MeshStandardMaterial({color:0x8d8f88,roughness:.9});
  const top=new THREE.MeshStandardMaterial({map:bridgeTexture(r.name,len,w),roughness:.85});
  const deck=new THREE.Mesh(new THREE.BoxGeometry(len,w,.55),[concrete,concrete,concrete,concrete,top,concrete]);deck.position.z=-.28;deck.castShadow=deck.receiveShadow=true;grp.add(deck);
  const rail=new THREE.MeshStandardMaterial({color:0xdfe4df,roughness:.5,metalness:.3});
  for(const s of [-1,1]){const bar=new THREE.Mesh(new THREE.BoxGeometry(len,.08,.08),rail);bar.position.set(0,s*(w/2-.1),.55);bar.castShadow=true;grp.add(bar);
    const n=Math.max(3,Math.round(len/2.2)),posts=new THREE.InstancedMesh(new THREE.BoxGeometry(.08,.08,.55),rail,n+1);
    for(let i=0;i<=n;i++){posts.setMatrixAt(i,new THREE.Matrix4().makeTranslation(-len/2+len*i/n,s*(w/2-.1),.28));}posts.castShadow=true;grp.add(posts);}
  const pierN=Math.max(1,Math.floor(len/9));
  for(let i=1;i<=pierN;i++){const p=new THREE.Mesh(new THREE.CylinderGeometry(.45,.55,z-Z0+2,10),concrete);p.rotation.x=Math.PI/2;p.position.set(-len/2+len*i/(pierN+1),0,-(z-Z0+2)/2);p.castShadow=true;grp.add(p);}
  scene.add(grp);
}

/* ---------- terrain ---------- */
function buildTerrain(maps){
  const ext=Math.max(W.A,W.B)+260,seg=mobile?110:220;
  const g=new THREE.PlaneGeometry(ext*2,ext*2,seg,seg),p=g.attributes.position,splat=new Float32Array(p.count*3);
  for(let i=0;i<p.count;i++){
    const x=p.getX(i)+W.C[0],y=p.getY(i)+W.C[1],s=shoreDist(x,y);p.setXYZ(i,x,y,groundH(x,y));
    const sand=1-smooth(2.5,5.5,s+fbm(x*.1,y*.1)*2),forest=smooth(12,26,s)*(.55+.45*fbm(x*.03+9,y*.03));
    const grass=Math.max(0,1-sand)*(1-forest);splat.set([grass,sand,forest*(1-sand)],i*3);
  }
  g.setAttribute('splat',new THREE.BufferAttribute(splat,3));g.computeVertexNormals();
  const m=new THREE.MeshStandardMaterial({roughness:.95,metalness:0,normalMap:maps.grassN,normalScale:new THREE.Vector2(.8,.8),envMapIntensity:.6});
  m.onBeforeCompile=sh=>{
    Object.assign(sh.uniforms,{tGrass:{value:maps.grass},tSand:{value:maps.sand},tForest:{value:maps.forest},uWet:{value:0}});
    sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nattribute vec3 splat;varying vec3 vSplat;varying vec3 vW;')
      .replace('#include <begin_vertex>','#include <begin_vertex>\nvSplat=splat;vW=(modelMatrix*vec4(position,1.)).xyz;')
;
    sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nuniform sampler2D tGrass,tSand,tForest;uniform float uWet;varying vec3 vSplat;varying vec3 vW;')
      .replace('#include <map_fragment>',`
        vec2 tuv=vW.xy*.09;
        float macro=texture2D(tGrass,vW.xy*.0061).g;
        vec3 gr=texture2D(tGrass,tuv).rgb*mix(.78,1.18,macro)*vec3(.78,1.08,.62);
        vec3 sd=texture2D(tSand,tuv*1.25).rgb;
        vec3 fo=texture2D(tForest,tuv*1.1).rgb*vec3(.55,.7,.42);
        vec3 w=vSplat/max(.001,vSplat.x+vSplat.y+vSplat.z);
        vec3 tc=gr*w.x+sd*w.y+fo*w.z;
        float wet=1.-smoothstep(${(Z0+.05).toFixed(2)},${(Z0+.9).toFixed(2)},vW.z);
        tc*=mix(1.,.62,max(wet,uWet*.5));
        diffuseColor.rgb*=tc;`)
      .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.35,max(1.-smoothstep('+(Z0+.05).toFixed(2)+','+(Z0+.9).toFixed(2)+',vW.z),uWet)*.8);');
    m.userData.shader=sh;
  };
  // the normal map needs uv; give it world uv so tbn is defined
  const uv=g.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,p.getX(i)*.09,p.getY(i)*.09);
  const mesh=new THREE.Mesh(g,m);mesh.receiveShadow=true;scene.add(mesh);return mesh;
}

/* ---------- forest: image-based trees baked from photoscanned models ---------- */
const TREE_IMGS=['island_tree_01_0','island_tree_01_1','island_tree_02_0','island_tree_02_1','island_tree_03_0','island_tree_03_1'];
async function treeAtlas(){
  const imgs=await Promise.all(TREE_IMGS.map(n=>track(new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=no;i.src='3d/tex/'+n+'.webp';}))));
  const cell=512,rows=1,cols=imgs.length,c=document.createElement('canvas');c.width=cell*cols;c.height=1024;const g=c.getContext('2d');
  const rects=imgs.map((im,i)=>{const h=Math.min(1024,im.height*cell/im.width);g.drawImage(im,i*cell,1024-h,cell,h);return {u:i/cols,v:0,w:1/cols,h:h/1024,ar:im.width/im.height};});
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.generateMipmaps=true;t.anisotropy=4;return {t,rects};
}
const treeUniforms={uTime:{value:0},uWind:{value:.25},uStorm:{value:0},uLight:{value:1},uMap:{value:null}};
function treeMaterial(){
  return new THREE.ShaderMaterial({
    uniforms:THREE.UniformsUtils.merge([THREE.UniformsLib.fog,{}]),
    vertexShader:`
      attribute vec3 offset;attribute vec2 size;attribute vec4 rect;attribute float phase;attribute float tint;
      uniform float uTime,uWind,uStorm;varying vec2 vUv;varying float vTint;varying float vShade;
      #include <fog_pars_vertex>
      void main(){
        vec3 right=normalize(vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]));
        vec3 up=normalize(vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]));
        float hgt=position.y;float bend=hgt*hgt;
        float gust=sin(uTime*1.3+phase)*.5+sin(uTime*2.9+phase*1.7)*.25;
        float sway=uWind*.06*gust+uStorm*(.32+.18*sin(uTime*3.4+phase*2.))*1.;
        vec3 p=offset+right*(position.x*size.x+bend*size.y*sway)+up*(hgt*size.y);
        vUv=vec2(rect.x+(position.x+.5)*rect.z,rect.y+hgt*rect.w);vTint=tint;vShade=.72+.28*hgt;
        vec4 mvPosition=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader:`
      uniform sampler2D uMap;uniform float uLight;varying vec2 vUv;varying float vTint;varying float vShade;
      #include <common>
      #include <fog_pars_fragment>
      void main(){
        vec4 c=texture2D(uMap,vUv);if(c.a<.5)discard;
        vec3 col=c.rgb*mix(vec3(.9,1.08,.82),vec3(1.08,1.06,.86),vTint)*vShade*uLight*1.25;
        gl_FragColor=vec4(col,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`,
    fog:true,side:THREE.DoubleSide});
}
const clearings=[],extraTrees=[],parkWalks=[];let park=null,nightSky=null;   // places kept free of trees (meadows, banners)
function plantForest(atlas){
  const mat=treeMaterial();Object.assign(mat.uniforms,treeUniforms);mat.uniforms.uMap.value=atlas.t;
  const geo=new THREE.InstancedBufferGeometry();const base=new THREE.PlaneGeometry(1,1);base.translate(0,.5,0);
  geo.index=base.index;geo.setAttribute('position',base.attributes.position);
  const count=mobile?1700:5200,offs=[],sizes=[],rects=[],phases=[],tints=[],shadowM=[];
  let tries=0;
  while(offs.length/3<count&&tries++<count*8){
    const t=R()*TAU,near=R()<.62,dist=near?6+R()*58:64+Math.pow(R(),.8)*(mobile?150:190);
    const [x,y]=shorePt(t,dist),s=shoreDist(x,y);if(s<4)continue;
    if(dist<11&&R()<.5)continue;
    if(clearings.some(c=>Math.hypot(x-c[0],y-c[1])<c[2]))continue;
    const v=Math.floor(R()*atlas.rects.length),r=atlas.rects[v],h=(6+R()*5.5)*(dist<12?.85:1)*(1+smooth(40,200,dist)*.4);
    const z=groundH(x,y)-.15;offs.push(x,y,z);sizes.push(h*r.ar*1.02,h);rects.push(r.u,r.v,r.w,r.h);phases.push(R()*TAU);tints.push(R());
    if(dist<70)shadowM.push([x,y,z,h]);
  }
  for(const [x,y,z,h] of extraTrees){const r=atlas.rects[Math.floor(R()*atlas.rects.length)];offs.push(x,y,z-.1);sizes.push(h*r.ar,h);rects.push(r.u,r.v,r.w,r.h);phases.push(R()*TAU);tints.push(R());}
  geo.setAttribute('offset',new THREE.InstancedBufferAttribute(new Float32Array(offs),3));
  geo.setAttribute('size',new THREE.InstancedBufferAttribute(new Float32Array(sizes),2));
  geo.setAttribute('rect',new THREE.InstancedBufferAttribute(new Float32Array(rects),4));
  geo.setAttribute('phase',new THREE.InstancedBufferAttribute(new Float32Array(phases),1));
  geo.setAttribute('tint',new THREE.InstancedBufferAttribute(new Float32Array(tints),1));
  geo.instanceCount=offs.length/3;
  const forest=new THREE.Mesh(geo,mat);forest.frustumCulled=false;forest.layers.set(1);scene.add(forest);
  // soft contact shadows under nearby trees (offset away from the sun)
  const sc=document.createElement('canvas');sc.width=sc.height=64;const g=sc.getContext('2d'),gr=g.createRadialGradient(32,32,0,32,32,32);
  gr.addColorStop(0,'rgba(0,0,0,.55)');gr.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=gr;g.fillRect(0,0,64,64);
  const blob=new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(sc),transparent:true,depthWrite:false,fog:true}),shadowM.length);
  const m=new THREE.Matrix4(),q=new THREE.Quaternion();
  shadowM.forEach(([x,y,z,h],i)=>{const r=h*.55;m.compose(V(x-sunDir.x*h*.35,y-sunDir.y*h*.35,groundH(x-sunDir.x*h*.35,y-sunDir.y*h*.35)+.06),q,V(r*1.6,r*1.2,1));blob.setMatrixAt(i,m);});
  blob.renderOrder=1;blob.layers.set(1);scene.add(blob);
  return forest;
}

/* ---------- skill banners on wooden posts ---------- */
const boards=[];
async function buildBoards(){
  const imgs=[ME,...SKILLS.map(k=>k.img).filter(Boolean)];
  await Promise.all(imgs.map(im=>track((im.complete&&im.naturalWidth?Promise.resolve():new Promise(ok=>{im.addEventListener('load',ok,{once:true});im.addEventListener('error',ok,{once:true});})))));
  if(ME.complete&&ME.naturalWidth)meOK=true;
  const wood=new THREE.MeshStandardMaterial({color:0x6b4a30,roughness:.9}),dark=new THREE.MeshStandardMaterial({color:0x3d2a1b,roughness:.85});
  for(const k of SKILLS){
    const [x,y]=shorePt(k.th,6.5),z=groundH(x,y),t=new THREE.CanvasTexture(boardTexture(k));t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;
    const g=new THREE.Group();g.position.set(x,y,z);g.rotation.z=Math.atan2(W.C[1]-y,W.C[0]-x)-Math.PI/2;   // face the lake
    const sway=new THREE.Group();g.add(sway);
    const bw=21,bh=11.8,pole=5.2;
    for(const sx of [-.34,.34]){const p=new THREE.Mesh(new THREE.CylinderGeometry(.32,.38,pole+bh*.5,10),wood);p.rotation.x=Math.PI/2;p.position.set(sx*bw,-.35,(pole+bh*.5)/2);p.castShadow=true;sway.add(p);}
    const frame=new THREE.Mesh(new THREE.BoxGeometry(bw+.9,.35,bh+.9),dark);frame.position.set(0,0,pole+bh/2);frame.castShadow=true;sway.add(frame);
    const face=new THREE.Mesh(new THREE.PlaneGeometry(bw,bh),new THREE.MeshStandardMaterial({map:t,roughness:.6,emissive:0xffffff,emissiveMap:t,emissiveIntensity:.12}));
    face.rotation.set(Math.PI/2,Math.PI,0);face.position.set(0,.19,pole+bh/2);face.userData.skill=k;sway.add(face);
    const cap=new THREE.Mesh(new THREE.BoxGeometry(bw+1.6,.9,.55),wood);cap.position.set(0,0,pole+bh+.7);cap.castShadow=true;sway.add(cap);
    scene.add(g);boards.push({g,sway,face,k,ph:R()*TAU});
  }
  reshadow();
}

/* ---------- animals ---------- */
let wild=null;
const MEADOWS=[[1.35,26,5],[2.3,30,4],[-.6,22,3],[2.95,24,3]];const mixers=[],walkers=[],flyers=[];let HEAD=Math.PI/2;
// animation level of detail: skeletons off screen wait, far ones step every 2nd/3rd frame (time is kept, so nothing slows down)
const VIEW={fr:new THREE.Frustum(),m:new THREE.Matrix4(),n:0,s:new THREE.Sphere(),p:new THREE.Vector3()};
function lodUpdate(mx,pos,dt,obj,far=1e9){mx._acc=(mx._acc||0)+dt;VIEW.s.center.copy(pos);VIEW.s.radius=3;if(!VIEW.fr.intersectsSphere(VIEW.s))return;
  const d=camera.position.distanceTo(pos),k=d>150?3:d>70?2:1;
  // a figure smaller than a couple of pixels is not drawn at all; small parts (visors) drop out sooner
  if(obj){obj.visible=obj.visible?d<far*1.08:d<far;if(obj.userData.small)obj.userData.small.visible=d<far*.3;if(!obj.visible)return;}if((VIEW.n+(mx._ph??=Math.floor(Math.random()*3)))%k)return;mx.update(Math.min(mx._acc,1));mx._acc=0;}
function cullable(o){o.traverse(c=>{if(c.isSkinnedMesh){c.frustumCulled=true;c.geometry.computeBoundingSphere();c.boundingSphere=c.geometry.boundingSphere.clone();c.boundingSphere.radius*=1.6;}});}
async function loadHumans(){
  const src=await new GLTFLoader().loadAsync('3d/models/Soldier.glb');const walk=src.animations.find(a=>a.name==='Walk')||src.animations[0];
  const b=new THREE.Box3().setFromObject(src.scene),k=.78/b.getSize(V()).y;
  // spread a limited crowd over every walkway
  const order=people.map((p,i)=>[p,(i*7919)%people.length]).sort((a,b)=>a[1]-b[1]).map(x=>x[0]),N=Math.min(order.length,mobile?14:44);
  const tints=[0xffffff,0xc9d8ff,0xffd6c4,0xd8ffd0,0xf0e0ff,0xfff1c2];
  for(let i=0;i<N;i++){const h=order[i],o=SkeletonUtils.clone(src.scene),inner=new THREE.Group(),outer=new THREE.Group();
    o.scale.setScalar(k);inner.rotation.x=Math.PI/2;inner.add(o);outer.add(inner);
    o.traverse(c=>{if(c.isMesh){c.castShadow=false;c.layers.set(1);c.material=c.material.clone();c.material.color.setHex(tints[i%tints.length]);c.material.roughness=.8;c.material.metalness=0;}});
    const mx=new THREE.AnimationMixer(o),act=mx.clipAction(walk);act.play();act.time=R()*walk.duration;act.timeScale=.75+h.sp*.6;
    cullable(o);o.traverse(c=>{if(c.isMesh&&/visor/i.test(c.name))outer.userData.small=c;});scene.add(outer);walkersH.push({...h,o:outer,mx});}
  manMesh.visible=headMesh.visible=false;humansOn=true;
}
async function loadAnimals(){
  const gl=new GLTFLoader();
  const [horse,flamingo,stork,parrot]=await Promise.all(['Horse','Flamingo','Stork','Parrot'].map(n=>track(gl.loadAsync('3d/models/'+n+'.glb'))));
  const fit=(g,len)=>{const o=g.scene;const b=new THREE.Box3().setFromObject(o),s=b.getSize(V());return len/Math.max(s.x,s.y,s.z);};
  function spawn(src,len,shadow=true){const o=SkeletonUtils.clone(src.scene),inner=new THREE.Group(),outer=new THREE.Group();
    o.scale.setScalar(fit(src,len));inner.rotation.x=Math.PI/2;inner.add(o);outer.add(inner);
    o.traverse(c=>{if(c.isMesh){c.castShadow=false;c.layers.set(1);c.material=c.material.clone();c.material.roughness=.85;c.material.metalness=0;}});
    const mx=new THREE.AnimationMixer(o);const act=mx.clipAction(src.animations[0]);act.play();mixers.push(mx);scene.add(outer);return {obj:outer,act,mx};}
  // wild horses roaming the meadows
  for(const [t,d,n] of MEADOWS){const [cx,cy]=shorePt(t,d);
    for(let i=0;i<n;i++){const h=spawn(horse,2.3);h.act.timeScale=.35+R()*.15;h.act.time=R()*2;
      walkers.push({...h,c:[cx,cy],r:4+R()*7,ph:R()*TAU,sp:(.02+R()*.02)*(R()<.5?-1:1),pause:R()*TAU});}}
  // birds circling over the lake
  const kinds=[[stork,3.2,10],[flamingo,3,8],[parrot,1.4,8]];
  for(const [src,len,n] of kinds)for(let i=0;i<(mobile?Math.ceil(n/2):n);i++){const b=spawn(src,len,false);b.act.timeScale=.8+R()*.5;
    const [cx,cy]=shorePt(R()*TAU,-(10+R()*40));flyers.push({...b,c:[cx,cy],r:14+R()*40,z:9+R()*20,ph:R()*TAU,sp:(.05+R()*.05)*(R()<.5?-1:1),bob:R()*TAU});}
}
function animateAnimals(t,dt){
  for(const m of mixers)lodUpdate(m,m.getRoot().getWorldPosition(VIEW.p),dt);
  for(const w of walkers){
    const walking=Math.sin(t*.12+w.pause)>-.25;w.act.paused=!walking;
    if(walking)w.ph+=w.sp*dt*6;
    const x=w.c[0]+Math.cos(w.ph)*w.r,y=w.c[1]+Math.sin(w.ph)*w.r*.7;
    w.obj.position.set(x,y,groundH(x,y)-.05);const sg=Math.sign(w.sp);w.obj.rotation.z=Math.atan2(Math.cos(w.ph)*w.r*.7*sg,-Math.sin(w.ph)*w.r*sg)+HEAD;
  }
  for(const f of flyers){f.ph+=f.sp*dt;const x=f.c[0]+Math.cos(f.ph)*f.r,y=f.c[1]+Math.sin(f.ph)*f.r;
    f.obj.position.set(x,y,f.z+Math.sin(t*.7+f.bob)*1.2);f.obj.rotation.z=f.ph+(f.sp>0?Math.PI/2:-Math.PI/2)+HEAD;}
}

/* ---------- weather ---------- */
const weather={rain:0,storm:0,rainT:0,stormT:0};
let rainMesh=null;
function makeRain(){
  // three identical 60 m layers stacked: the column scrolls down by one layer and wraps with no visible jump
  const n=mobile?2500:6000,L=3,g=new THREE.BufferGeometry(),p=new Float32Array(n*6*L);
  for(let i=0;i<n;i++){const x=(R()-.5)*160,y=(R()-.5)*160,z=R()*60;for(let l=0;l<L;l++)p.set([x,y,z+l*60,x+.25,y+.15,z+l*60-1.6],(i*L+l)*6);}
  g.setAttribute('position',new THREE.BufferAttribute(p,3));
  const m=new THREE.LineBasicMaterial({color:0xcad6db,transparent:true,opacity:0,depthWrite:false,fog:true});
  rainMesh=new THREE.LineSegments(g,m);rainMesh.frustumCulled=false;rainMesh.layers.set(1);scene.add(rainMesh);
}
weather.night=0;weather.nightT=0;
const nightBtn=document.createElement('button');nightBtn.id='nightBtn';nightBtn.setAttribute('aria-pressed','false');nightBtn.title='Day / night';
nightBtn.innerHTML='<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/></svg><span>Night</span>';
document.querySelector('.weather')?.append(nightBtn);
// night keeps the current view; the moon is put where this view shows open sky
function placeMoon(){
  const land=!portrait(),v=V(land?-.32:-.38,land?.76:.77,.5).unproject(camera).sub(camera.position).normalize();
  const h=Math.hypot(v.x,v.y)||1,el=Math.max(.07,Math.asin(v.z));v.set(v.x/h*Math.cos(el),v.y/h*Math.cos(el),Math.sin(el));
  nightSky.place(v);const k=land?150:175;nightSky.moon.scale.set(k,k,1);}
nightBtn.onclick=()=>{weather.nightT=weather.nightT?0:1;nightBtn.setAttribute('aria-pressed',String(!!weather.nightT));
  if(weather.nightT){if(fly)setTimeout(placeMoon,Math.max(0,fly.t0+fly.ms-performance.now())+50);else placeMoon();}};
function setWeather(k){weather[k+'T']=weather[k+'T']?0:1;id(k+'Btn').setAttribute('aria-pressed',String(!!weather[k+'T']));}
id('rainBtn').onclick=()=>setWeather('rain');id('stormBtn').onclick=()=>setWeather('storm');

/* ---------- camera moves ---------- */
let fly=null;
function flyTo(target,dist,ms=1100,dir){
  const d=dir||camera.position.clone().sub(controls.target).normalize();
  fly={t0:performance.now(),ms:Math.max(1,reduced?1:ms),fromT:controls.target.clone(),toT:target.clone(),fromP:camera.position.clone(),toP:target.clone().addScaledVector(d,dist)};
}
function baseDir(){const d=V(...MAP.camera).sub(V(...MAP.target)).normalize();
  if(portrait()){const x=d.x,y=d.y;d.x=y;d.y=-x;d.z*=1.25;d.normalize();}return d;}
function homeView(){
  const ext=Math.max(W.A,W.B),dir=baseDir();
  return {target:V(W.C[0],W.C[1],Z0),dist:ext*(innerWidth<innerHeight?3.1:1.85),dir};
}
function fit(ms=900){if(!W)return;hideIslandPanel();focus=null;ui();const h=homeView();flyTo(h.target,h.dist,ms,h.dir);}
function islandDist(i){
  if(!portrait())return Math.max(38,i.meta.span*i.scale*1.18);
  const d=baseDir(),rx=-d.y,ry=d.x,rl=Math.hypot(rx,ry)||1,[x1,y1,x2,y2]=i.meta.bounds;
  const hw=Math.max(...[[x1,y1],[x1,y2],[x2,y1],[x2,y2]].map(([x,y])=>Math.abs((x-(x1+x2)/2)*rx/rl+(y-(y1+y2)/2)*ry/rl)))*i.scale;
  const hf=Math.atan(Math.tan(THREE.MathUtils.degToRad(camera.fov)/2)*camera.aspect);return Math.max(26,hw*1.08/Math.tan(hf));}
let prevView=null;
function backToMap(){
  if(panel.hidden&&!focus)return;hideIslandPanel();focus=null;ui();
  const v=prevView||homeView();prevView=null;
  if(v.p){const d=v.p.clone().sub(v.t);flyTo(v.t,d.length(),1000,d.normalize());}else flyTo(v.target,v.dist,1000,v.dir);
}
function visit(stop,ms=1100){
  if(!stop)return;if(!focus&&panel.hidden)prevView={t:controls.target.clone(),p:camera.position.clone()};focus=stop;ui();
  const dir=baseDir();
  const cur=camera.position.clone().sub(controls.target);if(cur.lengthSq()>1&&!portrait())dir.copy(cur.normalize());
  flyTo(V(...stop.p),stop.land?islandDist(stop.island)*.62:islandDist(stop.island),ms,dir);
}
window.visit=visit;window.fit=fit;
function ui(){
  if(!records)return;
  document.body.classList.toggle('map-focused',!!focus);id('category').textContent=focus?(focus.land?focus.island.name:'Portfolio island'):'Portfolio islands';
  id('title').textContent=focus?focus.name:records.settings.site_title;
  window.__dbg={camera,controls,THREE,scene,weather,renderer};hint(focus?'Drag to explore · scroll or pinch to zoom · right-drag to turn.':'Drag anywhere to explore · scroll or pinch to zoom.');
  id('enter').textContent=focus?'Open projects':'Start tour';id('enter').hidden=!stops.length;id('previous').hidden=id('next').hidden=!focus;
}
function next(dir){const s=stops.filter(x=>!x.land);if(!s.length)return;const i=Math.max(0,s.findIndex(x=>x.island===focus?.island));visit(s[(i+dir+s.length)%s.length]);}

/* ---------- picking ---------- */
const ray=new THREE.Raycaster(),ndc=new THREE.Vector2();let down=null;
canvas.addEventListener('pointerdown',e=>{down={x:e.clientX,y:e.clientY};fly=null;stopDrone();});
canvas.addEventListener('pointerup',e=>{
  if(!down||Math.hypot(e.clientX-down.x,e.clientY-down.y)>7){down=null;return;}down=null;
  ndc.set(e.clientX/innerWidth*2-1,-(e.clientY/innerHeight)*2+1);ray.setFromCamera(ndc,camera);
  const hit=ray.intersectObjects([...meshes,...towerHits,...boards.map(b=>b.face)],false)[0];
  if(!hit){backToMap();return;}
  if(hit.object.userData.skill){openSkill(hit.object.userData.skill);return;}
  if(hit.object.userData.project){const s=stops.find(x=>x.project===hit.object.userData.project);if(s){openTower(s);return;}}
  const isl=hit.object.userData.island,s=stops.find(x=>x.island===isl&&!x.land);
  if(s&&focus?.island!==isl)visit(s);showIslandPanel(isl);
});

/* ---------- toolbar ---------- */
id('fit').onclick=()=>fit();
id('plus').onclick=()=>dolly(.78);id('minus').onclick=()=>dolly(1.28);
function dolly(k){const d=camera.position.clone().sub(controls.target);flyTo(controls.target.clone(),clamp(d.length()*k,controls.minDistance,controls.maxDistance),450,d.normalize());}
id('previous').onclick=()=>next(-1);id('next').onclick=()=>next(1);
id('enter').onclick=()=>{const s=focus||stops[0];if(!s)return;if(!focus)visit(s);showIslandPanel(s.island,s.land);};
const orbitBtn=id('orbit');orbitBtn.textContent='Tour';orbitBtn.setAttribute('aria-pressed','false');
orbitBtn.onclick=()=>{controls.autoRotate=!controls.autoRotate;controls.autoRotateSpeed=.6;orbitBtn.setAttribute('aria-pressed',String(controls.autoRotate));};
/* ---------- drone view: a scripted flight — a wide circuit of the lake, a swoop down to orbit the towers, back home ---------- */
let drone=null;const droneBtn=id('droneBtn');const sstep=(a,b,x)=>{const k=clamp((x-a)/(b-a),0,1);return k*k*(3-2*k);};
function startDrone(){if(!W)return;hideIslandPanel();tourCard(false);focus=null;ui();fly=null;controls.autoRotate=false;orbitBtn.setAttribute('aria-pressed','false');
  const C=V(W.C[0],W.C[1],Z0),ext=Math.max(W.A,W.B),tw=stops.filter(s=>s.project),T=V();
  if(tw.length){for(const s of tw)T.add(V(...s.p));T.multiplyScalar(1/tw.length);}else T.copy(C);
  const top=tw.length?Math.max(...tw.map(s=>(s.pin||s.p)[2])):Z0+20,p0=camera.position.clone(),off=p0.clone().sub(controls.target),h=homeView();
  const narrow=portrait();
  drone={t0:performance.now(),ms:reduced?1:(narrow?52000:48000),C,T:V(T.x,T.y,Z0+(top-Z0)*.55),p0,t0v:controls.target.clone(),a0:Math.atan2(off.y,off.x),
    r0:Math.hypot(off.x,off.y),h0:p0.z-Z0,R1:ext*(narrow?1.75:1.2),H1:ext*(narrow?.72:.5),R2:narrow?46:32,H2:(top-Z0)*(narrow?1.15:.9),
    home:{p:h.target.clone().addScaledVector(h.dir,h.dist),t:h.target.clone()}};
  controls.minDistance=4;document.body.classList.add('droning');droneBtn.setAttribute('aria-pressed','true');hint('Drone view — tap anywhere to take over.');}
function stopDrone(){if(!drone)return;drone=null;controls.minDistance=12;document.body.classList.remove('droning');droneBtn.setAttribute('aria-pressed','false');}
function droneFrame(){const D=drone,u=D.hold??Math.min(1,(performance.now()-D.t0)/D.ms);
  // climb out into the wide circuit, then swoop in on the towers and circle them
  const a=sstep(0,.12,u),b=sstep(.52,.7,u),home=sstep(.9,1,u);
  const ang=D.a0+TAU*.9*sstep(0,.56,u)+Math.PI*1.15*sstep(.56,.92,u);
  const r=THREE.MathUtils.lerp(THREE.MathUtils.lerp(D.r0,D.R1,a),D.R2,b),hgt=THREE.MathUtils.lerp(THREE.MathUtils.lerp(D.h0,D.H1,a),D.H2,b)+Math.sin(u*TAU*2)*2*(1-b);
  const tgt=D.t0v.clone().lerp(D.C,a).lerp(D.T,b),pos=V(tgt.x+Math.cos(ang)*r,tgt.y+Math.sin(ang)*r,Z0+hgt);
  pos.z=Math.max(pos.z,groundH(pos.x,pos.y)+6);
  tgt.lerp(D.home.t,home);pos.lerp(D.home.p,home);controls.target.copy(tgt);camera.position.copy(pos);
  if(u>=1){stopDrone();hint('');}}
droneBtn.onclick=()=>drone?stopDrone():startDrone();
window.__droneHold=u=>{if(drone)drone.hold=u;};   // for checking the flight path frame by frame
const brandwrap=id('brandwrap');function tourCard(open){brandwrap.classList.toggle('open',open);id('home').setAttribute('aria-expanded',String(open));}
id('home').onclick=()=>tourCard(!brandwrap.classList.contains('open'));
document.addEventListener('pointerdown',e=>{if(brandwrap.classList.contains('open')&&!brandwrap.contains(e.target))tourCard(false);});
window.addEventListener('keydown',e=>{if(e.key==='Escape'){tourCard(false);stopDrone();}if(dialog.open||!active)return;
  if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();next(e.key==='ArrowRight'?1:-1);}else if(e.key==='+'||e.key==='=')dolly(.8);else if(e.key==='-')dolly(1.25);});

/* ---------- pins ---------- */
function openTower(s){visit(s);hideIslandPanel();showProject(s.project,s.island.id,'',true);}
function makePins(){
  pins=stops.map(s=>{const b=node('button',null,'pin'+(s.land?' landmark':''));b.append(node('i',s.land?'·':icons[s.island.kind]),node('span',s.name));
    b.setAttribute('aria-label','Visit '+s.name);b.onclick=()=>{hoverHide(true);if(s.project)return openTower(s);visit(s);showIslandPanel(s.island,s.land);};layer.append(b);const pin={s,b,v:V(...(s.pin||s.p))};
    b.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')hoverSoon(pin);});b.addEventListener('pointerleave',e=>{if(e.pointerType==='mouse')hoverLater();});
    b.addEventListener('focus',()=>{if(matchMedia('(hover: hover)').matches)hoverSoon(pin,0);});b.addEventListener('blur',()=>hoverLater());return pin;});
}
/* ---------- hover preview: the project grid floats over open water next to the pin ---------- */
const hcard=document.createElement('section');hcard.className='hcard';hcard.hidden=true;hcard.setAttribute('aria-label','Project preview');document.body.append(hcard);
let hPin=null,hShowT=0,hHideT=0;
hcard.addEventListener('pointerenter',()=>clearTimeout(hHideT));hcard.addEventListener('pointerleave',()=>hoverLater());
function hoverSoon(pin,ms=110){clearTimeout(hHideT);clearTimeout(hShowT);if(hPin===pin&&!hcard.hidden)return;hShowT=setTimeout(()=>hoverShow(pin),ms);}
function hoverLater(){clearTimeout(hShowT);clearTimeout(hHideT);hHideT=setTimeout(()=>hoverHide(),260);}
function hoverHide(now){clearTimeout(hShowT);clearTimeout(hHideT);if(hcard.hidden)return;hPin=null;hcard.classList.remove('open');
  if(now)hcard.hidden=true;else setTimeout(()=>{if(!hPin)hcard.hidden=true;},220);}
function hoverItems(s){
  if(s.project)return {kicker:'Project tower',title:s.project.title,list:(s.project.media||[]).slice(0,6).map((m,n)=>({src:mediaThumb(m),cap:m.caption||'Photo '+(n+1),go:()=>{openTower(s);openViewer(s.project,n);}})),total:(s.project.media||[]).length,unit:'photo'};
  if(!window.records)return null;const all=records.projects.filter(p=>Number(p.island_id)===s.island.id),here=s.land?all.filter(p=>p.landmark===s.land):[],ps=[...here,...all.filter(p=>!here.includes(p))];
  const place=buildings.find(b=>b[0]===s.land);
  return {kicker:place?'At '+place[1]:'Portfolio island',title:s.island.name,total:ps.length,unit:'project',
    list:ps.slice(0,6).map(p=>({src:thumbOf(p),cap:p.title,go:()=>{visit(s);showIslandPanel(s.island,s.land);showProject(p,s.island.id,s.land,true);}}))};}
function hoverShow(pin){const s=pin.s,it=hoverItems(s);if(!it||pin.b.hidden){hoverHide(true);return;}
  hPin=pin;const head=node('div',null,'hc-head');head.append(node('small',it.kicker),node('b',it.title));
  const grid=node('div',null,'hc-grid'+(it.list.length<3?' few':''));
  it.list.forEach((x,n)=>{const c=node('button',null,'hc-cell');c.style.setProperty('--d',(n*35)+'ms');
    if(x.src){const im=new Image();im.src=x.src;im.alt='';c.append(im);}else c.append(node('i',icons[s.island.kind]||'✤'));
    c.append(node('span',x.cap));c.setAttribute('aria-label','Open '+x.cap);c.onclick=()=>{hoverHide(true);x.go();};grid.append(c);});
  const more=node('button',it.total?(it.total>it.list.length?'See all '+it.total+' '+it.unit+'s →':(it.total+' '+it.unit+(it.total>1?'s':''))+' · open →'):'Coming soon','hc-more');
  more.onclick=()=>{hoverHide(true);pin.b.click();};
  hcard.replaceChildren(head,...(it.list.length?[grid]:[]),more);hcard.classList.remove('open');hcard.hidden=false;hcard.style.left='0px';hcard.style.top='0px';
  const w=hcard.offsetWidth,h=hcard.offsetHeight,r=pin.b.getBoundingClientRect(),pos=waterSpot(r,w,h);
  hcard.style.left=pos.x+'px';hcard.style.top=pos.y+'px';hcard.style.transformOrigin=pos.ox+' '+pos.oy;pin.hx=r.left;pin.hy=r.top;
  requestAnimationFrame(()=>hcard.classList.add('open'));}
// how much of a screen rectangle looks onto open lake (not island, not building)?
const wPlane=new THREE.Plane(new THREE.Vector3(0,0,1),-Z0),wHit=V(),wNdc=new THREE.Vector2(),wRay=new THREE.Raycaster();
function isWater(x,y){if(shoreDist(x,y)>-1.5)return false;
  for(const i of islands){const [x1,y1,x2,y2]=i.meta.bounds,a=globalPoint(i,[x1,y1,0]),b=globalPoint(i,[x2,y2,0]),m=2;
    if(x>Math.min(a[0],b[0])-m&&x<Math.max(a[0],b[0])+m&&y>Math.min(a[1],b[1])-m&&y<Math.max(a[1],b[1])+m)return false;}return true;}
// screen rectangles of things the card should not sit on: island blocks, every building (pin column), the park and its wheel
function obstacleRects(){const out=[],box=(x1,y1,x2,y2,z1,z2)=>{let a=1e9,b=1e9,c=-1e9,d=-1e9,front=0;
    for(const x of [x1,x2])for(const y of [y1,y2])for(const z of [z1,z2]){wHit.set(x,y,z).project(camera);if(wHit.z>1)continue;front++;
      const sx=(wHit.x+1)/2*innerWidth,sy=(1-wHit.y)/2*innerHeight;a=Math.min(a,sx);b=Math.min(b,sy);c=Math.max(c,sx);d=Math.max(d,sy);}
    if(front)out.push([a,b,c,d]);};
  for(const i of islands){const [x1,y1,x2,y2]=i.meta.bounds,a=globalPoint(i,[x1,y1,0]),b=globalPoint(i,[x2,y2,0]);box(a[0],a[1],b[0],b[1],Z0,Z0+2.5);}
  for(const p of pins)box(p.v.x-2.2,p.v.y-2.2,p.v.x+2.2,p.v.y+2.2,Z0,p.v.z);
  if(park?.center){const C=park.center,t=park.wheelPos?park.wheelPos.z+10:14;box(C.x-16,C.y-12,C.x+16,C.y+12,Z0,4);box(C.x+.5,C.y-8,C.x+20.5,C.y-3,Z0,t);}
  return out;}
let wObs=[];
function waterScore(x0,y0,w,h){let sc=0,n=0;
  for(let iy=0;iy<4;iy++)for(let ix=0;ix<5;ix++){const sx=x0+w*(ix+.5)/5,sy=y0+h*(iy+.5)/4;n++;
    wNdc.set(sx/innerWidth*2-1,-(sy/innerHeight)*2+1);wRay.setFromCamera(wNdc,camera);
    if(wObs.some(o=>sx>o[0]&&sx<o[2]&&sy>o[1]&&sy<o[3]))continue;
    if(!wRay.ray.intersectPlane(wPlane,wHit))sc+=.55;else sc+=isWater(wHit.x,wHit.y)?1:0;}return sc/n;}
function waterSpot(r,w,h){camera.updateMatrixWorld();wObs=obstacleRects();
  const pinRects=pins.filter(p=>!p.b.hidden&&p!==hPin).map(p=>{const q=p.b.getBoundingClientRect();return [q.left,q.top,q.right,q.bottom];});const g=18,cx=r.left+r.width/2,cy=r.top+r.height/2,top=70,pad=12,cand=[];
  for(const [dx,dy,ox,oy] of [[1,0,'left','center'],[-1,0,'right','center'],[0,1,'center','top'],[0,-1,'center','bottom'],[1,1,'left','top'],[-1,1,'right','top'],[1,-1,'left','bottom'],[-1,-1,'right','bottom']]){
    let x=dx>0?r.right+g:dx<0?r.left-g-w:cx-w/2,y=dy>0?r.bottom+g:dy<0?r.top-g-h:cy-h/2;
    for(const push of [0,1]){const px=x+dx*push*w*.45,py=y+dy*push*h*.35,
      qx=clamp(px,pad,innerWidth-w-pad),qy=clamp(py,top,innerHeight-h-pad),
      cover=(Math.max(0,Math.min(qx+w,r.right+4)-Math.max(qx,r.left-4))*Math.max(0,Math.min(qy+h,r.bottom+4)-Math.max(qy,r.top-4)))>0;
      if(cover)continue;const hid=pinRects.filter(o=>o[0]<qx+w&&o[2]>qx&&o[1]<qy+h&&o[3]>qy).length;
      cand.push({x:qx,y:qy,ox,oy,s:waterScore(qx,qy,w,h)-push*.08-(qx!==px||qy!==py?.05:0)-hid*.18});}}
  cand.sort((a,b)=>b.s-a.s);return cand[0]||{x:clamp(r.right+g,pad,innerWidth-w-pad),y:clamp(cy-h/2,top,innerHeight-h-pad),ox:'left',oy:'center'};

}
const tmpV=V();
function placePins(){
  const dist=camera.position.distanceTo(controls.target);
  for(const p of pins){tmpV.copy(p.v).project(camera);
    const vis=tmpV.z<1&&Math.abs(tmpV.x)<1.1&&Math.abs(tmpV.y)<1.1&&(!p.s.land||dist<(portrait()?75:150));
    if(p.b.hidden!==!vis)p.b.hidden=!vis;
    if(p===hPin&&(!vis||Math.hypot(p.b.getBoundingClientRect().left-p.hx,p.b.getBoundingClientRect().top-p.hy)>36))hoverHide();
    if(vis){const tr=`translate(${((tmpV.x+1)/2*innerWidth).toFixed(1)}px,${((1-tmpV.y)/2*innerHeight).toFixed(1)}px) translate(-50%,-15%)`;if(tr!==p.tr){p.tr=tr;p.b.style.transform=tr;}}}
}

/* ---------- traffic: cars, buses and people ---------- */
const cars=[],people=[],carSets=[],walkersH=[];let manMesh=null,headMesh=null,humansOn=false;
function pathFn(pts){const seg=[];let L=0;for(let i=0;i<pts.length;i++){const a=pts[i],b=pts[(i+1)%pts.length],l=Math.hypot(b[0]-a[0],b[1]-a[1]);seg.push([a,b,L,l]);L+=l;}
  return d=>{d=((d%L)+L)%L;for(const [a,b,s0,l] of seg)if(d<=s0+l){const t=(d-s0)/(l||1);return {p:[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t],ang:Math.atan2(b[1]-a[1],b[0]-a[0])};}return {p:pts[0],ang:0};};}
const PAL=[0xc0392b,0xf2f2ee,0x2c3e50,0x2e86c1,0xd4ac0d,0x7f8c8d,0x1e8449,0x111111];
function buildTraffic(roads){
  const web=islands.find(i=>i.kind==='web'),toW=(isl,p)=>globalPoint(isl,p);
  if(web&&MAP.roads)MAP.roads.forEach((r,lane)=>{const f=pathFn(r.map(p=>toW(web,p)));for(let n=0;n<4;n++)cars.push({f,d:n*22+lane*13,sp:(n===1?3.2:4.4)*web.scale,bus:n===1,c:n===1?0x2b807a:PAL[(n*3+lane)%PAL.length],z:0});});
  if(web&&MAP.walks)MAP.walks.forEach((r,k)=>{const f=pathFn(r.map(p=>toW(web,p)));for(let n=0;n<3;n++)people.push({f,d:n*4.4+k,sp:(.7+n*.1)*web.scale,c:PAL[(n+k)%PAL.length],ph:R()*TAU});});
  for(const r of roads){const s=V(...r.start),e=V(...r.end),z=Math.max(s.z,e.z,Z0+.9);
    for(const side of [-1,1]){const off=V(r.cross[0]*side*r.width*.28,r.cross[1]*side*r.width*.28,0),a=s.clone().add(off),b=e.clone().add(off);
      const f=pathFn(side>0?[[a.x,a.y,z],[b.x,b.y,z],[b.x,b.y,z],[a.x,a.y,z]].slice(0,2):[[b.x,b.y,z],[a.x,a.y,z]]);
      cars.push({f,d:R()*r.length,sp:4+R()*2,bus:R()<.2,c:PAL[Math.floor(R()*PAL.length)],oneway:r.length});
      const wo=V(r.cross[0]*side*r.width*.44,r.cross[1]*side*r.width*.44,0),wa=s.clone().add(wo),wb=e.clone().add(wo);
      for(let n=0;n<3;n++)people.push({f:pathFn(side>0?[[wa.x,wa.y,z],[wb.x,wb.y,z]]:[[wb.x,wb.y,z],[wa.x,wa.y,z]]),d:R()*r.length*2,sp:.8+R()*.4,c:PAL[Math.floor(R()*PAL.length)],ph:R()*TAU,oneway:r.length});}}
  parkWalks.forEach((r,k)=>{const f=pathFn(r);for(let n=0;n<(r.length>4?9:3);n++)people.push({f,d:n*(r.length>4?9:4)+k,sp:.6+R()*.35,c:PAL[(n+k*3)%PAL.length],ph:R()*TAU});});
  // detailed cars: one instanced mesh per vehicle type and part
  const kit=vehicleKit();nightThings.emissive.push({m:kit.mats.head,k:5},{m:kit.mats.tail,k:4});
  cars.forEach(c=>{c.type=c.bus?'bus':(R()<.3?'suv':'sedan');});
  for(const [type,parts] of Object.entries(kit.types)){const list=cars.filter(c=>c.type===type);if(!list.length)continue;
    const set={list,meshes:[]};list.forEach((c,i)=>{c.slot=i;c.set=set;});
    for(const [part,geo] of Object.entries(parts)){const m=new THREE.InstancedMesh(geo,kit.mats[part],list.length);m.frustumCulled=false;m.castShadow=false;m.layers.set(1);
      if(part==='paint')list.forEach((c,i)=>m.setColorAt(i,new THREE.Color(c.type==='bus'?0x2b807a:c.c)));scene.add(m);set.meshes.push(m);}
    carSets.push(set);}
  const cloth=new THREE.MeshStandardMaterial({roughness:.8}),skin=new THREE.MeshStandardMaterial({color:0xc58c62,roughness:.7});
  const torso=new THREE.CylinderGeometry(.11,.13,.5,8);torso.rotateX(Math.PI/2);torso.translate(0,0,.32);
  const head=new THREE.SphereGeometry(.085,10,8);head.translate(0,0,.66);
  manMesh=new THREE.InstancedMesh(torso,cloth,people.length);headMesh=new THREE.InstancedMesh(head,skin,people.length);
  const col=new THREE.Color();people.forEach((p,i)=>manMesh.setColorAt(i,col.setHex(p.c)));
  for(const m of [manMesh,headMesh]){m.frustumCulled=false;m.castShadow=false;m.layers.set(1);scene.add(m);}
}
const _m=new THREE.Matrix4(),_q=new THREE.Quaternion(),_e=new THREE.Euler(),_v=V(),_s=V();
function animateTraffic(t,dt){
  if(!carSets.length)return;
  cars.forEach(c=>{c.d+=c.sp*dt*(1-weather.storm*.4);let d=c.d;if(c.oneway)d=d%c.oneway;const {p,ang}=c.f(d);
    _q.setFromEuler(_e.set(0,0,ang));_m.compose(_v.set(p[0],p[1],p[2]+.02),_q,_s.set(1,1,1));for(const m of c.set.meshes)m.setMatrixAt(c.slot,_m);});
  for(const st of carSets)for(const m of st.meshes)m.instanceMatrix.needsUpdate=true;
  if(humansOn){for(const h of walkersH){h.d+=h.sp*dt;let d=h.d;if(h.oneway)d=d%h.oneway;const {p,ang}=h.f(d);h.o.position.set(p[0],p[1],p[2]+.02);h.o.rotation.z=ang-Math.PI/2;lodUpdate(h.mx,h.o.position,dt,h.o,mobile?150:210);/* the soldier rig faces -Z */}return;}
  people.forEach((h,i)=>{h.d+=h.sp*dt;let d=h.d;if(h.oneway)d=d%h.oneway;const {p,ang}=h.f(d),bob=Math.abs(Math.sin(t*6+h.ph))*.035;
    _q.setFromEuler(_e.set(0,0,ang));_m.compose(_v.set(p[0],p[1],p[2]+.05+bob),_q,_s.set(1,1,1));manMesh.setMatrixAt(i,_m);headMesh.setMatrixAt(i,_m);});
  for(const m of [manMesh,headMesh])m.instanceMatrix.needsUpdate=true;
}

/* ---------- boot: show the map at once, stream the rest in ---------- */
let fastFor=0,lastRaise=-99,noRaise=false,merged=0,water,forest,terrain,clock=new THREE.Clock(),frameMs=16,slowFor=0,introDone=false;
function intro(){if(introDone)return;introDone=true;const s=stops.find(x=>x.island.kind==='web'&&!x.land)||stops[0];
  setTimeout(()=>{if(fly||down||focus)return;if(portrait()){if(!s)return;visit(s,1600);const d=fly.toP.clone().sub(fly.toT),L=d.length(),h=Math.hypot(d.x,d.y)||1,e=.22;fly.toP.copy(fly.toT).add(V(d.x/h*Math.cos(e)*L,d.y/h*Math.cos(e)*L,Math.sin(e)*L));return;}const t=V(...OPEN.t),d=V(...OPEN.p).sub(t);flyTo(t,d.length(),1200,d.normalize());},400);}
async function boot(){
  try{
    const kinds=['web','graphics','print','photo','packaging'];
    // start every download at once
    const hdrP=track(new RGBELoader().loadAsync('3d/tex/sky.hdr').then(t=>{t.mapping=THREE.EquirectangularReflectionMapping;return t;}));
    const wnP=tex('3d/tex/waternormals.jpg',false);
    const mapsP=Promise.all([tex('3d/tex/aerial_grass_rock_diff.webp'),tex('3d/tex/aerial_grass_rock_nor.webp',false),tex('3d/tex/coast_sand_01_diff.webp'),tex('3d/tex/forest_ground_04_diff.webp')]);
    const geomPs=new Map(kinds.map(k=>[k,track(loadMesh(k))]));
    const atlasP=treeAtlas();
    const [data,metas]=await Promise.all([
      track(fetch('api.php',{cache:'no-store'}).then(async r=>{const d=await r.json();if(!r.ok)throw Error(d.error||'The portfolio is unavailable.');return d;})),
      Promise.all(kinds.map(k=>track(fetch('assets/'+k+'.json').then(r=>r.json()).then(m=>[k,m]))))]);
    records=data;const meta=new Map(metas);
    islands=data.islands.map(r=>buildIsland(r,meta.get(r.kind)));
    const roads=data.roads.map(r=>buildRoad(r,islands)).filter(Boolean);
    id('brandName').textContent=data.settings.site_title;document.title=data.settings.site_title;
    for(const island of islands){stops.push({island,land:'',name:island.name,p:globalPoint(island,[island.meta.target[0],island.meta.target[1],1])});
      if(island.kind==='web')buildings.forEach(([land,name],i)=>{if(!['sayma','bella','seo'].includes(land))stops.push({island,land,name,p:globalPoint(island,MAP.pinsWorld[i])});});}
    buildWorld();window.__stops=stops;
    scene.background=HAZE.clone();
    const ext=Math.max(W.A,W.B)+30;Object.assign(sun.shadow.camera,{left:-ext,right:ext,top:ext,bottom:-ext,near:1,far:900});sun.shadow.camera.updateProjectionMatrix();
    sun.position.set(W.C[0]+sunDir.x*400,W.C[1]+sunDir.y*400,Z0+sunDir.z*400);sun.target.position.set(W.C[0],W.C[1],Z0);sun.target.updateMatrixWorld();
    const h=homeView();camera.position.copy(h.target).addScaledVector(h.dir,h.dist);controls.target.copy(h.target);controls.update();
    roads.forEach(addBridge);
    const gt=texLoader.load('3d/tex/aerial_grass_rock_diff.webp');gt.colorSpace=THREE.SRGBColorSpace;
    const hd=V(...MAP.camera).sub(V(...MAP.target));
    park=buildPark({scene,Z0,grassTex:gt,camDir:V(hd.x,hd.y,0).normalize(),parkWalks,extraTrees,web:islands.find(i=>i.kind==='web')});
    {const web=islands.find(i=>i.kind==='web');if(web){const ps=data.projects.filter(p=>Number(p.island_id)===web.id).sort((a,b)=>a.id-b.id).slice(0,4);
      for(const tw of buildTowers({scene,web,projects:ps,hits:towerHits}))stops.push({island:web,land:'tower'+tw.project.id,name:tw.project.title,p:tw.mid,pin:tw.top,project:tw.project});
      try{buildHouses({scene,web,nightThings,vehicleKit});}catch(e){console.warn('houses',e);}}}
    try{for(const m of buildLandmarks({scene,islands,nightThings}))meshes.push(m);}catch(e){console.warn('landmarks',e);}
    nightSky=buildNightSky(scene,V(W.C[0],W.C[1],0));
    {const h=V(-hd.x,-hd.y,0).normalize().applyAxisAngle(V(0,0,1),.32),el=.42;moonDir.set(h.x*Math.cos(el),h.y*Math.cos(el),Math.sin(el));nightSky.place(moonDir);}
    // street lamps along the island roads and the bridges (glow at night)
    const web=islands.find(i=>i.kind==='web');
    if(web&&MAP.roads)MAP.roads.forEach(r=>{let acc=0;for(let k=0;k<r.length;k++){const a=r[k],b=r[(k+1)%r.length],l=Math.hypot(b[0]-a[0],b[1]-a[1]);acc+=l;if(acc>6){acc=0;const g=globalPoint(web,[a[0],a[1],a[2]+2.3]);addGlow(scene,V(...g),0xffcf8f,2.4,.9);}}});
    for(const r of roads){const n=Math.max(2,Math.round(r.length/7));for(const sd of [-1,1])for(let k=0;k<=n;k++){const p=deckPoint(r,k/n,sd*r.width*.47,.95);addGlow(scene,V(p[0],p[1],Math.max(p[2],Z0+.9)+.9),0xffe2b0,.9,.75);}}
    buildTraffic(roads);makePins();ui();active=true;reshadow();
    for(const [t,d] of MEADOWS){const [cx,cy]=shorePt(t,d);clearings.push([cx,cy,16]);}
    for(const th of [.5,2.64,1.82,-1.5]){const [x,y]=shorePt(th,6.5);clearings.push([x,y,9]);}
    for(const th of WILD_HOMES){const [x,y]=shorePt(th,7);clearings.push([x,y,9]);}
    renderer.setAnimationLoop(frame);
    // pieces appear as they arrive
    for(const i of islands)geomPs.get(i.kind).then(g=>{const m=new THREE.Mesh(g,islandMat);m.position.set(...i.origin);m.scale.setScalar(i.scale);
      m.castShadow=m.receiveShadow=true;m.userData.island=i;scene.add(m);meshes.push(m);reshadow();if(i.kind==='web')intro();});
    setTimeout(intro,4000);
    wnP.then(wn=>{wn.wrapS=wn.wrapT=THREE.RepeatWrapping;
      water=new Water(new THREE.PlaneGeometry(3200,3200),{textureWidth:mobile?256:512,textureHeight:mobile?256:512,waterNormals:wn,
        sunDirection:sunDir.clone(),sunColor:0xfff2dc,waterColor:0x1a5f66,distortionScale:2.4,fog:true,alpha:1});
      water.material.uniforms.size.value=2.2;if(mobile)water.skipEvery=2;water.position.set(W.C[0],W.C[1],Z0);water.mirrorCamera?.layers.set(0);scene.add(water);});
    hdrP.then(hdr=>{scene.environment=hdr;scene.background=hdr;scene.backgroundIntensity=.95;scene.environmentIntensity=.9;});
    mapsP.then(([grass,grassN,sand,forestT])=>{terrain=buildTerrain({grass,grassN,sand,forest:forestT});reshadow();});
    atlasP.then(a=>{forest=plantForest(a);
      // grass tufts: thick near the shore and over the meadows, thinning up the hills
      texLoader.loadAsync('3d/tex/grass_tuft.webp').then(gt=>{const mc=MEADOWS.map(([t,d])=>shorePt(t,d));
        plantGrass({scene,texture:gt,uniforms:treeUniforms,count:mobile?3500:14000,R,place:()=>{let x,y;
          if(R()<.22){const c=mc[Math.floor(R()*mc.length)],a=R()*TAU,r=Math.sqrt(R())*17;x=c[0]+Math.cos(a)*r;y=c[1]+Math.sin(a)*r;}
          else{[x,y]=shorePt(R()*TAU,5+Math.pow(R(),1.7)*60);}
          if(shoreDist(x,y)<5.5)return null;return [x,y,groundH(x,y),1.05+R()*.75];}});reshadow();}).catch(e=>console.warn('grass',e));});
    buildBoards().catch(e=>console.warn('boards',e));
    makeRain();
    loadAnimals().catch(e=>console.warn('animals',e));
    loadHumans().catch(e=>console.warn('people',e));
    loadWildlife({scene,gltf:new GLTFLoader(),shorePt,shoreDist,groundH,Z0,mobile,R,lod:lodUpdate,cullable}).then(w=>{wild=w;window.__wild=w;}).catch(e=>console.warn('wildlife',e));
  }catch(e){console.error(e);hint(e.message==='Failed to fetch'?'Could not load the map. Refresh to try again.':e.message);brandwrap.classList.add('open');}
}

let composer=null,bloom=null;
function makeComposer(){composer=new EffectComposer(renderer);composer.setPixelRatio(pixelRatio);composer.setSize(innerWidth,innerHeight);composer.addPass(new RenderPass(scene,camera));
  bloom=new UnrealBloomPass(new THREE.Vector2(innerWidth,innerHeight),.85,.55,.82);composer.addPass(bloom);composer.addPass(new OutputPass());}
/* ---------- frame loop ---------- */
const ease=t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2;
function frame(){
  const dt=Math.min(.05,clock.getDelta()),t=clock.elapsedTime;
  VIEW.n++;VIEW.m.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);VIEW.fr.setFromProjectionMatrix(VIEW.m);
  if(fly){const k=Math.min(1,(performance.now()-fly.t0)/fly.ms),e=ease(k);controls.target.lerpVectors(fly.fromT,fly.toT,e);camera.position.lerpVectors(fly.fromP,fly.toP,e);
    // arc a little higher mid-flight
    camera.position.z+=Math.sin(k*Math.PI)*Math.min(40,fly.fromP.distanceTo(fly.toP)*.15);if(k>=1)fly=null;}
  if(drone)droneFrame();
  controls.update();
  // keep the view over the lake
  const off=controls.target.clone();const lim=Math.max(W.A,W.B)*1.05,dx=off.x-W.C[0],dy=off.y-W.C[1],dl=Math.hypot(dx,dy);
  if(dl>lim){const k=lim/dl;const nx=W.C[0]+dx*k,ny=W.C[1]+dy*k;camera.position.x+=nx-off.x;camera.position.y+=ny-off.y;controls.target.x=nx;controls.target.y=ny;}
  if(camera.position.z<groundH(camera.position.x,camera.position.y)+4)camera.position.z=groundH(camera.position.x,camera.position.y)+4;
  // weather easing
  weather.rain+=(weather.rainT-weather.rain)*Math.min(1,dt*.8);weather.storm+=(weather.stormT-weather.storm)*Math.min(1,dt*.6);
  weather.night+=(weather.nightT-weather.night)*Math.min(1,dt*.7);const night=weather.night;
  const gloom=Math.max(weather.rain*.55,weather.storm*.45);
  treeUniforms.uTime.value=t;treeUniforms.uStorm.value=weather.storm;treeUniforms.uWind.value=.25+weather.rain*.4;treeUniforms.uLight.value=(1-gloom*.35)*(1-night*.82);
  if(water){const u=water.material.uniforms;u.time.value+=dt*(.55+weather.storm*1.4);u.distortionScale.value=2.4+weather.storm*5+weather.rain*1.2;
    u.size.value=2.2-weather.storm*.9;u.sunColor.value.setRGB(1-gloom*.7,.95-gloom*.65,.86-gloom*.55).lerp(MOONW,night);u.sunDirection.value.copy(lightDir);u.waterColor.value.setHex(0x1a5f66).lerp(NIGHTW,night);}
  sun.intensity=THREE.MathUtils.lerp(2.7*(1-gloom*.75),.42*(1-gloom*.5),night);scene.environmentIntensity=.9*(1-gloom*.45)*(1-night*.93);scene.backgroundIntensity=.95*(1-gloom*.55)*(1-night*.98);
  sun.color.setHex(0xfff0d8).lerp(NIGHTC,night);hemi.intensity=.35*(1-night*.75);
  lightDir.copy(sunDir).lerp(moonDir,night).normalize();sun.position.set(W.C[0]+lightDir.x*400,W.C[1]+lightDir.y*400,Z0+lightDir.z*400);
  if(night>.002&&night<.998||Math.abs(night-lastNight)>.001){reshadow();lastNight=night;}
  islandNight.value=night;renderer.toneMappingExposure=.92+night*.18;
  for(const g of nightThings.glows){g.s.material.opacity=night*g.k;g.s.visible=g.s.material.opacity>.003;}for(const l of nightThings.lights)l.l.intensity=night*l.k;for(const e of nightThings.emissive)e.m.emissiveIntensity=night*e.k;
  for(const b of boards)b.face.material.emissiveIntensity=.12+night*.55;
  nightSky?.set(night,t,pixelRatio);animatePark(park,t,dt,night,weather.storm);
  scene.fog.color.copy(HAZE).lerp(GLOOMC,gloom).lerp(NIGHTFOG,night);scene.fog.near=420-gloom*300-night*120;scene.fog.far=1300-gloom*800-night*300;
  if(terrain?.material.userData.shader)terrain.material.userData.shader.uniforms.uWet.value=weather.rain;
  if(rainMesh){rainMesh.material.opacity=weather.rain*.55;rainMesh.visible=weather.rain>.02;
    if(rainMesh.visible){const p=controls.target;rainMesh.position.set(p.x,p.y,Z0-10-((t*38)%60));}}
  animateAnimals(t,dt);animateWildlife(wild,t,dt);
  if(merged<2&&introDone&&humansOn&&wild&&forest&&terrain&&water&&t>(merged?40:12)){merged++;const skip=new Set([...meshes.filter(m=>!m.userData.landmark),...towerHits,...boards.map(b=>b.g),nightSky?.grp||null,water,terrain,forest].filter(Boolean));
    const finish=prepareMerge(scene,skip);setTimeout(()=>{const r=finish();reshadow();
      // picking: merged landmark meshes stand in for the parts they replaced
      const seen=new Set();meshes=meshes.map(m=>{const n=r.replaced.get(m);if(n){n.userData.island=m.userData.island;return n;}return m;}).filter(m=>!seen.has(m)&&seen.add(m));console.log('merged',r.removed,'into',r.added);},1500);}
  for(const b of boards)b.sway.rotation.y=weather.storm*Math.sin(t*2.3+b.ph)*.045;
  animateTraffic(t,dt);
  const hv=homeView();window.__zoom=hv.dist/Math.max(1,camera.position.distanceTo(controls.target));
  if(typeof Sound!=='undefined'){Sound.weather(weather);if(((t*4)|0)!==frame.lastS){frame.lastS=(t*4)|0;Sound.level();}}
  if(night>.02&&!mobile){if(!composer)makeComposer();bloom.strength=.85*night;composer.render();}else renderer.render(scene,camera);placePins();
  // adaptive quality
  // aim for a steady 60: shed a little resolution when frames run long, win it back when there is headroom
  frameMs=frameMs*.94+dt*1000*.06;
  if(frameMs>18.5)slowFor+=dt;else slowFor=Math.max(0,slowFor-dt);
  if(frameMs<17.4)fastFor+=dt;else fastFor=0;
  const setPR=v=>{pixelRatio=Math.round(v*100)/100;renderer.setPixelRatio(pixelRatio);composer?.setPixelRatio(pixelRatio);renderer.setSize(innerWidth,innerHeight,false);};
  // calm: nothing changes while the world is still settling after load, a drop needs 3 s of slow frames,
  // at most one step back up, and never again after that (every change briefly blanks the canvas)
  const settled=loadTotal&&loadDone===loadTotal&&merged>=2;
  if(settled&&slowFor>3&&pixelRatio>PR_MIN){if(lastRaise>0)noRaise=true;setPR(Math.max(PR_MIN,pixelRatio-.15));slowFor=0;fastFor=0;}
  else if(settled&&fastFor>12&&!noRaise&&pixelRatio<PR_MAX){setPR(PR_MAX);lastRaise=t;noRaise=true;fastFor=0;}
}
addEventListener('resize',()=>{camera.fov=portrait()?50:38;camera.aspect=innerWidth/innerHeight;composer?.setSize(innerWidth,innerHeight);camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight,false);});
boot();
