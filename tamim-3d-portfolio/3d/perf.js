// Draw-call diet: once the world has loaded, every mesh that has not moved for a moment and shares a
// material with others is baked into one mesh per material. Things that move (wheel cabins, carousel,
// people, animals), picking targets, transparent and multi-material meshes are left alone.
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

function candidates(scene,skip){const out=[];
  scene.traverse(o=>{if(!o.isMesh||o.isSkinnedMesh||o.isInstancedMesh||!o.visible||Array.isArray(o.material)||o.material.transparent||o.morphTargetInfluences||o.userData.noMerge||o.geometry.isInstancedBufferGeometry)return;
    for(let p=o;p;p=p.parent)if(skip.has(p)||!p.visible)return;out.push(o);});
  return out;}
// take a snapshot now; call the returned function a little later to merge whatever stayed put
export function prepareMerge(scene,skip){
  scene.updateMatrixWorld(true);const snap=new Map();for(const m of candidates(scene,skip))snap.set(m,m.matrixWorld.clone());
  return ()=>{scene.updateMatrixWorld(true);const buckets=new Map();
    for(const [m,mw] of snap){if(!m.parent||!m.matrixWorld.equals(mw)||m.matrixWorld.determinant()<=0)continue;
      const g=m.geometry,keepAttrs=['position','normal','uv',...(m.material.vertexColors?['color']:[])];
      if(!g.attributes.position||!g.attributes.normal)continue;
      const sig=keepAttrs.filter(a=>g.attributes[a]).map(a=>a+g.attributes[a].itemSize).join(',');
      const key=[m.material.uuid,m.layers.mask,m.castShadow,m.receiveShadow,m.renderOrder,sig].join('|');
      if(!buckets.has(key))buckets.set(key,{list:[],m0:m,keepAttrs});buckets.get(key).list.push(m);}
    let removed=0,added=0;const replaced=new Map();
    for(const {list,m0,keepAttrs} of buckets.values()){if(list.length<2)continue;
      const geos=list.map(m=>{let g=m.geometry.index?m.geometry.toNonIndexed():m.geometry.clone();
        for(const k of Object.keys(g.attributes))if(!keepAttrs.includes(k))g.deleteAttribute(k);
        for(const k of Object.keys(g.morphAttributes))delete g.morphAttributes[k];g.clearGroups();g.applyMatrix4(m.matrixWorld);return g;});
      let merged;try{merged=mergeGeometries(geos);}catch(e){merged=null;}if(!merged)continue;
      merged.computeBoundingSphere();merged.computeBoundingBox();
      const out=new THREE.Mesh(merged,m0.material);out.castShadow=m0.castShadow;out.receiveShadow=m0.receiveShadow;out.renderOrder=m0.renderOrder;out.layers.mask=m0.layers.mask;
      out.matrixAutoUpdate=false;scene.add(out);added++;
      for(const m of list){m.parent.remove(m);replaced.set(m,out);removed++;}}
    return {removed,added,replaced};};}
