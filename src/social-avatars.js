import {animatePremium} from './studio-expansion.js?v=29';
import {walkAngles} from './explore-motion.js?v=30';
import {createAvatarRewards} from './avatar-rewards.js?v=30';
import {createStudioWalkRig} from './studio-walk-rig.js?v=22';
import {publicAppearance} from './social-online.js?v=30';
function nameTag(THREE,name){
 const canvas=document.createElement('canvas');canvas.width=512;canvas.height=112;const ctx=canvas.getContext('2d');
 ctx.fillStyle='#152c34e8';ctx.beginPath();ctx.roundRect(4,4,504,104,38);ctx.fill();
 ctx.fillStyle='#a5e6cb';ctx.beginPath();ctx.arc(43,56,11,0,Math.PI*2);ctx.fill();
 ctx.fillStyle='#fff';ctx.font='bold 38px system-ui';ctx.textBaseline='middle';ctx.textAlign='center';ctx.fillText(name,279,58,426);
 const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;
 const material=new THREE.SpriteMaterial({map:texture,transparent:true,depthTest:true,depthWrite:false});
 const sprite=new THREE.Sprite(material);sprite.scale.set(1.75,.38,1);sprite.position.y=2.65;
 return {sprite,dispose(){texture.dispose();material.dispose()}};
}
export function createSocialAvatars(THREE,scene,model,variant,{tag=name=>nameTag(THREE,name)}={}){
 const actors=new Map();
 function remove(code){const a=actors.get(code);if(!a)return;actors.delete(code);a.root.remove(a.label.sprite);a.label.dispose();a.fx.dispose();a.rig.dispose();scene.remove(a.root);variant.releaseVesti(a.root);model.releaseStylizedAvatar(a.root)}
 function make(peer){
  const c=publicAppearance(peer.appearance),root=model.createStylizedAvatar(c.preset);variant.prepareVesti(root);
  variant.setVestiVariants(root,c.manual);variant.setVestiColors(root,c.manual.colors);model.applyStylizedAppearance(root,c.manual);
  root.scale.set(1+c.shape/100,c.height/100,1+c.shape/100);
  const rig=createStudioWalkRig(THREE,root),fx=createAvatarRewards(THREE,root);fx.set(c.effect);
  // Owned prism pin is a separate cosmetic on the chest.
  if(c.pin){const chest=root.getObjectByName('chest');const pin=new THREE.Mesh(new THREE.OctahedronGeometry(.05),new THREE.MeshStandardMaterial({color:0x7cf4da,emissive:0x155a4e}));pin.scale.z=.45;pin.position.set(-.16,.028,.20);chest?.add(pin)}
  const label=tag(peer.nickname);root.add(label.sprite);root.position.set(peer.x,0,peer.z);root.rotation.y=peer.yaw;scene.add(root);
  return {root,rig,fx,label,target:peer,key:JSON.stringify([peer.nickname,c]),phase:0,blend:0,lastWave:null,wave:0};
 }
 function sync(peers){
  const codes=new Set(peers.map(p=>p.code));for(const code of actors.keys())if(!codes.has(code))remove(code);
  for(const p of peers){
   const key=JSON.stringify([p.nickname,publicAppearance(p.appearance)]);let a=actors.get(p.code);
   if(a&&a.key!==key){remove(p.code);a=null}
   if(!a){a=make(p);actors.set(p.code,a)}
   a.target=p;if(p.wave!==null&&p.wave!==a.lastWave){a.lastWave=p.wave;a.wave=1.65}
  }
 }
 function update(dt,reduced=false){
  for(const a of actors.values()){
   const p=a.target,r=a.root,k=reduced?1:1-Math.exp(-6*dt);
   const dx=p.x-r.position.x,dz=p.z-r.position.z,dist=Math.hypot(dx,dz),f=dist>5?1:k;
   r.position.x+=dx*f;r.position.z+=dz*f;
   r.rotation.y+=Math.atan2(Math.sin(p.yaw-r.rotation.y),Math.cos(p.yaw-r.rotation.y))*k;
   a.phase+=dist*f*2*Math.PI/1.35;a.blend+=(Math.min(1,dist*3+(p.moving?.35:0))-a.blend)*k;
   a.wave=Math.max(0,a.wave-dt);const pose=walkAngles(a.phase,a.blend,reduced,['skirt','midiskirt','miniskirt','lux_prism_skirt'].includes(p.appearance.manual.bottom));
   if(a.wave>0&&!reduced)pose.armR=-2.1+.32*Math.sin(a.wave*18);
   r.position.y=pose.bob;a.rig.apply(pose);a.fx.update(dt,reduced);animatePremium(r,dt,reduced);
  }
 }
 return {sync,update,clear(){for(const code of actors.keys())remove(code)},get size(){return actors.size}};
}
