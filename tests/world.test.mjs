import test from 'node:test';
import assert from 'node:assert/strict';
import {IDBFactory} from 'fake-indexeddb';
import {normalizeWorld} from '../src/world-state.js';
import {emptyState,withAvatarSettings,openVestiStore} from '../src/storage.js';
import {loadAvatarWorkspace,serializeAvatarWorkspace,importLocalStudio} from '../src/avatar-account.js';
import {createIdleMotion,greetingAngles,GREETING_DURATION} from '../src/idle-motion.js';
import {createVestiWorld} from '../src/vesti-world.js';

test('previous accounts get a safe default world; invalid inputs are bounded',()=>{
 assert.deepEqual(loadAvatarWorkspace(emptyState()).world,normalizeWorld());
 assert.deepEqual(normalizeWorld({place:'bad',petName:' \u0000 ',petCoat:'__proto__'}),normalizeWorld());
 assert.equal(normalizeWorld({petName:'x'.repeat(50)}).petName.length,24);
});
test('pet and home are preserved together with both characters in persistence and account import',async()=>{
 const opts={indexedDB:new IDBFactory(),getLegacy:()=>({getItem:()=>null})};
 let store=await openVestiStore(opts);const w=loadAvatarWorkspace(store.state);
 w.world=normalizeWorld({place:'indoor',petName:'Nino',petCoat:'cream',progress:{coins:90,xp:70,owned:['crystalPlant'],equipped:['crystalPlant']}});w.customizations.vesti_studio.top='puffer';
 await store.save(withAvatarSettings(store.state,serializeAvatarWorkspace(store.state,w)));
 store.close();store=await openVestiStore(opts);
 assert.deepEqual(loadAvatarWorkspace(store.state).world,w.world);
 assert.equal(loadAvatarWorkspace(store.state).customizations.vesti_studio.top,'puffer');
 const account=importLocalStudio(emptyState(),store.state);assert.deepEqual(loadAvatarWorkspace(account).world,w.world);
 assert.deepEqual(loadAvatarWorkspace(emptyState()).world,normalizeWorld());store.close();
});
test('greeting lifts and bends arm; smooth onset/return, bounded finite angles',()=>{
 assert.ok(greetingAngles(1.5).upperarmr[2]>1.4);
 assert.ok(greetingAngles(1.5).forearmr[2]>1.1);
 for(const t of [0,GREETING_DURATION])for(const v of Object.values(greetingAngles(t)))for(const a of v)assert.equal(Math.abs(a),0);
 for(let t=0;t<GREETING_DURATION-.01;t+=.01){const a=greetingAngles(t),b=greetingAngles(t+.01);for(const k in a)for(let i=0;i<3;i++)assert.ok(Number.isFinite(a[k][i])&&Math.abs(a[k][i]-b[k][i])<.08)}
});
class Q{
 constructor(){this.set(0,0,0,1)}set(x,y,z,w){Object.assign(this,{x,y,z,w});return this}clone(){return new Q().copy(this)}copy(q){return this.set(q.x,q.y,q.z,q.w)}multiply(q){const {x,y,z,w}=this;return this.set(w*q.x+x*q.w+y*q.z-z*q.y,w*q.y-x*q.z+y*q.w+z*q.x,w*q.z+x*q.y-y*q.x+z*q.w,w*q.w-x*q.x-y*q.y-z*q.z)}
}
test('Studio greeting runs automatically, manually, and returns without quaternion drift',()=>{
 const entries=['head','chest','spine','upper_armR','forearmR','handR','upper_armL','forearmL'].map(name=>[name,{rest:new Q(),bone:{quaternion:new Q()}}]);
 const root={userData:{vesti:{bones:new Map(entries)}}},motion=createIdleMotion(root,{greetings:true});
 for(let i=0;i<65;i++)motion.update(.05);assert.equal(motion.greeting,true);
 for(let i=0;i<80;i++)motion.update(.05);assert.equal(motion.greeting,false);
 assert.equal(motion.greet(),true);assert.equal(motion.greet(),false);
 for(let i=0;i<80;i++)motion.update(.05,{automatic:false});assert.equal(motion.greeting,false);
 motion.reset();for(const [,v] of entries)assert.deepEqual(v.bone.quaternion,v.rest);
});
// Minimal scene-graph adapter to validate world topology/animation without WebGL.
class Vec{constructor(){this.set(0,0,0)}set(x,y,z){Object.assign(this,{x,y,z});return this}setScalar(v){return this.set(v,v,v)}}
class Obj{constructor(){this.children=[];this.position=new Vec();this.rotation=new Vec();this.scale=new Vec().setScalar(1);this.visible=true}add(...objects){this.children.push(...objects)}}
class Mesh extends Obj{constructor(geometry,material){super();this.geometry=geometry;this.material=material}}
class Material{constructor(opts){this.color={value:opts.color,set(v){this.value=v}}}}
class Geo{};class Shape{moveTo(){}lineTo(){}closePath(){}}
const THREE={Group:Obj,Mesh,MeshStandardMaterial:Material,MeshBasicMaterial:Material,BoxGeometry:Geo,SphereGeometry:Geo,CylinderGeometry:Geo,CircleGeometry:Geo,ExtrudeGeometry:Geo,OctahedronGeometry:Geo,Shape};
test('world builds both locations, fixed companion and happy reaction',()=>{
 const scene=new Obj(),world=createVestiWorld(THREE,scene),[room,cabin,pet]=scene.children;
 world.apply(normalizeWorld());assert.equal(room.visible,false);assert.equal(cabin.visible,true);assert.equal(pet.visible,false);
 world.apply(normalizeWorld({place:'indoor',petName:'Nino',petCoat:'cream'}));assert.equal(room.visible,true);assert.equal(cabin.visible,false);
 assert.equal(world.setCamera,undefined);assert.equal(world.setFocused,undefined);
 const petX=pet.position.x,cabinX=cabin.position.x;assert.equal(pet.visible,true);
 const dog=pet.children[1];assert.equal(dog.position.y,0);world.interact();world.update(.05);for(let i=0;i<20;i++)world.update(.05);assert.ok(dog.position.y>0);for(let i=0;i<60;i++)world.update(.05);assert.equal(dog.position.y,0);assert.equal(pet.position.x,petX);assert.equal(cabin.position.x,cabinX);
});
