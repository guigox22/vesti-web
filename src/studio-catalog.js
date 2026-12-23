// Original modular wardrobe for the Studio avatar creator, not a photo inventory.
import {studioHairLabels} from './studio-config.js?v=15';
import {studioTops} from './studio-tops.js?v=16';
import {studioBottoms,studioFootwear,studioSocks} from './studio-lower.js?v=16';
import {studioAccessories} from './studio-accessories.js?v=16';
const piece=(label,color)=>({label,color});
export const studioCatalog=Object.freeze({
 hair:Object.fromEntries(Object.entries(studioHairLabels).map(([id,label])=>[id,piece(label,'#30251f')])),
 top:{tee:piece('Camiseta básica','#b9c9ca'),polo:piece('Camisa polo','#3f7483'),hoodie:piece('Moletom com capuz','#596d80'),...studioTops},
 bottom:{jeans:piece('Calça jeans','#324d60'),chino:piece('Calça chino','#b3a386'),shorts:piece('Bermuda','#65817e'),...studioBottoms},
 footwear:{boots:piece('Botas clássicas','#865b42'),casual:piece('Tênis casual','#e2dfd5'),runner:piece('Tênis de corrida','#53677f'),...studioFootwear},
 socks:studioSocks,
 accessory:studioAccessories
});
export const studioSlots=Object.freeze(['hair','top','bottom','footwear','socks']);
export const studioAccessoryIds=Object.freeze(Object.keys(studioAccessories));
export const hideHairFor=ids=>ids.some(id=>studioAccessories[id]?.hideHair||id==='cap');
export function sanitizeAccessories(ids){
 const used=new Set();return studioAccessoryIds.filter(id=>{
  if(!Array.isArray(ids)||!ids.includes(id))return false;
  const family=studioAccessories[id].family||id;
  if(used.has(family))return false;used.add(family);return true
 });
}
export function toggleAccessory(ids,id){
 if(!Object.hasOwn(studioAccessories,id))return sanitizeAccessories(ids);
 if(ids.includes(id))return sanitizeAccessories(ids.filter(x=>x!==id));
 return sanitizeAccessories([...ids.filter(x=>(studioAccessories[x]?.family||x)!==(studioAccessories[id].family||id)),id])
}
export const studioColorKeys=Object.freeze([...studioSlots,...studioAccessoryIds.map(x=>'acc_'+x)]);
