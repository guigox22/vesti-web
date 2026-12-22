import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {faceChannels,faceProfiles,faceDelta,facialWeights,createFacialMotion} from '../src/facial-motion.js';
import {subdivideFaceData} from '../src/face-geometry.js';

test('idle and close-up express all facial channels continuously with nonuniform blinks',()=>{
 for(const demo of [false,true]){
  const max=Object.fromEntries(faceChannels.map(k=>[k,0]));
  let first=facialWeights(0,demo);
  for(let t=.01;t<95;t+=.01){
   const w=facialWeights(t,demo);
   for(const k of faceChannels){
    assert.ok(Number.isFinite(w[k])&&w[k]>=0&&w[k]<=1);
    assert.ok(Math.abs(w[k]-first[k])<.23);
    max[k]=Math.max(max[k],w[k]);
   }
   first=w;
  }
  assert.ok(max.blink>.95&&max.smile>.5&&max.brow>.4&&max.attention>.4);
 }
 assert.deepEqual(facialWeights(NaN),facialWeights(0));
 assert.ok(facialWeights(.73,true).blink>.95);
});
test('face deformation affects the expected regions, not the scalp, ears or back',()=>{
 for(const p of Object.values(faceProfiles)){
  for(const k of faceChannels){
   for(const point of [[0,p.eyeY,-.1],[.095,p.eyeY,.05],[0,p.centerY+.12,.09],[0,p.centerY-.22,.1]])assert.ok(faceDelta(p,k,...point).every(v=>v===0));
  }
  assert.ok(faceDelta(p,'blink',p.eyeX,p.eyeY+.003,p.front+.04)[1]<-.002);
  assert.ok(faceDelta(p,'blink',p.eyeX,p.eyeY-.003,p.front+.04)[1]>0);
  assert.ok(faceDelta(p,'smile',p.mouthX,p.mouthY,p.front+.04)[1]>.004);
  assert.ok(faceDelta(p,'brow',p.browX,p.browY,p.front+.04)[1]>.003);
 }
});
const mesh=()=>({morphTargetDictionary:Object.fromEntries(faceChannels.map((k,i)=>[k,i])),morphTargetInfluences:[0,0,0,0]});
test('face state is synchronized across head alternatives and neck, independent between viewers and resets',()=>{
 const meshes=[mesh(),mesh(),mesh()],other=[mesh(),mesh(),mesh()];
 const root=meshes=>({userData:{vesti:{face:{meshes}}}});
 const controller=createFacialMotion(root(meshes)),secondary=createFacialMotion(root(other));
 controller.setDemo(true);for(let i=0;i<15;i++)controller.update(.05);
 assert.ok(meshes[0].morphTargetInfluences[0]>.8);
 for(const m of meshes)assert.deepEqual(m.morphTargetInfluences,meshes[0].morphTargetInfluences);
 assert.deepEqual(other[0].morphTargetInfluences,[0,0,0,0]);
 const before=[...meshes[0].morphTargetInfluences];controller.update(-1);controller.update(NaN);
 assert.deepEqual(meshes[0].morphTargetInfluences,before);
 controller.setDemo(false);secondary.reset();
 for(const m of [...meshes,...other])assert.deepEqual(m.morphTargetInfluences,[0,0,0,0]);
 assert.equal(createFacialMotion({}),null);
});
const types={5126:Float32Array,5121:Uint8Array,5123:Uint16Array,5125:Uint32Array};
const sizes={VEC2:2,VEC3:3,VEC4:4,SCALAR:1};
const map={POSITION:'position',NORMAL:'normal',TEXCOORD_0:'uv',JOINTS_0:'skinIndex',WEIGHTS_0:'skinWeight'};
function readGLB(file){
 const data=fs.readFileSync(new URL('../src/assets/'+file,import.meta.url)),len=data.readUInt32LE(12);
 const d=JSON.parse(data.subarray(20,20+len)),bin=20+len+8;
 const attr=i=>{
  const a=d.accessors[i],v=d.bufferViews[a.bufferView],Type=types[a.componentType],itemSize=sizes[a.type],start=bin+(v.byteOffset||0)+(a.byteOffset||0);
  const bytes=data.subarray(start,start+a.count*itemSize*Type.BYTES_PER_ELEMENT);
  return {array:new Type(Uint8Array.from(bytes).buffer),itemSize,count:a.count};
 };
 return name=>{
  const n=d.nodes.find(n=>n.name===name),p=d.meshes[n.mesh].primitives[0];
  return {attributes:Object.fromEntries(Object.entries(map).map(([k,v])=>[v,attr(p.attributes[k])])),index:attr(p.indices)};
 };
}
for(const [preset,file] of [['vesti','vesti_avatar_01.glb'],['vesti_female','vesti_avatar_01_feminino.glb']]){
 test(preset+' real head and neck meshes retain UVs, skin weights and original vertices',()=>{
  const get=readGLB(file),profile=faceProfiles[preset];
  const source=get('Body_Head'),scalp=get('Body_Head_Scalp'),neck=get('Body_Neck');
  // Both hair alternatives must have exactly matching geometry.
  for(const key of Object.keys(source.attributes))assert.deepEqual(source.attributes[key].array,scalp.attributes[key].array);
  const results=[source,neck].map(o=>{
   const mesh=subdivideFaceData(o),a=mesh.attributes,p=a.position.array;
   assert.equal(mesh.indices.length,o.index.array.length*16);
   assert.ok(p.length<60000);
   for(const key of Object.keys(o.attributes))assert.deepEqual(a[key].array.subarray(0,o.attributes[key].array.length),key==='skinIndex'?Uint16Array.from(o.attributes[key].array):o.attributes[key].array);
   for(let i=0;i<p.length/3;i++){
    const w=a.skinWeight.array.slice(i*4,i*4+4);
    assert.ok(Math.abs(w.reduce((x,y)=>x+y,0)-1)<1e-6);
    for(const name of faceChannels){
     const v=faceDelta(profile,name,...p.subarray(i*3,i*3+3));
     assert.ok(v.every(x=>Number.isFinite(x)&&Math.abs(x)<.012));
    }
   }
   assert.ok(mesh.indices.every(i=>i<p.length/3));
   return mesh;
  });
  // The original head and neck meet at a shared boundary. Its deformation
  // must match on both meshes at the same spatial coordinate.
  const pointKey=(p,i)=>Array.from(p.subarray(i,i+3),v=>Math.round(v*1e6)).join(',');
  const head=results[0].attributes.position.array,np=results[1].attributes.position.array;
  const shared=new Map();for(let i=0;i<head.length;i+=3)shared.set(pointKey(head,i),i);
  let matches=0;
  for(let i=0;i<np.length;i+=3){
   const j=shared.get(pointKey(np,i));if(j===undefined)continue;
   matches++;
   for(const k of faceChannels){
    const a=faceDelta(profile,k,...head.subarray(j,j+3)),b=faceDelta(profile,k,...np.subarray(i,i+3));
    assert.ok(a.every((v,k)=>Math.abs(v-b[k])<2e-6));
   }
  }
  assert.ok(matches>20);
 });
}
