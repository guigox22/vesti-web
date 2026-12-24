import test from 'node:test';
import assert from 'node:assert/strict';
import {ACTIVE_MISSIONS,DIFFICULTIES,arcadeSpec,missionSpec,missionRadius,missionSpeed,createMission,availableTargets,nearestTarget,stepMission,skillTiming,repairStatus,gateOpen,missionReward,missionMedal} from '../src/minigames.js';
import {normalizeProgress,awardMission,levelInfo} from '../src/progression.js';
import {canStand,newWalker,stepWalker} from '../src/explore-motion.js';
import {createExplorePark} from '../src/explore-park.js';
import {readFileSync} from 'node:fs';
let THREE;try{THREE=await import('three')}catch{}
const tick=(m,p,seconds)=>{while(seconds>1e-8&&!m.finished){const dt=Math.min(.12,seconds);m=stepMission(m,p,dt);seconds-=dt}return m};
function route(start,target,radius){
 const q=v=>Math.round(v*4),sx=q(start.x),sz=q(start.z),key=(x,z)=>x+','+z;
 const dist=new Map([[key(sx,sz),0]]),parents=new Map(),todo=[{x:sx,z:sz,d:0,f:0}];
 while(todo.length){
  todo.sort((a,b)=>b.f-a.f);const n=todo.pop(),k=key(n.x,n.z);if(n.d!==dist.get(k))continue;
  if(Math.hypot(n.x/4-target.x,n.z/4-target.z)<radius-.06){
   const result=[];let a=k;while(a!==key(sx,sz)){const [x,z]=a.split(',').map(Number);result.push({x:x/4,z:z/4});a=parents.get(a)}return result.reverse()
  }
  for(let dx=-1;dx<=1;dx++)for(let dz=-1;dz<=1;dz++){
   if(!dx&&!dz)continue;const x=n.x+dx,z=n.z+dz;if(!canStand(x/4,z/4)||!canStand(x/4,n.z/4)||!canStand(n.x/4,z/4))continue;
   const k2=key(x,z),d=n.d+Math.hypot(dx,dz)/4;
   if(d<(dist.get(k2)??Infinity)){dist.set(k2,d);parents.set(k2,k);todo.push({x,z,d,f:d+Math.max(0,Math.hypot(x/4-target.x,z/4-target.z)-radius)})}
  }
 }
 throw Error('Objetivo sem rota: '+JSON.stringify(target))
}
function simulate(mode,level,seed=2){
 let r=seed;const random=()=>{r=(r*1664525+1013904223)>>>0;return r/4294967296};
 let m=createMission(mode,'sim-'+mode+'-'+level+'-'+seed,random,{level}),w=newWalker(),guard=0;
 while(!m.finished&&guard++<80){
  const available=availableTargets(m),preferred=nearestTarget(m,w)?.target;if(!preferred)break;
  const oldCount=m.count;
  // Start from the rounded grid cell, steering there when needed.
  const snapped={x:Math.round(w.x*4)/4,z:Math.round(w.z*4)/4};
  const path=route(w,preferred,missionRadius(m));
  if(path.length&&canStand(snapped.x,snapped.z))path.unshift(snapped);
  for(const point of path){
   while(Math.hypot(point.x-w.x,point.z-w.z)>1e-5&&!m.finished){
    const dx=point.x-w.x,dz=point.z-w.z,d=Math.hypot(dx,dz),speed=missionSpeed(m),dt=Math.min(.05,d/speed);
    const next=stepWalker(w,{x:dx/d,z:dz/d},dt,{speed});assert(Math.hypot(next.x-w.x,next.z-w.z)>1e-7,'Rota bloqueada');
    w=next;m=stepMission(m,w,dt);if(mode==='aurora'&&m.count!==oldCount)break;
   }
   if(mode==='aurora'&&m.count!==oldCount)break;
  }
  if(m.finished)break;
  if(mode==='aurora'){while(m.count===oldCount&&!m.finished){assert(nearestTarget(m,w).distance<missionRadius(m)+.1);m=tick(m,w,.10)}continue}
  if(mode==='drones'&&!m.carrying){
   if(nearestTarget(m,w).distance>missionRadius(m))continue;
   m=stepMission(m,w,0,{interact:true});
   for(let j=0;j<200&&m.lockActive&&!m.finished;j++){
    const p=nearestTarget(m,w).target,dx=p.x-w.x,dz=p.z-w.z,d=Math.hypot(dx,dz),speed=missionSpeed(m);
    const dt=.05;w=stepWalker(w,d>.18?{x:dx/d,z:dz/d}:{x:0,z:0},dt,{speed});m=stepMission(m,w,dt)
   }
   continue
  }
  assert(nearestTarget(m,w).distance<=missionRadius(m)+.001,mode+' fora do alcance');
  m=tick(m,w,.22);m=stepMission(m,w,0,{interact:true});
  if(mode==='fishing'||mode==='mining'||mode==='delivery'){
   let timing=skillTiming(m);
   while(timing&&!m.finished){
    m=tick(m,w,Math.max(.01,(timing.start+timing.end)/2-timing.elapsed));
    assert(skillTiming(m)?.ready,mode+' janela de precisão');
    m=stepMission(m,w,0,{interact:true});timing=skillTiming(m);
   }
  }
  if(mode==='repair'){
   while(repairStatus(m)&&!m.finished){while(repairStatus(m)?.show&&!m.finished)m=tick(m,w,.1);
   const seq=repairStatus(m)?.answer||[];
   for(const k of seq){m=tick(m,w,.15);m=stepMission(m,w,0,{codeKey:k})}}
  }
 }
 return m
}
test('30 arcade configurations use distinct tuning, retain historic games, and unlock progressive tiers',()=>{
 assert.equal(ACTIVE_MISSIONS.length,6);
 assert(!ACTIVE_MISSIONS.includes('crystals')&&!ACTIVE_MISSIONS.includes('circuit')&&!ACTIVE_MISSIONS.includes('garden'));
 for(const mode of ACTIVE_MISSIONS){
  let prev=0;
  for(const [tier,{level}] of DIFFICULTIES.entries()){
   const def=arcadeSpec(mode,level),m=createMission(mode,'valid',()=>.3,{level});
   assert.equal(def.tier,tier);assert(def.goal>=prev);prev=def.goal;
   assert.equal(m.targets.length,def.goal);assert(m.targets.every(p=>canStand(p.x,p.z)));
   assert.equal(arcadeSpec(mode,level,4).tier,tier);assert(def.maxCoins>0&&def.maxXP>0);
  }
  assert(arcadeSpec(mode,75,0).maxXP<arcadeSpec(mode,1,0).maxXP);
 }
 assert.equal(arcadeSpec('fishing',1).maxXP,85);
 const normalized=normalizeProgress({xp:3100,coins:100,missions:{garden:{wins:3,plays:4,best:4,bestTime:14000}}});
 assert.equal(levelInfo(normalized).level,32);assert.equal(normalized.coins,100);assert.equal(normalized.missions.garden.wins,3);
});
test('all five difficulties in every arcade mode are physically completable with actual collision movement and skill rules',()=>{
 for(const mode of ACTIVE_MISSIONS)for(const {level} of DIFFICULTIES){
  const m=simulate(mode,level),spec=missionSpec(m);
  assert(m.success,mode+' nível '+level+' terminou '+m.count+'/'+spec.goal+' em '+m.elapsed.toFixed(1)+'s');
  assert(m.elapsed>0&&m.elapsed<spec.seconds);
  const reward=missionReward(m);assert(reward.coins>0&&reward.coins<=spec.maxCoins);
  const state=normalizeProgress({xp:(level-1)*100,coins:100});
  const awarded=awardMission(state,m);assert.equal(awarded.coins,100+reward.coins);assert.equal(awarded.xp,state.xp+reward.xp);
  assert.equal(awarded.missions[mode].tiers[m.tier].wins,1);assert.equal(awarded.missions[mode].tiers[m.tier].medal,missionMedal(m));assert.deepEqual(awardMission(awarded,m),awarded);
  console.log(mode,level,m.elapsed.toFixed(1),reward.coins,Math.round(reward.coins/m.elapsed*60),missionMedal(m));
 }
});
test('precision fishing requires multiple pulses, repair validates memory, logistics resets expired payload, mining rewards refined cargo only',()=>{
 let m=createMission('fishing','fish',()=>.3,{level:1}),p=m.targets[0];m=stepMission(m,p,0,{interact:true});assert.equal(m.count,0);
 m=stepMission(m,p,.1,{interact:true});assert.equal(m.misses,1);assert.equal(m.count,0);
 m=stepMission(m,p,0,{interact:true});let timing=skillTiming(m);m=tick(m,p,(timing.start+timing.end)/2);m=stepMission(m,p,0,{interact:true});assert.equal(m.count,0);assert.equal(m.skillStep,1);
 let d=createMission('delivery','cargo',()=>.3,{level:25}),a=d.targets[0];d=stepMission(d,a,0,{interact:true});assert.equal(d.cargoStage,'scan');assert.equal(d.count,0);d=tick(d,a,missionSpec(d).carryLimit+.5);assert.equal(d.cargoStage,'pickup');assert.equal(d.misses,1);
 let e=createMission('repair','code',()=>.3,{level:1}),t=e.targets[0];e=stepMission(e,t,0,{interact:true});const code=repairStatus(e).code;e=stepMission(e,t,0,{codeKey:code[0]});assert.equal(e.codeIndex,0);e=tick(e,t,4);e=stepMission(e,t,0,{codeKey:(code[0]+1)%4});assert.equal(e.misses,1);assert.equal(e.count,0);
 let mine=createMission('mining','ore',()=>.3,{level:1}),o=mine.targets[0];mine=stepMission(mine,o,0,{interact:true});while((timing=skillTiming(mine))){mine=tick(mine,o,(timing.start+timing.end)/2);mine=stepMission(mine,o,0,{interact:true})}assert.equal(mine.oreHold,1);assert.equal(mine.count,0);mine=stepMission(mine,{x:0,z:2.6},0,{interact:true});assert.equal(mine.count,1);assert.equal(mine.oreHold,0);
 assert.deepEqual(missionReward({...mine,finished:true,success:false}),{coins:0,xp:0});
});
test('Three: mode-specific objects exist and scene cleanup works across sessions',{skip:!THREE},()=>{
 const park=createExplorePark(THREE);
 for(const mode of ACTIVE_MISSIONS){
  const m=createMission(mode,'view-'+mode,()=>.3,{level:75});park.missions.update(m,.01);
  const layer=park.missions.layer;assert.equal(layer.children.length,m.targets.length+(mode==='mining'?1:0));let meshes=0;layer.traverse(o=>{if(o.isMesh)meshes++});assert(meshes>m.targets.length*6&&meshes<550);
  if(mode==='mining')assert(layer.getObjectByName('vesti-refinery'));park.missions.reset();assert.equal(layer.children.length,0);
 }
});
test('main arcade exposes only the advanced catalog and includes mobile controls',()=>{
 const app=readFileSync(new URL('../src/social-app.js',import.meta.url),'utf8'),html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
 const list=app.slice(app.indexOf('function renderArcade('),app.indexOf('function renderGameShop('));
 assert(list.includes('ACTIVE_MISSIONS'));assert(!list.includes('renderTrail'));assert(html.includes('id="mission-code"'));
});
