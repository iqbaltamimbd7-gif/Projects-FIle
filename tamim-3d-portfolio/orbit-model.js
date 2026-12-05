'use strict';
function modelRenderer(canvas){
  const gl=canvas.getContext('webgl',{alpha:true,antialias:true,premultipliedAlpha:true});
  if(!gl)return softwareIslands(canvas);
  function shader(type,code){const sh=gl.createShader(type);gl.shaderSource(sh,code);gl.compileShader(sh);if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error('Unable to start 3D.');return sh;}
  const pg=gl.createProgram();
  gl.attachShader(pg,shader(gl.VERTEX_SHADER,'attribute vec3 pos,n,col; uniform vec3 origin,right,up,eye; uniform vec2 ratio,center; uniform float size; varying vec3 tint; void main(){vec3 p=origin+pos*size;gl_Position=vec4((dot(p,right)-center.x)*ratio.x,(dot(p,up)+center.y)*ratio.y,-dot(p,eye)/16000.,1.);tint=col*(.7+.36*max(0.,dot(normalize(n),normalize(vec3(-.55,-.7,1.)))));}'));
  gl.attachShader(pg,shader(gl.FRAGMENT_SHADER,'precision mediump float;varying vec3 tint;void main(){gl_FragColor=vec4(tint,1.);}'));
  gl.linkProgram(pg);if(!gl.getProgramParameter(pg,gl.LINK_STATUS))throw Error('Unable to start 3D.');
  gl.useProgram(pg);gl.enable(gl.DEPTH_TEST);gl.clearColor(0,0,0,0);
  const buffers=new Map(),loc=k=>gl.getUniformLocation(pg,k),attrs=['pos','n','col'].map(k=>gl.getAttribLocation(pg,k));
  async function load(k){
    if(buffers.has(k))return;
    const res=await fetch('assets/'+k+'.bin');if(!res.ok)throw Error('Could not load the 3D models.');
    const verts=new Float32Array(await res.arrayBuffer()),b=gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,verts,gl.STATIC_DRAW);buffers.set(k,{b,count:verts.length/9});
  }
  function paint(islands,frame){
    const ratio=Math.min(1.5,devicePixelRatio||1),w=Math.round(innerWidth*ratio),h=Math.round(innerHeight*ratio);
    if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
    gl.viewport(0,0,canvas.width,canvas.height);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    ['right','up','eye'].forEach((k,i)=>gl.uniform3fv(loc(k),frame.basis[i]));
    gl.uniform2f(loc('ratio'),2*frame.unit/innerWidth,2*frame.unit/innerHeight);gl.uniform2f(loc('center'),frame.x,frame.y);
    for(const island of islands){
      const buf=buffers.get(island.kind);if(!buf)continue;gl.bindBuffer(gl.ARRAY_BUFFER,buf.b);
      attrs.forEach((a,i)=>{gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,3,gl.FLOAT,false,36,i*12);});
      gl.uniform3fv(loc('origin'),island.origin);gl.uniform1f(loc('size'),island.scale);gl.drawArrays(gl.TRIANGLES,0,buf.count);
    }
  }
  return {load,paint};
}
// Depth-buffered orthographic rendering for browsers without hardware acceleration.
function softwareRenderer(canvas,vertices){
  const ctx=canvas.getContext('2d',{alpha:true});
  const triangles=vertices.length/27,colors=new Uint32Array(triangles);
  for(let t=0;t<triangles;t++){
    const i=t*27,dot=Math.max(0,(-.55*vertices[i+3]-.7*vertices[i+4]+vertices[i+5])/1.34),light=.7+.36*dot;
    const rgb=[6,7,8].map(k=>Math.min(255,Math.round(vertices[i+k]*light*255)));
    colors[t]=(255<<24)|(rgb[2]<<16)|(rgb[1]<<8)|rgb[0];
  }
  let frame,depth,pixels;
  return function draw(axes,target,span){
    const w=canvas.width,h=canvas.height;
    if(!frame||frame.width!==w||frame.height!==h){frame=ctx.createImageData(w,h);depth=new Float32Array(w*h);pixels=new Uint32Array(frame.data.buffer)}
    pixels.fill(0);depth.fill(-Infinity);
    const scale=w/span,[right,up,eye]=axes;const xs=new Float32Array(3),ys=new Float32Array(3),zs=new Float32Array(3);
    for(let t=0;t<triangles;t++){
      for(let j=0;j<3;j++){
        const i=t*27+j*9,x=vertices[i]-target[0],y=vertices[i+1]-target[1],z=vertices[i+2]-target[2];
        xs[j]=w*.5+(right[0]*x+right[1]*y)*scale;ys[j]=h*.5-(up[0]*x+up[1]*y+up[2]*z)*scale;zs[j]=eye[0]*x+eye[1]*y+eye[2]*z;
      }
      const minX=Math.max(0,Math.ceil(Math.min(...xs)-.5)),maxX=Math.min(w-1,Math.floor(Math.max(...xs)-.5));
      const minY=Math.max(0,Math.ceil(Math.min(...ys)-.5)),maxY=Math.min(h-1,Math.floor(Math.max(...ys)-.5));
      const ax=xs[1]-xs[0],ay=ys[1]-ys[0],bx=xs[2]-xs[0],by=ys[2]-ys[0],det=ax*by-ay*bx;
      if(Math.abs(det)<.001)continue;
      const du=by/det,dv=-ay/det;
      for(let y=minY;y<=maxY;y++){
        const px=minX+.5-xs[0],py=y+.5-ys[0];
        let u=(px*by-py*bx)/det,v=(ax*py-ay*px)/det;
        for(let x=minX;x<=maxX;x++,u+=du,v+=dv){
          if(u<0||v<0||u+v>1)continue;
          const z=zs[0]+u*(zs[1]-zs[0])+v*(zs[2]-zs[0]),k=y*w+x;
          if(z>=depth[k]){depth[k]=z;pixels[k]=colors[t]}
        }
      }
    }
    ctx.putImageData(frame,0,0);
  }
}

function softwareIslands(canvas){
  const groups=new Map();let draw;
  return {
    async load(kind){
      if(groups.has(kind))return;
      const res=await fetch('assets/'+kind+'.bin');
      if(!res.ok)throw Error('Could not load the 3D models.');
      groups.set(kind,new Float32Array(await res.arrayBuffer()));
    },
    paint(islands,frame){
      if(!draw){
        const vertices=new Float32Array(islands.reduce((n,i)=>n+groups.get(i.kind).length,0));
        let offset=0;
        for(const island of islands){
          const mesh=groups.get(island.kind);vertices.set(mesh,offset);
          for(let i=0;i<mesh.length;i+=9)for(let k=0;k<3;k++)vertices[offset+i+k]=island.origin[k]+mesh[i+k]*island.scale;
          offset+=mesh.length;
        }
        draw=softwareRenderer(canvas,vertices);
      }
      const w=Math.min(innerWidth,850),h=Math.round(w*innerHeight/innerWidth);
      if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
      const target=frame.basis[0].map((v,i)=>v*frame.x-frame.basis[1][i]*frame.y);
      draw(frame.basis,target,innerWidth/frame.unit);
    }
  };
}
