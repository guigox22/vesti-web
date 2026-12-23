import {normalizeLand} from './home-land.js?v=30';
import {normalizeProgress} from './progression.js?v=30';
// A small, private, account-scoped world. Defaults keep old accounts compatible.
export const PET_COATS=Object.freeze({sable:'Caramelo',cream:'Creme',charcoal:'Cinza'});
export function normalizeWorld(value){
 const name=typeof value?.petName==='string'?value.petName.replace(/[\u0000-\u001f\u007f]/g,'').trim().slice(0,24):'';
 const legacyPet=value?.land===undefined&&typeof value?.petName==='string'&&value.petName.trim().length>0&&Object.hasOwn(PET_COATS,value?.petCoat);
 return {land:normalizeLand(value?.land,{legacyPet}),place:value?.place==='indoor'?'indoor':'outdoor',petName:name||'Meu pet',petCoat:typeof value?.petCoat==='string'&&Object.hasOwn(PET_COATS,value.petCoat)?value.petCoat:'sable',progress:normalizeProgress(value?.progress)};
}
