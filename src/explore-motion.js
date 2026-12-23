// Independent exploration state; the studio camera, house, pet and stored
// character settings never receive these position or rotation changes.
export const PARK_BOUNDS=10.2;
export const SPAWN=Object.freeze({x:0,z:2.6});
export const WALK_SPEED=2.35;
export const PARK_OBSTACLES=Object.freeze([
 {x:-5.9,z:-5.8,r:2.15,kind:'pond'},
 {x:-8.0,z:-1.3,r:.62,kind:'tree'},{x:7.6,z:-6.9,r:.62,kind:'tree'},
 {x:7.8,z:3.2,r:.62,kind:'tree'},{x:-7.7,z:7.0,r:.62,kind:'tree'},
 {x:4.6,z:-8.2,r:.62,kind:'tree'},{x:-1.4,z:-7.8,r:.62,kind:'tree'},
 {x:5.3,z:5.9,r:.62,kind:'tree'},{x:-5.0,z:4.9,r:.62,kind:'tree'},
 {x:3.7,z:0.1,r:.95,kind:'bench'},{x:-3.0,z:-.6,r:.95,kind:'bench'},
 {x:4.0,z:-4.8,r:1.0,kind:'rocks'}
].map(Object.freeze));
const clamp=(x,min,max)=>Math.min(max,Math.max(min,x));
const TAU=Math.PI*2;
export function newWalker(){return {...SPAWN,yaw:0,phase:0,blend:0,moving:false}}
export function canStand(x,z,obstacles=PARK_OBSTACLES,bounds=PARK_BOUNDS){
 if(!Number.isFinite(x)||!Number.isFinite(z)||Math.abs(x)>bounds||Math.abs(z)>bounds)return false;
 return obstacles.every(o=>Math.hypot(x-o.x,z-o.z)>=o.r+.24);
}
export function stepWalker(state,input,delta,{obstacles=PARK_OBSTACLES,bounds=PARK_BOUNDS,speed=WALK_SPEED,stand=(x,z)=>canStand(x,z,obstacles,bounds)}={}){
 const dt=Number.isFinite(delta)?clamp(delta,0,.05):0;
 const ix=Number.isFinite(input?.x)?input.x:0,iz=Number.isFinite(input?.z)?input.z:0,len=Math.hypot(ix,iz);
 let x=state.x,z=state.z,yaw=state.yaw;
 if(len>0&&dt>0){
  const dx=ix/Math.max(1,len)*speed*dt,dz=iz/Math.max(1,len)*speed*dt;
  if(stand(x+dx,z))x+=dx;
  if(stand(x,z+dz))z+=dz;
  const direction=Math.atan2(ix,iz),difference=Math.atan2(Math.sin(direction-yaw),Math.cos(direction-yaw));
  yaw+=difference*(1-Math.exp(-15*dt));
 }
 const distance=Math.hypot(x-state.x,z-state.z),moving=distance>1e-5;
 const blend=clamp(state.blend+(moving?1:-1)*dt*6,0,1);
 return {x,z,yaw,phase:(state.phase+distance*TAU/1.35)%TAU,blend,moving};
}
export function walkAngles(phase,blend,reduced=false,narrow=false){
 const b=clamp(blend,0,1)*(reduced?.45:1)*(narrow?.64:1),s=Math.sin(phase),other=Math.sin(phase+Math.PI);
 const leg=v=>{const hip=.40*v*b,knee=.58*Math.max(0,-v)*b,ankle=-(hip+knee)*.72;return {hip,knee,ankle}};
 return {left:leg(s),right:leg(other),armL:-.34*s*b,armR:.34*s*b,bob:reduced?0:.024*(1-Math.cos(phase*2))*b,lean:.035*b};
}
const KEYS=Object.freeze({ArrowUp:'up',w:'up',ArrowDown:'down',s:'down',ArrowLeft:'left',a:'left',ArrowRight:'right',d:'right'});
const DIR=Object.freeze({up:[0,-1],down:[0,1],left:[-1,0],right:[1,0]});
export function joystickVector(dx,dy,radius,dead=.12){
 if(!Number.isFinite(dx)||!Number.isFinite(dy)||!Number.isFinite(radius)||radius<=0)return {x:0,z:0,knobX:0,knobY:0};
 const length=Math.hypot(dx,dy),r=Math.min(1,length/radius),factor=length?Math.max(0,(r-dead)/(1-dead))/length:0;
 const knob=length?Math.min(1,radius/length):0;
 return {x:dx*factor,z:dy*factor,knobX:dx*knob,knobY:dy*knob};
}
export function createMovementInput(){
 const held=new Map(),pulses=new Map(),analog=new Map();
 return {
  press(source,direction){if(Object.hasOwn(DIR,direction))held.set(source,direction)},
  release(source){held.delete(source);analog.delete(source)},
  vector(source,x,z){if(Number.isFinite(x)&&Number.isFinite(z)){const len=Math.max(1,Math.hypot(x,z));analog.set(source,{x:x/len,z:z/len})}},
  pulse(direction){if(Object.hasOwn(DIR,direction))pulses.set(direction,.15)},
  clear(){held.clear();pulses.clear();analog.clear()},
  read(delta){const active=new Set([...held.values(),...pulses.keys()]);let x=0,z=0;for(const d of active){x+=DIR[d][0];z+=DIR[d][1]}for(const v of analog.values()){x+=v.x;z+=v.z}for(const [d,t] of pulses){if(t<=delta)pulses.delete(d);else pulses.set(d,t-delta)}return {x,z}},
  key(value){return KEYS[value]||KEYS[String(value).toLowerCase()]||null}
 };
}
