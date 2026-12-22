import * as THREE from 'three';

// The bundled Vesti avatar has three independent garment categories.
// The neutral UV-aligned albedos preserve fabric details when changing colours.
export const basePalette=Object.freeze({top:'#ccc6bb',bottom:'#697d8c',footwear:'#946035'});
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
 const materials=[],cache=new Map(),bones=new Map();
 root.traverse(o=>{
  if(o.isBone)bones.set(o.name.replace(/[^a-zA-Z0-9_]/g,''),{bone:o,rest:o.quaternion.clone()});
  if(!o.isMesh)return;
  const category=o.userData.vesti_category;
  if(!Object.hasOwn(basePalette,category))return;
  const adapt=m=>{
   const name=String(m.name||'');
   const fabric=/^(04|05|06)\s/.test(name),ribbing=/^08\s/.test(name);
   if(!fabric&&!ribbing)return m;
   const key=category+':'+m.uuid;
   if(cache.has(key))return cache.get(key);
   const copy=m.clone();cache.set(key,copy);
   materials.push({category,material:copy,originalColor:m.color.clone(),originalMap:m.map,ribbing,lastMap:m.map});
   return copy;
  };
  o.material=Array.isArray(o.material)?o.material.map(adapt):adapt(o.material);
 });
 root.userData.vesti={materials,bones};
 return root;
}
export function setVestiColors(root,colors){
 for(const e of root?.userData.vesti?.materials||[]){
  const value=colors[e.category],m=e.material;
  if(isHex(value)){
   m.color.set(value);
   if(e.ribbing)m.color.multiplyScalar(.79);
   else m.map=textures[e.category]||e.originalMap;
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
