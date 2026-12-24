import {normalizeLand} from './home-land.js?v=36';
import {normalizeProgress,levelInfo} from './progression.js?v=36';
// Pet habitat is upgraded with coins; account experience unlocks selectable breeds.
export const PET_COATS=Object.freeze({sable:'Caramelo',cream:'Creme',charcoal:'Cinza'});
export const PET_BREEDS=Object.freeze(Object.fromEntries([
 ['mixed','Vira-lata caramelo',5],['shihTzu','Shih Tzu',10],['beagle','Beagle',15],['pug','Pug',20],['corgi','Corgi',25],['husky','Husky',30],['golden','Golden retriever',40],['dalmatian','Dálmata',50],['shepherd','Pastor-alemão',65],['poodle','Poodle',80],['samoyed','Samoieda',100]
].map(([id,name,level])=>[id,Object.freeze({name,level})])));
export function hasDog(world){return Boolean(world?.land?.pet>0&&(world?.legacyPetAccess===true||levelInfo(world?.progress).level>=5))}
export function availableBreeds(world){return hasDog(world)?Object.keys(PET_BREEDS).filter(id=>id==='mixed'||levelInfo(world.progress).level>=PET_BREEDS[id].level):[]}
export function normalizeWorld(value){
 const name=typeof value?.petName==='string'?value.petName.replace(/[\u0000-\u001f\u007f]/g,'').trim().slice(0,24):'';
 const legacyPet=value?.land===undefined&&typeof value?.petName==='string'&&value.petName.trim().length>0&&Object.hasOwn(PET_COATS,value?.petCoat);
 const land=normalizeLand(value?.land,{legacyPet}),progress=normalizeProgress(value?.progress);
 // A purchased pet from old versions is retained. New habitats do not bypass level 5.
 const legacyPetAccess=land.pet>0&&(value?.legacyPetAccess===true||(value?.estateVersion!==2&&(legacyPet||value?.land?.pet>0)));
 const world={estateVersion:2,land,legacyPetAccess,place:value?.place==='indoor'?'indoor':'outdoor',petName:name||'Meu pet',petCoat:typeof value?.petCoat==='string'&&Object.hasOwn(PET_COATS,value.petCoat)?value.petCoat:'sable',progress};
 world.petBreed=availableBreeds(world).includes(value?.petBreed)?value.petBreed:'mixed';
 return world
}
export function selectPetBreed(world,id){return availableBreeds(world).includes(id)?{...world,petBreed:id}:world}
