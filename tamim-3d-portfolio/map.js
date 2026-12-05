'use strict';
const id=k=>document.getElementById(k), map=id('map'), ocean=id('water'), actors=id('traffic'), models=id('models'), layer=id('pins'), dialog=id('gallery');
const reduced=matchMedia('(prefers-reduced-motion: reduce)'),types=['web','graphics','print','photo','packaging'];
const buildings=[['sayma','Sayma Builders'],['bella','Bella Cucina'],['seo','Search Studio'],['market','Market Square'],['transit','Transit Park'],['oldtown','Old Town']];
let records,islands=[],roads=[],stops=[],buttons=[],roadButtons=[],frame,home,focus=null,zoom=1,yaw=homeYaw,pitch=homePitch,orbital=false,renderer,drag,sequence=0,active=false,tick=0,lastTick=0,depth;
const icons={web:'⌂',graphics:'✥',print:'▦',photo:'◎',packaging:'◇'};
const hint=s=>{id('hint').textContent=s;};
const node=(tag,text,cls)=>{const n=document.createElement(tag);if(text!=null)n.textContent=text;if(cls)n.className=cls;return n;};
function safeLink(raw){try{const u=new URL(raw);return ['http:','https:'].includes(u.protocol)?u.href:'';}catch{return '';}}
async function boot(){
  try{
    const [data,...assets]=await Promise.all([fetch('api.php',{cache:'no-store'}).then(async r=>{const d=await r.json();if(!r.ok)throw Error(d.error||'The portfolio is unavailable.');return d;}),
      ...types.map(async k=>{const res=await fetch('assets/'+k+'.json');if(!res.ok)throw Error('Map asset unavailable.');const meta=await res.json(),img=new Image();img.src='assets/'+k+'.webp';await img.decode();return {k,meta,img,mask:silhouette(img)};})]);
    records=data;const visual=new Map(assets.map(v=>[v.k,v]));islands=data.islands.map(r=>{const v=visual.get(r.kind);return {...buildIsland(r,v.meta),img:v.img,mask:v.mask};});
    roads=data.roads.map(r=>buildRoad(r,islands)).filter(Boolean);roads.forEach(r=>r.texture=createBridgeTexture(r,islands));
    id('brandName').textContent=data.settings.site_title;document.title=data.settings.site_title;
    for(const island of islands){
      stops.push({island,land:'',name:island.name,p:globalPoint(island,[island.meta.target[0],island.meta.target[1],1])});
      if(island.kind==='web')buildings.forEach(([land,name],i)=>stops.push({island,land,name,p:globalPoint(island,MAP.pinsWorld[i])}));
    }
    roadButtons=roads.map(r=>{const b=node('button',null,'road-hit');b.setAttribute('aria-label','Cross '+r.name);b.onclick=()=>cross(r);layer.append(b);return b;});
    buttons=stops.map(s=>{const b=node('button',null,'pin'+(s.land?' landmark':''));b.append(node('i',s.land?'·':icons[s.island.kind]),node('span',s.name));b.setAttribute('aria-label','Visit '+s.name);b.onclick=()=>{remember();visit(s);showIslandPanel(s.island,s.land);};layer.append(b);return b;});
    active=true;fit(0);requestAnimationFrame(animateActors);
    {const s=stops.find(x=>x.island.kind==='web'&&!x.land)||stops[0];if(s){const seq=sequence;setTimeout(()=>{if(sequence===seq&&!focus)visit(s,null,START_ZOOM,1200);},400);}}
    fetch('assets/web-depth.bin').then(r=>r.ok?r.arrayBuffer():null).then(a=>{if(a)depth=new Int16Array(a);}).catch(()=>{});
  }catch(e){hint(e.message==='Failed to fetch'?'Could not load the map. Refresh to try again.':e.message);id('enter').hidden=true;id('brandwrap').classList.add('open');}
}
function extent(basis){
  const pts=[];for(const i of islands){
    const [x1,y1,x2,y2]=i.meta.bounds;
    for(const x of [x1,x2])for(const y of [y1,y2])for(const z of [-1,Math.max(5,i.meta.landmark[2])]){
      const p=globalPoint(i,[x,y,z]);pts.push([dot(p,basis[0]),-dot(p,basis[1])]);
    }
  }
  if(!pts.length)return {x:0,y:0,unit:4};
  const xx=pts.map(p=>p[0]),yy=pts.map(p=>p[1]),loX=Math.min(...xx),hiX=Math.max(...xx),loY=Math.min(...yy),hiY=Math.max(...yy);
  const side=innerWidth<650?20:Math.min(innerWidth*.045,85),top=innerWidth<650?85:68,bottom=innerWidth<650?140:65;
  const unit=Math.max(.04,Math.min((innerWidth-2*side)/(hiX-loX+5),Math.max(100,innerHeight-top-bottom)/(hiY-loY+7)));
  return {x:(loX+hiX)*.5,y:(loY+hiY)*.5+(bottom-top)/(2*unit),unit};
}
function project(p){return [innerWidth*.5+(dot(p,frame.basis[0])-frame.x)*frame.unit,innerHeight*.5+(-dot(p,frame.basis[1])-frame.y)*frame.unit];}
function clearCtx(canvas){
  const ratio=Math.min(2,devicePixelRatio||1),w=Math.round(innerWidth*ratio),h=Math.round(innerHeight*ratio);
  if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
  const g=canvas.getContext('2d');g.setTransform(ratio,0,0,ratio,0,0);g.clearRect(0,0,innerWidth,innerHeight);return g;
}
function paint(){
  if(!frame)return;
  const g=clearCtx(ocean);
  for(const road of roads)paintRoad(g,road,project);
  if(orbital){
    renderer.paint(islands,frame);
  }else{
    const sorted=islands.slice().sort((a,b)=>dot(a.center,homeAxes[2])-dot(b.center,homeAxes[2]));
    for(const i of sorted){const p=project(i.origin),w=i.meta.span*i.scale*frame.unit,h=w/i.meta.aspect;
      g.drawImage(i.img,p[0]-w*i.meta.originUV[0],p[1]-h*i.meta.originUV[1],w,h);}
  }
  stops.forEach((s,n)=>{
    const b=buttons[n];b.hidden=s.land?(!focus||focus.island!==s.island||!!focus.land&&focus!==s):!!focus&&focus.island!==s.island;
    if(b.hidden)return;
    let pos=s.p;
    if(!s.land){const [x1,y1,x2,y2]=s.island.meta.bounds;pos=globalPoint(s.island,[s.island.kind==='web'||s.island.kind==='packaging'?x2*.62:(x1+x2)/2,y1+.2,0]);}
    const [x,y]=project(pos);b.style.left=x+'px';b.style.top=y+'px';
  });
  roads.forEach((r,n)=>{const b=roadButtons[n],a=project(r.start),c=project(r.end),dx=c[0]-a[0],dy=c[1]-a[1];b.style.left=(a[0]+c[0])/2+'px';b.style.top=(a[1]+c[1])/2+'px';b.style.width=Math.hypot(dx,dy)*.87+'px';b.style.height=Math.max(10,r.width*frame.unit*.45)+'px';b.style.transform='translate(-50%,-50%) rotate('+Math.atan2(dy,dx)+'rad)';});
}
function travel(x,y,unit,ms,via=[]){
  const ticket=++sequence,from=frame||{x,y,unit},begin=performance.now(),points=[[from.x,from.y],...via,[x,y]];
  const distances=points.slice(1).map((p,i)=>Math.hypot(p[0]-points[i][0],p[1]-points[i][1])),total=distances.reduce((a,b)=>a+b,0);
  function step(now){
    if(ticket!==sequence)return;
    const t=!ms||reduced.matches?1:clamp((now-begin)/ms,0,1),s=t*t*(3-2*t);
    let pos=[x,y],d=total*s;
    for(let i=0;i<distances.length;i++){if(d<distances[i]){pos=lerp(points[i],points[i+1],d/distances[i]);break;}d-=distances[i];}
    frame={x:pos[0],y:pos[1],unit:from.unit+(unit-from.unit)*s,basis:axes(yaw,pitch)};paint();if(t<1)requestAnimationFrame(step);
  }step(begin);
}
function ui(){
  document.body.classList.toggle('map-focused',!!focus);id('category').textContent=focus?(focus.land?focus.island.name:'Portfolio island'):'Portfolio islands';
  id('title').textContent=focus?focus.name:records.settings.site_title;
  hint(!islands.length?'The first island will appear here.':focus?'Drag to explore · scroll or pinch to zoom.':'Drag anywhere to explore · scroll or pinch to zoom.');
  id('enter').textContent=focus?'Open projects':'Start tour';id('enter').hidden=!stops.length;
  id('previous').hidden=id('next').hidden=!focus;id('orbit').setAttribute('aria-pressed',String(orbital));models.hidden=!orbital;
}
function homeAngle(){orbital=false;yaw=homeYaw;pitch=homePitch;models.hidden=true;}
const FIT=.84,ZMIN=.5,ZMAX=4.6,START_ZOOM=1.8;
function fit(ms=750){if(!active)return;hideIslandPanel();homeAngle();home=extent(homeAxes);zoom=FIT;focus=null;ui();travel(home.x,home.y,home.unit*FIT,ms);}
function visit(stop,road,customZoom,ms){
  if(!stop)return;const from=focus;homeAngle();home=extent(homeAxes);focus=stop;zoom=customZoom??(zoom<=1?1.35:zoom);
  const norm=p=>[dot(p,homeAxes[0]),-dot(p,homeAxes[1])],pos=norm(stop.p);
  const via=road?(stop.island===road.b?[road.start,road.end]:[road.end,road.start]).map(norm):[];
  ui();travel(pos[0],pos[1],home.unit*zoom,ms??(road?1800:from===stop?320:850),via);
}
function cross(r){const dest=focus?.island===r.b?r.a:focus?.island===r.a?r.b:r.a.kind==='graphics'?r.a:r.b;visit(stops.find(s=>s.island===dest&&!s.land),r);}
function next(dir){if(!stops.length)return;visit(stops[(Math.max(0,stops.indexOf(focus))+dir+stops.length)%stops.length]);}
function clampFrame(){
  const b=window.natureBounds&&window.natureBounds();if(!b||orbital||!frame)return;
  const hw=innerWidth/2/frame.unit,hh=innerHeight/2/frame.unit;
  frame.x=b.x1+hw>b.x2-hw?(b.x1+b.x2)/2:clamp(frame.x,b.x1+hw,b.x2-hw);
  frame.y=b.y1+hh>b.y2-hh?(b.y1+b.y2)/2:clamp(frame.y,b.y1+hh,b.y2-hh);
}
function settle(){
  if(orbital||!frame||!home)return;zoom=frame.unit/home.unit;let best=null;
  if(zoom>1.18){let bd=Infinity;for(const s of stops){if(s.land)continue;const [x,y]=project(s.p),d=Math.hypot(x-innerWidth/2,y-innerHeight/2);if(d<bd){bd=d;best=s;}}
    if(bd>Math.max(innerWidth,innerHeight)*.55)best=null;}
  if(best&&focus&&focus.island===best.island)return;
  if(best!==focus){focus=best;ui();paint();}
  if(!panel.hidden&&(!focus||String(focus.island.id)!==panel.dataset.island))hideIslandPanel();
}
function zoomAt(factor,point){
  if(!active||!frame||!home||orbital)return;sequence++;
  const [px,py]=point||[innerWidth/2,innerHeight/2],unit=clamp(frame.unit*factor,home.unit*ZMIN,home.unit*ZMAX);
  const wx=frame.x+(px-innerWidth/2)/frame.unit,wy=frame.y+(py-innerHeight/2)/frame.unit;
  frame.unit=unit;frame.x=wx-(px-innerWidth/2)/unit;frame.y=wy-(py-innerHeight/2)/unit;clampFrame();paint();
  clearTimeout(zoomAt.timer);zoomAt.timer=setTimeout(settle,180);
}
function zoomBy(delta){
  if(!active||!stops.length||!frame)return;if(orbital){fit();return;}
  const unit=clamp(frame.unit*Math.exp(delta*4),home.unit*ZMIN,home.unit*ZMAX);
  travel(frame.x,frame.y,unit,300);setTimeout(()=>{clampFrame();paint();settle();},330);
}
id('fit').onclick=()=>fit();
const brandwrap=id('brandwrap');function tourCard(open){brandwrap.classList.toggle('open',open);id('home').setAttribute('aria-expanded',String(open));}
id('home').onclick=()=>tourCard(!brandwrap.classList.contains('open'));
document.addEventListener('pointerdown',e=>{if(brandwrap.classList.contains('open')&&!brandwrap.contains(e.target))tourCard(false);});
window.addEventListener('keydown',e=>{if(e.key==='Escape')tourCard(false);});
id('plus').onclick=()=>zoomBy(.1);id('minus').onclick=()=>zoomBy(-.1);id('previous').onclick=()=>next(-1);id('next').onclick=()=>next(1);
id('enter').onclick=()=>{const s=focus||stops[0];if(!s)return;if(!focus)visit(s);showIslandPanel(s.island,s.land);};
id('orbit').onclick=async()=>{if(!active)return;if(orbital){fit(0);return;}id('orbit').disabled=true;
  try{renderer??=modelRenderer(models);await Promise.all([...new Set(islands.map(i=>i.kind))].map(k=>renderer.load(k)));fit(0);orbital=true;models.hidden=false;ui();hint('Drag to rotate the islands.');paint();}
  catch(e){hint(e.message);}finally{id('orbit').disabled=false;}
};
const touches=new Map();let pinch=null;
let tap=null;
function islandAt(x,y){let best=null,bd=Infinity;
  for(const i of islands){const [x1,y1,x2,y2]=i.meta.bounds;
    for(const z of [0,1.2,2.4]){const q=[[x1,y1],[x2,y1],[x2,y2],[x1,y2]].map(c=>project(globalPoint(i,[c[0],c[1],z])));let sgn=0,inside=true;
      for(let k=0;k<4;k++){const a=q[k],b=q[(k+1)%4],c=(b[0]-a[0])*(y-a[1])-(b[1]-a[1])*(x-a[0]);if(Math.abs(c)<1e-9)continue;const sg=Math.sign(c);if(sgn&&sg!==sgn){inside=false;break;}sgn=sg;}
      if(inside){const cx=(q[0][0]+q[2][0])/2,cy=(q[0][1]+q[2][1])/2,d=Math.hypot(x-cx,y-cy);if(d<bd){bd=d;best=i;}break;}}}
  return best;}
let prevFrame=null;
function remember(){if(panel.hidden&&frame)prevFrame={x:frame.x,y:frame.y,unit:frame.unit};}
function backToMap(){if(panel.hidden)return false;hideIslandPanel();const f=prevFrame;prevFrame=null;if(f){travel(f.x,f.y,f.unit,900);setTimeout(()=>{clampFrame();paint();settle();},950);}return true;}
function tapIsland(x,y){if(orbital)return false;const i=islandAt(x,y);if(!i)return backToMap();const s=stops.find(t=>t.island===i&&!t.land);
  remember();if(s&&focus?.island!==i)visit(s);showIslandPanel(i);return true;}
function grab(x,y){drag={x,y,fx:frame.x,fy:frame.y,yaw,pitch};}
map.onpointerdown=e=>{if(!active||!frame||e.target.closest('button'))return;sequence++;touches.set(e.pointerId,[e.clientX,e.clientY]);tap=touches.size===1?{x:e.clientX,y:e.clientY,t:performance.now()}:null;map.setPointerCapture(e.pointerId);
  if(touches.size===1)grab(e.clientX,e.clientY);
  else if(touches.size===2&&!orbital){const [a,b]=[...touches.values()];pinch={d:Math.hypot(a[0]-b[0],a[1]-b[1]),m:[(a[0]+b[0])/2,(a[1]+b[1])/2]};drag=null;}};
map.onpointermove=e=>{if(!touches.has(e.pointerId))return;touches.set(e.pointerId,[e.clientX,e.clientY]);
  if(pinch&&touches.size>=2){const [a,b]=[...touches.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]),m=[(a[0]+b[0])/2,(a[1]+b[1])/2];
    frame.x-=(m[0]-pinch.m[0])/frame.unit;frame.y-=(m[1]-pinch.m[1])/frame.unit;zoomAt(d/Math.max(1,pinch.d),m);pinch={d,m};return;}
  if(!drag)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
  if(orbital){yaw=drag.yaw+dx*.007;pitch=clamp(drag.pitch+dy*.003,.28,1.15);frame.basis=axes(yaw,pitch);const f=extent(frame.basis);frame.x=f.x;frame.y=f.y;frame.unit=f.unit;}
  else{frame.x=drag.fx-dx/frame.unit;frame.y=drag.fy-dy/frame.unit;clampFrame();}paint();
};
map.onpointerup=map.onpointercancel=e=>{if(!touches.delete(e.pointerId))return;
  if(tap&&e.type==='pointerup'&&!touches.size&&Math.hypot(e.clientX-tap.x,e.clientY-tap.y)<8){tap=null;drag=null;if(tapIsland(e.clientX,e.clientY))return;}
  if(touches.size)tap=null;if(touches.size<2)pinch=null;
  if(touches.size===1){const [p]=[...touches.values()];grab(p[0],p[1]);}else if(!touches.size){drag=null;settle();}};
map.addEventListener('wheel',e=>{e.preventDefault();if(!active||!frame||orbital)return;const k=e.deltaMode===1?16:e.deltaMode===2?innerHeight:1,dx=e.deltaX*k,dy=e.deltaY*k;
  if(!e.ctrlKey&&Math.abs(dx)>Math.abs(dy)){frame.x+=dx/frame.unit;clampFrame();paint();clearTimeout(zoomAt.timer);zoomAt.timer=setTimeout(settle,200);return;}
  zoomAt(Math.exp(-clamp(dy,-240,240)*(e.ctrlKey?.01:.0019)),[e.clientX,e.clientY]);},{passive:false});
window.addEventListener('keydown',e=>{if(dialog.open||!active)return;if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();next(e.key==='ArrowRight'?1:-1);}else if(e.key==='+'||e.key==='='){zoomBy(.1);}else if(e.key==='-'||e.key==='_'){zoomBy(-.1);}});
window.addEventListener('resize',()=>{if(!active)return;if(focus){home=extent(homeAxes);visit(focus);}else fit(0);});

const paths=new Map();
  function follow(points,distance){
    if(!paths.has(points)){const parts=points.map((a,i)=>{const b=points[(i+1)%points.length];return {a,b,length:Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2])}}).filter(p=>p.length>.001);paths.set(points,{parts,length:parts.reduce((s,p)=>s+p.length,0)})}
    const track=paths.get(points);let d=distance%track.length;
    for(const {a,b,length} of track.parts){if(d<=length){const t=d/length;return {p:a.map((v,i)=>v+t*(b[i]-v)),angle:Math.atan2(b[1]-a[1],b[0]-a[0])}}d-=length}
  }

const actorCtx=actors.getContext('2d');
  function face(points,color){actorCtx.beginPath();points.forEach((p,i)=>{const [x,y]=project(p);i?actorCtx.lineTo(x,y):actorCtx.moveTo(x,y)});actorCtx.closePath();actorCtx.fillStyle=color;actorCtx.fill()}
  function model(actor){
    const {p,angle,bus,person,color,phase}=actor,cs=Math.cos(angle),sn=Math.sin(angle);
    const scale=actor.scale||1, local=(x,y,z)=>[p[0]+(cs*x-sn*y)*scale,p[1]+(sn*x+cs*y)*scale,p[2]+z*scale];
    const eye=frame.basis[2],faces=[];
    function block(cx,cy,z,l,w,h,paint,side,roof){
      const c=[[-1,-1],[1,-1],[1,1],[-1,1]],low=c.map(([x,y])=>local(cx+x*l/2,cy+y*w/2,z)),hi=c.map(([x,y])=>local(cx+x*l/2,cy+y*w/2,z+h));
      function add(pts,tint){faces.push({pts,tint,depth:pts.reduce((s,v)=>s+v.reduce((n,k,i)=>n+k*eye[i],0),0)/pts.length})}
      for(let i=0;i<4;i++){const j=(i+1)%4;add([low[i],low[j],hi[j],hi[i]],i%2?paint:side)}add(hi,roof);
    }
    if(person){const stride=Math.sin(phase)*.14;block(stride,-.1,0,.12,.12,.34,'#334b50','#405356','#405356');block(-stride,.1,0,.12,.12,.34,'#334b50','#405356','#405356');block(0,0,.31,.23,.36,.37,color,color,color);block(.02,0,.68,.2,.23,.22,'#c09370','#b57c59','#4b3c32')}
    else{const l=bus?3.35:1.65,w=bus?.89:.77;
      block(0,0,.11,l,w,.36,color,color,color);block(bus?0:-.09,0,.46,l*(bus?.92:.56),w*.92,bus?.52:.29,'#365357','#4c6766',bus?'#eee2c8':color);
      if(bus)for(const y of [-1,1])for(let i=-2;i<=2;i++)block(i*.48,y*w*.465,.47,.054,.018,.5,color,color,color);
      for(const y of [-1,1])for(const x of [-1,1])block(x*l*.31,y*w*.51,.025,.31,.075,.23,'#293b3a','#293b3a','#354542');
      block(l*.497,0,.26,.025,w*.62,.07,'#fff3b8','#fff3b8','#fff3b8');
    }
    faces.sort((a,b)=>a.depth-b.depth).forEach(f=>face(f.pts,f.tint));
  }
  const colors=['#ba513a','#eac36a','#3e8a85','#9a9eae','#d7e4d7'];
function onPromenade(local,bus,person){
  if(!depth||orbital)return true;
  const delta=local.map((n,i)=>n-MAP.target[i]);delta[2]+=bus?.88:person?.70:.51;
  const u=.5+dot(delta,homeAxes[0])/MAP.span,v=.5-dot(delta,homeAxes[1])*MAP.aspect/MAP.span;
  if(u<0||v<0||u>=1||v>=1)return true;
  return depth[Math.floor(v*600)*1000+Math.floor(u*1000)]/128<dot(delta,homeAxes[2])+.5;
}
function animateActors(now){
  requestAnimationFrame(animateActors);if(document.hidden||now-lastTick<50)return;
  if(!reduced.matches)tick+=Math.min(.12,(now-lastTick)/1000);lastTick=now;clearCtx(actors);
  const moving=[];
  for(const i of islands.filter(i=>i.kind==='web')){
    const queue=(pose,props)=>{if(onPromenade(pose.p,props.bus,props.person))moving.push({...pose,...props,p:globalPoint(i,pose.p),scale:i.scale});};
    MAP.roads.forEach((r,lane)=>{for(let n=0;n<4;n++){const bus=n===1;queue(follow(r,tick*(bus?1.8:2.4)+n*22+lane*13),{bus,color:bus?'#2b807a':colors[(n+lane)%5]});}});
    MAP.walks.slice(0,4).forEach((r,k)=>{for(let n=0;n<3;n++)queue(follow(r,tick*(.52+n*.07)+n*4.4+k),{person:true,color:colors[(n+k)%5],phase:tick*6+n});});
  }
  roads.forEach((r,i)=>{for(let n=0;n<2;n++){const t=((tick*.72+n*r.length*.51+i)%r.length)/r.length,rev=n===1;
    moving.push({p:deckPoint(r,rev?1-t:t,(rev?-1:1)*r.width*.43,.06),angle:Math.atan2(r.end[1]-r.start[1],r.end[0]-r.start[0])+(rev?Math.PI:0),person:true,color:colors[(i+n)%5],phase:tick*6+n});}});
  moving.sort((a,b)=>dot(a.p,frame.basis[2])-dot(b.p,frame.basis[2])).forEach(model);
}
function openPanel(name){id('area').textContent=name;const contents=id('contents');contents.replaceChildren();if(!dialog.open)dialog.showModal();dialog.scrollTop=0;return contents;}
function gallery(islandId=null,land=''){
  if(!records)return;
  const island=islands.find(i=>i.id===Number(islandId)),place=buildings.find(p=>p[0]===land);
  const box=openPanel('Studio directory');box.append(node('h2',place?.[1]||island?.name||'All projects'));
  const filters=node('div',null,'filters');for(const i of [null,...islands]){const b=node('button',i?.name||'All islands');b.setAttribute('aria-pressed',String((i?.id||null)===(island?.id||null)));b.onclick=()=>gallery(i?.id);filters.append(b);}box.append(filters);
  const ps=records.projects.filter(p=>(!island||Number(p.island_id)===island.id)&&(!land||p.landmark===land));
  for(const p of ps){const card=node('button',null,'card');if(p.media?.length){const img=new Image();img.src=p.media[0].src;img.alt='';img.loading='lazy';card.append(img);}
    const label=node('span');label.append(node('strong',p.title),node('small',islands.find(i=>i.id===Number(p.island_id))?.name));card.append(label);card.onclick=()=>showProject(p,islandId,land);box.append(card);}
  if(!ps.length)box.append(node('p','Projects will appear here.'));
}
function mediaThumb(m){return m.src.startsWith('assets/work/')&&!m.src.includes('/thumb/')?m.src.replace('assets/work/','assets/work/thumb/'):m.src;}
function showProject(p,islandId,land,fromPanel){
  const box=openPanel(islands.find(i=>i.id===Number(p.island_id))?.name||'Project');
  const media=p.media||[];box.append(node('h2',p.title));if(p.description)box.append(node('p',p.description));
  if(media.length){const grid=node('div',null,'pgrid'+(media.length===1?' one':''));
    media.forEach((m,n)=>{const b=node('button',null,'pcell'),img=new Image();img.src=media.length===1?m.src:mediaThumb(m);img.alt=m.caption||p.title;img.loading=n>5?'lazy':'eager';
      img.onerror=()=>{if(img.src.indexOf(m.src)<0)img.src=m.src;};b.append(img);if(m.caption)b.append(node('span',m.caption));
      b.setAttribute('aria-label','View photo '+(n+1)+' of '+media.length);b.onclick=()=>openViewer(p,n);grid.append(b);});
    box.append(node('p',media.length+(media.length>1?' photos':' photo')+' · tap a photo to view it large','pcount'),grid);}
  else box.append(node('p','Photos coming soon.','pcount'));
  const url=safeLink(p.link);if(url){const a=node('a','Open project ↗','pill');a.href=url;a.target='_blank';a.rel='noopener noreferrer';box.append(a);}
  const back=node('button',fromPanel?'← Back to the island':'Back to projects','back');back.onclick=()=>fromPanel?dialog.close():gallery(islandId,land);const footer=node('div');footer.append(back);box.append(footer);
}
let viewer=null;
function closeViewer(){if(viewer){viewer.el.remove();viewer=null;}}
function openViewer(p,start){
  closeViewer();const media=p.media||[];if(!media.length)return;
  const el=node('div',null,'lb'),img=new Image(),cap=node('div',null,'lb-cap'),count=node('span',null,'lb-n'),title=node('b',p.title),
    prev=node('button','‹','lb-prev'),nxt=node('button','›','lb-next'),x=node('button','×','lb-x'),strip=node('div',null,'lb-strip'),stage=node('div',null,'lb-stage');
  prev.setAttribute('aria-label','Previous photo');nxt.setAttribute('aria-label','Next photo');x.setAttribute('aria-label','Close photo');
  el.setAttribute('role','dialog');el.setAttribute('aria-label',p.title+' photos');
  const thumbs=media.map((m,n)=>{const t=node('button',null,'lb-t'),im=new Image();im.src=mediaThumb(m);im.alt='';im.onerror=()=>{im.src=m.src;};t.append(im);t.onclick=()=>show(n);strip.append(t);return t;});
  let i=start;function show(n){i=(n+media.length)%media.length;const m=media[i];el.classList.add('swap');
    const next=new Image();next.onload=next.onerror=()=>{img.src=m.src;img.alt=m.caption||p.title;el.classList.remove('swap');};next.src=m.src;
    count.textContent=(i+1)+' / '+media.length;cap.replaceChildren(title,count);if(m.caption)cap.append(node('span',m.caption));
    thumbs.forEach((t,k)=>t.classList.toggle('on',k===i));thumbs[i].scrollIntoView({block:'nearest',inline:'center'});}
  prev.onclick=()=>show(i-1);nxt.onclick=()=>show(i+1);x.onclick=closeViewer;
  stage.onclick=e=>{if(e.target===stage)closeViewer();};
  let sx=null;stage.onpointerdown=e=>{sx=e.clientX;};stage.onpointerup=e=>{if(sx!==null&&Math.abs(e.clientX-sx)>50)show(i+(e.clientX<sx?1:-1));sx=null;};
  stage.append(img);if(media.length>1)stage.append(prev,nxt);el.append(x,stage,cap);if(media.length>1)el.append(strip);
  dialog.append(el);viewer={el,show:d=>show(i+d)};show(start);x.focus();
}
dialog.addEventListener('cancel',e=>{if(viewer){e.preventDefault();closeViewer();}});
dialog.addEventListener('close',closeViewer);
document.addEventListener('keydown',e=>{if(!viewer)return;if(e.key==='ArrowRight'){e.preventDefault();viewer.show(1);}else if(e.key==='ArrowLeft'){e.preventDefault();viewer.show(-1);}});
id('work').onclick=()=>gallery();id('close').onclick=()=>dialog.close();
dialog.addEventListener('click',e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close();}});
boot();

/* ---------- island project list (opens when an island is clicked) ---------- */
const panel=id('islandPanel'),preview=id('preview');
function thumbOf(p){const ms=p.media||[],m=ms.find(x=>x.src.startsWith('assets/work/'))||ms[0];if(!m)return '';return m.src.startsWith('assets/work/')?m.src.replace('assets/work/','assets/work/thumb/'):m.src;}
function hidePreview(){preview.hidden=true;}
const igrid=document.createElement('section');igrid.id='islandGrid';igrid.className='ig';igrid.hidden=true;igrid.setAttribute('aria-label','Project thumbnails');document.body.append(igrid);
function hideIslandPanel(){if(!panel)return;panel.classList.remove('open');panel.hidden=true;igrid.classList.remove('open');igrid.hidden=true;hidePreview();}
function showPreview(p,el){
  if(matchMedia('(hover: none)').matches)return;const src=thumbOf(p);if(!src){hidePreview();return;}
  const img=new Image();img.src=src;img.alt='';preview.replaceChildren(img,node('b',p.title),node('span',(p.description||'').slice(0,110)+((p.description||'').length>110?'…':'')));
  const r=el.getBoundingClientRect(),pr=panel.getBoundingClientRect();
  preview.style.top=clamp(r.top+r.height/2-120,12,innerHeight-270)+'px';preview.style.left=Math.max(12,pr.left-312)+'px';preview.hidden=false;
}
function showIslandPanel(island,land=''){
  if(!records||!island||!panel)return;
  const place=buildings.find(b=>b[0]===land),all=records.projects.filter(p=>Number(p.island_id)===island.id),
    here=land?all.filter(p=>p.landmark===land):[],ps=[...here,...all.filter(p=>!here.includes(p))];
  const head=node('div',null,'ip-head'),title=node('div'),close=node('button','×','ip-close');
  title.append(node('small',place?'At '+place[1]:'Portfolio island'),node('b',island.name));close.setAttribute('aria-label','Close project list');close.onclick=hideIslandPanel;
  head.append(node('i',icons[island.kind]||'✤'),title,close);
  const list=node('ol',null,'ip-list'),items=[],cards=[];
  function hot(n,on){items[n]?.classList.toggle('hot',on);cards[n]?.classList.toggle('hot',on);if(on&&cards[n])cards[n].scrollIntoView({block:'nearest',behavior:'smooth'});}
  const grid=node('div',null,'ig-grid'+(ps.length<3?' few':''));
  ps.forEach((p,n)=>{const c=node('button',null,'ig-card'+(here.includes(p)?' ip-here':'')),src=thumbOf(p),k=(p.media||[]).length,fig=node('span',null,'ig-img');
    c.style.setProperty('--d',(n*45)+'ms');
    if(src){const im=new Image();im.src=src;im.alt='';im.loading='lazy';fig.append(im);}else fig.append(node('b',icons[island.kind]||'✤'));
    if(k>1)fig.append(node('em',k+' photos'));
    const cap=node('span',null,'ig-cap');cap.append(node('i',String(n+1).padStart(2,'0')),node('strong',p.title));c.append(fig,cap);
    c.setAttribute('aria-label','Open '+p.title);c.onmouseenter=c.onfocus=()=>hot(n,true);c.onmouseleave=c.onblur=()=>hot(n,false);
    c.onclick=()=>showProject(p,island.id,land,true);grid.append(c);cards.push(c);});
  ps.forEach((p,n)=>{const li=node('li'),b=node('button',null,'ip-item'+(here.includes(p)?' ip-here':'')),src=thumbOf(p);
    b.append(node('span',String(n+1).padStart(2,'0'),'ip-n'));
    if(src){const im=new Image();im.src=src;im.alt='';im.loading='lazy';im.className='ip-thumb';b.append(im);}
    const t=node('span',null,'ip-t');t.append(node('span',p.title));const k=(p.media||[]).length;if(k)t.append(node('small',k+(k>1?' photos':' photo')));
    b.append(t,node('span','↗','ip-go'));
    b.onmouseenter=b.onfocus=()=>hot(n,true);b.onmouseleave=b.onblur=()=>hot(n,false);
    b.onclick=()=>showProject(p,island.id,land,true);li.append(b);list.append(li);items.push(b);});
  panel.replaceChildren(head,node('p',ps.length?ps.length+(ps.length>1?' projects':' project')+' · click a name to open its photos':'Projects coming soon.','ip-count'),list);
  panel.dataset.island=island.id;panel.hidden=false;requestAnimationFrame(()=>panel.classList.add('open'));
  if(ps.length){const h=node('div',null,'ig-head');h.append(node('small',place?'At '+place[1]:'Portfolio island'),node('b',island.name+' · '+ps.length+(ps.length>1?' projects':' project')));
    igrid.replaceChildren(h,grid);igrid.classList.remove('open');igrid.hidden=false;requestAnimationFrame(()=>requestAnimationFrame(()=>igrid.classList.add('open')));}
  else{igrid.classList.remove('open');igrid.hidden=true;}
}
/* ---------- CV / resume ---------- */
const cvDialog=id('cvDialog');
const CVDOCS={cv:{pdf:'assets/Tamim-Iqbal-CV.pdf',name:'Tamim-Iqbal-CV.pdf',pre:'cv'},cover:{pdf:'assets/Tamim-Iqbal-Cover-Letter.pdf',name:'Tamim-Iqbal-Cover-Letter.pdf',pre:'cl'}};
let cvPagesInfo=null;
async function showDoc(k){const d=CVDOCS[k],box=id('cvPages'),dl=id('cvDl');
  cvDialog.querySelectorAll('[data-doc]').forEach(b=>b.setAttribute('aria-selected',String(b.dataset.doc===k)));
  dl.href=d.pdf;dl.setAttribute('download',d.name);dl.textContent=k==='cv'?'Download CV ↓':'Download letter ↓';
  if(!cvPagesInfo){try{cvPagesInfo=await (await fetch('assets/cv/pages.json?v=4')).json();}catch(e){cvPagesInfo={};}}
  const n=cvPagesInfo[k]||0;box.replaceChildren();box.scrollTop=0;
  if(!n&&k==='cover'){box.append(node('p','Cover letter coming soon.','pcount'));dl.hidden=true;return;}dl.hidden=false;
  if(!n){const f=document.createElement('iframe');f.title='Tamim Iqbal '+k;f.src=k==='cv'?'cv.html':d.pdf;box.append(f);return;}
  for(let i=1;i<=n;i++){const im=new Image();im.src='assets/cv/'+d.pre+'-'+i+'.webp?v='+(cvPagesInfo.v||1);im.alt=(k==='cv'?'CV':'Cover letter')+' page '+i;im.loading=i>1?'lazy':'eager';box.append(im);}}
function openCV(k){if(!cvDialog)return;showDoc(typeof k==='string'?k:'cv');if(!cvDialog.open)cvDialog.showModal();}
if(cvDialog){id('cvBtn').onclick=()=>openCV('cv');id('cvClose').onclick=()=>cvDialog.close();
  cvDialog.querySelectorAll('[data-doc]').forEach(b=>b.onclick=()=>showDoc(b.dataset.doc));
  cvDialog.addEventListener('click',e=>{if(e.target===cvDialog)cvDialog.close();});}
