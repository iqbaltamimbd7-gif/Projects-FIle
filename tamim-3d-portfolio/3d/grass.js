// Grass tufts from the photo the owner supplied: crossed alpha cards, instanced, swaying in the wind.
import * as THREE from 'three';

const TAU=Math.PI*2,AR=.70;          // tuft height / width of the cropped photo
const U0=0,U1=1,V0=0,V1=1;          // the texture is cropped tight to the tuft

function tuftGeometry(){
  const parts=[];
  for(let k=0;k<3;k++){const p=new THREE.PlaneGeometry(1,AR);p.translate(0,AR/2,0);p.rotateX(Math.PI/2);p.rotateZ(k*Math.PI/3);
    const uv=p.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,U0+uv.getX(i)*(U1-U0),V0+uv.getY(i)*(V1-V0));
    const n=p.attributes.normal;for(let i=0;i<n.count;i++)n.setXYZ(i,0,0,1);   // light like the ground, no dark backs
    parts.push(p);}
  const g=new THREE.BufferGeometry(),pos=[],nor=[],uvs=[],idx=[];let o=0;
  for(const p of parts){pos.push(...p.attributes.position.array);nor.push(...p.attributes.normal.array);uvs.push(...p.attributes.uv.array);
    idx.push(...Array.from(p.index.array,i=>i+o));o+=p.attributes.position.count;}
  g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3));
  g.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));g.setIndex(idx);return g;}

export function plantGrass({scene,texture,uniforms,count,place,R}){
  texture.colorSpace=THREE.SRGBColorSpace;texture.anisotropy=4;
  const mat=new THREE.MeshStandardMaterial({map:texture,alphaTest:.42,side:THREE.DoubleSide,roughness:.95,metalness:0,color:0xd2d0a0,envMapIntensity:.6});
  mat.onBeforeCompile=sh=>{sh.uniforms.uTime=uniforms.uTime;sh.uniforms.uWind=uniforms.uWind;sh.uniforms.uStorm=uniforms.uStorm;
    sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nuniform float uTime,uWind,uStorm;')
      .replace('#include <begin_vertex>',`#include <begin_vertex>
      { vec4 ip=instanceMatrix*vec4(0.,0.,0.,1.);float h=clamp(position.z/${AR.toFixed(2)},0.,1.);h*=h;
        float w=sin(uTime*1.8+ip.x*.31+ip.y*.23)*(.05+uWind*.08+uStorm*.22)+sin(uTime*3.7+ip.x*.9)*.02*(1.+uStorm*3.);
        transformed.x+=w*h;transformed.y+=w*.55*h; }`);};
  const geo=tuftGeometry(),mesh=new THREE.InstancedMesh(geo,mat,count),m=new THREE.Matrix4(),q=new THREE.Quaternion(),e=new THREE.Euler(),
    p=new THREE.Vector3(),s=new THREE.Vector3(),c=new THREE.Color();
  let n=0;
  for(let tries=0;n<count&&tries<count*6;tries++){const at=place();if(!at)continue;const [x,y,z,size]=at;
    q.setFromEuler(e.set(0,0,R()*TAU));const k=size*(.75+R()*.55);m.compose(p.set(x,y,z-.04),q,s.set(k,k,k*(.85+R()*.4)));mesh.setMatrixAt(n,m);
    c.setHSL(.15+R()*.07,.22+R()*.2,.58+R()*.16);mesh.setColorAt(n,c);n++;}
  mesh.count=n;mesh.frustumCulled=false;mesh.castShadow=false;mesh.receiveShadow=false;mesh.layers.set(1);scene.add(mesh);return mesh;
}
