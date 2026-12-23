import test from 'node:test';
import assert from 'node:assert/strict';
import {MISSIONS,createMission,stepMission,nearestTarget,availableTargets,missionReward,targetRadius,timeLabel} from '../src/minigames.js';
import {canStand,SPAWN} from '../src/explore-motion.js';
import {awardMission,normalizeProgress,buyItem,achievements} from '../src/progression.js';
import {loadAvatarWorkspace,serializeAvatarWorkspace} from '../src/avatar-account.js';
import {openVestiStore,withAvatarSettings} from '../src/storage.js';
import {IDBFactory} from 'fake-indexeddb';
let THREE=null;try{THREE=await import('three')}catch{}
import {createExplorePark} from '../src/explore-park.js';

function complete(mode,id='test'){
 let run=createMission(mode,id,()=>.3);
 for(const p of run.targets)run=stepMission(run,p,.05,{interact:mode==='garden'});
 return run;
}
test('all modes have safe, unique, reachable targets and independent new sessions',()=>{
 for(const mode of Object.keys(MISSIONS))for(let i=0;i<30;i++){
  const run=createMission(mode,'run-'+i),def=MISSIONS[mode];
  assert.equal(run.targets.length,def.goal);assert.equal(new Set(run.targets.map(p=>p.x+','+p.z)).size,def.goal);
  assert.ok(run.targets.every(p=>canStand(p.x,p.z)&&!p.done));
  assert.equal(run.count,0);assert.equal(run.finished,false);
  // Grid flood-fill from the spawn verifies every target is reachable without
  // passing through the lake, benches, trees or map boundary.
  const start=[0,Math.round(SPAWN.z*4)],seen=new Set([start.join(',')]),queue=[start];
  for(let n=0;n<queue.length;n++){const [x,z]=queue[n];for(const [dx,dz] of [[0,1],[1,0],[0,-1],[-1,0]]){const a=x+dx,b=z+dz,key=a+','+b;if(!seen.has(key)&&canStand(a/4,b/4)){seen.add(key);queue.push([a,b])}}}
  for(const p of run.targets)assert.ok(seen.has([p.x*4,Math.round(p.z*4)].join(','))||queue.some(([x,z])=>Math.hypot(x/4-p.x,z/4-p.z)<targetRadius(mode)));
 }
 assert.throws(()=>createMission('unknown','test'));assert.throws(()=>createMission('garden','<bad>'));
});
test('crystal collection is proximity-based, one-time per object and ends at timer limit',()=>{
 let run=createMission('crystals','hunt',()=>0);const [first]=run.targets;
 assert.equal(stepMission(run,{x:100,z:100},0),run);
 run=stepMission(run,first,.1);assert.equal(run.count,1);
 run=stepMission(run,first,.1);assert.equal(run.count,1);
 run=stepMission({...run,elapsed:79.9},run.targets[1],.1);
 assert.equal(run.finished,true);assert.equal(run.success,false);assert.equal(run.count,1);
 assert.deepEqual(missionReward(run),{coins:8,xp:12});
 assert.equal(stepMission(run,run.targets[1],.1),run);
 assert.deepEqual(missionReward(complete('crystals')),{coins:58,xp:92});
});
test('circuit requires ordered portals, deadline and rewards only after finish',()=>{
 let run=createMission('circuit','race');
 assert.equal(availableTargets(run).length,1);assert.equal(nearestTarget(run,run.targets[4]).target.id,0);
 run=stepMission(run,run.targets[4],.05);assert.equal(run.count,0);
 for(const p of run.targets)run=stepMission(run,p,.05);
 assert.equal(run.count,7);assert.equal(run.success,true);assert.deepEqual(missionReward(run),{coins:65,xp:95});
 let lost=stepMission({...createMission('circuit','lost'),elapsed:54.9},{x:0,z:6},.2);
 assert.equal(lost.finished,true);assert.equal(lost.success,false);assert.deepEqual(missionReward(lost),{coins:0,xp:0});
});
test('garden requires an explicit action within reach and cannot water twice',()=>{
 let run=createMission('garden','water'),p=run.targets[0];
 run=stepMission(run,p,.05);assert.equal(run.count,0);
 run=stepMission(run,{x:100,z:100},0,{interact:true});assert.equal(run.count,0);
 run=stepMission(run,p,0,{interact:true});assert.equal(run.count,1);
 assert.equal(stepMission(run,p,0,{interact:true}),run);
 for(const target of run.targets.slice(1))run=stepMission(run,target,.05,{interact:true});
 assert.equal(run.success,true);assert.deepEqual(missionReward(run),{coins:44,xp:65});
 assert.equal(timeLabel(80),'1:20');
});
test('wallet, personal records and achievements persist, duplicate or incomplete rewards are rejected',async()=>{
 let progress=normalizeProgress({coins:10,owned:['prismPin'],equipped:['prismPin'],rounds:4,crystals:12});
 const old=structuredClone(progress);
 const incomplete=createMission('garden','incomplete');assert.deepEqual(awardMission(progress,incomplete),progress);
 for(const mode of ['crystals','circuit','garden']){
  const run=complete(mode,mode);progress=awardMission(progress,run);
  assert.deepEqual(awardMission(progress,run),progress);
  assert.equal(progress.missions[mode].wins,1);assert.equal(progress.missions[mode].best,MISSIONS[mode].goal);
 }
 assert.equal(progress.coins,10+58+65+44);assert.equal(progress.xp,92+95+65);assert.equal(progress.crystals,18);assert.equal(progress.rounds,7);assert.equal(progress.equipped[0],old.equipped[0]);
 assert.ok(achievements(progress).filter(a=>['Explorador do parque','Corredor Vesti','Mãos verdes'].includes(a.title)).every(a=>a.done));
 const purchase=buyItem(progress,'sunsetRug');assert.equal(purchase.ok,true);
 const invalid={...complete('garden','fake'),targets:[]};assert.deepEqual(awardMission(progress,invalid),progress);
 const opts={indexedDB:new IDBFactory(),getLegacy:()=>({getItem:()=>null})};
 let store=await openVestiStore(opts),workspace=loadAvatarWorkspace(store.state);
 workspace.world={...workspace.world,petName:'Zed',progress:purchase.state};workspace.customizations.vesti_studio.top='puffer';
 await store.save(withAvatarSettings(store.state,serializeAvatarWorkspace(store.state,workspace)));store.close();store=await openVestiStore(opts);
 const reloaded=loadAvatarWorkspace(store.state);assert.deepEqual(reloaded.world.progress,purchase.state);assert.equal(reloaded.world.petName,'Zed');assert.equal(reloaded.customizations.vesti_studio.top,'puffer');store.close();
});
test('real Three: mission props share the park world, fixed coordinates, glow, garden effects and cleanup',{skip:!THREE},()=>{
 const park=createExplorePark(THREE),layer=park.missions.layer;
 assert.ok(park.scene.children.includes(layer));
 let run=createMission('crystals','hunt');park.missions.update(run,.1);
 assert.equal(layer.children.length,6);const first=layer.children[0];assert.equal(first.position.x,run.targets[0].x);
 run=stepMission(run,run.targets[0],.05);park.missions.update(run,.05);assert.equal(first.visible,false);
 let circuit=createMission('circuit','race');park.missions.update(circuit,0);assert.equal(layer.children.length,7);assert.ok(!layer.children.includes(first));
 const gate=layer.children[0].children[1],next=layer.children[1].children[1];assert.equal(gate.visible,true);assert.equal(next.visible,false);
 circuit=stepMission(circuit,circuit.targets[0],.05);park.missions.update(circuit,.05);assert.equal(next.visible,true);
 let garden=createMission('garden','garden');park.missions.update(garden,0);
 const plant=layer.children[0].children[3],drops=layer.children[0].children[4];assert.equal(plant.scale.x,.42);assert.equal(drops.visible,false);
 garden=stepMission(garden,garden.targets[0],0,{interact:true});park.missions.update(garden,.05);assert.equal(plant.scale.x,1);assert.equal(drops.visible,true);
 park.missions.update(garden,1);assert.equal(drops.visible,false);
 park.missions.reset();assert.equal(layer.children.length,0);park.missions.dispose();assert.ok(!park.scene.children.includes(layer));
});
