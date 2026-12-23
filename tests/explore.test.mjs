import test from 'node:test';
import assert from 'node:assert/strict';
import {newWalker,stepWalker,canStand,walkAngles,createMovementInput,PARK_OBSTACLES,PARK_BOUNDS,WALK_SPEED} from '../src/explore-motion.js';
import {legWeights} from '../src/studio-walk-rig.js';

const frame=(s,input,n=1,opts)=>{for(let i=0;i<n;i++)s=stepWalker(s,input,.05,opts);return s};
test('free movement, same diagonal speed, orientation and stop',()=>{
 const start=newWalker(),straight=frame(start,{x:1,z:0},20,{obstacles:[]}),diag=frame(start,{x:1,z:-1},20,{obstacles:[]});
 assert.ok(Math.abs(straight.x-start.x-WALK_SPEED)<1e-9);
 assert.ok(Math.abs(Math.hypot(diag.x-start.x,diag.z-start.z)-WALK_SPEED)<1e-9);
 assert.ok(straight.yaw>1.5&&straight.yaw<1.58);
 const stopped=frame(straight,{x:0,z:0},10);assert.equal(stopped.x,straight.x);assert.equal(stopped.z,straight.z);assert.equal(stopped.moving,false);assert.equal(stopped.blend,0);
 assert.equal(start.x,0);assert.equal(start.z,2.6);
});
test('boundaries, all obstacles, diagonal wall sliding and long-frame clamp',()=>{
 for(const o of PARK_OBSTACLES)assert.equal(canStand(o.x,o.z),false);
 const bounded=frame(newWalker(),{x:1,z:0},200,{obstacles:[]});assert.ok(bounded.x<=PARK_BOUNDS);
 const obstacle=[{x:1,z:2.6,r:.25}],stuck=frame(newWalker(),{x:1,z:0},40,{obstacles:obstacle});
 assert.ok(stuck.x<=.51);assert.equal(canStand(stuck.x,stuck.z,obstacle),true);
 const slide=frame(stuck,{x:1,z:-1},60,{obstacles:obstacle});assert.ok(slide.z<stuck.z-2);
 const long=stepWalker(newWalker(),{x:1,z:0},100,{obstacles:[]});assert.ok(long.x<=WALK_SPEED*.05+1e-9);
 assert.deepEqual(stepWalker(newWalker(),{x:NaN,z:Infinity},.05),newWalker());
});
test('keys, simultaneous input, tap and clear do not leave movement stuck',()=>{
 const controls=createMovementInput();assert.equal(controls.key('W'),'up');assert.equal(controls.key('ArrowRight'),'right');assert.equal(controls.key('Tab'),null);
 controls.press('key:W','up');controls.press('pointer:2','right');assert.deepEqual(controls.read(.01),{x:1,z:-1});
 controls.release('key:W');assert.deepEqual(controls.read(.01),{x:1,z:0});
 controls.clear();assert.deepEqual(controls.read(.01),{x:0,z:0});
 controls.pulse('left');assert.deepEqual(controls.read(.05),{x:-1,z:0});controls.read(.2);assert.deepEqual(controls.read(.01),{x:0,z:0});
});
test('gait is bounded, alternates legs and arms, and returns to rest',()=>{
 const a=walkAngles(Math.PI/2,1),b=walkAngles(3*Math.PI/2,1);
 assert.ok(a.left.hip>0&&a.right.hip<0&&a.right.knee>0);
 assert.ok(b.left.hip<0&&b.right.hip>0&&b.left.knee>0);
 assert.equal(a.armL,-a.armR);
 const rest=walkAngles(1.5,0);
 for(const v of [...Object.values(rest.left),...Object.values(rest.right),rest.lean,rest.bob,rest.armL,rest.armR])assert.equal(Math.abs(v),0);
 assert.ok(Math.abs(walkAngles(Math.PI/2,1,true).left.hip)<Math.abs(a.left.hip));
 for(let y=.0;y<1.1;y+=.005){const w=legWeights(y);assert.ok(w.every(v=>v>=0&&v<=1));assert.ok(Math.abs(w.reduce((t,v)=>t+v,0)-1)<1e-9)}
 assert.deepEqual(legWeights(.99),[1,0,0,0]);assert.deepEqual(legWeights(.05),[0,0,0,1]);
});
test('screen directions remain independent from the studio and current house/pet',()=>{
 const world={pet:{x:.82,z:.08},house:{x:1.55,z:-2.9},pose:'idle'},saved=structuredClone(world);
 let player=frame(newWalker(),{x:1,z:-1},100);player=frame(player,{x:-1,z:1},100);
 assert.deepEqual(world,saved);
});
