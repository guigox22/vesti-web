import test from 'node:test';
import assert from 'node:assert/strict';
import {IDBFactory} from 'fake-indexeddb';
import {LAND_IDS,LAND_UPGRADES,landLevel,landPreviewWorld,LAND_MAX_LEVEL,houseSize,garageSize,garageStage,greenPlot,fieldPlot,jetSkiPosition,estateRoofHeight,normalizeLand,nextLandUpgrade,purchaseLandUpgrade,homeWalker,stepHomeWalker,canStandHome,pondSize,HOME_POND,GARAGE,FIELD_FENCES} from '../src/home-land.js';
import {normalizeWorld,hasDog,availableBreeds,selectPetBreed,PET_BREEDS} from '../src/world-state.js';
import {loadAvatarWorkspace,serializeAvatarWorkspace} from '../src/avatar-account.js';
import {openVestiStore,withAvatarSettings} from '../src/storage.js';

test('new users have no pet; documented legacy pet is retained; zero survives normalization',()=>{
 assert.equal(normalizeWorld().land.pet,0);
 assert.equal(normalizeWorld({petName:'Zed',petCoat:'cream'}).land.pet,1);
 const novice=normalizeWorld();assert.equal(normalizeWorld(novice).land.pet,0);
 assert.equal(normalizeWorld({petName:'Zed',petCoat:'cream',land:{pet:0}}).land.pet,0);
 assert.deepEqual(normalizeLand({house:100,pond:-4,pet:'3',garage:2.5}),{house:10,tree:0,pond:0,field:0,garage:0,pet:0});
});
test('all stages use exact virtual coins, preserve progress and never allow negative balance or over-max purchases',()=>{
 let world=normalizeWorld({progress:{coins:1000000,xp:200,owned:['crystalPlant'],equipped:['crystalPlant']}});
 let spent=0;
 for(const id of LAND_IDS)for(let i=1;i<LAND_UPGRADES[id].levels.length;i++){
  const next=nextLandUpgrade(world,id);assert.equal(next,LAND_UPGRADES[id].levels[i]);const copy=structuredClone(world);
  const result=purchaseLandUpgrade(world,id);assert(result.ok);assert.deepEqual(world,copy);spent+=next.price;world=result.world;
  assert.equal(world.land[id],i);assert.equal(world.progress.coins,1000000-spent);assert.equal(world.progress.xp,200);assert.deepEqual(world.progress.equipped,['crystalPlant'])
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
 view.apply(rich);assert(o.pet.visible&&o.petComfort.visible&&o.petLuxury.visible);assert(o.houseStages.every(g=>g.visible));assert(o.garageStages.every(g=>g.visible));assert(o.newTrees.every(g=>!g.visible));assert(o.fenceStages[1].visible&&o.fenceStages[2].visible&&!o.fenceStages[0].visible);assert(o.pondWater.scale.x>before);assert.equal(o.pondWater.scale.x,pondSize(rich.land).rx);assert(o.outdoor.position.equals(original));
 view.apply({...rich,place:'indoor'});assert(!o.garden.visible&&!o.outdoor.visible&&o.indoor.visible&&o.pet.visible);assert(view.interact());
 view.apply(start);assert(o.pondWater.scale.x===before&&!o.pet.visible&&!o.garageStages[0].visible)
});

test('five upgrade regions have ten milestones, increasing game coin costs, and a non-mutating preview',()=>{
 const existing=normalizeWorld({land:{house:3,tree:2,pond:1,field:3,garage:2,pet:1},progress:{coins:1234,xp:300}});
 const original=structuredClone(existing);
 for(const id of LAND_IDS){
  const levels=LAND_UPGRADES[id].levels;
  assert.equal(levels.length,11);assert.equal(levels.at(-1).level,LAND_MAX_LEVEL);
  levels.forEach((info,i)=>{assert.equal(info.level,landLevel(i));if(i>0)assert(info.price>levels[i-1].price)});
  const preview=landPreviewWorld(existing,id,10);assert.equal(preview.land[id],10);assert.equal(preview.progress.coins,1234);assert.deepEqual(existing,original);
  assert.equal(nextLandUpgrade(existing,id).level,landLevel(existing.land[id]+1));
 }
 assert.deepEqual(normalizeWorld(existing),existing);
 assert.equal(landPreviewWorld(existing,'invalid',10),existing);
 assert.equal(landPreviewWorld(existing,'house',11),existing);
});
test('high tier home keeps clear spawn, respects expanded footprints, garage and field features',()=>{
 const world=normalizeWorld({land:Object.fromEntries(LAND_IDS.map(id=>[id,10]))});
 assert(canStandHome(0,.75,world));assert(!canStandHome(5.5,-3.65,world));assert(!canStandHome(-10.7,-6.5,world));
 assert(!canStandHome(9.8,7.2,world));assert(!canStandHome(-1.5,1.5,world));
 const g=garageSize(10);assert(canStandHome(g.x,g.z,world));assert(!canStandHome(g.x+g.w/2-.13,g.z,world));
 assert(estateRoofHeight(3.25,-3.65,world.land)>estateRoofHeight(3.25,-3.65,{house:0,garage:0}));
 assert(estateRoofHeight(g.x,g.z,world.land)>2);
 let state=homeWalker('outdoor');for(let i=0;i<480;i++)state=stepHomeWalker(state,{x:Math.sin(i*.03),z:Math.cos(i*.02)},.04,world);assert(canStandHome(state.x,state.z,world));
});
test('real Three: every advanced milestone creates distinct visible geometry, coexists and previews can be restored',{skip:!THREE},async()=>{
 const {createVestiWorld}=await import('../src/vesti-world.js');
 const scene=new THREE.Scene(),view=createVestiWorld(THREE,scene),o=view.objects,start=normalizeWorld();
 const rootsByStage={};let oldHouseRoot;
 for(let i=0;i<=10;i++){
  const w=normalizeWorld({land:Object.fromEntries(LAND_IDS.map(id=>[id,i]))});
  view.apply(w);view.update(.025);scene.updateMatrixWorld(true);
  assert.equal(o.pet.visible,i>0);assert.equal(o.outdoor.visible,i<4);
  if(i>=4){
   for(const k of ['house','greenPlot','fieldPlot','pond','field','petHome',...(i>=6?['garage']:[])]){
    const m=o.estate[k];assert.equal(m.stage,k==='greenPlot'||k==='fieldPlot'?i+1:k==='garage'?garageStage(w.land):i);assert(m.root.visible);assert(m.root.children.length);
    const b=new THREE.Box3().setFromObject(m.root);assert(!b.isEmpty());assert([b.min.x,b.min.y,b.min.z,b.max.x,b.max.y,b.max.z].every(Number.isFinite));
    let meshCount=0,triangles=0;m.root.traverse(obj=>{if(obj.isMesh){meshCount++;triangles+=(obj.geometry.index?.count||obj.geometry.attributes.position.count)*(obj.count||1)}});assert(meshCount>0);assert(triangles>0);
    rootsByStage[k]??=[];assert(!rootsByStage[k].includes(m.root));rootsByStage[k].push(m.root);
   }
   if(oldHouseRoot)assert.equal(oldHouseRoot.parent,null);oldHouseRoot=o.estate.house.root;
   const h=new THREE.Box3().setFromObject(o.estate.house.root);assert(h.max.y>3.3);assert(h.min.x>0&&h.max.x<6.7);
   const before=o.estate.house.root;view.apply(w);assert.equal(o.estate.house.root,before);
   assert.equal(o.estate.interior.root.visible,false);
   view.apply({...w,place:'indoor'});assert(o.indoor.visible&&!o.garden.visible);assert(o.estate.interior.root.visible);assert(!o.estate.petWear);assert(!o.estate.house.root.visible);
   view.apply(w);
  }
 }
 view.apply(start);assert.deepEqual(Object.keys(o.estate).sort(),['fieldPlot','greenPlot']);assert(!o.pet.visible);assert(o.outdoor.visible);
});

test('garage is integrated at house 50, old purchases remain, no separate purchase',()=>{
 let w=normalizeWorld({estateVersion:2,land:{house:4},progress:{coins:100000}});assert.equal(garageStage(w.land),0);
 const r=purchaseLandUpgrade(w,'house');assert(r.ok);assert.equal(r.world.land.house,5);assert.equal(garageStage(r.world.land),2);assert.equal(r.world.land.garage,0);assert.equal(r.world.progress.coins,100000-r.upgrade.price);assert.equal(purchaseLandUpgrade(r.world,'garage').ok,false);
 assert.equal(garageStage(normalizeWorld({land:{house:2,garage:7}}).land),7);
 assert.equal(garageStage(landPreviewWorld(w,'house',10).land),10);assert.equal(garageStage(w.land),0);
});
test('pet habitat first, player level 5, progressive selectable breeds, legacy pets preserved',()=>{
 let w=normalizeWorld({progress:{coins:1000,xp:399}});assert(!hasDog(w));assert.deepEqual(availableBreeds(w),[]);
 w=normalizeWorld(purchaseLandUpgrade(w,'pet').world);assert.equal(w.land.pet,1);assert(!hasDog(w));assert.equal(w.legacyPetAccess,false);
 w=normalizeWorld({...w,progress:{coins:840,xp:400}});assert(hasDog(w));assert.deepEqual(availableBreeds(w),['mixed']);
 assert.equal(selectPetBreed(w,'shihTzu'),w);assert(!hasDog(normalizeWorld({estateVersion:2,progress:{xp:9999}})));
 w=normalizeWorld({...w,progress:{xp:9900}});assert.equal(availableBreeds(w).length,11);for(const id of Object.keys(PET_BREEDS)){const next=normalizeWorld(selectPetBreed(w,id));assert.equal(next.petBreed,id);assert.equal(next.progress.xp,w.progress.xp)}
 assert(hasDog(normalizeWorld({land:{pet:1}})));assert.equal(normalizeWorld({land:{pet:1}}).legacyPetAccess,true);
});
test('plot areas expand and jet ski position remains inside every eligible pond',()=>{
 for(let n=1;n<=10;n++){for(const plot of [greenPlot,fieldPlot]){assert(plot(n).rx>plot(n-1).rx);assert(plot(n).rz>plot(n-1).rz)}
  if(n>=4){const j=jetSkiPosition({pond:n}),s=pondSize({pond:n});assert(((j.x-HOME_POND.x)/s.rx)**2+((j.z-HOME_POND.z)/s.rz)**2<.8)}
 }
});
test('real Three: pet prerequisites, breed shapes, lake jet ski and garage milestone',{skip:!THREE},async()=>{
 const {createVestiWorld}=await import('../src/vesti-world.js');const v=createVestiWorld(THREE,new THREE.Scene()),o=v.objects;
 let w=normalizeWorld({estateVersion:2,land:{pet:1,house:4,pond:3},progress:{xp:399}});v.apply(w);assert(!o.pet.visible);assert(o.estate.petHome.root.visible);assert(!o.garageStages.some(g=>g.visible));assert(!o.estate.pond);
 w=normalizeWorld({...w,land:{...w.land,house:5,pond:4},progress:{xp:9900}});v.apply(w);assert(o.pet.visible);assert(o.garageStages.every(g=>g.visible));assert(o.estate.pond.root.getObjectByName('Jet ski decorativo'));
 v.apply(selectPetBreed(w,'husky'));assert(o.points.every(g=>g.visible));assert(o.flops.every(g=>!g.visible));v.apply(selectPetBreed(w,'shihTzu'));assert(o.flops.every(g=>g.visible));assert(o.fluff.some(g=>g.visible));v.apply(selectPetBreed(w,'dalmatian'));assert(o.spots.every(g=>g.visible));v.apply(selectPetBreed(w,'mixed'));assert(o.spots.every(g=>!g.visible));
});
