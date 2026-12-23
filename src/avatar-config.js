import {studioCatalog,studioSlots,studioAccessoryIds,studioColorKeys,sanitizeAccessories} from './studio-catalog.js?v=16';
import {isStudioPreset,studioHairLabels,compactStudio} from './studio-config.js?v=15';
import {compactFace} from './face-customization.js?v=15';
// Pure avatar catalog and configuration helpers (no WebGL dependency).
export const basePalette=Object.freeze({top:'#ccc6bb',bottom:'#697d8c',footwear:'#946035'});
export const variantPalette=Object.freeze({
 hair:{original:'#35291f',short:'#35291f',buzz:'#35291f',quiff:'#35291f',wavy:'#35291f',long:'#35291f',pony:'#35291f'},
 top:{tee:basePalette.top,polo:'#47737c',hoodie:'#838e92'},
 bottom:{jeans:basePalette.bottom,chino:'#a28e73',shorts:'#788668'},
 footwear:{boots:basePalette.footwear,casual:'#e0e2dd',runner:'#596f88'}
});
export const studioPalette=Object.freeze(Object.fromEntries(studioSlots.map(slot=>[slot,Object.freeze(Object.fromEntries([...Object.entries(studioCatalog[slot]).map(([id,entry])=>[id,entry.color]),...(slot==='hair'?[['original','#30251f']]:[])]))])));
export const slotsForPreset=preset=>isStudioPreset(preset)?studioSlots:variantSlots;
export const accessoriesForPreset=preset=>isStudioPreset(preset)?studioAccessoryIds:accessoryOptions;
export const colorKeysForPreset=preset=>isStudioPreset(preset)?studioColorKeys:variantSlots;
export const paletteForPreset=preset=>isStudioPreset(preset)?studioPalette:variantPalette;
export const accessoryOptions=Object.freeze(['glasses','watch','necklace','cap','backpack']);
export const variantSlots=Object.freeze(Object.keys(variantPalette));
export function defaultCustomization(preset){
 return {hair:preset==='vesti_studio_female'?'longwave':preset==='vesti_studio'?'short':preset==='vesti_female'?'long':'original',top:'tee',bottom:'jeans',footwear:preset==='vesti_female'||isStudioPreset(preset)?'casual':'boots',accessories:[],colors:{}};
}
export function sanitizeCustomization(preset,data){
 const result=defaultCustomization(preset);
 for(const slot of slotsForPreset(preset)){
  if(Object.hasOwn(paletteForPreset(preset)[slot],data?.[slot])&&!((preset==='vesti_female'||isStudioPreset(preset))&&slot==='hair'&&data[slot]==='original'))result[slot]=data[slot];
  if(slot==='socks'&&result.socks==='none')delete result.socks;
 }
 for(const slot of colorKeysForPreset(preset))if(isHex(data?.colors?.[slot]))result.colors[slot]=data.colors[slot];
 if(result.hair==='original'&&result.colors.hair)result.hair='short';
 result.accessories=isStudioPreset(preset)?sanitizeAccessories(data?.accessories):accessoryOptions.filter(option=>Array.isArray(data?.accessories)&&data.accessories.includes(option));
 const face=compactFace(data?.face);if(face)result.face=face;
 const studio=isStudioPreset(preset)?compactStudio(data?.studio):undefined;if(studio)result.studio=studio;
 return result;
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
