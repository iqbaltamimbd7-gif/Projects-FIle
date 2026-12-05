'use strict';
/* Nature layer for the Project Courtyard map:
   - realistic animated water (WebGL shader, world-anchored, follows pan / zoom / 3D)
   - a far shoreline all around with grass and a forest
   - ghats where tigers, deer, an elephant and crocodiles come to drink
   - flying birds with shadows, and an ambient water + bird soundscape */
const NATURE=(()=>{
const Z0=-1.15,TAU=Math.PI*2;
const seaC=id('sea'),forestC=id('forest'),wildC=id('wild'),skyC=id('sky');
let weather={rain:0,storm:0,wantRain:false,wantStorm:false},drops=[],boards=[],boardHits=[],quality=1,ema=16,lastTick=0,W=null,gl=null,uni={},noGL=false,flora=[],floraKey='',lastKey='',lastAnim=0,birds=[],ripples=[];
const start=performance.now();

/* ---------- helpers ---------- */
function rand(seed){return ()=>{seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
function hash2(x,y){const s=Math.sin(x*127.1+y*311.7)*43758.5453;return s-Math.floor(s);}
function vnoise(x,y){const ix=Math.floor(x),iy=Math.floor(y),fx=x-ix,fy=y-iy,ux=fx*fx*(3-2*fx),uy=fy*fy*(3-2*fy);
  const a=hash2(ix,iy),b=hash2(ix+1,iy),c=hash2(ix,iy+1),d=hash2(ix+1,iy+1);return a+(b-a)*ux+(c-a)*uy+(a-b-c+d)*ux*uy;}
const sm=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t);};
function shoreR(th){const c=Math.cos(th)/W.A,s=Math.sin(th)/W.B;
  return (1/Math.hypot(c,s))*(1+.07*Math.sin(3*th+.7)+.045*Math.sin(5*th+2.1)+.03*Math.sin(9*th+4)+.015*Math.sin(17*th+1.3));}
function toWorld(u,v){return [W.C[0]+W.e1[0]*u+W.e2[0]*v,W.C[1]+W.e1[1]*u+W.e2[1]*v];}
function shorePt(th,off,z=Z0){const r=shoreR(th)+off,[x,y]=toWorld(Math.cos(th)*r,Math.sin(th)*r);return [x,y,z];}
const t=()=>reduced.matches?6:(performance.now()-start)/1000;

/* ---------- world layout from the islands ---------- */
function buildWorld(){
  const b0=homeAxes[0],l=Math.hypot(b0[0],b0[1]),e1=[b0[0]/l,b0[1]/l];let e2=[-e1[1],e1[0]];
  if(e2[0]*-homeAxes[2][0]+e2[1]*-homeAxes[2][1]<0)e2=[-e2[0],-e2[1]];          // +e2 = away from the camera
  let loU=1e9,hiU=-1e9,loV=1e9,hiV=-1e9;const feet=[];
  for(const i of islands){
    const [x1,y1,x2,y2]=i.meta.bounds,a=globalPoint(i,[x1,y1,0]),b=globalPoint(i,[x2,y2,0]);
    feet.push([(a[0]+b[0])/2,(a[1]+b[1])/2,Math.abs(b[0]-a[0])/2,Math.abs(b[1]-a[1])/2]);
    for(const [x,y] of [[a[0],a[1]],[a[0],b[1]],[b[0],a[1]],[b[0],b[1]]]){
      const u=x*e1[0]+y*e1[1],v=x*e2[0]+y*e2[1];loU=Math.min(loU,u);hiU=Math.max(hiU,u);loV=Math.min(loV,v);hiV=Math.max(hiV,v);}
  }
  if(!feet.length){loU=loV=-30;hiU=hiV=30;}
  const cu=(loU+hiU)/2,cv=(loV+hiV)/2,hu=(hiU-loU)/2,hv=(hiV-loV)/2;
  W={e1,e2,C:[e1[0]*cu+e2[0]*cv,e1[1]*cu+e2[1]*cv],A:hu*1.1+16,B:hv*1.15+20,feet,
     bridges:roads.map(r=>[r.start[0],r.start[1],r.end[0],r.end[1],r.width])};
  // Ghats on the far bank (water lies towards the camera there, so reflections fall on water)
  W.ghats=[{th:2.02,kind:'tiger',r:7},{th:1.62,kind:'deer',r:7.5},{th:1.2,kind:'elephant',r:9},{th:2.42,kind:'tiger2',r:6.5},{th:.82,kind:'croc',r:7.5}]
    .map(g=>({...g,p:shorePt(g.th,.35),w:shorePt(g.th,-2)}));
  W.boards=SKILLS.map((k,i)=>({...k,i,p:shorePt(k.th,6.5)}));
  W.meadows=[[1.35,25,'deer4'],[2.25,28,'boar'],[.35,21,'peacock'],[2.85,21,'deer3'],[-.55,17,'rabbits']].map(([th,s,kind],i)=>({th,s,kind,i,p:shorePt(th,s),r:7}));
  buildFlora();makeBirds();makeWanderers();buildBoardHits();
}
function natureBounds(){
  if(!W)return null;let x1=1e9,x2=-1e9,y1=1e9,y2=-1e9;
  for(let k=0;k<48;k++){const p=shorePt(k/48*TAU,62+60*Math.abs(Math.sin(k/48*TAU))),q=[dot(p,homeAxes[0]),-dot(p,homeAxes[1])];
    x1=Math.min(x1,q[0]);x2=Math.max(x2,q[0]);y1=Math.min(y1,q[1]);y2=Math.max(y2,q[1]);}
  return {x1,x2,y1,y2};
}

/* ---------- sprites: low-poly trees, palms, bushes, reeds, rocks ---------- */
function canvas(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return c;}
function softShadow(g,x,y,rx,ry,a){g.save();g.translate(x,y);g.scale(1,ry/rx);const gr=g.createRadialGradient(0,0,0,0,0,rx);
  gr.addColorStop(0,`rgba(12,32,14,${a})`);gr.addColorStop(.6,`rgba(12,32,14,${a*.55})`);gr.addColorStop(1,'rgba(12,32,14,0)');g.fillStyle=gr;g.beginPath();g.arc(0,0,rx,0,TAU);g.fill();g.restore();}
function lump(g,cx,cy,r,hue,sat,lit,R,squash=.92){
  const n=10,pts=[];for(let i=0;i<n;i++){const a=i/n*TAU+R()*.35,rr=r*(.84+R()*.26);pts.push([cx+Math.cos(a)*rr,cy+Math.sin(a)*rr*squash]);}
  const lx=cx-r*.32,ly=cy-r*.36,inner=[];
  for(let i=0;i<5;i++){const a=i/5*TAU+R()*.5,rr=r*(.42+R()*.12);inner.push([lx+r*.12+Math.cos(a)*rr,ly+r*.14+Math.sin(a)*rr*squash]);}
  const tri=(a,b,c,L)=>{g.fillStyle=`hsl(${hue},${sat}%,${L}%)`;g.strokeStyle=g.fillStyle;g.lineWidth=1;g.beginPath();g.moveTo(...a);g.lineTo(...b);g.lineTo(...c);g.closePath();g.fill();g.stroke();};
  for(let i=0;i<n;i++){const a=pts[i],b=pts[(i+1)%n],mx=(a[0]+b[0])/2-cx,my=(a[1]+b[1])/2-cy,sh=(-mx*.75-my*.65)/r;
    const k=inner[Math.floor(i/2)%5];tri(k,a,b,lit+sh*11+(R()-.5)*5);}
  for(let i=0;i<5;i++){const a=inner[i],b=inner[(i+1)%5],mx=(a[0]+b[0])/2-cx,my=(a[1]+b[1])/2-cy,sh=(-mx*.75-my*.65)/r;tri([lx,ly],a,b,lit+7+sh*8+(R()-.5)*4);}
}
function trunk(g,x,y,top,w,R){g.fillStyle='#6a4a32';g.beginPath();g.moveTo(x-w,y);g.lineTo(x-w*.45,top);g.lineTo(x+w*.45,top);g.lineTo(x+w,y);g.closePath();g.fill();
  g.fillStyle='#4f3524';g.beginPath();g.moveTo(x+w*.1,y);g.lineTo(x+w*.1,top);g.lineTo(x+w*.45,top);g.lineTo(x+w,y);g.closePath();g.fill();}
const SPR=[];
function makeSprites(){
  const add=(c,ax,ay,kind)=>SPR.push({c,ax,ay,kind});
  // round broadleaf trees
  for(let v=0;v<6;v++){const R=rand(100+v),c=canvas(260,300),g=c.getContext('2d'),hue=74+v*4+R()*6,sat=34+R()*12,lit=30+R()*8;
    softShadow(g,150,268,92,24,.32);trunk(g,130,272,150,9,R);
    const L=[[-44,-108,46],[44,-112,48],[0,-125,62],[-22,-170,46],[26,-160,44],[2,-196,36]];
    for(const [x,y,r] of L)lump(g,130+x+(R()-.5)*10,272+y+(R()-.5)*10,r*(.9+R()*.2),hue+(R()-.5)*6,sat,lit+(y<-150?4:0),R);
    add(c,130,272,'round');}
  // tall canopy trees (sundari-like)
  for(let v=0;v<4;v++){const R=rand(200+v),c=canvas(260,340),g=c.getContext('2d'),hue=88+v*5,sat=30+R()*10,lit=25+R()*7;
    softShadow(g,150,310,98,24,.32);trunk(g,130,314,120,8,R);g.strokeStyle='#5a3e2a';g.lineWidth=5;g.beginPath();g.moveTo(130,170);g.lineTo(96,128);g.moveTo(132,160);g.lineTo(170,122);g.stroke();
    for(const [x,y,r] of [[-56,-190,40],[54,-196,42],[-14,-206,52],[20,-236,44],[-34,-232,36],[0,-262,32]])lump(g,130+x+(R()-.5)*8,314+y+(R()-.5)*8,r*(.9+R()*.2),hue+(R()-.5)*8,sat,lit+(y<-225?5:0),R,.8);
    add(c,130,314,'tall');}
  // palms (golpata / coconut)
  for(let v=0;v<3;v++){const R=rand(300+v),c=canvas(260,320),g=c.getContext('2d');softShadow(g,160,292,80,20,.3);
    const lean=(v-1)*22,tx=130+lean,ty=120;g.lineCap='round';
    for(let s=0;s<16;s++){const a=s/16,b=(s+1)/16,x=k=>130+lean*k*k,y=k=>296-(296-ty)*k;g.strokeStyle=s%2?'#7b5a3a':'#6b4c30';g.lineWidth=9-5*a;g.beginPath();g.moveTo(x(a),y(a));g.lineTo(x(b),y(b));g.stroke();}
    for(let f=0;f<10;f++){const ang=f/10*TAU+R()*.3,len=70+R()*25,dx=Math.cos(ang)*len,dy=Math.sin(ang)*len*.45,droop=28+R()*18,hue=82+R()*14;
      const mx=tx+dx*.55,my=ty+dy*.55-18,ex=tx+dx,ey=ty+dy+droop,nx=-dy/len*12,ny=dx/len*12;
      g.fillStyle=`hsl(${hue},45%,${dy<0?30:38}%)`;g.beginPath();g.moveTo(tx,ty);g.quadraticCurveTo(mx+nx,my+ny,ex,ey);g.quadraticCurveTo(mx-nx*.2,my-ny*.2,tx,ty);g.fill();
      g.fillStyle=`hsl(${hue},45%,${dy<0?24:30}%)`;g.beginPath();g.moveTo(tx,ty);g.quadraticCurveTo(mx-nx,my-ny,ex,ey);g.quadraticCurveTo(mx-nx*.2,my-ny*.2,tx,ty);g.fill();}
    g.fillStyle='#5b4a25';g.beginPath();g.arc(tx,ty+4,7,0,TAU);g.fill();add(c,130,296,'palm');}
  // bushes
  for(let v=0;v<3;v++){const R=rand(400+v),c=canvas(200,130),g=c.getContext('2d');softShadow(g,110,110,74,16,.3);
    for(const [x,y,r] of [[-38,-28,30],[34,-26,32],[0,-40,38],[-10,-62,26]])lump(g,100+x,112+y,r,90+v*8,34,32+v*3,R);add(c,100,112,'bush');}
  // reeds
  for(let v=0;v<3;v++){const R=rand(500+v),c=canvas(120,140),g=c.getContext('2d');g.lineCap='round';
    for(let k=0;k<26;k++){const x=60+(R()-.5)*60,h=50+R()*70,bend=(R()-.5)*30;g.strokeStyle=`hsl(${70+R()*25},${35+R()*20}%,${30+R()*22}%)`;g.lineWidth=1.6+R()*1.6;
      g.beginPath();g.moveTo(x,132);g.quadraticCurveTo(x+bend*.3,132-h*.6,x+bend,132-h);g.stroke();
      if(R()<.18){g.strokeStyle='#5a3a22';g.lineWidth=5;g.beginPath();g.moveTo(x+bend*.9,132-h+4);g.lineTo(x+bend,132-h-10);g.stroke();}}
    add(c,60,132,'reed');}
  // rocks
  for(let v=0;v<2;v++){const R=rand(600+v),c=canvas(120,80),g=c.getContext('2d');softShadow(g,66,66,46,10,.35);lump(g,52,58,22,30,6,46,R,.7);lump(g,74,62,16,32,8,40,R,.7);add(c,60,66,'rock');}
}
const pick=k=>{const list=SPR.map((s,i)=>s.kind===k?i:-1).filter(i=>i>=0);return list;};
function buildFlora(){
  if(!SPR.length)makeSprites();
  const R=rand(7),out=[],N=innerWidth<700?1900:3200,kinds={round:pick('round'),tall:pick('tall'),palm:pick('palm'),bush:pick('bush'),reed:pick('reed'),rock:pick('rock')};
  const nearGhat=(x,y,r)=>W.ghats.some(g=>Math.hypot(x-g.p[0],y-g.p[1])<r);
  for(let k=0;k<N*4&&out.length<N;k++){
    const th=R()*TAU,s=2.4+Math.pow(R(),.8)*(95+85*Math.abs(Math.sin(th))),[x,y]=shorePt(th,s);
    const cl=vnoise(x*.05+9,y*.05);if(R()>.25+cl*1.05)continue;
    if(nearGhat(x,y,s<16?12:7))continue;
    if(W.boards.some(b=>Math.hypot(x-b.p[0],y-b.p[1])<13))continue;
    if(W.meadows.some(m=>{const dx=x-m.p[0],dy=y-m.p[1],v=dx*W.e2[0]+dy*W.e2[1],d=Math.hypot(dx,dy);return d<11||(v<0&&d<18);}))continue;
    const kind=s<6?(R()<.45?'palm':R()<.55?'bush':'round'):s<18?(R()<.12?'palm':R()<.3?'tall':R()<.15?'bush':'round'):(R()<.38?'tall':'round');
    const list=kinds[kind];out.push({p:[x,y,Z0],s:list[Math.floor(R()*list.length)],k:(kind==='bush'?.035:kind==='palm'?.03:.028)*(.8+R()*.45)});
  }
  for(let k=0;k<340;k++){const th=R()*TAU,[x,y]=shorePt(th,.3+R()*1.8);if(nearGhat(x,y,4.5))continue;out.push({p:[x,y,Z0],s:kinds.reed[k%3],k:.011*(.8+R()*.5)});}
  for(const g of W.ghats)for(let k=0;k<4;k++){const side=k%2?1:-1,[x,y]=shorePt(g.th+side*(.075+R()*.05),.8+R()*2.5);out.push({p:[x,y,Z0],s:kinds.rock[k%2],k:.02*(.7+R()*.7)});}
  flora=out;floraKey='';
}

/* ---------- water / land shader ---------- */
const FRAG=`
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform vec2 uRes;uniform float uQ,uUnit,uT;uniform vec2 uF,uZ,uC,uAB,uE1;uniform vec4 uM;uniform vec3 uEye;
uniform vec4 uIsl[8];uniform int uNI;uniform vec4 uBr[8];uniform float uBw[8];uniform int uNB;uniform vec3 uGh[8];uniform int uNG;uniform vec3 uMd[6];uniform float uRain,uStorm;
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p),u=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),u.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),u.x),u.y);}
float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<4;i++){v+=a*noise(p);p=mat2(1.6,1.2,-1.2,1.6)*p+3.1;a*=.5;}return v;}
float fbm3(vec2 p){float v=0.,a=.5;for(int i=0;i<3;i++){v+=a*noise(p);p=mat2(1.6,1.2,-1.2,1.6)*p+3.1;a*=.5;}return v*1.14;}
float shoreR(float th){vec2 cs=vec2(cos(th),sin(th))/uAB;return (1./length(cs))*(1.+.07*sin(3.*th+.7)+.045*sin(5.*th+2.1)+.03*sin(9.*th+4.)+.015*sin(17.*th+1.3));}
float box(vec2 p,vec4 b){float r=min(3.,min(b.z,b.w)*.3);vec2 q=abs(p-b.xy)-b.zw+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
float seg(vec2 p,vec4 s){vec2 pa=p-s.xy,ba=s.zw-s.xy;float h=clamp(dot(pa,ba)/dot(ba,ba),0.,1.);return length(pa-ba*h);}
float rip(vec2 p,float t){vec2 c=floor(p),f=fract(p)-.5,o=vec2(hash(c+3.1),hash(c+7.7))-.5;float ph=fract(t*1.1+hash(c));float d=length(f-o*.5);return (1.-ph)*smoothstep(.06,0.,abs(d-ph*.42));}
float wave(vec2 p,float t){
  float h=.30*sin(dot(p,vec2(.36,.14))+t*1.1)+.22*sin(dot(p,vec2(-.20,.41))+t*1.35)+.15*sin(dot(p,vec2(.58,-.35))+t*1.8)+.10*sin(dot(p,vec2(-.80,-.50))+t*2.4);
  vec2 fl=vec2(.8,.6)*t*.32;
  return (h+.85*fbm3(p*.5-fl*.5+vec2(t*.05,t*.03))+.3*noise(p*1.7-fl*1.4))*(1.+1.4*uStorm);}
void main(){
  vec2 s=vec2(gl_FragCoord.x/uQ,uRes.y-gl_FragCoord.y/uQ);
  float A=(s.x-uRes.x*.5)/uUnit+uF.x-uZ.x,B=-((s.y-uRes.y*.5)/uUnit+uF.y)-uZ.y;
  vec2 p=vec2(uM.x*A+uM.y*B,uM.z*A+uM.w*B);float t=uT*(1.+.7*uStorm),px=1.5/uUnit;
  vec2 e2=vec2(-uE1.y,uE1.x),d=p-uC,q=vec2(dot(d,uE1),dot(d,e2));float th=atan(q.y,q.x);
  float gm=0.;for(int i=0;i<8;i++){if(i>=uNG)break;gm=max(gm,smoothstep(uGh[i].z,uGh[i].z*.35,length(p-uGh[i].xy)));}
  float sd=length(q)-shoreR(th)+(fbm(p*.12)-.5)*2.4*(1.-gm);
  vec2 off=normalize(vec2(.55,.7))*1.7;
  float dI=1e4,dIs=1e4,dB=1e4;
  for(int i=0;i<8;i++){if(i>=uNI)break;dI=min(dI,box(p,uIsl[i]));dIs=min(dIs,box(p-off,uIsl[i]));}
  for(int i=0;i<8;i++){if(i>=uNB)break;dB=min(dB,seg(p-off*.7,uBr[i])-uBw[i]*.5);}
  vec3 col=vec3(0.),land=vec3(0.);
  if(sd<px*2.){
    float h0=wave(p,t),e=.12;vec2 gr=vec2(wave(p+vec2(e,0.),t)-h0,wave(p+vec2(0.,e),t)-h0)/e;
    float rr=uRain>.01?(rip(p*1.1,uT)+rip(p*1.7+5.,uT*1.3)*.8):0.;
    vec3 n=normalize(vec3(-gr*.33,1.));
    float sh=clamp(max(exp(-max(dI,0.)/5.5),exp(-max(-sd,0.)/7.)),0.,1.);
    col=mix(vec3(.09,.31,.36),vec3(.15,.43,.46),smoothstep(.2,.8,fbm(p*.03+t*.005)));
    col=mix(col,vec3(.33,.62,.58),sh);col=mix(col,vec3(.50,.76,.69),sh*sh*.55);
    vec3 light=normalize(vec3(-.55,-.7,1.));col*=.82+.3*max(dot(n,light),0.);
    vec3 r=reflect(-uEye,n);
    vec3 sky=mix(vec3(.60,.76,.80),vec3(.90,.95,.95),clamp(r.z,0.,1.));
    float fr=.04+.96*pow(1.-max(dot(n,uEye),0.),5.);col=mix(col,sky,clamp(fr*2.+.05,0.,.65));
    vec3 sun=normalize(vec3(-uEye.xy*.9-vec2(.55,.7)*.35,uEye.z));
    vec3 ns=normalize(vec3(-gr*.12,1.));vec3 rs=reflect(-uEye,ns);col+=vec3(1.,.97,.88)*(pow(max(dot(rs,sun),0.),60.)*.18+pow(max(dot(r,sun),0.),600.)*.45);
    vec2 fd=vec2(.8,.6);float streak=noise(vec2(dot(p,fd)*.12-uT*.45,dot(p,vec2(-fd.y,fd.x))*1.6));col+=vec3(.85,.95,.95)*smoothstep(.62,.92,streak)*.06;
    col+=vec3(.9,.95,1.)*rr*uRain*.3;
    col=mix(col,col*vec3(.78,.84,.88)+vec3(.03,.04,.05),uStorm*.45+uRain*.2);
    col=mix(col,vec3(.93,.96,.96),uStorm*smoothstep(2.1,2.9,h0)*smoothstep(.4,.8,noise(p*1.8+t)));
    float caus=pow(1.-abs(sin(fbm(p*1.1+vec2(t*.13,-t*.09))*11.)),7.);col+=vec3(.9,1.,.95)*caus*.13*sh;
    col*=1.-.30*smoothstep(1.8,-.6,dIs)-.28*smoothstep(.8,-.5,dB);
    float fn=noise(p*2.6+vec2(t*.4,t*.25));
    float foam=smoothstep(1.3,0.,dI)*(.55+.45*fn);
    float ring=smoothstep(.72,1.,sin((dI-t*.75)*2.2))*exp(-max(dI,0.)/2.2)*smoothstep(.35,.7,fn);
    float sw=sd+.28*sin(t*.8+th*23.)+.45*sin(t*.55+th*7.);
    float sfoam=smoothstep(-1.6,-.15,sw)*(1.-smoothstep(-.15,.4,sw))*(.5+.5*noise(p*3.+t*.5));
    float sring=smoothstep(.75,1.,sin((sd+t*.9)*2.))*smoothstep(-6.,-1.,sd)*smoothstep(.4,.75,fn)*.6;
    col=mix(col,vec3(.94,.97,.95),clamp(foam*.75+ring*.5+sfoam*.8+sring*.4,0.,1.));
    col=mix(col,vec3(.36,.38,.27),gm*smoothstep(-5.,0.,sd)*.45);
  }
  if(sd>-px*2.){
    float ln=fbm(p*.09),ld=fbm(p*.35),lg=noise(p*2.2);
    land=mix(vec3(.40,.55,.24),vec3(.29,.45,.19),smoothstep(.3,.7,ln));land=mix(land,vec3(.58,.60,.33),smoothstep(.62,.8,ld)*.6);
    land*=.88+.22*lg;land=mix(land,vec3(.20,.31,.14),smoothstep(5.,26.,sd)*.75);
    float sand=smoothstep(4.2,1.4,sd+(noise(p*.4)-.5)*2.2);
    vec3 sandc=mix(vec3(.80,.72,.54),vec3(.53,.47,.35),smoothstep(1.8,0.,sd));land=mix(land,sandc*(.92+.12*lg),sand);
    vec3 mud=mix(vec3(.47,.38,.27),vec3(.30,.25,.18),smoothstep(3.,0.,sd))*(.85+.25*noise(p*4.));land=mix(land,mud,gm*.9);
    float md=0.;for(int i=0;i<6;i++)md=max(md,smoothstep(uMd[i].z+3.,uMd[i].z*.4,length(p-uMd[i].xy)));
    land=mix(land,mix(vec3(.47,.60,.27),vec3(.55,.62,.32),noise(p*.6))*(.9+.15*lg),md*.85);
    land*=1.-.2*uRain;
  }
  vec3 outc=mix(col,land,smoothstep(-px,px,sd));
  float cl=max(uStorm,uRain*.7);if(cl>.01)outc*=1.-cl*.13*smoothstep(.4,.75,noise(p*.025+vec2(uT*.04,uT*.025))*.6+noise(p*.06+vec2(uT*.07,0.))*.4);
  gl_FragColor=vec4(outc,1.);
}`;
function initGL(){
  gl=seaC.getContext('webgl',{alpha:false,antialias:false,preserveDrawingBuffer:false});
  if(!gl){noGL=true;return;}
  const sh=(type,src)=>{const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s;};
  try{
    const pg=gl.createProgram();gl.attachShader(pg,sh(gl.VERTEX_SHADER,'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}'));gl.attachShader(pg,sh(gl.FRAGMENT_SHADER,FRAG));
    gl.linkProgram(pg);if(!gl.getProgramParameter(pg,gl.LINK_STATUS))throw Error('link');gl.useProgram(pg);
    const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
    const a=gl.getAttribLocation(pg,'a');gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,2,gl.FLOAT,false,0,0);
    for(const k of ['uRes','uQ','uUnit','uT','uF','uZ','uC','uAB','uE1','uM','uEye','uIsl','uNI','uBr','uBw','uNB','uGh','uNG','uMd','uRain','uStorm'])uni[k]=gl.getUniformLocation(pg,k);
  }catch(e){console.warn('water shader',e);noGL=true;}
}
function drawSea(){
  if(noGL)return;
  const q=Math.min(1,devicePixelRatio||1)*(innerWidth*innerHeight>1.5e6?.8:1)*quality,w=Math.round(innerWidth*q),h=Math.round(innerHeight*q);
  if(seaC.width!==w||seaC.height!==h){seaC.width=w;seaC.height=h;}
  gl.viewport(0,0,w,h);
  const [b0,b1,b2]=frame.basis,det=b0[0]*b1[1]-b0[1]*b1[0];
  gl.uniform2f(uni.uRes,innerWidth,innerHeight);gl.uniform1f(uni.uQ,w/innerWidth);gl.uniform1f(uni.uUnit,frame.unit);gl.uniform1f(uni.uT,t()%3600);
  gl.uniform2f(uni.uF,frame.x,frame.y);gl.uniform2f(uni.uZ,Z0*b0[2],Z0*b1[2]);gl.uniform4f(uni.uM,b1[1]/det,-b0[1]/det,-b1[0]/det,b0[0]/det);
  gl.uniform3f(uni.uEye,b2[0],b2[1],b2[2]);gl.uniform2f(uni.uC,W.C[0],W.C[1]);gl.uniform2f(uni.uAB,W.A,W.B);gl.uniform2f(uni.uE1,W.e1[0],W.e1[1]);
  const isl=new Float32Array(32);W.feet.slice(0,8).forEach((f,i)=>isl.set(f,i*4));gl.uniform4fv(uni.uIsl,isl);gl.uniform1i(uni.uNI,Math.min(8,W.feet.length));
  const br=new Float32Array(32),bw=new Float32Array(8);W.bridges.slice(0,8).forEach((r,i)=>{br.set(r.slice(0,4),i*4);bw[i]=r[4];});
  gl.uniform4fv(uni.uBr,br);gl.uniform1fv(uni.uBw,bw);gl.uniform1i(uni.uNB,Math.min(8,W.bridges.length));
  const gh=new Float32Array(24);W.ghats.slice(0,8).forEach((g,i)=>gh.set([g.p[0],g.p[1],g.r],i*3));gl.uniform3fv(uni.uGh,gh);gl.uniform1i(uni.uNG,Math.min(8,W.ghats.length));
  const md=new Float32Array(18);W.meadows.slice(0,6).forEach((m,i)=>md.set([m.p[0],m.p[1],m.r+2],i*3));gl.uniform3fv(uni.uMd,md);
  gl.uniform1f(uni.uRain,weather.rain);gl.uniform1f(uni.uStorm,weather.storm);
  gl.drawArrays(gl.TRIANGLES,0,3);
}

/* ---------- forest (redrawn only when the view changes) ---------- */
function forestCtx(){const st=weather.storm>.01,ratio=st?1:Math.min(2,devicePixelRatio||1),w=Math.round(innerWidth*ratio),h=Math.round(innerHeight*ratio);
  if(forestC.width!==w||forestC.height!==h){forestC.width=w;forestC.height=h;}const g=forestC.getContext('2d');g.setTransform(ratio,0,0,ratio,0,0);g.clearRect(0,0,innerWidth,innerHeight);return [g,ratio];}
function drawForest(){
  const [g,ratio]=forestCtx();
  if(noGL){ // simple fallback land ring
    g.fillStyle='#5d7f3c';g.beginPath();g.rect(0,0,innerWidth,innerHeight);
    for(let k=0;k<=96;k++){const [x,y]=project(shorePt(k/96*TAU,0));k?g.lineTo(x,y):g.moveTo(x,y);}g.fill('evenodd');
  }
  const key=frame.basis[2].map(v=>v.toFixed(3)).join();
  if(floraKey!==key){const e=frame.basis[2];flora.sort((a,b)=>dot(a.p,e)-dot(b.p,e));floraKey=key;}
  const u=frame.unit,W2=innerWidth,H2=innerHeight,st=weather.storm,tt=t(),gust=Math.sin(tt*.45)*.6+Math.sin(tt*.21+1)*.4;
  for(const f of flora){const sp=SPR[f.s],sc=f.k*u,h=sp.c.height*sc;if(h<1.6)continue;
    const [x,y]=project(f.p),w=sp.c.width*sc;if(x+w<0||x-w>W2||y-h>H2||y+h*.3<0)continue;
    if(st>.01&&h>3){const ph=f.p[0]*.09+f.p[1]*.07,lean=st*(.42*gust+.22*Math.sin(tt*2.3+ph)+.1*Math.sin(tt*5.1+ph*2))*(sp.kind==='reed'?1.5:sp.kind==='palm'?1.25:1);
      g.setTransform(ratio,0,-lean*ratio,ratio,x*ratio,y*ratio);g.drawImage(sp.c,-sp.ax*sc,-sp.ay*sc,w,h);}
    else g.drawImage(sp.c,x-sp.ax*sc,y-sp.ay*sc,w,h);}
  g.setTransform(ratio,0,0,ratio,0,0);
}

/* ---------- animals ---------- */
const P=s=>new Path2D(s);
const TIGER={
  body:P('M-1.72-.95C-1.3-1.2-.4-1.04.25-1 .7-.98 1.05-.86 1.3-.62L1.18-.3C1.05-.36 1-.4.98-.42L1.03-.3C1.1-.18 1.22-.08 1.32-.02L1.32.03.97.03C.9-.06.82-.2.74-.4.3-.5-.4-.52-.85-.45-.95-.3-.95-.12-.98-.02L-.98.03-1.32.03C-1.33-.1-1.4-.2-1.55-.3-1.76-.43-1.86-.7-1.72-.95Z'),
  far:P('M.62-.42C.7-.25.8-.12.9 0L1.12 0C1-.12.92-.28.86-.45ZM-1.12-.42C-1.1-.25-1.12-.1-1.15 0L-.92 0C-.88-.15-.85-.3-.82-.45Z'),
  belly:P('M.85-.42C.4-.52-.4-.55-.88-.46-.7-.6.2-.62.85-.55Z'),
  head:P('M-.08-.2C.12-.34.45-.32.62-.17.74-.08.82.02.85.12.85.2.77.25.66.25.5.27.3.25.14.19 0 .13-.12.0-.08-.2Z'),
  cheek:P('M.22.02C.35.2.6.24.78.18.72.08.56.02.42.04.32.02.26.0.22.02Z'),
  ear:P('M.06-.24L.16-.42.3-.28Z')
};
function stripes(g,x0,x1,y0,y1,n,seed){const R=rand(seed);g.fillStyle='#1d140f';
  for(let i=0;i<n;i++){const x=x0+(x1-x0)*(i+.5)/n+(R()-.5)*.06,w=.035+R()*.03,bend=(R()-.5)*.1,len=(y1-y0)*(.55+R()*.4);
    g.beginPath();g.moveTo(x-w,y0);g.quadraticCurveTo(x+bend,y0+len*.5,x+bend*.4,y0+len);g.quadraticCurveTo(x+bend+w*1.5,y0+len*.5,x+w,y0);g.fill();}}
function drawTiger(g,tt,ph){
  const lap=Math.sin(tt*7+ph)*.06,look=sm(0,.6,Math.sin(tt*.35+ph)*1.4-.9),ha=.48+lap-look*.5,tail=Math.sin(tt*1.4+ph);
  g.fillStyle='#8a4a1c';g.fill(TIGER.far);
  g.lineCap='round';g.strokeStyle='#cf7a2e';g.lineWidth=.16;g.beginPath();g.moveTo(-1.68,-.9);g.bezierCurveTo(-2.15,-.75,-2.3,-.25,-2.05+tail*.18,-.05);g.stroke();
  g.strokeStyle='#1d140f';g.setLineDash([.07,.12]);g.lineWidth=.17;g.stroke();g.setLineDash([]);
  const gr=g.createLinearGradient(0,-1.15,0,-.25);gr.addColorStop(0,'#a44a15');gr.addColorStop(.42,'#e3862f');gr.addColorStop(.8,'#eba45a');gr.addColorStop(1,'#f4e6cc');
  g.fillStyle=gr;g.fill(TIGER.body);g.fillStyle='#f3e7d1';g.fill(TIGER.belly);
  g.save();g.clip(TIGER.body);stripes(g,-1.7,1.2,-1.12,-.5,12,ph*100|0);g.restore();
  g.save();g.translate(1.18,-.62);g.rotate(ha);
  const hg=g.createLinearGradient(0,-.34,0,.26);hg.addColorStop(0,'#b85a1c');hg.addColorStop(.6,'#e48a35');hg.addColorStop(1,'#f0c48a');
  g.fillStyle=hg;g.fill(TIGER.head);g.fillStyle='#f6ecda';g.fill(TIGER.cheek);
  g.fillStyle='#2a1a12';g.fill(TIGER.ear);g.fillStyle='#f3e7d1';g.beginPath();g.arc(.18,-.31,.03,0,TAU);g.fill();
  g.save();g.clip(TIGER.head);stripes(g,0,.5,-.34,-.12,5,77);g.restore();
  g.fillStyle='#2b1a10';g.beginPath();g.ellipse(.47,-.12,.045,.028,.3,0,TAU);g.fill();g.fillStyle='#e0b23a';g.beginPath();g.arc(.475,-.122,.016,0,TAU);g.fill();
  g.fillStyle='#3a2420';g.beginPath();g.ellipse(.82,.1,.05,.035,.6,0,TAU);g.fill();
  if(lap>.03&&look<.1){g.fillStyle='#d77a86';g.beginPath();g.ellipse(.8,.24,.05,.03,.4,0,TAU);g.fill();}
  g.restore();
  return look<.1&&lap>.045;
}
const DEER={
  body:P('M-.95-1.02C-.6-1.12.2-1.1.62-1.0.8-.95.88-.82.86-.7L.8-.55C.4-.5-.3-.5-.82-.56-1.02-.66-1.08-.88-.95-1.02Z'),
  head:P('M0-.08C.1-.16.3-.14.42-.05.5.0.56.06.58.12.56.16.5.17.44.15.3.12.12.08 0 .06-.06.02-.05-.04 0-.08Z'),
  ear:P('M.04-.08C-.02-.22.04-.3.1-.28.12-.2.1-.12.08-.07Z')
};
function leg(g,x,top,bend,color){g.strokeStyle=color;g.lineWidth=.07;g.lineCap='round';g.beginPath();g.moveTo(x,top);g.lineTo(x+bend,top*.45);g.lineTo(x+bend*.4,0);g.stroke();
  g.strokeStyle='#2a2018';g.lineWidth=.06;g.beginPath();g.moveTo(x+bend*.4,-.05);g.lineTo(x+bend*.4,0);g.stroke();}
function drawDeer(g,tt,ph,stag,mode,step){
  const cycle=(Math.sin(tt*.3+ph)+1)/2,up=mode==='alert'||mode==='walk'?1:sm(.75,.9,cycle),flick=Math.sin(tt*9+ph)>.97?.25:0,sw=step==null?0:Math.sin(step)*.16;
  leg(g,.55,-.6,.05+sw,'#7d4a22');leg(g,-.62,-.62,-.06-sw,'#7d4a22');
  const gr=g.createLinearGradient(0,-1.1,0,-.5);gr.addColorStop(0,'#8c4f1e');gr.addColorStop(.55,'#c27a35');gr.addColorStop(1,'#efe0c4');
  g.fillStyle=gr;g.fill(DEER.body);
  g.fillStyle='rgba(255,247,230,.85)';const R=rand(9+ph*10|0);for(let i=0;i<22;i++){g.beginPath();g.arc(-.8+R()*1.5,-1.0+R()*.32,.028,0,TAU);g.fill();}
  g.fillStyle='#f6efe2';g.beginPath();g.ellipse(-.96,-.86,.06,.1,.3,0,TAU);g.fill();
  leg(g,.68,-.6,.08-sw,'#a0602b');leg(g,-.5,-.6,-.1+sw,'#a0602b');
  // neck + head
  const na=-1.05+(1-up)*1.85;g.save();g.translate(.62,-.92);g.rotate(na);
  g.fillStyle='#b26c2e';g.beginPath();g.moveTo(-.1,.04);g.lineTo(.62,-.07);g.lineTo(.64,.1);g.lineTo(.0,.18);g.closePath();g.fill();
  g.translate(.6,0);g.rotate(-na*.55+.15);
  g.fillStyle='#a8662c';g.fill(DEER.head);g.fillStyle='#f3eadb';g.beginPath();g.ellipse(.45,.1,.08,.04,.2,0,TAU);g.fill();
  g.fillStyle='#1f1712';g.beginPath();g.arc(.57,.11,.025,0,TAU);g.fill();g.beginPath();g.arc(.22,-.04,.025,0,TAU);g.fill();
  g.save();g.rotate(flick);g.fillStyle='#9a5a26';g.fill(DEER.ear);g.restore();
  if(stag){g.strokeStyle='#d8c8a4';g.lineWidth=.035;g.beginPath();g.moveTo(.12,-.1);g.quadraticCurveTo(.0,-.45,.18,-.7);g.moveTo(.08,-.35);g.lineTo(.26,-.42);g.moveTo(.1,-.55);g.lineTo(-.06,-.66);g.stroke();}
  g.restore();
  return up<.1&&Math.sin(tt*5+ph)>.8;
}
const ELE={
  body:P('M-1.95-2.1C-1.7-2.75-.5-2.95.6-2.75 1.2-2.62 1.5-2.3 1.5-1.85L1.42-1.3C1.4-1.1 1.4-.6 1.42-.02L.92-.02C.9-.5.86-.9.8-1.1.2-1.0-.5-1.0-1.05-1.1-1.1-.8-1.15-.4-1.15-.02L-1.65-.02C-1.68-.6-1.75-1.1-1.88-1.4-2.0-1.6-2.02-1.9-1.95-2.1Z'),
  far:P('M.55-1.1L.58-.02 1-.02 .98-1.1ZM-1.4-1.15L-1.38-.02-.98-.02-.98-1.15Z'),
  head:P('M1.2-2.55C1.55-2.85 2.05-2.75 2.2-2.35 2.3-2.05 2.25-1.75 2.1-1.55L1.45-1.45C1.3-1.8 1.15-2.2 1.2-2.55Z'),
  ear:P('M1.35-2.5C1.0-2.6.85-2.2.95-1.75 1.0-1.45 1.2-1.3 1.42-1.4 1.55-1.8 1.55-2.2 1.35-2.5Z')
};
function drawElephant(g,tt,ph){
  const cyc=(tt*.18+ph)%1,lift=sm(.55,.7,cyc)*(1-sm(.85,.98,cyc)),flap=Math.sin(tt*1.3+ph)*.12;
  g.fillStyle='#55504c';g.fill(ELE.far);
  const gr=g.createLinearGradient(0,-2.9,0,0);gr.addColorStop(0,'#8e8883');gr.addColorStop(.6,'#76706b');gr.addColorStop(1,'#5a5450');
  g.fillStyle=gr;g.fill(ELE.body);g.fill(ELE.head);
  g.strokeStyle='rgba(50,45,42,.35)';g.lineWidth=.025;for(let i=0;i<5;i++){g.beginPath();g.moveTo(1.0+i*.05,-.9+i*.15);g.lineTo(1.3+i*.03,-.9+i*.15);g.stroke();}
  g.strokeStyle='#6d6762';g.lineWidth=.05;g.beginPath();g.moveTo(-1.93,-1.95);g.quadraticCurveTo(-2.15,-1.5,-2.1,-1.05);g.stroke();
  // trunk: dips into water, then curls to mouth
  const tip=lerp([2.45,.12],[1.85,-1.7],lift),mid=lerp([2.35,-.9],[2.55,-1.2],lift);
  g.lineCap='round';g.strokeStyle='#706a65';g.beginPath();g.moveTo(2.05,-1.75);g.lineWidth=.32;g.quadraticCurveTo(mid[0],mid[1],tip[0],tip[1]);g.stroke();
  g.strokeStyle='rgba(60,55,50,.4)';g.lineWidth=.02;for(let k=1;k<6;k++){const s=k/6,x=(1-s)*(1-s)*2.05+2*(1-s)*s*mid[0]+s*s*tip[0],y=(1-s)*(1-s)*-1.75+2*(1-s)*s*mid[1]+s*s*tip[1];g.beginPath();g.arc(x,y,.12,-.6,.6);g.stroke();}
  g.strokeStyle='#efe6cf';g.lineWidth=.07;g.beginPath();g.moveTo(2.0,-1.62);g.quadraticCurveTo(2.25,-1.45,2.32,-1.62);g.stroke();
  g.fillStyle='#1e1a18';g.beginPath();g.arc(1.92,-2.2,.045,0,TAU);g.fill();
  g.save();g.translate(1.42,-2.0);g.scale(1+flap,1);g.translate(-1.42,2.0);const eg=g.createLinearGradient(.9,0,1.5,0);eg.addColorStop(0,'#6a645f');eg.addColorStop(1,'#8b8580');g.fillStyle=eg;g.fill(ELE.ear);g.restore();
  return lift<.05;
}
const CROC={
  body:P('M-2.9-.12C-2.2-.2-1.2-.42-.2-.44.6-.46 1.2-.38 1.7-.3 2.2-.26 2.6-.18 2.95-.1L2.95-.04C2.5-.04 1.9-.02 1.5 0 .6.02-.6.02-1.4 0-2.0-.02-2.5-.06-2.9-.12Z'),
  jaw:P('M1.55-.08C2.0-.08 2.5-.06 2.9-.05L2.9 0C2.4.02 1.9.02 1.5 0Z')
};
function drawCroc(g,tt,ph,swim){
  const gape=swim?0:sm(.6,1,Math.sin(tt*.25+ph))*.16,tail=Math.sin(tt*(swim?2.2:.5)+ph)*(swim?.18:.05);
  g.save();
  if(swim){g.beginPath();g.rect(-4,-2,8,2.02);g.clip();g.translate(0,.2);}
  const gr=g.createLinearGradient(0,-.46,0,0);gr.addColorStop(0,'#3f4a24');gr.addColorStop(.6,'#64693a');gr.addColorStop(1,'#b3ab76');
  g.save();g.translate(1.55,-.1);g.rotate(gape);g.translate(-1.55,.1);g.fillStyle=gr;g.fill(CROC.body);g.restore();
  g.save();g.translate(1.55,-.04);g.rotate(-gape*.4);g.translate(-1.55,.04);g.fillStyle='#8f8a5c';g.fill(CROC.jaw);g.restore();
  if(gape>.04){g.fillStyle='#efe9d2';for(let i=0;i<7;i++){g.beginPath();g.moveTo(1.7+i*.17,-.06);g.lineTo(1.75+i*.17,-.01);g.lineTo(1.8+i*.17,-.06);g.fill();}}
  g.fillStyle='#2e361a';for(let i=0;i<16;i++){const x=-2.6+i*.27,y=-(.13+.3*Math.sin(Math.PI*clamp((x+2.9)/4.6,0,1)))+(x<-1.5?tail*(x+1.5)/-1.4:0);g.beginPath();g.moveTo(x-.06,y+.04);g.lineTo(x,y-.06);g.lineTo(x+.06,y+.04);g.fill();}
  g.fillStyle='#384120';g.beginPath();g.ellipse(1.75,-.33,.12,.07,0,0,TAU);g.fill();g.fillStyle='#d9c24a';g.beginPath();g.arc(1.78,-.35,.03,0,TAU);g.fill();
  if(!swim){g.fillStyle='#4a5229';for(const x of [.95,-.9]){g.beginPath();g.ellipse(x,-.06,.22,.07,.3,0,TAU);g.fill();}}
  g.restore();
}
const AS=1.75; // animals drawn a little larger than life so they read on the map
function put(worldP,face,fn,reflect,scale=1,shadowW=2.2){
  const g=wildC.getContext('2d'),[x,y]=project(worldP),u=frame.unit*AS*scale;
  if(x<-6*u||x>innerWidth+6*u||y<-6*u||y>innerHeight+4*u)return null;
  g.save();g.translate(x,y);
  if(reflect){g.globalAlpha=.22;g.translate(0,.06*u);g.scale(u*face,-u*.7);fn(g);g.restore();return null;}
  g.scale(u*face,u);
  g.fillStyle='rgba(15,25,15,.28)';g.beginPath();g.ellipse(.1,0,shadowW,shadowW*.09,0,0,TAU);g.fill();
  const r=fn(g);g.restore();return r;
}
function faceAt(p,toward){const a=project(p),b=project(toward);return b[0]>=a[0]?1:-1;}
function ripple(p){ripples.push({p,b:t()});if(ripples.length>60)ripples.shift();}
function drawRipples(g){
  const now=t(),hy=Math.hypot(frame.basis[1][0],frame.basis[1][1]),u=frame.unit;
  ripples=ripples.filter(r=>now-r.b<2.2);
  for(const r of ripples){const a=(now-r.b)/2.2,[x,y]=project(r.p),rad=(.25+a*1.6)*u;
    g.strokeStyle=`rgba(235,245,240,${.55*(1-a)})`;g.lineWidth=Math.max(.6,u*.06);g.beginPath();g.ellipse(x,y,rad,rad*hy,0,0,TAU);g.stroke();}
}
function drawAnimals(){
  const g=clearCtx(wildC),tt=t();if(!W)return;
  drawBoards(g,tt);drawWanderers(tt);
  // random fish rings on the open water
  if(Math.random()<.04){const R=Math.random,th=R()*TAU;ripple(shorePt(th,-4-R()*30));}
  for(const gh of W.ghats){
    const face=faceAt(gh.p,gh.w),along=th=>shorePt(th,.35);
    if(gh.kind==='tiger'||gh.kind==='tiger2'){
      const ph=gh.kind==='tiger'?0:2.3,pos=along(gh.th+(gh.kind==='tiger'?0:.02));
      put(pos,face,g2=>drawTiger(g2,tt,ph),true);
      if(put(pos,face,g2=>drawTiger(g2,tt,ph))&&Math.random()<.25)ripple(shorePt(gh.th+face*.004,-.6));
      if(gh.kind==='tiger'){ // a crocodile lurks in the water nearby
        const s=gh.th-.12+Math.sin(tt*.05)*.07,cp=shorePt(s,-3.8),dir=Math.cos(tt*.05)>0?-1:1,f=faceAt(cp,shorePt(s+dir*.05,-3.8));
        put(cp,f,g2=>drawCroc(g2,tt,1.1,true));if(Math.random()<.08)ripple(shorePt(s+.004*f,-3.8));}
    }else if(gh.kind==='deer'){
      [[-.06,false,'drink',0],[.0,true,'drink',1.7],[.065,false,'alert',3.1]].forEach(([d,stag,mode,ph])=>{const pos=shorePt(gh.th+d,.4+Math.abs(d)*8);
        put(pos,face,g2=>drawDeer(g2,tt,ph,stag,mode),true);if(put(pos,face,g2=>drawDeer(g2,tt,ph,stag,mode))&&Math.random()<.2)ripple(shorePt(gh.th+d+face*.006,-.5));});
    }else if(gh.kind==='elephant'){
      const pos=along(gh.th);put(pos,face,g2=>drawElephant(g2,tt,.3),true);if(put(pos,face,g2=>drawElephant(g2,tt,.3))&&Math.random()<.15)ripple(shorePt(gh.th+face*.012,-1));
    }else if(gh.kind==='croc'){
      const pos=shorePt(gh.th,.6);put(pos,face,g2=>drawCroc(g2,tt,.4,false),true);put(pos,face,g2=>drawCroc(g2,tt,.4,false));
      const s=gh.th+.08+Math.sin(tt*.04+1)*.06,cp=shorePt(s,-5),f=Math.cos(tt*.04+1)>0?1:-1;put(cp,faceAt(cp,shorePt(s+f*.05,-5)),g2=>drawCroc(g2,tt,2,true));
    }
  }
  drawRipples(g);
}

/* ---------- birds ---------- */
const BIRD={
  egret:{S:2.3,top:'#f5f3ec',under:'#dcdcd4',tip:'#e9e7df',body:'#f7f5ee',amp:.62,freq:6.5,chord:.2,beak:'#e2b22e',legs:true},
  kite:{S:3.2,top:'#6b4628',under:'#a07851',tip:'#2b1e14',body:'#5d3d22',amp:.1,freq:3,chord:.17,beak:'#c9b04a',fork:true},
  goose:{S:2.6,top:'#7a7368',under:'#b0a99c',tip:'#3a3631',body:'#857d71',amp:.5,freq:8,chord:.16,beak:'#2a2622',neck:true},
  swallow:{S:1.15,top:'#1e2944',under:'#ece4d6',tip:'#141b2e',body:'#1e2944',amp:.75,freq:20,chord:.12,beak:'#111',fork:true}
};
function makeBirds(){
  const R=rand(11),B=[];const span=Math.max(W.A,W.B)+110;
  for(let i=0;i<3;i++){const [x,y]=toWorld((R()-.5)*W.A*1.4,(R()-.5)*W.B*1.4);B.push({type:'kite',path:'circle',c:[x,y],rad:14+R()*16,w:(R()<.5?-1:1)*(.09+R()*.05),ph:R()*TAU,alt:24+R()*12});}
  for(let f=0;f<3;f++){const ang=R()*TAU,t0=R()*200;for(let i=0;i<5;i++)B.push({type:'egret',path:'line',ang,t0,span,off:[-i*2.6-R()*1.2,(i%2?1:-1)*(i*1.3+R()*.8)],speed:5.2,ph:R()*TAU,alt:12+R()*5});}
  {const ang=R()*TAU,t0=R()*200;for(let i=0;i<7;i++){const k=Math.ceil(i/2),side=i%2?1:-1;B.push({type:'goose',path:'line',ang,t0,span,off:[-k*2.5,side*k*2.1],speed:7,ph:R()*TAU,alt:30});}}
  for(let i=0;i<12;i++){const f=W.feet[i%Math.max(1,W.feet.length)]||[W.C[0],W.C[1],10,10];B.push({type:'swallow',path:'wander',c:[f[0]+(R()-.5)*f[2]*2.4,f[1]+(R()-.5)*f[3]*2.4],rad:7+R()*9,w:.35+R()*.3,ph:R()*TAU,alt:3+R()*5});}
  birds=B;
}
function birdPose(b,tt){
  if(b.path==='circle'){const a=b.ph+b.w*tt;return {p:[b.c[0]+Math.cos(a)*b.rad,b.c[1]+Math.sin(a)*b.rad,Z0+b.alt+Math.sin(tt*.3+b.ph)*2],h:a+Math.sign(b.w)*Math.PI/2,roll:Math.sign(b.w)*.35};}
  if(b.path==='line'){const dx=Math.cos(b.ang),dy=Math.sin(b.ang),d=((tt+b.t0)*b.speed)%(2*b.span)-b.span;
    const ox=dx*b.off[0]-dy*b.off[1]+Math.sin(tt*.7+b.ph)*.4,oy=dy*b.off[0]+dx*b.off[1];
    return {p:[W.C[0]+dx*d+ox,W.C[1]+dy*d+oy,Z0+b.alt+Math.sin(tt*.5+b.ph)*.6],h:b.ang,roll:0};}
  const f=s=>[b.c[0]+b.rad*Math.sin(b.w*s+b.ph),b.c[1]+b.rad*.8*Math.sin(b.w*1.7*s+b.ph*2)],a=f(tt),c=f(tt+.05);
  return {p:[a[0],a[1],Z0+b.alt+Math.sin(tt*1.3+b.ph)*1.2],h:Math.atan2(c[1]-a[1],c[0]-a[0]),roll:Math.sin(tt*b.w*1.7+b.ph)*.4};
}
function drawBird(g,sg,b,tt){
  const st=BIRD[b.type],{p,h,roll}=birdPose(b,tt),S=st.S,fx=Math.cos(h),fy=Math.sin(h),rx=fy,ry=-fx;
  const [sx,sy]=project(p);const reach=S*frame.unit*1.2;if(sx<-reach||sx>innerWidth+reach||sy<-reach||sy>innerHeight+reach*3)return;
  let flap;
  if(b.type==='kite')flap=.12+st.amp*Math.sin(tt*st.freq+b.ph)+(Math.sin(tt*.2+b.ph)>.92?.45*Math.sin(tt*9):0);
  else if(b.type==='swallow')flap=(Math.sin(tt*.9+b.ph)>-.3?st.amp*Math.sin(tt*st.freq+b.ph):.08)+.05;
  else flap=st.amp*Math.sin(tt*st.freq+b.ph)+.08;
  const L=(x,y,z,zFlat)=>{const zz=zFlat??(p[2]+(z+y*roll)*S);return [p[0]+(fx*x+rx*y)*S,p[1]+(fy*x+ry*y)*S,zz];};
  const wing=(sgn,flat)=>{const pts=[],back=[],f1=flap,f2=flap*1.45;
    for(const s of [0,.18,.38,.55,.72,.88,1]){const d=s*.5;let y,z;
      if(d<=.22){y=.05+d*Math.cos(f1);z=d*Math.sin(f1);}else{y=.05+.22*Math.cos(f1)+(d-.22)*Math.cos(f2);z=.22*Math.sin(f1)+(d-.22)*Math.sin(f2);}
      const le=st.chord*.55-.07*Math.pow(s,1.6),te=-st.chord*.5+st.chord*.42*Math.pow(s,1.3);
      pts.push(L(le,sgn*y,z,flat));back.unshift(L(te,sgn*y,z,flat));}
    return pts.concat(back);};
  const body=flat=>{const q=[[.36,0],[.24,.035],[.06,.06],[-.18,.045],[-.34,st.fork?.1:.08],[-.28,0],[-.34,st.fork?-.1:-.08],[-.18,-.045],[.06,-.06],[.24,-.035]];if(st.neck)q[0]=[.55,0];return q.map(([x,y])=>L(x,y,0,flat));};
  const poly=(ctx,pts,fill)=>{ctx.fillStyle=fill;ctx.beginPath();pts.forEach((q,i)=>{const [x,y]=project(q);i?ctx.lineTo(x,y):ctx.moveTo(x,y);});ctx.closePath();ctx.fill();};
  // shadow on the water / land
  const off=[.55*(p[2]-Z0)*.45,.7*(p[2]-Z0)*.45];
  const shift=q=>[q[0]+off[0],q[1]+off[1],Z0];
  sg.globalAlpha=1;[wing(1,Z0),wing(-1,Z0),body(Z0)].forEach(pts=>poly(sg,pts.map(shift),'rgba(10,28,30,.14)'));
  const eye=frame.basis[2],up=Math.cos(flap)>0;
  const parts=[{pts:wing(1),w:true,s:1},{pts:wing(-1),w:true,s:-1},{pts:body(),w:false}];
  parts.forEach(pt=>pt.d=pt.pts.reduce((a,q)=>a+dot(q,eye),0)/pt.pts.length);
  parts.sort((a,b2)=>a.d-b2.d).forEach(pt=>{
    if(!pt.w){poly(g,pt.pts,st.body);
      const head=L(st.neck?.55:.36,0,0),[hx,hy]=project(head),bk=L(st.neck?.68:.46,0,0),[bx,by]=project(bk);
      g.strokeStyle=st.beak;g.lineWidth=Math.max(1,S*frame.unit*.025);g.beginPath();g.moveTo(hx,hy);g.lineTo(bx,by);g.stroke();
      if(st.neck){const n0=project(L(.2,0,0));g.strokeStyle='#1d1b19';g.lineWidth=Math.max(1.2,S*frame.unit*.05);g.beginPath();g.moveTo(n0[0],n0[1]);g.lineTo(hx,hy);g.stroke();}
      if(st.legs){const a=project(L(-.3,0,0)),c=project(L(-.55,0,-.02));g.strokeStyle='#2c2a26';g.lineWidth=Math.max(.8,S*frame.unit*.018);g.beginPath();g.moveTo(a[0],a[1]);g.lineTo(c[0],c[1]);g.stroke();}
      return;}
    const facing=pt.s*Math.sin(flap)*-roll+Math.cos(flap);poly(g,pt.pts,facing>0?st.top:st.under);
    const tip=pt.pts.slice(4,7).concat(pt.pts.slice(7,10));poly(g,tip,st.tip);
  });
}
function drawWeather(g){
  const cl=Math.max(weather.storm*.11,weather.rain*.16);
  if(cl>.004){const gr=g.createLinearGradient(0,0,0,innerHeight);gr.addColorStop(0,`rgba(70,82,92,${cl*1.25})`);gr.addColorStop(1,`rgba(70,82,92,${cl*.7})`);g.fillStyle=gr;g.fillRect(0,0,innerWidth,innerHeight);}
  const want=Math.round(weather.rain*innerWidth*innerHeight/2600),now=performance.now(),dt=Math.min(.05,(now-(drawWeather.last||now))/1000);drawWeather.last=now;
  while(drops.length<want)drops.push({x:Math.random()*innerWidth*1.2-innerWidth*.1,y:Math.random()*innerHeight,l:10+Math.random()*16,v:700+Math.random()*500,a:.18+Math.random()*.25});
  if(drops.length>want)drops.length=want;
  if(!drops.length)return;
  const slant=.18+weather.storm*.55;g.lineCap='round';
  for(const d of drops){d.y+=d.v*dt;d.x+=d.v*dt*slant;if(d.y>innerHeight+20){d.y=-20-Math.random()*60;d.x=Math.random()*innerWidth*1.3-innerWidth*.3;}
    g.strokeStyle=`rgba(225,235,242,${d.a*Math.min(1,weather.rain*1.5)})`;g.lineWidth=1.1;g.beginPath();g.moveTo(d.x,d.y);g.lineTo(d.x-d.l*slant,d.y-d.l);g.stroke();}
}
function drawBirds(){
  const g=clearCtx(skyC),sg=wildC.getContext('2d'),tt=t();
  const e=frame.basis[2];birds.map(b=>({b,d:dot(birdPose(b,tt).p,e)})).sort((a,c)=>a.d-c.d).forEach(({b})=>drawBird(g,sg,b,tt));
  drawWeather(g);
}

/* ---------- ambient sound: flowing water, kol-kol bubbles, birds, rain, wind ---------- */
const Sound=(()=>{
  let ctx=null,master=null,on=localStorage.getItem('courtyardSound')!=='off',rainBus=null,windBus=null,windF=null,stormLvl=0;
  const btn=id('sound');
  function ui(){if(!btn)return;btn.setAttribute('aria-pressed',String(!!(on&&ctx&&ctx.state==='running')));btn.title=on?'Mute sound':'Play sound';
    btn.innerHTML='<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 5 6 9H3v6h3l5 4z" fill="currentColor"/>'+(on?'<path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M18.5 5.5a9 9 0 0 1 0 13"/>':'<path d="m16 9 5 6"/><path d="m21 9-5 6"/>')+'</svg>';}
  function noiseBuf(kind){const len=ctx.sampleRate*6,b=ctx.createBuffer(2,len,ctx.sampleRate);
    for(let ch=0;ch<2;ch++){const d=b.getChannelData(ch);let l=0,b0=0,b1=0,b2=0;for(let i=0;i<len;i++){const w=Math.random()*2-1;
      if(kind==='brown'){l=(l+.02*w)/1.02;d[i]=l*3.5;}else if(kind==='pink'){b0=.997*b0+w*.029;b1=.985*b1+w*.032;b2=.95*b2+w*.048;d[i]=(b0+b1+b2+w*.02)*.9;}else d[i]=w;}}
    return b;}
  function loop(buf,type,freq,q,dest){const s=ctx.createBufferSource();s.buffer=buf;s.loop=true;s.loopStart=Math.random();const f=ctx.createBiquadFilter();f.type=type;f.frequency.value=freq;f.Q.value=q;const g=ctx.createGain();g.gain.value=0;s.connect(f).connect(g).connect(dest||master);s.start(0,Math.random()*5);return {f,g};}
  function every(min,max,fn){const run=()=>{try{fn();}catch(e){}setTimeout(run,(min+Math.random()*(max-min))*1000);};setTimeout(run,min*1000*Math.random());}
  function tone(t0,f0,f1,dur,vol,dest,type='sine'){const o=ctx.createOscillator(),g=ctx.createGain();o.type=type;o.frequency.setValueAtTime(f0,t0);o.frequency.exponentialRampToValueAtTime(f1,t0+dur);
    g.gain.setValueAtTime(0,t0);g.gain.linearRampToValueAtTime(vol,t0+Math.min(.02,dur*.2));g.gain.exponentialRampToValueAtTime(.0005,t0+dur);o.connect(g).connect(dest);o.start(t0);o.stop(t0+dur+.05);}
  function panned(vol){const g=ctx.createGain();g.gain.value=vol;if(ctx.createStereoPanner){const p=ctx.createStereoPanner();p.pan.value=Math.random()*1.6-.8;g.connect(p).connect(master);}else g.connect(master);return g;}
  function bird(){if(stormLvl>.6&&Math.random()<.7)return;const now=ctx.currentTime,k=Math.random(),out=panned(.2);
    if(k<.35){let t0=now;for(let i=0,n=4+Math.random()*5|0;i<n;i++){const f=2600+Math.random()*1500;tone(t0,f,f*(1.15+Math.random()*.4),.06+Math.random()*.05,.6,out);t0+=.08+Math.random()*.07;}}
    else if(k<.55){tone(now,2400,1400,1.1,.45,out);tone(now+1.25,2200,1350,.9,.32,out);}          // kite whistle
    else if(k<.75){for(let i=0;i<3;i++)tone(now+i*.55,820+i*60,1260+i*60,.36,.45,out);}            // koel
    else{let t0=now;for(let i=0;i<6;i++){const f=3200+Math.sin(i)*500;tone(t0,f,f*.8,.05,.5,out,'triangle');t0+=.06;}}} // sparrow trill
  function kolkol(){const now=ctx.currentTime,out=panned(.5),lp=ctx.createBiquadFilter();lp.type='lowpass';lp.frequency.value=1600;lp.connect(out);
    let t0=now;for(let i=0,n=4+Math.random()*4|0;i<n;i++){const f=260+Math.random()*320;tone(t0,f,f*(1.9+Math.random()*.8),.05+Math.random()*.05,.55,lp);t0+=.07+Math.random()*.11;}}
  function thunder(){const now=ctx.currentTime,s=ctx.createBufferSource();s.buffer=noiseBuf('brown');const f=ctx.createBiquadFilter();f.type='lowpass';f.frequency.value=180;const g=ctx.createGain();
    g.gain.setValueAtTime(0,now);g.gain.linearRampToValueAtTime(.55,now+.25);g.gain.exponentialRampToValueAtTime(.001,now+4.5);s.connect(f).connect(g).connect(master);s.start(now);s.stop(now+5);}
  function startEngine(){
    ctx=new (window.AudioContext||window.webkitAudioContext)();master=ctx.createGain();master.gain.value=0;master.connect(ctx.destination);
    const brown=noiseBuf('brown'),white=noiseBuf('white'),pink=noiseBuf('pink');
    const wash=loop(brown,'lowpass',480,.4),stream=loop(pink,'bandpass',1500,.7),lap=loop(white,'bandpass',900,.9);
    stream.g.gain.value=.05;
    every(2,4.5,()=>{const n=ctx.currentTime;wash.g.gain.setTargetAtTime((.3+Math.random()*.3)*(1+stormLvl*.9),n,1.1);wash.f.frequency.setTargetAtTime(360+Math.random()*280+stormLvl*200,n,1.5);stream.f.frequency.setTargetAtTime(1200+Math.random()*900,n,2);});
    every(1.4,3.8,()=>{const n=ctx.currentTime,v=(.08+Math.random()*.1)*(1+stormLvl);lap.f.frequency.setValueAtTime(600+Math.random()*900,n);lap.g.gain.setTargetAtTime(v,n,.06);lap.g.gain.setTargetAtTime(0,n+.18+Math.random()*.2,.28);});
    every(4.6,5.4,()=>{if(on)kolkol();});
    every(2,5.5,()=>{if(on)bird();});
    rainBus=ctx.createGain();rainBus.gain.value=0;rainBus.connect(master);
    const r1=loop(pink,'highpass',900,.5,rainBus),r2=loop(white,'bandpass',4200,.6,rainBus);r1.g.gain.value=.9;r2.g.gain.value=.12;
    every(.05,.18,()=>{if(rainBus.gain.value<.02)return;const n=ctx.currentTime;tone(n,1800+Math.random()*2500,900+Math.random()*600,.03,.12*rainBus.gain.value,rainBus,'triangle');});
    windBus=ctx.createGain();windBus.gain.value=0;windBus.connect(master);
    const w=loop(pink,'bandpass',400,1.2,windBus);w.g.gain.value=1;windF=w.f;
    every(1.5,3.5,()=>{const n=ctx.currentTime;windF.frequency.setTargetAtTime(250+Math.random()*700,n,1.2);});
    every(18,40,()=>{if(on&&stormLvl>.5&&Math.random()<.6)thunder();});
  }
  function level(){if(!ctx||!frame||!home)return;const z=clamp(frame.unit/home.unit,.3,4);master.gain.setTargetAtTime(on?.19+.11*clamp((z-.5)/2,0,1):0,ctx.currentTime,.4);}
  function weather(w){if(!ctx)return;stormLvl=w.storm;rainBus.gain.setTargetAtTime(w.rain*.55,ctx.currentTime,.5);windBus.gain.setTargetAtTime(w.storm*.5,ctx.currentTime,.6);}
  async function wake(){if(!on)return;try{if(!ctx)startEngine();if(ctx.state!=='running')await ctx.resume();level();}catch(e){console.warn(e);}ui();}
  function toggle(){on=!on;localStorage.setItem('courtyardSound',on?'on':'off');if(on)wake();else level();ui();}
  if(btn)btn.onclick=e=>{e.stopPropagation();if(on&&(!ctx||ctx.state!=='running'))wake();else toggle();};
  for(const ev of ['pointerdown','keydown','touchend'])window.addEventListener(ev,wake,{passive:true});
  ui();return {level,weather,wake};
})();


/* ---------- skill banners on posts ---------- */
const SKILLS=[
  {key:'web',title:'Web Design',th:.5,cover:'assets/work/sayma-builders-showcase.webp',island:1,tag:'Websites · client portals · landing pages',
   text:'Modern, responsive websites built to look great on every screen — from company sites and restaurant pages to full client portals with dashboards.',points:['Business & portfolio websites','Responsive layouts for phone, tablet and desktop','Client portals and admin dashboards','Fast, clean and easy to update']},
  {key:'graphics',title:'Graphic Design',th:2.64,cover:'assets/work/graphic-design-cover.webp',island:2,tag:'Brand artwork · posters · social media',
   text:'Bold, clean artwork for brands: logos, posters, flyers, social-media posts and print-ready designs with strong colour and typography.',points:['Logo and brand identity','Posters, flyers and print material','Social media post designs','YouTube thumbnails']},
  {key:'seo',title:'SEO',th:1.82,cover:'assets/work/seo-gig-cover.webp',island:3,tag:'Keyword research · on-page SEO',
   text:'Search engine optimization that helps businesses get found on Google: keyword research, page-by-page on-page SEO and technical clean-up.',points:['Keyword research and mapping','On-page SEO: titles, headings, meta','Technical SEO checks','Clear reports with next steps']},
  {key:'video',title:'Video Editing',th:-1.5,cover:null,island:5,tag:'CapCut · Reels · YouTube videos',
   text:'Engaging video edits for YouTube, Facebook and Instagram Reels — clean cuts, captions, music, transitions and click-worthy thumbnails.',points:['YouTube videos and vlogs','Reels and short-form content','Captions, music and colour','Matching thumbnails']}
];
const ME=new Image();let meOK=false;ME.onload=()=>{meOK=true;SKILLS.forEach(k=>k.tex=null);};ME.src='assets/me.webp';
SKILLS.forEach(k=>{if(k.cover){k.img=new Image();k.img.onload=()=>{k.tex=null;};k.img.src=k.cover;}});
function avatar(g,x,y,r){g.save();g.beginPath();g.arc(x,y,r+6,0,TAU);g.fillStyle='#fff8ea';g.fill();g.beginPath();g.arc(x,y,r,0,TAU);g.clip();
  if(meOK){const s=Math.max(2*r/ME.width,2*r/ME.height);g.drawImage(ME,x-ME.width*s/2,y-ME.height*s/2,ME.width*s,ME.height*s);}
  else{const gr=g.createLinearGradient(x-r,y-r,x+r,y+r);gr.addColorStop(0,'#ad542e');gr.addColorStop(1,'#e9b48a');g.fillStyle=gr;g.fillRect(x-r,y-r,2*r,2*r);
    g.fillStyle='#fff8ea';g.font=`${r*.9}px Georgia,serif`;g.textAlign='center';g.textBaseline='middle';g.fillText('TI',x,y+2);}
  g.restore();}
function videoArt(g){const gr=g.createLinearGradient(0,0,960,540);gr.addColorStop(0,'#14072a');gr.addColorStop(1,'#43106b');g.fillStyle=gr;g.fillRect(0,0,960,540);
  for(const y of [0,384]){g.fillStyle='#0b0414';g.fillRect(0,y+8,960,36);g.fillStyle='#2c1748';for(let x=10;x<960;x+=34)g.fillRect(x,y+16,18,20);}
  const tr=[['#b16cff',90,330],['#ff6fae',200,260],['#6fd6ff',60,420]];tr.forEach(([c,x,w],i)=>{g.fillStyle=c;g.globalAlpha=.85;g.fillRect(470+x*.6,250+i*36,w*.9,24);g.globalAlpha=1;});
  g.strokeStyle='#fff';g.lineWidth=3;g.beginPath();g.moveTo(690,236);g.lineTo(690,370);g.stroke();
  g.fillStyle='rgba(255,255,255,.14)';g.beginPath();g.arc(760,150,74,0,TAU);g.fill();g.fillStyle='#fff';g.beginPath();g.moveTo(735,112);g.lineTo(735,188);g.lineTo(802,150);g.closePath();g.fill();
  g.textAlign='left';g.textBaseline='alphabetic';g.fillStyle='#fff';g.font='900 92px Arial,sans-serif';g.fillText('Video',48,180);g.fillStyle='#c79bff';g.fillText('Editing',48,272);
  g.fillStyle='#e8dcff';g.font='600 30px Arial,sans-serif';g.fillText('CapCut · Reels · YouTube',50,330);}
function boardTexture(k){
  const c=canvas(960,540),g=c.getContext('2d');
  if(k.img&&k.img.complete&&k.img.naturalWidth){const im=k.img,s=Math.max(960/im.width,540/im.height);g.drawImage(im,(960-im.width*s)/2,(540-im.height*s)/2,im.width*s,im.height*s);}
  else if(k.key==='video')videoArt(g);else{g.fillStyle='#173f37';g.fillRect(0,0,960,540);g.fillStyle='#fff';g.font='900 90px Arial';g.fillText(k.title,50,200);}
  const gr=g.createLinearGradient(0,400,0,540);gr.addColorStop(0,'rgba(10,14,20,0)');gr.addColorStop(.35,'rgba(10,14,20,.82)');gr.addColorStop(1,'rgba(10,14,20,.95)');g.fillStyle=gr;g.fillRect(0,400,960,140);
  avatar(g,96,462,62);g.textAlign='left';g.textBaseline='alphabetic';
  g.fillStyle='#fff8ea';g.font='800 40px Arial,sans-serif';g.fillText('TAMIM IQBAL',182,462);
  g.fillStyle='#f0b98c';g.font='600 25px Arial,sans-serif';g.fillText(k.tag,183,500);
  g.fillStyle='#ad542e';g.beginPath();g.roundRect?g.roundRect(760,438,170,52,26):g.rect(760,438,170,52);g.fill();g.fillStyle='#fff8ea';g.font='800 24px Arial,sans-serif';g.textAlign='center';g.fillText('HIRE ME',845,472);
  return c;}
function drawBoards(g,tt){
  const u=frame.unit,v=frame.basis[1][2];
  for(const b of W.boards){
    const k=SKILLS[b.i];k.tex??=boardTexture(k);
    const [x,y]=project(b.p),bw=21*u,bh=11.8*u*v,pole=5.2*u*v;b.rect=null;
    if(x+bw<0||x-bw>innerWidth||y-pole-bh>innerHeight+20||y<-20)continue;
    const sway=weather.storm*Math.sin(tt*2.4+b.i)*.035;
    g.save();g.translate(x,y);g.rotate(sway);
    g.fillStyle='rgba(15,30,15,.3)';g.beginPath();g.ellipse(bw*.08,0,bw*.55,bw*.07,0,0,TAU);g.fill();
    for(const sx of [-.34,.34]){g.fillStyle='#6b4a30';g.fillRect(sx*bw-u*.35,-pole-bh*.5,u*.7,pole+bh*.5);g.fillStyle='#4a321f';g.fillRect(sx*bw+u*.05,-pole-bh*.5,u*.3,pole+bh*.5);}
    g.fillStyle='#3d2a1b';g.fillRect(-bw/2-u*.45,-pole-bh-u*.45,bw+u*.9,bh+u*.9);
    g.drawImage(k.tex,-bw/2,-pole-bh,bw,bh);
    g.fillStyle='#5a3d27';g.fillRect(-bw/2-u*.8,-pole-bh-u*.9,bw+u*1.6,u*.55);
    g.restore();
    b.rect=[x-bw/2,y-pole-bh,bw,bh];
  }
}
function openSkill(k){
  if(typeof openPanel!=='function')return;
  const box=openPanel('Hire me · '+k.title),hero=new Image();
  if(k.cover){hero.src=k.cover;}else{hero.src=(k.tex??=boardTexture(k)).toDataURL('image/jpeg',.85);}hero.alt=k.title;hero.className='skill-hero';
  const head=node('div',null,'skill-head'),av=new Image();av.className='skill-avatar';av.alt='Tamim Iqbal';av.src='assets/me.webp';
  av.onerror=()=>{const m=node('span','TI','skill-avatar mono');av.replaceWith(m);};
  const who=node('div');who.append(node('h2',k.title),node('p','Tamim Iqbal · IT Specialist & creative freelancer','skill-sub'));head.append(av,who);
  const ul=node('ul',null,'skill-points');k.points.forEach(t=>ul.append(node('li',t)));
  const acts=node('div',null,'skill-actions'),see=node('button','See my work','pill');
  see.onclick=()=>{dialog.close();const st=stops.find(s=>!s.land&&s.island.id===k.island);if(st){visit(st);if(typeof showIslandPanel==='function')showIslandPanel(st.island,'');}};
  const wa=node('a','Message on WhatsApp','pill ghost');wa.href='https://wa.me/8801709601875?text='+encodeURIComponent('Hi Tamim, I saw your portfolio and I am interested in '+k.title+'.');wa.target='_blank';wa.rel='noopener noreferrer';
  const cv=node('button','View CV','pill ghost');cv.onclick=()=>{dialog.close();if(typeof openCV==='function')openCV();};
  acts.append(see,wa,cv);box.append(hero,head,node('p',k.text),ul,acts);
}
function buildBoardHits(){
  boardHits.forEach(b=>b.remove());
  boardHits=W.boards.map(b=>{const el=node('button',null,'board-hit');el.setAttribute('aria-label','Tamim Iqbal – '+SKILLS[b.i].title+' (open details)');el.onclick=()=>openSkill(SKILLS[b.i]);layer.prepend(el);return el;});
}
function positionBoardHits(){
  if(!W)return;W.boards.forEach((b,i)=>{const el=boardHits[i];if(!el)return;const r=b.rect;el.hidden=!r;if(!r)return;
    el.style.left=r[0]+'px';el.style.top=r[1]+'px';el.style.width=r[2]+'px';el.style.height=r[3]+'px';});
}

/* ---------- forest animals that roam the meadows ---------- */
let wanderers=[];
function makeWanderers(){
  const R=rand(21),out=[];
  for(const m of W.meadows){
    const add=(type,n,o={})=>{for(let i=0;i<n;i++){const pts=[];for(let k=0;k<6;k++){const a=R()*TAU,r=Math.sqrt(R())*m.r*.85;pts.push([m.p[0]+Math.cos(a)*r,m.p[1]+Math.sin(a)*r,Z0]);}
      out.push({type,pts,ph:R()*TAU,off:R()*40,P:o.P||16,walk:o.walk||.36,size:o.size||1,male:i===0&&!!o.male});}};
    if(m.kind==='deer4')add('deer',4,{male:true});
    if(m.kind==='deer3')add('deer',3,{male:true});
    if(m.kind==='boar'){add('boar',1,{size:1});add('boar',3,{size:.55,P:12});}
    if(m.kind==='peacock'){add('peacock',2,{male:true,P:18});add('rabbit',2,{P:7,walk:.3});}
    if(m.kind==='rabbits'){add('rabbit',4,{P:7,walk:.3});add('deer',2,{male:true});}
  }
  wanderers=out;
}
const BOAR=P('M-.8-.55C-.6-.86.2-.92.55-.76.75-.68.92-.56 1.05-.42L1.27-.3 1.27-.18C1.1-.15.95-.18.85-.22.6-.26.5-.3.45-.3L-.6-.3C-.8-.35-.88-.45-.8-.55Z');
function drawBoar(g,tt,ph,step,piglet){
  const sw=step==null?0:Math.sin(step)*.09,bob=step==null?Math.max(0,Math.sin(tt*4+ph))*.03:0;
  g.translate(0,bob);g.strokeStyle='#241a14';g.lineWidth=.1;g.lineCap='round';
  for(const [x,d] of [[.62,sw],[-.55,-sw]]){g.beginPath();g.moveTo(x,-.32);g.lineTo(x+d,0);g.stroke();}
  const gr=g.createLinearGradient(0,-.9,0,-.25);gr.addColorStop(0,piglet?'#6e5235':'#3b2f27');gr.addColorStop(1,piglet?'#8f6d48':'#5a4a3c');g.fillStyle=gr;g.fill(BOAR);
  if(piglet){g.save();g.clip(BOAR);g.strokeStyle='rgba(235,210,160,.6)';g.lineWidth=.05;for(let i=0;i<4;i++){g.beginPath();g.moveTo(-.7,-.66+i*.09);g.quadraticCurveTo(0,-.78+i*.09,.7,-.6+i*.09);g.stroke();}g.restore();}
  g.strokeStyle='#1d1612';g.lineWidth=.04;for(let i=0;i<9;i++){const x=-.6+i*.13;g.beginPath();g.moveTo(x,-.72-Math.sin(i/8*Math.PI)*.12);g.lineTo(x+.04,-.84-Math.sin(i/8*Math.PI)*.12);g.stroke();}
  g.strokeStyle='#2c221b';g.lineWidth=.1;for(const [x,d] of [[.72,-sw],[-.45,sw]]){g.beginPath();g.moveTo(x,-.32);g.lineTo(x+d,0);g.stroke();}
  if(!piglet){g.strokeStyle='#efe6cf';g.lineWidth=.035;g.beginPath();g.moveTo(1.12,-.22);g.quadraticCurveTo(1.2,-.32,1.14,-.38);g.stroke();}
  g.fillStyle='#120d0a';g.beginPath();g.arc(.92,-.5,.03,0,TAU);g.fill();g.fillStyle='#2a201a';g.beginPath();g.moveTo(.7,-.66);g.lineTo(.78,-.86);g.lineTo(.86,-.64);g.fill();
  g.strokeStyle='#3b2f27';g.lineWidth=.03;g.beginPath();g.moveTo(-.82,-.5);g.quadraticCurveTo(-.95,-.45,-.9,-.32);g.stroke();
}
function drawRabbit(g,tt,ph,step){
  const hop=step==null?0:Math.abs(Math.sin(step*.55))*.28,nib=step==null?Math.sin(tt*9+ph)*.012:0;g.translate(0,-hop);
  g.fillStyle='#7d6852';g.beginPath();g.ellipse(-.02,-.17,.24,.15,0,0,TAU);g.fill();
  g.fillStyle='#d9cdb8';g.beginPath();g.ellipse(.02,-.09,.14,.06,0,0,TAU);g.fill();
  g.fillStyle='#8a7560';g.beginPath();g.arc(.2,-.29+nib,.09,0,TAU);g.fill();
  g.fillStyle='#7a6550';for(const r of [-.25,-.05]){g.save();g.translate(.17,-.35+nib);g.rotate(r);g.beginPath();g.ellipse(0,-.13,.035,.13,0,0,TAU);g.fill();g.restore();}
  g.fillStyle='#f4efe6';g.beginPath();g.arc(-.25,-.2,.05,0,TAU);g.fill();g.fillStyle='#1a1410';g.beginPath();g.arc(.24,-.31+nib,.015,0,TAU);g.fill();
}
function drawPeacock(g,tt,ph,step,male){
  const sw=step==null?0:Math.sin(step)*.07,fan=male&&step==null?sm(.55,.75,(Math.sin(tt*.22+ph)+1)/2):0;
  g.strokeStyle='#8a8a7a';g.lineWidth=.035;for(const d of [sw,-sw]){g.beginPath();g.moveTo(0,-.32);g.lineTo(d,0);g.stroke();}
  if(male){
    if(fan>.02){g.save();g.translate(-.05,-.5);g.scale(fan,fan);
      for(let i=0;i<=26;i++){const a=Math.PI*(1.05+i/26*.9),x=Math.cos(a)*1.25,y=Math.sin(a)*1.25;g.strokeStyle='#4f7d34';g.lineWidth=.05;g.beginPath();g.moveTo(0,0);g.lineTo(x,y);g.stroke();
        g.fillStyle='#2f7d5a';g.beginPath();g.ellipse(x,y,.11,.08,a,0,TAU);g.fill();g.fillStyle='#c8a234';g.beginPath();g.ellipse(x,y,.07,.05,a,0,TAU);g.fill();g.fillStyle='#163b8a';g.beginPath();g.arc(x,y,.035,0,TAU);g.fill();}
      g.restore();}
    g.fillStyle='#3d6b2e';g.beginPath();g.moveTo(-.15,-.42);g.quadraticCurveTo(-.9,-.32,-1.45,-.08);g.lineTo(-1.4,-.02);g.quadraticCurveTo(-.8,-.18,-.12,-.3);g.fill();
    for(let i=0;i<5;i++){const x=-.45-i*.22,y=-.32+i*.05;g.fillStyle='#c8a234';g.beginPath();g.arc(x,y,.04,0,TAU);g.fill();g.fillStyle='#163b8a';g.beginPath();g.arc(x,y,.02,0,TAU);g.fill();}
  }
  const body=male?'#1f56a8':'#7a6a52';g.fillStyle=body;g.beginPath();g.ellipse(0,-.44,.26,.15,-.15,0,TAU);g.fill();
  g.strokeStyle=body;g.lineWidth=.09;g.lineCap='round';g.beginPath();g.moveTo(.15,-.5);g.quadraticCurveTo(.26,-.7,.24,-.88);g.stroke();
  g.fillStyle=body;g.beginPath();g.arc(.26,-.9,.07,0,TAU);g.fill();g.fillStyle='#d8c070';g.beginPath();g.moveTo(.32,-.9);g.lineTo(.42,-.87);g.lineTo(.32,-.85);g.fill();
  g.fillStyle=male?'#2a62b8':'#8a7a62';for(let i=0;i<3;i++){g.beginPath();g.arc(.2+i*.04,-1.04-i*.01,.022,0,TAU);g.fill();}
  g.fillStyle='#fff';g.beginPath();g.arc(.28,-.92,.015,0,TAU);g.fill();
}
function drawWanderers(tt){
  if(!wanderers.length)return;const e=frame.basis[2],list=[];
  for(const a of wanderers){const n=a.pts.length,tc=(tt+a.off)/a.P,i=Math.floor(tc)%n,f=tc-Math.floor(tc),A=a.pts[i],B=a.pts[(i+1)%n];
    const moving=f<a.walk,k=moving?sm(0,1,f/a.walk):1,p=[A[0]+(B[0]-A[0])*k,A[1]+(B[1]-A[1])*k,Z0];
    list.push({a,p,moving,face:faceAt(A,B)});}
  list.sort((x,y)=>dot(x.p,e)-dot(y.p,e));
  for(const {a,p,moving,face} of list){const step=moving?tt*(a.type==='rabbit'?11:7)+a.ph:null;
    if(a.type==='deer')put(p,face,g=>drawDeer(g,tt,a.ph,a.male,moving?'walk':'graze',step),false,1,1.4);
    else if(a.type==='boar')put(p,face,g=>drawBoar(g,tt,a.ph,step,a.size<1),false,a.size*1.15,1.1);
    else if(a.type==='rabbit')put(p,face,g=>drawRabbit(g,tt,a.ph,step),false,1.4,.3);
    else if(a.type==='peacock')put(p,face,g=>drawPeacock(g,tt,a.ph,step,a.male),false,1.15,.5);}
}

/* ---------- main loop ---------- */
function frameKey(){const b=frame.basis;return [frame.x.toFixed(3),frame.y.toFixed(3),frame.unit.toFixed(4),b[0][0].toFixed(4),b[1][2].toFixed(4),innerWidth,innerHeight].join();}
function tick(now){
  requestAnimationFrame(tick);
  if(!frame||!active||document.hidden)return;
  if(!W||W.n!==islands.length+roads.length*100){buildWorld();W.n=islands.length+roads.length*100;}
  const key=frameKey(),moved=key!==lastKey;
  if(!moved&&now-lastAnim<33)return;
  const ease=(a,b)=>Math.abs(a-b)<.002?b:a+(b-a)*.035;
  weather.rain=ease(weather.rain,weather.wantRain?1:0);weather.storm=ease(weather.storm,weather.wantStorm?1:0);
  const stormy=weather.storm>.01;
  if(moved||(stormy&&now-(drawForest.at||0)>70)||(!stormy&&drawForest.wasStorm)){drawForest();drawForest.at=now;lastKey=key;drawForest.wasStorm=stormy;}
  if(moved)Sound.level();Sound.weather(weather);positionBoardHits();
  drawSea();drawAnimals();drawBirds();
  if(lastTick){ema=ema*.9+Math.min(200,now-lastTick)*.1;if(ema>34&&quality>.45){quality*=.8;ema=20;}else if(ema<19&&quality<1&&Math.random()<.01){quality=Math.min(1,quality*1.1);}}
  lastTick=now;lastAnim=now;
}
initGL();requestAnimationFrame(tick);
window.natureBounds=natureBounds;
function setWeather(k,v){weather[k]=v;const b=id(k==='wantRain'?'rainBtn':'stormBtn');if(b)b.setAttribute('aria-pressed',String(v));Sound.wake();}
if(id('rainBtn'))id('rainBtn').onclick=()=>setWeather('wantRain',!weather.wantRain);
if(id('stormBtn'))id('stormBtn').onclick=()=>setWeather('wantStorm',!weather.wantStorm);
return {rebuild:()=>{W=null;}};
})();
