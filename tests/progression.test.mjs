import test from 'node:test';
import assert from 'node:assert/strict';
import {normalizeProgress,createRound,moveRound,adjacent,directionTarget,awardRound,roundReward,buyItem,toggleItem,levelInfo,achievements,MAX_MOVES,CRYSTALS,SHOP} from '../src/progression.js';
import {createAvatarControls} from '../src/avatar-controls.js';

test('round starts at the center with distinct reachable crystals and bounded moves',()=>{
 for(let i=0;i<50;i++){
  const round=createRound('round-'+i);
  assert.equal(round.position,12);assert.equal(round.remaining.length,CRYSTALS);assert.equal(new Set(round.remaining).size,CRYSTALS);
  assert.ok(round.remaining.every(p=>p>=0&&p<25&&p!==12));assert.equal(round.moves,MAX_MOVES);assert.equal(round.finished,false)
 }
 assert.equal(directionTarget(4,'right'),-1);assert.equal(directionTarget(5,'left'),-1);assert.equal(directionTarget(12,'up'),7);assert.equal(adjacent(4,5),false);
});
test('invalid moves and repeated collection cannot earn more crystals; complete round earns bonus exactly once',()=>{
 let round={...createRound('test'),remaining:[7,2,3,8,13]};
 assert.equal(moveRound(round,0),round);assert.equal(moveRound(round,12),round);
 for(const target of [7,2,3,8,13])round=moveRound(round,target);
 assert.equal(round.collected,5);assert.equal(round.finished,true);
 assert.equal(moveRound(round,12),round);assert.deepEqual(roundReward(round),{coins:40,xp:70});
 let p=awardRound({},round);
 assert.equal(p.coins,40);assert.equal(p.crystals,5);assert.equal(p.rounds,1);assert.equal(p.xp,70);
 assert.deepEqual(awardRound(p,round),p);
});
test('energy expiry pays only collected crystals; uncompleted runs are not rewarded',()=>{
 let round={...createRound('partial'),remaining:[7,0,1,2,3],moves:2};
 assert.deepEqual(awardRound({},round),normalizeProgress());
 round=moveRound(round,7);round=moveRound(round,12);
 assert.equal(round.finished,true);assert.equal(round.collected,1);
 assert.deepEqual(roundReward(round),{coins:6,xp:10});
});
test('catalog rejects unaffordable and duplicate purchases; equip requires ownership',()=>{
 const p=normalizeProgress({coins:150,xp:180});
 assert.equal(buyItem({},'crystalPlant').ok,false);
 assert.equal(buyItem(p,'invalid').ok,false);
 assert.deepEqual(toggleItem(p,'prismPin'),p);
 const purchase=buyItem(p,'prismPin');assert.equal(purchase.ok,true);assert.equal(purchase.state.coins,150-SHOP.prismPin.price);
 assert.deepEqual(purchase.state.owned,['prismPin']);assert.deepEqual(purchase.state.equipped,['prismPin']);
 assert.equal(buyItem(purchase.state,'prismPin').ok,false);assert.deepEqual(toggleItem(purchase.state,'prismPin').equipped,[]);
 assert.deepEqual(levelInfo(p),{level:2,progress:80,target:100});assert.equal(achievements(purchase.state)[2].done,true);
});
test('normalization removes invalid values and locked equipment',()=>{
 const p=normalizeProgress({coins:-10,xp:Infinity,owned:['prismPin','prismPin','unknown'],equipped:['sunsetRug','prismPin'],recentRounds:['a','a','<bad>']});
 assert.equal(p.coins,0);assert.equal(p.xp,0);assert.deepEqual(p.owned,['prismPin']);assert.deepEqual(p.equipped,['prismPin']);assert.deepEqual(p.recentRounds,['a']);
});
test('drag and pinch only modify independent avatar rotation and zoom; release and reset work',()=>{
 const handlers={},element={addEventListener(name,fn){handlers[name]=fn},setPointerCapture(){}};
 let state,world={camera:{x:0,y:1,z:5},pet:{x:.82,y:0,z:.08}};
 const before=structuredClone(world),control=createAvatarControls(element,v=>state=v);
 const fire=(name,props)=>handlers[name]({pointerType:'touch',button:0,preventDefault(){},...props});
 fire('pointerdown',{pointerId:1,clientX:10,clientY:20});fire('pointermove',{pointerId:1,clientX:50,clientY:20});assert.ok(state.yaw>.4);
 const yaw=state.yaw;fire('pointerdown',{pointerId:2,clientX:100,clientY:20});fire('pointermove',{pointerId:2,clientX:130,clientY:20});
 assert.ok(state.zoom>1);assert.equal(state.yaw,yaw);assert.deepEqual(world,before);
 fire('pointerup',{pointerId:2});fire('pointercancel',{pointerId:1});fire('pointermove',{pointerId:1,clientX:900,clientY:20});assert.equal(state.yaw,yaw);
 control.reset();assert.deepEqual(state,{yaw:0,zoom:1});assert.deepEqual(world,before);
});
