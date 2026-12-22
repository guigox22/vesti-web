import test from 'node:test';
import assert from 'node:assert/strict';
import {createIdleMotion,idleAngles} from '../src/idle-motion.js';
// Minimal quaternion double models the methods used by Three.js. The actual
// GLB bone/rig names are checked by reading the models' JSON.
import fs from 'node:fs';
class Quaternion{
 constructor(x=0,y=0,z=0,w=1){this.set(x,y,z,w)}
 set(x,y,z,w){Object.assign(this,{x,y,z,w});return this}
 clone(){return new Quaternion(this.x,this.y,this.z,this.w)}
 copy(q){return this.set(q.x,q.y,q.z,q.w)}
 multiply(q){const {x,y,z,w}=this;return this.set(w*q.x+x*q.w+y*q.z-z*q.y,w*q.y-x*q.z+y*q.w+z*q.x,w*q.z+x*q.y-y*q.x+z*q.w,w*q.w-x*q.x-y*q.y-z*q.z)}
}
const rootFor=(names)=>({userData:{vesti:{bones:new Map(names.map(n=>[n,{bone:{quaternion:new Quaternion(.1,0,0,Math.sqrt(.99))},rest:new Quaternion(.1,0,0,Math.sqrt(.99))}]))}}});
test('idle movements are bounded, continuous, finite and vary over time',()=>{
 assert.notDeepEqual(idleAngles(5),idleAngles(17));
 for(let t=0;t<90;t+=.025){
  const a=idleAngles(t),b=idleAngles(t+.025);
  for(const k of Object.keys(a))for(let i=0;i<3;i++){
   assert.ok(Number.isFinite(a[k][i])&&Math.abs(a[k][i])<.3);
   assert.ok(Math.abs(a[k][i]-b[k][i])<.025);
  }
 }
});
test('both actual rigs contain all animated bones including sanitized names',()=>{
 for(const file of ['vesti_avatar_01.glb','vesti_avatar_01_feminino.glb']){
  const data=fs.readFileSync(new URL('../src/assets/'+file,import.meta.url)),json=JSON.parse(data.subarray(20,20+data.readUInt32LE(12)));
  const names=json.skins[0].joints.map(i=>json.nodes[i].name);
  for(const name of Object.keys(idleAngles(0)))assert.ok(names.some(n=>n.replace(/[^a-z0-9]/gi,'').toLowerCase()===name),name);
  const root=rootFor(names),motion=createIdleMotion(root);motion.update(.05);
  assert.notDeepEqual(root.userData.vesti.bones.get('chest').bone.quaternion,root.userData.vesti.bones.get('chest').rest);
  for(let i=0;i<2400;i++)motion.update(.05);
  for(const {bone} of root.userData.vesti.bones.values())assert.ok(Math.abs(Math.hypot(...Object.values(bone.quaternion))-1)<1e-9);
  motion.reset();for(const {bone,rest} of root.userData.vesti.bones.values())assert.deepEqual(bone.quaternion,rest);
 }
});
test('does not touch unsupported imported models or lower body bones',()=>{
 assert.equal(createIdleMotion({userData:{vesti:{bones:'bad'}}}),null);
 assert.equal(createIdleMotion({}),null);
 const root=rootFor(['head','footL','hips']),motion=createIdleMotion(root);motion.update(.1);
 for(const k of ['footL','hips'])assert.deepEqual(root.userData.vesti.bones.get(k).bone.quaternion,root.userData.vesti.bones.get(k).rest);
 const head=root.userData.vesti.bones.get('head').bone.quaternion.clone();motion.update(NaN);motion.update(-1);
 assert.deepEqual(root.userData.vesti.bones.get('head').bone.quaternion,head);
});
