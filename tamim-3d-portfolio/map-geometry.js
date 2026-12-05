'use strict';
const homeYaw=Math.atan2(36,-56.925),homePitch=Math.atan2(40.95,Math.hypot(36,56.925));
const dot=(p,a)=>p[0]*a[0]+p[1]*a[1]+p[2]*a[2];
const lerp=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
const clamp=(x,a,b)=>Math.max(a,Math.min(x,b));
function axes(yaw,pitch){
  const s=Math.sin(yaw),c=Math.cos(yaw),h=Math.sin(pitch),v=Math.cos(pitch);
  return [[-c,s,0],[-s*h,-c*h,v],[s*v,c*v,h]];
}
const homeAxes=axes(homeYaw,homePitch);
function groundPoint(x,y){
  const a=homeAxes[0],b=homeAxes[1],h=Math.sin(homePitch);
  return [x*a[0]-y*b[0]/(h*h),x*a[1]-y*b[1]/(h*h),0];
}
function globalPoint(island,p){return p.map((v,i)=>island.origin[i]+v*island.scale);}
function buildIsland(row,meta){
  const p=groundPoint(Number(row.x),Number(row.y)),scale=Number(row.scale);
  return {...row,id:Number(row.id),scale,meta,origin:[p[0]-meta.target[0]*scale,p[1]-meta.target[1]*scale,0],center:p};
}
function landing(island,other,useSocket){
  if(useSocket)return globalPoint(island,island.meta.socket);
  const [x1,y1,x2,y2]=island.meta.bounds,mid=[(x1+x2)/2,(y1+y2)/2,0],base=globalPoint(island,mid);
  const dx=other.center[0]-base[0],dy=other.center[1]-base[1];
  const t=Math.min((x2-x1)*island.scale*.48/(Math.abs(dx)||.001),(y2-y1)*island.scale*.48/(Math.abs(dy)||.001));
  return [base[0]+dx*t,base[1]+dy*t,.12*island.scale];
}
function buildRoad(row,all){
  const a=all.find(i=>i.id===Number(row.start_id)),b=all.find(i=>i.id===Number(row.end_id));if(!a||!b)return null;
  const original=[a.kind,b.kind].sort().join(',')==='graphics,web';
  const start=landing(a,b,original),end=landing(b,a,original);
  const dx=end[0]-start[0],dy=end[1]-start[1],length=Math.hypot(dx,dy);
  if(length<.01)return null;
  return {...row,a,b,start,end,length,cross:[-dy/length,dx/length,0],width:Math.min(5.5,length*.24)};
}
function deckPoint(road,t,side,z=0){
  const p=lerp(road.start,road.end,t);
  return [p[0]+road.cross[0]*side,p[1]+road.cross[1]*side,p[2]+z];
}
function silhouette(image){
  const c=document.createElement('canvas');c.width=280;c.height=Math.round(c.width*image.height/image.width);
  const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(image,0,0,c.width,c.height);
  return {pixels:g.getImageData(0,0,c.width,c.height).data,w:c.width,h:c.height};
}
function flatProjection(p){return [dot(p,homeAxes[0]),-dot(p,homeAxes[1])];}
function paintInterval(road,islands){
  // Centre the name on the longest exposed section between the two shorelines.
  const sprites=islands.map(i=>{
    const [x,y]=flatProjection(i.origin),w=i.meta.span*i.scale,h=w/i.meta.aspect;
    return {x:x-i.meta.originUV[0]*w,y:y-i.meta.originUV[1]*h,w,h,mask:i.mask};
  });
  let begin=0,best=[.25,.75],longest=0;
  for(let n=0;n<=120;n++){
    const t=n/120;
    const blocked=n===120||[-.26,0,.26].some(side=>{
      const [x,y]=flatProjection(deckPoint(road,t,road.width*side));
      return sprites.some(s=>{
        const u=Math.floor((x-s.x)/s.w*s.mask.w),v=Math.floor((y-s.y)/s.h*s.mask.h);
        return u>=0&&u<s.mask.w&&v>=0&&v<s.mask.h&&s.mask.pixels[(v*s.mask.w+u)*4+3]>110;
      });
    });
    if(blocked){if(n-begin>longest){longest=n-begin;best=[begin/120,n/120];}begin=n+1;}
  }
  if(flatProjection(road.start)[0]>flatProjection(road.end)[0])best=[1-best[1],1-best[0]];
  return best;
}
function createBridgeTexture(road,islands){
  const c=document.createElement('canvas');c.width=2000;c.height=Math.min(620,Math.max(96,Math.round(c.width*road.width/road.length)));
  const g=c.getContext('2d');g.fillStyle='#246ca9';g.fillRect(0,0,c.width,c.height);
  g.fillStyle='#478bb6';g.fillRect(0,0,c.width,c.height*.12);g.fillRect(0,c.height*.88,c.width,c.height*.12);
  g.fillStyle='#e0ebe1';g.fillRect(0,c.height*.12,c.width,c.height*.016);g.fillRect(0,c.height*.864,c.width,c.height*.016);
  g.font='bold '+Math.floor(c.height*.69)+'px Arial, sans-serif';g.fillStyle='#fff9e0';g.textAlign='center';g.textBaseline='middle';
  const [start,end]=paintInterval(road,islands);
  g.fillText(road.name,c.width*(start+end)/2,c.height*.52,c.width*(end-start)*.84);return c;
}
function paintRoad(g,r,project){
  let a=r.start,b=r.end;
  const [x1,y1]=project(a),[x2,y2]=project(b);
  const rev=x1>x2 || (Math.abs(x1-x2)<.1&&y1>y2);
  const corner=(t,k,z)=>project(deckPoint(r,rev?1-t:t,k*r.width*.5,z));
  let sign=1;
  const v=corner(0,-1,0),w=corner(1,-1,0),u=corner(0,1,0);
  if((w[0]-v[0])*(u[1]-v[1])-(w[1]-v[1])*(u[0]-v[0])<0)sign=-1;
  const corners=[corner(0,-sign,0),corner(1,-sign,0),corner(1,sign,0),corner(0,sign,0)];
  const face=(pts,color)=>{g.fillStyle=color;g.beginPath();pts.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();g.fill();};
  const down=[corner(0,-sign,-.65),corner(1,-sign,-.65),corner(1,sign,-.65),corner(0,sign,-.65)];
  face(down,'#456a75');for(let i=0;i<4;i++)face([corners[i],corners[(i+1)%4],down[(i+1)%4],down[i]],'#405e69');
  const [tl,tr,,bl]=corners,tex=r.texture;
  g.save();g.transform((tr[0]-tl[0])/tex.width,(tr[1]-tl[1])/tex.width,(bl[0]-tl[0])/tex.height,(bl[1]-tl[1])/tex.height,tl[0],tl[1]);g.drawImage(tex,0,0);g.restore();
  for(const side of [-1,1]){
    g.strokeStyle='#a6c3c3';g.lineWidth=1;g.beginPath();
    const n=Math.max(3,Math.round(r.length/3));for(let j=0;j<=n;j++){const t=j/n,[x,y]=corner(t,side,.03),[xx,yy]=corner(t,side,.45);g.moveTo(x,y);g.lineTo(xx,yy);}
    const [x,y]=corner(0,side,.45),[xx,yy]=corner(1,side,.45);g.moveTo(x,y);g.lineTo(xx,yy);g.stroke();
  }
}
