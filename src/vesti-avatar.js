import * as THREE from 'three';
import {hideHairFor,studioColorKeys} from './studio-catalog.js?v=28';

// Both bundled avatars share a tagged, skinned modular wardrobe.
// The neutral UV-aligned albedos preserve fabric details when changing colours.
import {basePalette,variantSlots,isHex} from './avatar-config.js?v=28';
export {basePalette,variantPalette,paletteForPreset,accessoryOptions,variantSlots,defaultCustomization,sanitizeCustomization,isHex,colorFromName,itemColor} from './avatar-config.js?v=28';
export function setVestiVariants(root,config){
 for(const {object,slot,choice} of root?.userData.vesti?.variants||[]){
  if(slot==='head')object.visible=choice===(config.hair==='original'?'original':'scalp');
  else if(slot==='hair')object.visible=config.hair===choice&&!(root.userData.stylized&&hideHairFor(config.accessories));
  else if(slot==='extension')object.visible=choice===config.bottom&&config.footwear!=='boots';
  else if(slot==='accessory')object.visible=config.accessories.includes(choice);
  else object.visible=(slot==='socks'?config.socks||'none':config[slot])===choice;
 }
}
let textures={},texturesPromise=null;
export async function loadVestiTints(){
 if(!texturesPromise)texturesPromise=Promise.all(Object.keys(basePalette).map(async category=>{
  const texture=await new THREE.TextureLoader().loadAsync(new URL('./assets/tints/'+category+'.jpg',import.meta.url).href);
  texture.flipY=false;texture.colorSpace=THREE.SRGBColorSpace;
  texture.wrapS=texture.wrapT=THREE.RepeatWrapping;texture.anisotropy=4;
  return [category,texture];
 })).then(entries=>{textures=Object.fromEntries(entries);return textures}).catch(err=>{texturesPromise=null;throw err});
 return texturesPromise;
}
export function prepareVesti(root){
 const materials=[],cache=new Map(),bones=new Map(),variants=[];
 root.traverse(o=>{
  if(o.isBone)bones.set(o.name.replace(/[^a-zA-Z0-9_]/g,''),{bone:o,rest:o.quaternion.clone()});
  const {vesti_category:category,vesti_variant_slot:slot,vesti_variant:choice}=o.userData;
  if(slot)variants.push({object:o,slot,choice});
  if(!o.isMesh)return;
  if(!(root.userData.stylized?studioColorKeys:variantSlots).includes(category))return;
  const adapt=m=>{
   const name=String(m.name||'');
   const fabric=/^(04|05|06)\s/.test(name),ribbing=/^08\s/.test(name)||/Ribana|Gola polo/.test(name),modular=name.startsWith('TINT_'+category.toUpperCase()+' |');
   if(!fabric&&!ribbing&&!modular)return m;
   const key=category+':'+m.uuid;
   if(cache.has(key))return cache.get(key);
   const copy=root.userData.stylized?m:m.clone();cache.set(key,copy);
   materials.push({category,material:copy,originalColor:m.color.clone(),originalMap:m.map,ribbing,fabric,lastMap:m.map});
   return copy;
  };
  o.material=Array.isArray(o.material)?o.material.map(adapt):adapt(o.material);
 });
 root.userData.vesti={materials,bones,variants};
 return root;
}
export function setVestiColors(root,colors){
 for(const e of root?.userData.vesti?.materials||[]){
  const value=colors[e.category],m=e.material;
  if(isHex(value)){
   m.color.set(value);
   if(e.ribbing)m.color.multiplyScalar(.79);
   if(e.fabric)m.map=textures[e.category]||e.originalMap;
  }else{m.color.copy(e.originalColor);m.map=e.originalMap}
  if(e.lastMap!==m.map){m.needsUpdate=true;e.lastMap=m.map}
 }
}
export function setVestiPose(root,active){
 const bones=root?.userData.vesti?.bones;if(!bones)return;
 const rotations=active?{forearmL:[-.40,0,0],upper_armL:[0,0,-.13],forearmR:[-.17,0,0]}:{};
 for(const [name,{bone,rest}] of bones){
  bone.quaternion.copy(rest);
  const move=rotations[name];
  if(move)bone.quaternion.multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(...move,'XYZ')));
 }
 root.updateMatrixWorld(true);
}
export function releaseVesti(root){
 for(const e of root?.userData.vesti?.materials||[])e.material.dispose();
}
