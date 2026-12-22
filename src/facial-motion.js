import {jawOpenDelta} from './face-jaw.js?v=13';
import {updateFaceDetail} from './face-detail.js?v=13';
// The two Vesti scans have a single textured facial surface, not separate
// eyelids, eyeballs or teeth. Localized blend shapes approximate expressions
// while retaining the original atlas, skeleton and hair variants.
const smooth=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)};
const fall=(d,core,outer)=>1-smooth((Math.abs(d)-core)/(outer-core));
const pulse=(t,start,duration)=>Math.sin(Math.PI*Math.max(0,Math.min(1,(t-start)/duration)))**2;
const clamp=x=>Math.max(0,Math.min(1,x));
export const faceChannels=['blink','smile','brow','attention','jawOpen'];
export const faceProfiles={
 vesti:{eyeX:.033,eyeY:1.673,browX:.034,browY:1.688,mouthX:.029,mouthY:1.603,scaleX:1,scaleY:1,front:.058,centerY:1.680,centerZ:.086},
 vesti_female:{eyeX:.029,eyeY:1.562,browX:.031,browY:1.575,mouthX:.026,mouthY:1.496,scaleX:.87,scaleY:.93,front:.050,centerY:1.570,centerZ:.078}
};
// Normalized, smooth localized deformation. The same function is applied to
// both head alternatives AND the adjoining neck, keeping their seam aligned.
export function faceDelta(profile,channel,x,y,z){
 const {eyeX,eyeY,browX,browY,mouthX,mouthY,scaleX:sx,scaleY:sy,front}=profile;
 if(channel==='jawOpen')return jawOpenDelta(profile,x,y,z);
 const f=smooth((z-front)/.015),side=x<0?-1:1,ax=Math.abs(x);
 if(!f)return [0,0,0];
 if(channel==='blink'){
  const dx=(ax-eyeX)/sx,dy=(y-eyeY)/sy;
  const a=fall(dx,.011,.023)*fall(dy,.005,.012);
  // Upper lid travels farther than the lower lid. The textured eye
  // compresses towards a narrow crease, without a painted eyelid overlay.
  return [0,(-dy-.0006)*.75*a*sy*f,0];
 }
 if(channel==='brow'){
  const a=fall((ax-browX)/sx,.014,.031)*fall((y-browY)/sy,.004,.014);
  return [0,.0026*a*sy*f,0];
 }
 if(channel==='smile'){
  const corner=fall((ax-mouthX)/sx,.009,.028)*fall((y-mouthY)/sy,.006,.025);
  const cheek=fall((ax-.049*sx)/sx,.008,.025)*fall((y-mouthY-.023*sy)/sy,.006,.022);
  return [side*.0015*corner*sx*f,(.0052*corner+.0016*cheek)*sy*f,.0012*cheek*f];
 }
 if(channel==='attention'){
  // A small asymmetric brow movement, not independent eyeball rotation.
  const a=fall((ax-browX)/sx,.012,.029)*fall((y-browY)/sy,.003,.014);
  return [0,.0016*a*sy*f*(side===1?1:-.35),0];
 }
 return [0,0,0];
}
// Nonuniform blinks with a quick closing and slower reopening. All expression
// weights are continuous and deliberately subtle; time only advances onscreen.
function blinkAt(t,start,duration=.22){
 const p=(t-start)/duration;
 if(p<=0||p>=1)return 0;
 return p<.36?smooth(p/.36):1-smooth((p-.36)/.64);
}
export function facialWeights(seconds,demo=false){
 const t=Number.isFinite(seconds)?Math.max(0,seconds):0;
 if(demo){
  const c=t%12;
  return {blink:Math.max(blinkAt(c,.65),blinkAt(c,4.25),blinkAt(c,9.1)),smile:.87*pulse(c,1.3,4.5),brow:.8*pulse(c,6.2,2.8),attention:.65*pulse(c,9.4,2.4),jawOpen:.68*pulse(c,3.0,2.4)};
 }
 const c=t%47;
 const blink=Math.max(...[1.8,5.1,9.6,13.2,13.56,18.4,22.3,27.6,31.5,35.2,40.8,44.6].map(s=>blinkAt(c,s)));
 return {blink,smile:.68*pulse(c,6.5,5.3)+.58*pulse(c,29,4.8),brow:.54*pulse(c,14.8,3.8)+.42*pulse(c,38,3.7),attention:.6*pulse(c,20,4.8),jawOpen:.36*pulse(c,7.7,2.4)+.25*pulse(c,30.1,1.8)};
}
export function createFacialMotion(root){
 const meshes=root?.userData?.vesti?.face?.meshes;
 if(!meshes?.length)return null;
 let elapsed=0,demo=false;
 const apply=weights=>{
  const detail=Boolean(root.userData.vesti.face.detail);
  for(const mesh of meshes)for(const name of faceChannels){
   const index=mesh.morphTargetDictionary?.[name];
   if(index!==undefined)mesh.morphTargetInfluences[index]=name==='jawOpen'&&!detail?0:clamp(weights[name]||0);
  }
  updateFaceDetail(root,weights,elapsed,demo);
 };
 return {
  reset(){elapsed=0;apply({})},
  setDemo(value){demo=Boolean(value);this.reset()},
  update(delta){if(!Number.isFinite(delta)||delta<=0)return;elapsed+=Math.min(.1,delta);apply(facialWeights(elapsed,demo))}
 };
}
