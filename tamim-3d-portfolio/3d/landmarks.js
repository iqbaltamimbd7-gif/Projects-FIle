// Realistic replacements for the studio buildings on the four smaller islands: a row of colonial
// shophouses with a five-foot way (Graphic Design), a two-storey studio (Fold House), a brick print
// works with a sawtooth roof and chimney (Ink & Paper) and a glass pavilion (Video Editing).
import * as THREE from 'three';
import {box,hipRoof,facade,tileTexture,texOf,rnd,V} from './houses.js?v=3';

// mesh-local boxes cleared on each island; [x1,y1,x2,y2,zAbove,(keep circles [x,y,r])]
export const LANDMARK_CUTS={
  graphics:[[-4.55,-1.9,1.85,6.05,.12],[1.8,-.15,6.42,7.9,.12],[6.4,.45,11.75,8.55,.12,[[11.55,1.05,.5]]]],
  packaging:[[-3.6,-.95,3.7,3.5,.12]],
  print:[[-4.2,-1.25,3.3,3.35,.12],[-5.75,2.3,-4.55,3.45,.05]],
  photo:[[-3.85,-2.3,2.85,4.75,.12]]};
// palm fronds and tree crowns that lean into a cut are kept (strong green with little blue)
export const isFoliage=(r,g,b)=>g>r*1.15&&g>b*1.4;

const mat=(o)=>new THREE.MeshStandardMaterial({roughness:.8,metalness:0,...o});
function place(scene,isl){const g=new THREE.Group();g.position.set(...isl.origin);g.scale.setScalar(isl.scale);scene.add(g);return g;}
function nightOf(ctx,...ms){for(const m of ms)if(m.emissiveMap)ctx.nightThings.emissive.push({m,k:.8});}

/* ---------- Graphic Design island: three colonial shophouses ---------- */
function shophouse(G,ctx,{x0,x1,y0,y1,st,wall,shutter,sign}){
  const w=x1-x0,d=y1-y0,cx=(x0+x1)/2,FH=1.25,H=st*FH,way=.95,bays=Math.max(2,Math.round(w/2.3)),bw=w/bays;
  const o={wall,trim:'#f6efe0',skirt:'#5d554a',frame:'#efe7d6',grille:'#2c2c2c',door:'#5a3a26',shutter,lit:.5};
  // ground floor shopfronts, set back behind the five-foot way
  const shop=[],side=[],back=[];
  for(let b=0;b<bays;b++){const bx=-w/2+bw*(b+.5);shop.push(['steel',bx-bw*.22,.05,bw*.34,.95],['door',bx+bw*.2,0,bw*.28,.95]);}
  const gm=facade(w,FH,{...o,lit:.65},shop);const plain=facade(d-way,FH,o,[]);
  const ground=box(w-.04,d-way,FH,[plain,plain,mat({color:0xd8d2c6}),mat({color:0xd8d2c6}),gm,plain]);ground.position.set(cx,y0+way+(d-way)/2,0);G.add(ground);
  // upper storeys overhang the walkway
  const up=[],pil=[];for(let b=0;b<=bays;b++)pil.push(-w/2+b*bw);
  for(let f=0;f<st-1;f++)for(let b=0;b<bays;b++){const bx=-w/2+bw*(b+.5);up.push(['shut',bx-bw*.22,f*FH+.25,bw*.36,.78],['shut',bx+bw*.22,f*FH+.25,bw*.36,.78]);}
  for(let f=0;f<st-1;f++)side.push(['win',-d*.2,f*FH+.3,.5,.6],['win',d*.25,f*FH+.3,.5,.6]),back.push(['win',-w*.2,f*FH+.3,.6,.6],['win',w*.2,f*FH+.3,.6,.6]);
  const band=[];for(let f=1;f<st-1;f++)band.push(f*FH);
  const uo={...o,band,pilasters:pil.slice(1,-1),cornice:true};
  const fM=facade(w,H-FH,uo,up),sM=facade(d,H-FH,{...o,band},side),bM=facade(w,H-FH,{...o,band},back),top=mat({color:0xcfc8ba});
  const upper=box(w,d,H-FH,[sM,sM,top,mat({color:0xe9e2d2}),fM,bM]);upper.position.set(cx,y0+d/2,FH);upper.castShadow=true;G.add(upper);
  nightOf(ctx,gm,fM,sM,bM);
  // columns of the five-foot way
  const colM=mat({color:0xf3ece0});for(let b=0;b<=bays;b++){const c=box(.22,.22,FH,colM);c.position.set(x0+b*bw+(b===0?.11:b===bays?-.11:0),y0+.14,0);c.castShadow=true;G.add(c);}
  // floor of the walkway in old encaustic tiles
  const tc=document.createElement('canvas');tc.width=tc.height=128;const tg=tc.getContext('2d');
  for(let y=0;y<8;y++)for(let x=0;x<8;x++){tg.fillStyle=(x+y)%2?'#b4472f':'#e6dcc6';tg.fillRect(x*16,y*16,16,16);}
  const tt=texOf(tc);tt.wrapS=tt.wrapT=THREE.RepeatWrapping;tt.repeat.set(w*2,way*2);
  const floor=new THREE.Mesh(new THREE.PlaneGeometry(w,way),mat({map:tt,roughness:.5}));floor.position.set(cx,y0+way/2,.03);G.add(floor);
  // front parapet with the name, tiled roof behind
  const pm=facade(w,.75,{...o,cornice:true},sign?[['sign',0,.12,Math.min(w*.7,4.2),.5,sign]]:[]);nightOf(ctx,pm);
  const par=box(w,.18,.75,[top,top,top,top,pm,top]);par.position.set(cx,y0+.09,H);G.add(par);
  const roofM=mat({map:tileTexture('#a64a2e'),roughness:.8});roofM.map.repeat.set(1.4,1.4);
  const roof=hipRoof(w+.2,d+.1,w*.34,roofM,mat({color:0x7d3824}));roof.position.set(cx,y0+d/2+.1,H);G.add(roof);}
function graphics(scene,isl,ctx){const G=place(scene,isl);
  shophouse(G,ctx,{x0:-4.3,x1:1.8,y0:-1.45,y1:5.75,st:3,wall:'#c8836b',shutter:'#2f5a4a',sign:'PRINT GALLERY'});
  shophouse(G,ctx,{x0:1.85,x1:6.4,y0:-.05,y1:7.6,st:4,wall:'#e6d3a0',shutter:'#6b3d26'});
  shophouse(G,ctx,{x0:6.45,x1:11.4,y0:.65,y1:8.3,st:4,wall:'#9fbaa9',shutter:'#f1ead8'});
  return G;}

/* ---------- Thumbnail Studio island: Fold House, a two-storey studio ---------- */
function foldHouse(scene,isl,ctx){const G=place(scene,isl);
  const x0=-3.3,x1=3.3,y0=-.5,y1=3.15,w=x1-x0,d=y1-y0,FH=1.15,H=FH*2,pl=.15;
  const o={wall:'#f2ede2',trim:'#ffffff',skirt:'#4c463d',frame:'#3d3a35',grille:'rgba(0,0,0,0)',door:'#6a4a31',lit:.55,band:[FH],signBg:'#22413a'};
  const front=[];for(let k=0;k<4;k++)front.push(['steel',-w*.36+k*w*.24-(k>1?-.25:.25),.05,w*.17,.88]);front.push(['door',0,0,.55,.92],['sign',0,1.0,2.8,.36,'FOLD HOUSE']);
  for(let k=0;k<4;k++)front.push(['win',-w*.37+k*w*.245,FH+.28,.7,.6]);
  const side=[['win',-d*.2,.3,.6,.55],['win',d*.2,FH+.3,.6,.55],['ac',d*.3,.8,.3,.2]],back=[['win',-1.5,.3,.6,.55],['win',1.5,FH+.3,.6,.55],['win',0,FH+.3,.6,.55]];
  const fM=facade(w,H,o,front),sM=facade(d,H,o,side),bM=facade(w,H,o,back),top=mat({color:0xd6d0c4});nightOf(ctx,fM,sM,bM);
  const base=box(w+.14,d+.14,pl,mat({color:0x8b857a}));base.position.set(0,(y0+y1)/2,0);G.add(base);
  const body=box(w,d,H,[sM,sM,top,top,fM,bM]);body.position.set(0,(y0+y1)/2,pl);body.castShadow=true;G.add(body);
  // timber awning over the shop windows
  const aw=box(w*.92,.55,.06,mat({color:0x6b4a31}));aw.position.set(0,y0-.27,pl+.95);G.add(aw);
  const roofM=mat({map:tileTexture('#b4552f'),roughness:.8});roofM.map.repeat.set(1.5,1.5);const tr=mat({color:0xffffff,roughness:.7});
  const ov=.38,soff=box(w+ov*2,d+ov*2,.12,tr);soff.position.set(0,(y0+y1)/2,pl+H-.06);G.add(soff);
  const roof=hipRoof(w+ov*2,d+ov*2,(d+ov*2)*.4,roofM,mat({color:0x8a3c22}));roof.position.set(0,(y0+y1)/2,pl+H+.06);G.add(roof);
  return G;}

/* ---------- SEO Studio island: Ink & Paper print works ---------- */
function sawtooth(x0,w,y0,d,z,n,h,metal,glass){const P=[],U=[],Pg=[],Ug=[],tw=w/n;
  const q=(arr,uv,a,b,c,e,uvs)=>{arr.push(...a,...b,...c,...a,...c,...e);uv.push(...uvs);};
  for(let i=0;i<n;i++){const xa=x0+i*tw,xb=xa+tw,sl=Math.hypot(tw,h);
    q(P,U,[xa,y0,z],[xb,y0,z+h],[xb,y0+d,z+h],[xa,y0+d,z],[0,0,sl,0,sl,d,0,0,sl,d,0,d]);     // sloping metal
    q(Pg,Ug,[xb,y0,z+h],[xb,y0,z],[xb,y0+d,z],[xb,y0+d,z+h],[0,1,0,0,d,0,0,1,d,0,d,1]);       // north-light glazing
    P.push(xa,y0,z,xb,y0,z,xb,y0,z+h,xa,y0+d,z,xb,y0+d,z+h,xb,y0+d,z);U.push(0,0,1,0,1,1,0,0,1,1,1,0);}
  const mk=(p,u,m)=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(u,2));g.computeVertexNormals();const me=new THREE.Mesh(g,m);me.material.side=THREE.DoubleSide;me.castShadow=true;return me;};
  const grp=new THREE.Group();grp.add(mk(P,U,metal),mk(Pg,Ug,glass));return grp;}
function corrugated(){const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d');
  for(let x=0;x<128;x++){const v=128+Math.sin(x/128*Math.PI*16)*28;g.fillStyle=`rgb(${v*.62|0},${v*.72|0},${v*.72|0})`;g.fillRect(x,0,1,128);}
  for(let i=0;i<14;i++){g.fillStyle=`rgba(120,70,40,${.05+rnd()*.08})`;g.fillRect(rnd()*128,rnd()*128,3+rnd()*16,20+rnd()*60);}
  const t=texOf(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;return t;}
function inkPaper(scene,isl,ctx){const G=place(scene,isl);
  const x0=-4.0,x1=3.0,y0=-1.0,y1=3.1,w=x1-x0,d=y1-y0,H=2.5,cx=(x0+x1)/2;
  const o={brick:true,wall:'#8f4a32',trim:'#d9cbb3',skirt:'#3e3a36',frame:'#d8cfc0',grille:'rgba(0,0,0,0)',door:'#2e4a40',lit:.6,cornice:true,signBg:'#1f3d37'};
  const front=[];for(let k=0;k<5;k++){const x=-w/2+w*(k+.5)/5;if(k===2)front.push(['door',x,0,1.0,1.45]);else front.push(['steel',x,.35,.8,1.55]);}
  front.push(['sign',0,1.75,3.4,.45,'INK & PAPER']);
  const side=[];for(let k=0;k<3;k++)side.push(['steel',-d/2+d*(k+.5)/3,.35,.7,1.5]);
  const fM=facade(w,H,o,front),sM=facade(d,H,o,side),bM=facade(w,H,o,[['steel',-1.5,.35,.8,1.5],['steel',1.5,.35,.8,1.5]]),top=mat({color:0x6b6660});nightOf(ctx,fM,sM,bM);
  const body=box(w,d,H,[sM,sM,top,top,fM,bM]);body.position.set(cx,(y0+y1)/2,0);body.castShadow=true;G.add(body);
  const mt=corrugated();mt.repeat.set(1,1);const metal=mat({map:mt,roughness:.45,metalness:.55});
  const gl=facade(1,1,{wall:'#2a3338',trim:'#cfc6b6',skirt:'rgba(0,0,0,0)',frame:'#cfc6b6',lit:.6},[['steel',0,.1,.9,.8]]);for(const t of [gl.map,gl.emissiveMap]){t.wrapS=THREE.RepeatWrapping;t.needsUpdate=true;}nightOf(ctx,gl);
  G.add(sawtooth(x0,w,y0,d,H,3,.95,metal,gl));
  // the chimney
  const ch=document.createElement('canvas');ch.width=128;ch.height=512;const cg=ch.getContext('2d');cg.fillStyle='#7d3f2b';cg.fillRect(0,0,128,512);
  for(let y=0,r=0;y<512;y+=8,r++)for(let x=-(r%2)*10;x<128;x+=20){cg.fillStyle=`hsl(${12+rnd()*8},${40+rnd()*12}%,${24+rnd()*9}%)`;cg.fillRect(x+1,y+1,18,6);}
  cg.fillStyle='rgba(15,10,8,.55)';cg.fillRect(0,0,128,40);
  const chT=texOf(ch);chT.wrapS=THREE.RepeatWrapping;chT.repeat.set(2,1);
  const cy=new THREE.CylinderGeometry(.34,.44,5.2,16,1,true);cy.rotateX(Math.PI/2);cy.translate(0,0,2.6);const chim=new THREE.Mesh(cy,mat({map:chT,roughness:.9}));chim.position.set(-5.15,2.9,0);chim.castShadow=true;G.add(chim);
  for(const [z,r] of [[4.6,.42],[5.1,.4]]){const ring=new THREE.Mesh(new THREE.CylinderGeometry(r,r,.12,16),mat({color:0x5a2e20}));ring.rotation.x=Math.PI/2;ring.position.set(-5.15,2.9,z);G.add(ring);}
  return G;}

/* ---------- Video Editing island: glass pavilion ---------- */
function pavilion(scene,isl,ctx){const G=place(scene,isl);
  const cx=-.45,cy=1.35,R=2.7,H=2.4,seg=12;
  const base=new THREE.Mesh(new THREE.CylinderGeometry(R+.35,R+.4,.22,seg*2),mat({color:0xbdb6aa,roughness:.7}));base.rotation.x=Math.PI/2;base.position.set(cx,cy,.11);G.add(base);
  // curtain wall: mullions and spandrel painted on a glass texture that wraps the drum
  const c=document.createElement('canvas'),e=document.createElement('canvas');c.width=e.width=1024;c.height=e.height=256;const g=c.getContext('2d'),ge=e.getContext('2d');
  const gr=g.createLinearGradient(0,0,0,256);gr.addColorStop(0,'#5f7a86');gr.addColorStop(.5,'#22323a');gr.addColorStop(1,'#3b4f58');g.fillStyle=gr;g.fillRect(0,0,1024,256);ge.fillStyle='#000';ge.fillRect(0,0,1024,256);
  for(let i=0;i<seg*2;i++){const x=i*1024/(seg*2);if(rnd()<.6){ge.fillStyle=`rgba(255,${200+rnd()*30|0},${140+rnd()*40|0},.85)`;ge.fillRect(x,30,1024/(seg*2),100);ge.fillRect(x,150,1024/(seg*2),90);}}
  g.fillStyle='#d9d6cf';for(let i=0;i<=seg*2;i++)g.fillRect(i*1024/(seg*2)-3,0,6,256);g.fillRect(0,124,1024,14);g.fillRect(0,0,1024,8);g.fillRect(0,248,1024,8);
  const glassM=new THREE.MeshStandardMaterial({map:texOf(c),emissive:0xffffff,emissiveMap:texOf(e),emissiveIntensity:0,roughness:.08,metalness:.75,envMapIntensity:1.5});nightOf(ctx,glassM);
  const drum=new THREE.CylinderGeometry(R,R,H,seg,1,true);drum.rotateX(Math.PI/2);drum.translate(0,0,H/2);const wall=new THREE.Mesh(drum,glassM);wall.position.set(cx,cy,.22);wall.castShadow=true;G.add(wall);
  // white canopy disc, fascia and a glass lantern dome
  const white=mat({color:0xf1efe9,roughness:.55});
  const roof=new THREE.Mesh(new THREE.CylinderGeometry(R+.55,R+.55,.24,seg*3),white);roof.rotation.x=Math.PI/2;roof.position.set(cx,cy,.22+H+.12);roof.castShadow=true;G.add(roof);
  const dome=new THREE.Mesh(new THREE.SphereGeometry(1.5,24,10,0,Math.PI*2,0,Math.PI/2),new THREE.MeshStandardMaterial({color:0x6d8a94,roughness:.05,metalness:.8,envMapIntensity:1.6,transparent:true,opacity:.85}));
  dome.rotation.x=Math.PI/2;dome.scale.set(1,.45,1);dome.position.set(cx,cy,.22+H+.24);G.add(dome);
  // entrance vestibule with the studio name
  const o={wall:'#e9e6df',trim:'#ffffff',skirt:'#55504a',frame:'#2c2c2c',grille:'rgba(0,0,0,0)',door:'#1c262b',lit:.7,signBg:'#1b2f36'};
  const vf=facade(2.1,1.75,o,[['steel',0,0,1.3,1.15],['sign',0,1.25,1.9,.38,'VIDEO EDITING']]),vs=facade(1,1.75,o,[]),top=mat({color:0xdedad2});nightOf(ctx,vf);
  const vest=box(2.1,1.0,1.75,[vs,vs,top,top,vf,vs]);vest.position.set(cx,cy-R-.25,.22);G.add(vest);
  return G;}

export function buildLandmarks({scene,islands,nightThings}){
  seed();const ctx={nightThings},out=[];
  const by=k=>islands.find(i=>i.kind===k);
  for(const [k,fn] of [['graphics',graphics],['packaging',foldHouse],['print',inkPaper],['photo',pavilion]]){const isl=by(k);if(!isl)continue;
    try{const G=fn(scene,isl,ctx);G.traverse(c=>{if(c.isMesh){c.receiveShadow=true;c.userData.island=isl;c.userData.landmark=true;out.push(c);}});}catch(e){console.warn('landmark',k,e);}}
  return out;}
function seed(){for(let i=0;i<3;i++)rnd();}
