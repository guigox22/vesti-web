import {createMovementInput,joystickVector} from './explore-motion.js?v=32';
export function connectExploreInput(overlay,{active,onExit,onReset}){
 const input=createMovementInput(),doc=overlay.ownerDocument,win=doc.defaultView;
 const stick=overlay.querySelector('#explore-joystick'),knob=stick.querySelector('.joystick-knob');
 let pointer=null,center=null,radius=1;
 function clear(){
  input.clear();const old=pointer;pointer=null;center=null;knob.style.transform='translate(0px,0px)';stick.classList.remove('held');
  if(old!==null&&stick.hasPointerCapture?.(old))stick.releasePointerCapture(old)
 }
 function update(e){
  if(e.pointerId!==pointer)return;
  const v=joystickVector(e.clientX-center.x,e.clientY-center.y,radius);
  input.vector('joystick',v.x,v.z);knob.style.transform=`translate(${v.knobX}px,${v.knobY}px)`;
 }
 stick.addEventListener('pointerdown',e=>{
  if(!active()||pointer!==null||e.button!==0)return;
  e.preventDefault();pointer=e.pointerId;const r=stick.getBoundingClientRect();
  center={x:r.left+r.width/2,y:r.top+r.height/2};radius=Math.max(1,r.width/2-knob.offsetWidth/2-5);
  stick.setPointerCapture?.(pointer);stick.classList.add('held');update(e)
 });
 stick.addEventListener('pointermove',update);
 const end=e=>{if(e.pointerId!==pointer)return;input.release('joystick');pointer=null;center=null;knob.style.transform='translate(0px,0px)';stick.classList.remove('held')};
 for(const event of ['pointerup','pointercancel','lostpointercapture'])stick.addEventListener(event,end);
 win.addEventListener('keydown',e=>{
  if(!active()||e.altKey||e.ctrlKey||e.metaKey||e.target?.matches?.('input,select,textarea,[contenteditable=true]'))return;
  if(e.key==='Escape'){e.preventDefault();clear();onExit();return}
  const direction=input.key(e.key);if(!direction)return;
  e.preventDefault();input.press('key:'+e.code,direction);
 });
 win.addEventListener('keyup',e=>input.release('key:'+e.code));
 win.addEventListener('blur',clear);doc.addEventListener('visibilitychange',()=>{if(doc.hidden)clear()});
 overlay.querySelector('#explore-exit').addEventListener('click',()=>{clear();onExit()});
 overlay.querySelector('#explore-reset').addEventListener('click',()=>{clear();onReset()});
 return {input,clear};
}
