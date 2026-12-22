import * as THREE from 'three';

// Both bundled avatars share a tagged, skinned modular wardrobe.
// The neutral UV-aligned albedos preserve fabric details when changing colours.
export const basePalette=Object.freeze({top:'#ccc6bb',bottom:'#697d8c',footwear:'#946035'});
export const variantPalette=Object.freeze({
 hair:{original:'#35291f',short:'#35291f',buzz:'#35291f',quiff:'#35291f',wavy:'#35291f',long:'#35291f',pony:'#35291f'},
 top:{tee:basePalette.top,polo:'#47737c',hoodie:'#838e92'},
 bottom:{jeans:basePalette.bottom,chino:'#a28e73',shorts:'#788668'},
 footwear:{boots:basePalette.footwear,casual:'#e0e2dd',runner:'#596f88'}
});
export const accessoryOptions=Object.freeze(['glasses','watch','necklace','cap','backpack']);
export const variantSlots=Object.freeze(Object.keys(variantPalette));
export function defaultCustomization(preset){
 return {hair:preset==='vesti_female'?'long':'original',top:'tee',bottom:'jeans',footwear:preset==='vesti_female'?'casual':'boots',accessories:[],colors:{}};
}
export function sanitizeCustomization(preset,data){
 const result=defaultCustomization(preset);
 for(const slot of variantSlots){
  if(Object.hasOwn(variantPalette[slot],data?.[slot])&&!(preset==='vesti_female'&&slot==='hair'&&data[slot]==='original'))result[slot]=data[slot];
  if(isHex(data?.colors?.[slot]))result.colors[slot]=data.colors[slot];
 }
 if(result.hair==='original'&&result.colors.hair)result.hair='short';
 result.accessories=accessoryOptions.filter(option=>Array.isArray(data?.accessories)&&data.accessories.includes(option));
 return result;
}
export function setVestiVariants(root,config){
 for(const {object,slot,choice} of root?.userData.vesti?.variants||[]){
  if(slot==='head')object.visible=choice===(config.hair==='original'?'original':'scalp');
  else if(slot==='hair')object.visible=config.hair===choice;
  else if(slot==='extension')object.visible=choice===config.bottom&&config.footwear!=='boots';
  else if(slot==='accessory')object.visible=config.accessories.includes(choice);
  else object.visible=config[slot]===choice;
 }
}
const namedColors=Object.freeze({
 branco:'#eeeae3',preto:'#24262a',azul:'#385987','azul marinho':'#26384e',
 'azul claro':'#91adc6',verde:'#436b52','verde escuro':'#294f39',
 cinza:'#8b9293',bege:'#c6b99a',areia:'#c6b99a',vermelho:'#a63c35',
 marrom:'#714e35',caramelo:'#b6804d',rosa:'#ce8f9b',amarelo:'#d7b337',
 roxo:'#79549b',laranja:'#ce813d',vinho:'#773442',creme:'#e7dfc7'
});
export function isHex(value){return typeof value==='string'&&/^#[a-f0-9]{6}$/i.test(value)}
export function colorFromName(value){if(isHex(value))return value;const key=String(value||'').trim().toLowerCase();return Object.hasOwn(namedColors,key)?namedColors[key]:null}
export function itemColor(item){return isHex(item?.previewColor)?item.previewColor:colorFromName(item?.color)}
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
  if(!o.isMesh)return;
  const {vesti_category:category,vesti_variant_slot:slot,vesti_variant:choice}=o.userData;
  if(slot)variants.push({object:o,slot,choice});
  if(!variantSlots.includes(category))return;
  const adapt=m=>{
   const name=String(m.name||'');
   const fabric=/^(04|05|06)\s/.test(name),ribbing=/^08\s/.test(name)||/Ribana|Gola polo/.test(name),modular=name.startsWith('TINT_'+category.toUpperCase()+' |');
   if(!fabric&&!ribbing&&!modular)return m;
   const key=category+':'+m.uuid;
   if(cache.has(key))return cache.get(key);
   const copy=m.clone();cache.set(key,copy);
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
