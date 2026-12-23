import {isStudioPreset,canonicalStudio,compactStudio} from './studio-config.js?v=15';
import {canonicalFace,compactFace} from './face-customization.js?v=15';
// Versioned look appearance. Compatible only with the bundled Vesti geometry revision.
import {paletteForPreset,slotsForPreset,accessoriesForPreset,colorKeysForPreset,isHex,itemColor} from './avatar-config.js?v=16';
import {resolveWardrobeOutfit} from './wardrobe-3d.js?v=15';

export const LOOK_VERSION=2, LEGACY_LOOK_VERSION=1, MODEL_REVISION='vesti-avatar-01-v05', STUDIO_MODEL_REVISION='vesti-studio-v01';
export const STUDIO_FEMALE_REVISION='vesti-studio-female-v01';
const revisionFor=preset=>preset==='vesti_studio_female'?STUDIO_FEMALE_REVISION:preset==='vesti_studio'?STUDIO_MODEL_REVISION:MODEL_REVISION;
const record=value=>value!==null&&typeof value==='object'&&!Array.isArray(value);
const validPreset=preset=>preset==='vesti'||preset==='vesti_female'||isStudioPreset(preset);
function canonicalConfig(preset,value){
 if(!record(value)||!record(value.colors)||!Array.isArray(value.accessories))return null;
 const result={};
 for(const slot of slotsForPreset(preset)){
  if(slot==='socks'&&(value.socks===undefined||value.socks==='none'))continue;
  if(typeof value[slot]!=='string'||!Object.hasOwn(paletteForPreset(preset)[slot],value[slot]))return null;
  result[slot]=value[slot];
 }
 if((preset==='vesti_female'||isStudioPreset(preset))&&result.hair==='original')return null;
 if(Object.entries(value.colors).some(([slot,color])=>!colorKeysForPreset(preset).includes(slot)||!isHex(color)))return null;
 if(result.hair==='original'&&value.colors.hair)return null;
 if(value.accessories.some(x=>!accessoriesForPreset(preset).includes(x))||new Set(value.accessories).size!==value.accessories.length)return null;
 result.accessories=accessoriesForPreset(preset).filter(x=>value.accessories.includes(x));
 result.colors={};for(const slot of colorKeysForPreset(preset))if(Object.hasOwn(value.colors,slot))result.colors[slot]=value.colors[slot].toLowerCase();
 const face=canonicalFace(value.face);if(!face)return null;
 const nonNeutral=compactFace(face);if(nonNeutral)result.face=nonNeutral;
 const studio=canonicalStudio(value.studio);if(!studio||(!isStudioPreset(preset)&&value.studio!==undefined))return null;const extras=compactStudio(studio);if(extras)result.studio=extras;
 return result;
}
function slider(value,min,max){
 if(!['string','number'].includes(typeof value)||String(value).trim()==='')return null;
 const numeric=Number(value);
 return Number.isInteger(numeric)&&numeric>=min&&numeric<=max?numeric:null;
}
// Called on save, using only the selections captured for this look. Effective
// geometry is saved too so future incompatibilities can be detected, not hidden.
function selectableItems(items){
 if(!Array.isArray(items))return false;
 const singles=new Set(['Parte de cima','Parte de baixo','Calçado','Agasalho']),seen=new Set();
 return items.every(item=>{
  if(item?.category==='Acessório')return true;
  if(!singles.has(item?.category)||seen.has(item.category))return false;
  seen.add(item.category);return true;
 });
}
export function createLookAppearance(settings,items){
 const {preset,animation}=settings||{},shape=slider(settings?.shape,-8,8),height=slider(settings?.height,90,110);
 const manual=validPreset(preset)?canonicalConfig(preset,settings.manual):null;
 if(!manual||shape===null||height===null||!['idle','vesti_pose'].includes(animation)||!selectableItems(items))throw Error('Configuração de personagem incompatível com um look completo.');
 const effective=canonicalConfig(preset,resolveWardrobeOutfit(manual,items,itemColor).config);
 if(!effective)throw Error('Combinação 3D inválida.');
 return {version:manual.face||manual.studio?LOOK_VERSION:LEGACY_LOOK_VERSION,modelRevision:revisionFor(preset),preset,shape,height,animation,manual,effective};
}
// Old/unknown/inconsistent appearance never blocks the library: its historical
// pieces remain usable. Exact restoration is only advertised after verification.
export function verifiedAppearance(look){
 const a=look?.appearance;
 if(!record(a)||![LEGACY_LOOK_VERSION,LOOK_VERSION].includes(a.version)||!validPreset(a.preset)||a.modelRevision!==revisionFor(a.preset))return null;
 try{
  const rebuilt=createLookAppearance(a,look.items),saved=canonicalConfig(a.preset,a.effective);
  if(!saved||rebuilt.version!==a.version||JSON.stringify(rebuilt.effective)!==JSON.stringify(saved))return null;
  return rebuilt;
 }catch{return null}
}
export function appearanceStatus(look){
 if(verifiedAppearance(look))return 'complete';
 return look?.appearance==null?'legacy':'incompatible';
}
