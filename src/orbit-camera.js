// The camera owns its orientation; scene object transforms are never changed.
const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
export function newOrbit({yaw=0,pitch=.18,zoom=1}={}){return {yaw,pitch,zoom}}
export function rotateOrbit(state,dx,dy,{minPitch=.035,maxPitch=1.24}={}){
 return {...state,yaw:(state.yaw-(Number.isFinite(dx)?dx:0)*.008)%(2*Math.PI),pitch:clamp(state.pitch+(Number.isFinite(dy)?dy:0)*.006,minPitch,maxPitch)}
}
export function zoomOrbit(state,factor,{minZoom=.24,maxZoom=2.4}={}){
 return {...state,zoom:clamp(state.zoom*(Number.isFinite(factor)&&factor>0?factor:1),minZoom,maxZoom)}
}
export function orbitPosition(target,state,distance){
 const r=distance/state.zoom,h=r*Math.cos(state.pitch);
 return {x:target.x+Math.sin(state.yaw)*h,y:target.y+Math.sin(state.pitch)*r,z:target.z+Math.cos(state.yaw)*h}
}
// Input axes are screen-relative even while orbiting with another finger.
export function cameraRelative(input,yaw=0){
 const c=Math.cos(yaw),s=Math.sin(yaw);
 return {x:input.x*c+input.z*s,z:-input.x*s+input.z*c}
}
// Single finger/mouse drag = orbit; two fingers = orbit with midpoint + pinch.
// Pointer capture is per element, so joystick and camera can be held together.
export function connectOrbitGestures(element,{active=()=>true,rotate,zoom,keyboard=()=>true,reset}){
 const points=new Map();
 const pair=()=>{const [a,b]=points.values();return b?{x:(a.x+b.x)/2,y:(a.y+b.y)/2,d:Math.hypot(a.x-b.x,a.y-b.y)}:null};
 const clear=()=>{for(const id of points.keys())if(element.hasPointerCapture?.(id))element.releasePointerCapture?.(id);points.clear()};
 element.addEventListener('pointerdown',e=>{
  if(!active()||e.button!==0||points.size>=2)return;
  e.preventDefault();points.set(e.pointerId,{x:e.clientX,y:e.clientY});element.setPointerCapture?.(e.pointerId);
 });
 element.addEventListener('pointermove',e=>{
  if(!active()||!points.has(e.pointerId))return;
  const prev=points.get(e.pointerId),p=pair();points.set(e.pointerId,{x:e.clientX,y:e.clientY});const n=pair();
  if(p&&n){if(p.d>8&&n.d>8)zoom(n.d/p.d);rotate(n.x-p.x,n.y-p.y)}
  else rotate(e.clientX-prev.x,e.clientY-prev.y);
 });
 for(const event of ['pointerup','pointercancel','lostpointercapture'])element.addEventListener(event,e=>points.delete(e.pointerId));
 element.addEventListener('wheel',e=>{if(active()){e.preventDefault();zoom(Math.exp(-clamp(e.deltaY,-300,300)*.0015))}},{passive:false});
 element.addEventListener('keydown',e=>{
  if(!active()||!keyboard())return;
  const keys={ArrowLeft:()=>rotate(32,0),ArrowRight:()=>rotate(-32,0),ArrowUp:()=>rotate(0,32),ArrowDown:()=>rotate(0,-32),'+':()=>zoom(1.12),'=':()=>zoom(1.12),'-':()=>zoom(1/1.12),Home:()=>reset?.()};
  if(keys[e.key]){e.preventDefault();keys[e.key]()}
 });
 return {clear};
}
// Fit a measured world-space envelope to the current perspective, independent
// of device aspect. The views can then zoom closer intentionally.
export function frameDistance(bounds,target,orbit,tanHalfFov,aspect,margin=.83){
 const {yaw,pitch}=orbit,c=Math.cos(yaw),s=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch);
 let distance=0;
 for(const x of [bounds.min.x,bounds.max.x])for(const y of [bounds.min.y,bounds.max.y])for(const z of [bounds.min.z,bounds.max.z]){
  const dx=x-target.x,dy=y-target.y,dz=z-target.z,depth=dx*s*cp+dy*sp+dz*c*cp;
  const horizontal=dx*c-dz*s,vertical=-dx*s*sp+dy*cp-dz*c*sp;
  distance=Math.max(distance,depth+Math.abs(horizontal)/(tanHalfFov*aspect*margin),depth+Math.abs(vertical)/(tanHalfFov*margin),depth+.3);
 }
 return distance;
}

// With a full-stage canvas, keep the subject in the visible portion above
// the mobile customization sheet without cutting out the actual landscape.
export function sceneViewport(width,height,visibleHeight=height){
 const w=Math.max(1,width),h=Math.max(1,height),visible=Math.max(h*.25,Math.min(h,visibleHeight));
 return {width:w,height:h,fraction:visible/h,aspect:w/visible,offsetY:(h-visible)/2};
}
