import {createMovementInput} from './explore-motion.js?v=22';
// Key, pointer and touch lifetimes are isolated to the exploration mode.
export function connectExploreInput(overlay,{active,onExit,onReset}){
 const input=createMovementInput(),doc=overlay.ownerDocument,win=doc.defaultView;
 const pointers=new Map();
 function clear(){input.clear();pointers.clear();for(const b of overlay.querySelectorAll('[data-direction]'))b.classList.remove('held')}
 const keys=e=>{
  if(!active()||e.altKey||e.ctrlKey||e.metaKey||e.target?.matches?.('input,select,textarea,[contenteditable=true]'))return;
  if(e.key==='Escape'){e.preventDefault();clear();onExit();return}
  const direction=input.key(e.key);if(!direction)return;
  e.preventDefault();input.press('key:'+e.code,direction);
 };
 win.addEventListener('keydown',keys);
 win.addEventListener('keyup',e=>input.release('key:'+e.code));
 win.addEventListener('blur',clear);doc.addEventListener('visibilitychange',()=>{if(doc.hidden)clear()});
 for(const b of overlay.querySelectorAll('[data-direction]')){
  const dir=b.dataset.direction;
  b.addEventListener('pointerdown',e=>{if(!active()||e.button!==0)return;e.preventDefault();b.setPointerCapture?.(e.pointerId);pointers.set(e.pointerId,{dir,at:performance.now(),button:b});input.press('pointer:'+e.pointerId,dir);b.classList.add('held')});
  const release=(e,tap=false)=>{const p=pointers.get(e.pointerId);if(!p)return;pointers.delete(e.pointerId);input.release('pointer:'+e.pointerId);p.button.classList.remove('held');if(tap&&performance.now()-p.at<110&&active())input.pulse(p.dir)};
  b.addEventListener('pointerup',e=>release(e,true));b.addEventListener('pointercancel',e=>release(e));b.addEventListener('lostpointercapture',e=>release(e));
  b.addEventListener('click',e=>{if(active()&&e.detail===0)input.pulse(dir)});
 }
 overlay.querySelector('#explore-exit').addEventListener('click',()=>{clear();onExit()});
 overlay.querySelector('#explore-reset').addEventListener('click',()=>{clear();onReset()});
 return {input,clear};
}
