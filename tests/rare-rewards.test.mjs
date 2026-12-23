import test from 'node:test';
import assert from 'node:assert/strict';
import {MISSIONS,createMission,stepMission,availableTargets,missionReward,fishingTiming,FISH_WINDOW} from '../src/minigames.js';
import {SHOP,normalizeProgress,awardMission,buyItem,canBuyItem,itemRequirements,toggleItem,equippedEffect} from '../src/progression.js';
import {canStand,SPAWN,stepWalker,newWalker} from '../src/explore-motion.js';
import {createExplorePark} from '../src/explore-park.js';
import {createAvatarRewards,EFFECTS,createCarryProp,createFishingProp} from '../src/avatar-rewards.js';
import {createVestiWorld} from '../src/vesti-world.js';
import {createStylizedAvatar,releaseStylizedAvatar} from '../src/stylized-avatar.js';
import {openVestiStore,withAvatarSettings} from '../src/storage.js';
import {loadAvatarWorkspace,serializeAvatarWorkspace} from '../src/avatar-account.js';
import {IDBFactory} from 'fake-indexeddb';
let THREE=null;try{THREE=await import('three')}catch{}

const tick=(r,p,seconds)=>{while(seconds>1e-8){const dt=Math.min(seconds,.25);r=stepMission(r,p,dt);seconds-=dt}return r};
test('fishing must cast, wait inside the skill window and reel at the spot; early/late and leaving cancel',()=>{
 let r=createMission('fishing','fish');const p=r.targets[0];
 assert.equal(stepMission(r,{x:0,z:0},0,{interact:true}),r);
 r=stepMission(r,p,0,{interact:true});assert.ok(fishingTiming(r));assert.equal(r.count,0);
 r=tick(r,p,.4);r=stepMission(r,p,0,{interact:true});assert.equal(r.castAt,null);assert.equal(r.misses,1);assert.equal(r.count,0);
 r=stepMission(r,p,0,{interact:true});r=tick(r,p,FISH_WINDOW.limit+.1);assert.equal(r.castAt,null);assert.equal(r.misses,2);
 r=stepMission(r,p,0,{interact:true});r=tick(r,{x:0,z:0},.1);assert.equal(r.castAt,null);
 for(const target of r.targets){r=stepMission(r,target,0,{interact:true});r=tick(r,target,1.7);assert.equal(fishingTiming(r).ready,true);r=stepMission(r,target,0,{interact:true})}
 assert.equal(r.count,4);assert.equal(r.success,true);assert.deepEqual(missionReward(r),{coins:100,xp:135});
 let pstate=awardMission({},r);assert.equal(pstate.missions.fishing.wins,1);assert.deepEqual(awardMission(pstate,r),pstate);
});
test('delivery alternates pickup and destination, rejects wrong locations and never earns twice',()=>{
 let r=createMission('delivery','delivery');
 for(const p of r.targets){
  assert.ok(canStand(p.x,p.z)&&canStand(p.dropX,p.dropZ));
  const before=r.count;assert.equal(stepMission(r,p,0),r);
  r=stepMission(r,p,0,{interact:true});assert.equal(r.carrying,true);assert.equal(r.count,before);
  assert.equal(availableTargets(r)[0].x,p.dropX);assert.equal(availableTargets(r)[0].z,p.dropZ);
  assert.equal(stepMission(r,p,0,{interact:true}),r);
  r=stepMission(r,{x:p.dropX,z:p.dropZ},.05,{interact:true});assert.equal(r.carrying,false);assert.equal(r.count,before+1);
 }
 assert.equal(r.finished,true);assert.deepEqual(missionReward(r),{coins:110,xp:145});
 let expired=stepMission({...createMission('delivery','expired'),elapsed:94.9},{x:0,z:0},.2);
 assert.equal(expired.finished,true);assert.equal(missionReward(expired).coins,0);
});
// A collision-aware grid route checks that the top record is physically
// achievable with the same movement and mission rules used by the player.
function route(start,target){
 const quant=v=>Math.round(v*4),sx=quant(start.x),sz=quant(start.z),key=(x,z)=>x+','+z;
 const dist=new Map([[key(sx,sz),0]]),parents=new Map(),todo=[{x:sx,z:sz,d:0,f:0}];
 while(todo.length){
  todo.sort((a,b)=>b.f-a.f);const n=todo.pop(),k=key(n.x,n.z);if(n.d!==dist.get(k))continue;
  if(Math.hypot(n.x/4-target.x,n.z/4-target.z)<=.98){
   const result=[];let a=k;while(a!==key(sx,sz)){const [x,z]=a.split(',').map(Number);result.push({x:x/4,z:z/4});a=parents.get(a)}return result.reverse()
  }
  for(let dx=-1;dx<=1;dx++)for(let dz=-1;dz<=1;dz++){
   if(!dx&&!dz)continue;const x=n.x+dx,z=n.z+dz;if(!canStand(x/4,z/4)||!canStand(x/4,n.z/4)||!canStand(n.x/4,z/4))continue;
   const k2=key(x,z),d=n.d+Math.hypot(dx,dz)/4;
   if(d<(dist.get(k2)??Infinity)){dist.set(k2,d);parents.set(k2,k);todo.push({x,z,d,f:d+Math.max(0,Math.hypot(x/4-target.x,z/4-target.z)-.98)})}
  }
 }
 throw Error('Portal inacessível');
}
test('expert Aurora is order-sensitive and even the mythic time gate is physically achievable',()=>{
 let r=createMission('aurora','race');let w=newWalker();assert.equal(stepMission(r,r.targets[8],0),r);
 for(const p of r.targets){
  const points=route(w,p);
  for(const point of points){
   while(Math.hypot(point.x-w.x,point.z-w.z)>1e-5){
    const dx=point.x-w.x,dz=point.z-w.z,d=Math.hypot(dx,dz),dt=Math.min(.05,d/MISSIONS.aurora.speed);
    const next=stepWalker(w,{x:dx/d,z:dz/d},dt,{speed:MISSIONS.aurora.speed});
    assert.ok(Math.hypot(next.x-w.x,next.z-w.z)>1e-7,'collision must not strand route');
    w=next;r=stepMission(r,w,dt);
   }
  }
 }
 assert.equal(r.count,10);assert.equal(r.success,true);assert.ok(r.elapsed<=34.5,'route time '+r.elapsed);assert.ok(r.elapsed>25);
 assert.ok(missionReward(r).coins<=150);assert.ok(missionReward(r).coins>=120);
});
test('rarities require level, victories, best time and coins; no bypass by cheap purchases or preview',()=>{
 const empty=normalizeProgress({coins:1000000,xp:90000});assert.equal(canBuyItem(empty,'cosmicWings'),false);
 assert.equal(buyItem(empty,'solarCrown').ok,false);
 const m={aurora:{plays:40,wins:40,best:10,bestTime:34501},fishing:{plays:25,wins:25,best:4,bestTime:10000},delivery:{plays:25,wins:25,best:5,bestTime:10000}};
 let s=normalizeProgress({coins:20000,xp:6400,missions:m});
 assert.equal(canBuyItem(s,'cosmicWings'),false);assert.equal(itemRequirements(s,'cosmicWings').filter(r=>!r.done).length,1);
 s=normalizeProgress({...s,missions:{...s.missions,aurora:{...m.aurora,bestTime:34500}}});
 assert.equal(canBuyItem({...s,coins:8999},'cosmicWings'),false);
 assert.equal(canBuyItem({...s,xp:6399},'cosmicWings'),false);
 assert.equal(canBuyItem(s,'cosmicWings'),true);
 const aura=buyItem(s,'auroraAura');assert.equal(aura.ok,true);assert.equal(equippedEffect(aura.state),'auroraAura');
 const mythic=buyItem(aura.state,'cosmicWings');assert.equal(mythic.ok,true);assert.equal(mythic.state.coins,20000-2200-9000);assert.equal(equippedEffect(mythic.state),'cosmicWings');
 assert.ok(mythic.state.owned.includes('auroraAura'));assert.ok(!mythic.state.equipped.includes('auroraAura'));
 assert.equal(buyItem(mythic.state,'cosmicWings').ok,false);
 const toggled=toggleItem(mythic.state,'auroraAura');assert.equal(equippedEffect(toggled),'auroraAura');assert.ok(toggled.owned.includes('cosmicWings'));
 assert.deepEqual(toggleItem(empty,'cosmicWings'),empty);
 assert.equal(Object.keys(SHOP).length,12);
});
test('new coins, elite progress, owned effects, pet and outfit round-trip through the account workspace',async()=>{
 const opts={indexedDB:new IDBFactory(),getLegacy:()=>({getItem:()=>null})};
 let s=await openVestiStore(opts),w=loadAvatarWorkspace(s.state);w.world={...w.world,petName:'Zed',progress:normalizeProgress({coins:512,xp:6000,owned:['auroraAura','moonLamp'],equipped:['auroraAura','moonLamp'],missions:{aurora:{wins:20,plays:30,best:10,bestTime:35123}}})};
 w.customizations.vesti_studio.top='puffer';await s.save(withAvatarSettings(s.state,serializeAvatarWorkspace(s.state,w)));s.close();s=await openVestiStore(opts);
 const got=loadAvatarWorkspace(s.state);assert.deepEqual(got.world.progress,w.world.progress);assert.equal(got.world.petName,'Zed');assert.equal(got.customizations.vesti_studio.top,'puffer');s.close();
});
test('real Three: all effects attach to both existing avatars, animate and dispose without modifying clothes',{skip:!THREE},()=>{
 for(const preset of ['vesti_studio','vesti_studio_female']){
  const avatar=createStylizedAvatar(preset),before=avatar.children.slice(),fx=createAvatarRewards(THREE,avatar);
  for(const id of Object.keys(EFFECTS)){
   fx.set(id);assert.equal(fx.current,id);assert.equal(fx.anchor.children.length,1);
   const layer=fx.anchor.children[0],pos=layer.children[0].position.clone();fx.update(.05);assert.ok(!pos.equals(layer.children[0].position));
   let meshes=0,sprites=0;layer.traverse(o=>{if(o.isMesh)meshes++;if(o.isSprite)sprites++});
   assert.ok(meshes>=EFFECTS[id].particles&&meshes<65);assert.ok(sprites>=EFFECTS[id].particles&&sprites<60);
   const bounds=new THREE.Box3().setFromObject(layer);assert.ok(Number.isFinite(bounds.max.y)&&bounds.max.y<3.3);assert.ok(bounds.max.x-bounds.min.x<3.3);
  }
  fx.set(null);assert.equal(fx.anchor.children.length,0);
  const parcel=createCarryProp(THREE,avatar),rod=createFishingProp(THREE,avatar);parcel.set(true);rod.set(true);
  assert.equal(avatar.getObjectByName('vesti-delivery-parcel').visible,true);
  assert.equal(avatar.getObjectByName('vesti-fishing-tackle').visible,true);
  parcel.dispose();rod.dispose();fx.dispose();assert.deepEqual(avatar.children,before);releaseStylizedAvatar(avatar);
 }
});
test('real Three: new scenery reflects game state and decor is only shown when equipped',{skip:!THREE},()=>{
 const park=createExplorePark(THREE);let r=createMission('delivery','d');park.missions.update(r,0);
 const layer=park.missions.layer,p=r.targets[0];r=stepMission(r,p,0,{interact:true});park.missions.update(r,.05);
 assert.equal(layer.children[0].position.x,p.dropX);assert.equal(layer.children[0].position.z,p.dropZ);
 park.missions.update(createMission('fishing','f'),0);assert.equal(layer.children.length,4);
 park.missions.update(createMission('aurora','a'),0);assert.equal(layer.children.length,10);
 const home=createVestiWorld(THREE,new THREE.Scene());home.apply({place:'indoor',progress:{owned:['moonLamp','fishTank','auroraTrophy'],equipped:['moonLamp','fishTank','auroraTrophy']}});
 for(const k of ['moonLamp','fishTank','auroraTrophy'])assert.equal(home.objects[k].visible,true);
 home.apply({place:'indoor',progress:{equipped:[]}});for(const k of ['moonLamp','fishTank','auroraTrophy'])assert.equal(home.objects[k].visible,false);
});
