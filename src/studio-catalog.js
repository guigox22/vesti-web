// Original modular wardrobe for the Studio avatar creator, not a photo inventory.
import {studioHairLabels} from './studio-config.js?v=28';
import {studioTops} from './studio-tops.js?v=16';
import {studioBottoms,studioFootwear,studioSocks} from './studio-lower.js?v=16';
import {studioAccessories} from './studio-accessories.js?v=16';
import {extraTops,extraBottoms,extraFootwear,extraAccessories} from './studio-expansion.js?v=28';
const allAccessories={...studioAccessories,...extraAccessories};
const piece=(label,color)=>({label,color});
export const studioCatalog=Object.freeze({
 hair:Object.fromEntries(Object.entries(studioHairLabels).map(([id,label])=>[id,piece(label,'#30251f')])),
 top:{tee:piece('Camiseta básica','#b9c9ca'),polo:piece('Camisa polo','#3f7483'),hoodie:piece('Moletom com capuz','#596d80'),...studioTops,...extraTops},
 bottom:{jeans:piece('Calça jeans','#324d60'),chino:piece('Calça chino','#b3a386'),shorts:piece('Bermuda','#65817e'),...studioBottoms,...extraBottoms},
 footwear:{boots:piece('Botas clássicas','#865b42'),casual:piece('Tênis casual','#e2dfd5'),runner:piece('Tênis de corrida','#53677f'),...studioFootwear,...extraFootwear},
 socks:studioSocks,
 accessory:allAccessories
});
export const studioSlots=Object.freeze(['hair','top','bottom','footwear','socks']);
export const studioAccessoryIds=Object.freeze(Object.keys(allAccessories));
export const hideHairFor=ids=>ids.some(id=>allAccessories[id]?.hideHair||id==='cap');
export function sanitizeAccessories(ids){
 const used=new Set();return studioAccessoryIds.filter(id=>{
  if(!Array.isArray(ids)||!ids.includes(id))return false;
  const family=allAccessories[id].family||id;
  if(used.has(family))return false;used.add(family);return true
 });
}
export function toggleAccessory(ids,id){
 if(!Object.hasOwn(allAccessories,id))return sanitizeAccessories(ids);
 if(ids.includes(id))return sanitizeAccessories(ids.filter(x=>x!==id));
 return sanitizeAccessories([...ids.filter(x=>(allAccessories[x]?.family||x)!==(allAccessories[id].family||id)),id])
}
export const studioColorKeys=Object.freeze([...studioSlots,...studioAccessoryIds.map(x=>'acc_'+x)]);
