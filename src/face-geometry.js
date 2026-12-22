import {faceSliderKeys,faceCustomDelta} from './face-customization.js?v=14';
import {faceChannels,faceDelta,faceProfiles} from './facial-motion.js?v=14';

// Subdivide only the three existing face/neck meshes to give the scanned
// texture enough vertices for localized eyelid and lip movement. No new
// visible geometry, texture, download, or alterations to clothes are needed.
// Keep the inherited UV split vertices and interpolate skin weights by joint.
const prepared=new WeakMap();

export function subdivideFaceData(source,levels=2){
 const attrs=source.attributes;
 const keys=['position','normal','uv','skinIndex','skinWeight'];
 if(!source.index||keys.some(k=>!attrs[k]))return null;
 let points=Array.from({length:attrs.position.count},(_,i)=>{
  const values={};
  for(const key of keys){const a=attrs[key];values[key]=Array.from({length:a.itemSize},(_,j)=>a.array[i*a.itemSize+j])}
  return values;
 });
 let indices=Array.from(source.index.array);
 for(let level=0;level<levels;level++){
  const cache=new Map(),next=[];
  function midpoint(a,b){
   const key=a<b?a+':'+b:b+':'+a;
   if(cache.has(key))return cache.get(key);
   const p=points[a],q=points[b],r={};
   for(const k of ['position','normal','uv'])r[k]=p[k].map((v,j)=>(v+q[k][j])*.5);
   // Keep the direction smooth when the new vertex falls along an edge.
   const n=Math.hypot(...r.normal)||1;r.normal=r.normal.map(v=>v/n);
   const weights=new Map();
   for(const v of [p,q])v.skinIndex.forEach((joint,j)=>{if(v.skinWeight[j]>0)weights.set(joint,(weights.get(joint)||0)+v.skinWeight[j]*.5)});
   const sorted=[...weights].sort((a,b)=>b[1]-a[1]).slice(0,4),sum=sorted.reduce((s,v)=>s+v[1],0)||1;
   r.skinIndex=[0,0,0,0];r.skinWeight=[0,0,0,0];
   sorted.forEach(([joint,w],j)=>{r.skinIndex[j]=joint;r.skinWeight[j]=w/sum});
   const i=points.push(r)-1;cache.set(key,i);return i;
  }
  for(let i=0;i<indices.length;i+=3){
   const [a,b,c]=indices.slice(i,i+3),ab=midpoint(a,b),bc=midpoint(b,c),ca=midpoint(c,a);
   next.push(a,ab,ca,ab,b,bc,ca,bc,c,ab,bc,ca);
  }
  indices=next;
 }
 const attributes=Object.fromEntries(keys.map(k=>[k,{
  array:k==='skinIndex'?new Uint16Array(points.flatMap(p=>p[k])):new Float32Array(points.flatMap(p=>p[k])),
  itemSize:attrs[k].itemSize
 }]));
 return {attributes,indices};
}

function geometryFor(original,profile,THREE){
 let variants=prepared.get(original);
 if(!variants){variants=new Map();prepared.set(original,variants)}
 if(variants.has(profile))return variants.get(profile);
 // This is the known Vesti model only. Ignore unexpected geometry layouts.
 const data=subdivideFaceData(original);
 if(!data)return null;
 const geometry=new THREE.BufferGeometry();
 for(const [key,{array,itemSize}] of Object.entries(data.attributes))geometry.setAttribute(key,new THREE.BufferAttribute(array,itemSize));
 geometry.setIndex(data.indices);
 const position=geometry.attributes.position;
 geometry.morphTargetsRelative=true;
 geometry.morphAttributes.position=faceChannels.map(name=>{
  const deltas=new Float32Array(position.count*3);
  for(let i=0;i<position.count;i++)deltas.set(faceDelta(profile,name,position.getX(i),position.getY(i),position.getZ(i)),i*3);
  const attribute=new THREE.BufferAttribute(deltas,3);attribute.name=name;return attribute;
 });
  for(const key of faceSliderKeys){
  const deltas=new Float32Array(position.count*3);
  for(let i=0;i<position.count;i++)deltas.set(faceCustomDelta(profile,key,position.getX(i),position.getY(i),position.getZ(i)),i*3);
  const attribute=new THREE.BufferAttribute(deltas,3);attribute.name='custom_'+key;geometry.morphAttributes.position.push(attribute);
 }
 geometry.computeBoundingBox();geometry.computeBoundingSphere();
 variants.set(profile,geometry);
 return geometry;
}
export function prepareFace(root,preset,THREE){
 const profile=faceProfiles[preset];if(!profile||!root?.userData?.vesti||!THREE)return null;
 const targets=[];
 root.traverse(object=>{
  if(object.isSkinnedMesh&&(['original','scalp'].includes(object.userData.vesti_variant)&&object.userData.vesti_variant_slot==='head'||object.name==='Body_Neck'))targets.push(object);
 });
 // If the bundled mesh structure ever changes, leave the avatar intact.
 if(targets.length!==3||targets.some(o=>!o.geometry.index||o.geometry.morphAttributes.position?.length))return null;
 // The two head materials use identical source geometry in the shipped
 // models. Reuse the morph buffer after checking every source attribute.
 const equal=(a,b)=>a.length===b.length&&a.every((value,index)=>value===b[index]);
 const same=(a,b)=>equal(a.index.array,b.index.array)&&Object.keys(a.attributes).length===Object.keys(b.attributes).length&&Object.keys(a.attributes).every(k=>b.attributes[k]&&a.attributes[k].itemSize===b.attributes[k].itemSize&&equal(a.attributes[k].array,b.attributes[k].array));
 const geometries=targets.map((o,index)=>{
  const earlier=targets.slice(0,index).find(other=>same(o.geometry,other.geometry));
  return geometryFor(earlier?.geometry||o.geometry,profile,THREE);
 });
 if(geometries.some(g=>!g))return null;
 targets.forEach((object,i)=>{object.geometry=geometries[i];object.updateMorphTargets()});
 const result={profile,meshes:targets};
 root.userData.vesti.face=result;
 return result;
}
