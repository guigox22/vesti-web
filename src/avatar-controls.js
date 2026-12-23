// Drag rotates only the avatar. Zoom belongs to its independent camera.
// The environment camera and world transforms are never input targets.
const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
export function createAvatarControls(element,onChange){
 let yaw=0,zoom=1;const pointers=new Map();
 const publish=()=>onChange({yaw,zoom});
 const rotate=dx=>{if(Number.isFinite(dx)){yaw=(yaw+dx*.012)%(Math.PI*2);publish()}};
 const magnify=factor=>{if(Number.isFinite(factor)&&factor>0){zoom=clamp(zoom*factor,.75,1.75);publish()}};
 const dist=()=>{const [a,b]=[...pointers.values()];return a&&b?Math.hypot(a.x-b.x,a.y-b.y):0};
 element.addEventListener('pointerdown',e=>{
  if(e.pointerType==='mouse'&&e.button!==0)return;
  if(pointers.size>=2)return;
  pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});element.setPointerCapture?.(e.pointerId);
 });
 element.addEventListener('pointermove',e=>{
  const prev=pointers.get(e.pointerId);if(!prev)return;
  const previous=dist();pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
  if(pointers.size===2){const next=dist();if(previous>4&&next>4)magnify(next/previous)}
  else rotate(e.clientX-prev.x);
 });
 const end=e=>pointers.delete(e.pointerId);
 for(const name of ['pointerup','pointercancel','lostpointercapture'])element.addEventListener(name,end);
 element.addEventListener('wheel',e=>{e.preventDefault();magnify(Math.exp(-e.deltaY*.0015))},{passive:false});
 element.addEventListener('keydown',e=>{
  const actions={ArrowLeft:()=>rotate(-20),ArrowRight:()=>rotate(20),'+':()=>magnify(1.1),'=':()=>magnify(1.1),'-':()=>magnify(1/1.1)};
  if(Object.hasOwn(actions,e.key)){e.preventDefault();actions[e.key]()}
 });
 return {reset(){yaw=0;zoom=1;publish()},resetZoom(){zoom=1;publish()},get state(){return {yaw,zoom}}};
}
