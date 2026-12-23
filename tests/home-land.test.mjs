import test from 'node:test';
import assert from 'node:assert/strict';
import {IDBFactory} from 'fake-indexeddb';
import {LAND_IDS,LAND_UPGRADES,normalizeLand,nextLandUpgrade,purchaseLandUpgrade,homeWalker,stepHomeWalker,canStandHome,pondSize,HOME_POND,GARAGE,FIELD_FENCES} from '../src/home-land.js';
import {normalizeWorld} from '../src/world-state.js';
import {loadAvatarWorkspace,serializeAvatarWorkspace} from '../src/avatar-account.js';
import {openVestiStore,withAvatarSettings} from '../src/storage.js';

test('new users have no pet; documented legacy pet is retained; zero survives normalization',()=>{
 assert.equal(normalizeWorld().land.pet,0);
 assert.equal(normalizeWorld({petName:'Zed',petCoat:'cream'}).land.pet,1);
 const novice=normalizeWorld();assert.equal(normalizeWorld(novice).land.pet,0);
 assert.equal(normalizeWorld({petName:'Zed',petCoat:'cream',land:{pet:0}}).land.pet,0);
 assert.deepEqual(normalizeLand({house:100,pond:-4,pet:'3',garage:2.5}),{house:3,tree:0,pond:0,field:0,garage:0,pet:0});
});
test('all stages use exact virtual coins, preserve progress and never allow negative balance or over-max purchases',()=>{
 let world=normalizeWorld({progress:{coins:100000,xp:200,owned:['crystalPlant'],equipped:['crystalPlant']}});
 let spent=0;
 for(const id of LAND_IDS)for(let i=1;i<LAND_UPGRADES[id].levels.length;i++){
  const next=nextLandUpgrade(world,id);assert.equal(next,LAND_UPGRADES[id].levels[i]);const copy=structuredClone(world);
  const result=purchaseLandUpgrade(world,id);assert(result.ok);assert.deepEqual(world,copy);spent+=next.price;world=result.world;
  assert.equal(world.land[id],i);assert.equal(world.progress.coins,100000-spent);assert.equal(world.progress.xp,200);assert.deepEqual(world.progress.equipped,['crystalPlant'])
 }
 for(const id of [...LAND_IDS,'__proto__','invalid']){assert.equal(nextLandUpgrade(world,id),null);assert.equal(purchaseLandUpgrade(world,id).ok,false)}
 const start=normalizeWorld({progress:{coins:159}});assert.equal(purchaseLandUpgrade(start,'pet').ok,false);assert.equal(start.progress.coins,159);
 const exact=purchaseLandUpgrade(normalizeWorld({progress:{coins:160}}),'pet');assert(exact.ok);assert.equal(exact.world.progress.coins,0);assert.equal(exact.world.land.pet,1)
});
test('private walking respects pond, actual rooms, fence and garage while allowing paths and open garage',()=>{
 const outside=normalizeWorld({land:{house:3,tree:3,pond:3,field:3,garage:2,pet:3}});
 assert(canStandHome(0,.75,outside));assert(!canStandHome(3.25,-3.65,outside));assert(!canStandHome(HOME_POND.x,HOME_POND.z,outside));assert(!canStandHome(-10.6,-6.5,outside));
 assert(!canStandHome(13,0,outside));assert(!canStandHome(FIELD_FENCES[0].x,FIELD_FENCES[0].z,outside));assert(canStandHome(GARAGE.x,GARAGE.z,outside));
 const inside=normalizeWorld({...outside,place:'indoor'});
 assert(canStandHome(0,1.35,inside));assert(!canStandHome(-1.5,-2.25,inside));assert(!canStandHome(4,0,inside));assert(!canStandHome(0,-3.2,inside));
 let walker=homeWalker('outdoor');for(let i=0;i<300;i++)walker=stepHomeWalker(walker,{x:Math.sin(i*.03),z:-.85},.05,outside);
 assert(canStandHome(walker.x,walker.z,outside));assert.notEqual(walker.z,.75);
 let room=homeWalker('indoor');for(let i=0;i<150;i++)room=stepHomeWalker(room,{x:1,z:-1},.05,inside);assert(canStandHome(room.x,room.z,inside));
});
test('money debit, adopt and upgrade persist together through the account document format',async()=>{
 const factory=new IDBFactory(),opts={indexedDB:factory,getLegacy:()=>({getItem:()=>null})};let store=await openVestiStore(opts);
 let ws=loadAvatarWorkspace(store.state);ws.world=normalizeWorld({...ws.world,progress:{coins:1000,xp:100}});
 ws.world=purchaseLandUpgrade(ws.world,'pet').world;ws.world=purchaseLandUpgrade(ws.world,'house').world;
 await store.save(withAvatarSettings(store.state,serializeAvatarWorkspace(store.state,ws)));store.close();
 store=await openVestiStore(opts);const loaded=loadAvatarWorkspace(store.state).world;
 assert.equal(loaded.land.pet,1);assert.equal(loaded.land.house,1);assert.equal(loaded.progress.coins,660);assert.equal(loaded.progress.xp,100);store.close()
});
let THREE;try{THREE=await import('three')}catch{}
test('real Three: construction switches meshes, expands pond, preserves cabin position and hides unadopted pet',{skip:!THREE},async()=>{
 const {createVestiWorld}=await import('../src/vesti-world.js');
 const scene=new THREE.Scene(),view=createVestiWorld(THREE,scene),o=view.objects,start=normalizeWorld();
 view.apply(start);assert(!o.pet.visible);assert(o.houseStages.every(g=>!g.visible));assert(o.garageStages.every(g=>!g.visible));assert(o.newTrees.every(g=>!g.visible));assert(!view.interact());
 const original=o.outdoor.position.clone(),before=o.pondWater.scale.x;
 const rich=normalizeWorld({land:{house:3,tree:3,pond:3,field:3,garage:2,pet:3}});
 view.apply(rich);assert(o.pet.visible&&o.petComfort.visible&&o.petLuxury.visible);assert(o.houseStages.every(g=>g.visible));assert(o.garageStages.every(g=>g.visible));assert(o.newTrees.every(g=>g.visible));assert(o.fenceStages[1].visible&&o.fenceStages[2].visible&&!o.fenceStages[0].visible);assert(o.pondWater.scale.x>before);assert.equal(o.pondWater.scale.x,pondSize(rich.land).rx);assert(o.outdoor.position.equals(original));
 view.apply({...rich,place:'indoor'});assert(!o.garden.visible&&!o.outdoor.visible&&o.indoor.visible&&o.pet.visible);assert(view.interact());
 view.apply(start);assert(o.pondWater.scale.x===before&&!o.pet.visible&&!o.garageStages[0].visible)
});
