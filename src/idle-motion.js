// Procedural idle motion for Vesti's existing skeleton. All offsets are
// relative to the original rest quaternion: no accumulated drift or changes
// to saved appearances, positions, scales, or imported third-party rigs.
const tau=Math.PI*2;
const wave=(t,seconds,phase=0)=>Math.sin(t*tau/seconds+phase);
const pulse=(t,start,duration)=>{
 const x=(t-start)/duration;
 return x>0&&x<1?Math.sin(Math.PI*x)**2:0;
};
export function idleAngles(seconds){
 const t=Number.isFinite(seconds)?Math.max(0,seconds):0;
 // Alternate actions in smooth, non-overlapping windows. Different slow
 // periods avoid a perfectly repeated breathing/looking cycle.
 const cycle=t%41;
 const lookLeft=pulse(cycle,3,5),lookRight=pulse(cycle,15,6);
 const stretch=pulse(cycle,25,5),settle=pulse(cycle,34,4);
 const breath=wave(t,4.4),sway=wave(t,11.7);
 return {
  spine:[.006*breath,0,.018*sway],
  chest:[-.010*breath-.022*stretch,0,-.008*sway],
  upperchest:[-.009*breath-.018*stretch,0,0],
  neck:[.007*wave(t,7),.045*(lookLeft-lookRight),-.009*sway],
  head:[.014*wave(t,8.3)-.035*stretch+.025*settle,.19*(lookLeft-lookRight),.025*(lookLeft+lookRight)],
  claviclel:[.012*breath,0,-.016*stretch],
  clavicler:[.012*breath,0,.016*stretch],
  upperarml:[.025*wave(t,9)+.072*stretch,0,-.055*stretch],
  upperarmr:[.025*wave(t,10.3)+.072*stretch,0,.055*stretch],
  forearml:[-.095*stretch-.055*settle,0,0],
  forearmr:[-.095*stretch,0,0],
  handl:[.025*settle,0,0],
  handr:[0,0,.012*wave(t,8)]
 };
}
const key=name=>name.replace(/[^a-z0-9]/gi,'').toLowerCase();
function setEulerQuaternion(q,[x,y,z]){
 const c1=Math.cos(x/2),c2=Math.cos(y/2),c3=Math.cos(z/2),s1=Math.sin(x/2),s2=Math.sin(y/2),s3=Math.sin(z/2);
 return q.set(s1*c2*c3+c1*s2*s3,c1*s2*c3-s1*c2*s3,c1*c2*s3+s1*s2*c3,c1*c2*c3-s1*s2*s3);
}
export function createIdleMotion(root){
 const bones=root?.userData?.vesti?.bones;
 if(!(bones instanceof Map))return null;
 const entries=[...bones].filter(([name])=>Object.hasOwn(idleAngles(0),key(name))).map(([name,{bone,rest}])=>({name:key(name),bone,rest,offset:rest.clone()}));
 let elapsed=0;
 return {
  reset(){elapsed=0;for(const {bone,rest} of entries)bone.quaternion.copy(rest)},
  update(delta){
   if(!Number.isFinite(delta)||delta<=0)return;
   elapsed+=Math.min(delta,.1);
   const angles=idleAngles(elapsed);
   for(const {name,bone,rest,offset} of entries)bone.quaternion.copy(rest).multiply(setEulerQuaternion(offset,angles[name]));
  }
 };
}
