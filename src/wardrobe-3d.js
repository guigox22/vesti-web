// A wardrobe photograph is a reference, not a generated mesh. Each link names
// an existing geometry shared by both bundled Vesti avatars.
const entry=(slot,variants)=>Object.freeze(variants.map(([variant,label])=>Object.freeze({slot,variant,label})));
const catalog=Object.freeze({
 'Parte de cima':entry('top',[['tee','Camiseta'],['polo','Polo'],['hoodie','Moletom']]),
 'Agasalho':entry('top',[['hoodie','Moletom']]),
 'Parte de baixo':entry('bottom',[['jeans','Jeans'],['chino','Calça chino'],['shorts','Bermuda']]),
 'Calçado':entry('footwear',[['boots','Botas'],['casual','Tênis casual'],['runner','Tênis esportivo']]),
 'Acessório':entry('accessory',[['glasses','Óculos'],['watch','Relógio'],['necklace','Colar'],['cap','Boné'],['backpack','Mochila']])
});
export const optionsForCategory=category=>Object.hasOwn(catalog,category)?catalog[category]:[];
export function normalizeRepresentation(category,value){
 if(value?.version!==1)return null;
 const match=optionsForCategory(category).find(x=>x.slot===value.slot&&x.variant===value.variant);
 return match?{version:1,slot:match.slot,variant:match.variant}:null;
}
export function representationFor(category,variant){
 const match=optionsForCategory(category).find(x=>x.variant===variant);
 return match?{version:1,slot:match.slot,variant:match.variant}:null;
}
export function representationLabel(item){
 const link=normalizeRepresentation(item?.category,item?.representation);
 return link?optionsForCategory(item.category).find(x=>x.variant===link.variant).label:'Sem equivalente 3D';
}
// Manual preferences are never mutated. Linked coat wins the single top slot;
// accessories merge by mesh type without duplicating a geometry.
export function resolveWardrobeOutfit(manual,items,colorOf){
 const config={...manual,colors:{...manual.colors},accessories:[...manual.accessories]};
 if(manual.face)config.face={...manual.face};
 if(manual.studio)config.studio={...manual.studio};
 const sources={},accessorySources={},statuses=[];
 const sorted=[...items].filter(Boolean).sort((a,b)=>Number(a.category==='Agasalho')-Number(b.category==='Agasalho'));
 for(const item of sorted){
  const link=normalizeRepresentation(item.category,item.representation);
  const status={item,link,state:link?'applied':'unlinked'};statuses.push(status);
  if(!link)continue;
  const {slot,variant}=link;
  const group=slot==='accessory'?accessorySources:sources,key=slot==='accessory'?variant:slot;
  if(group[key])group[key].state='replaced';
  group[key]=status;
  if(slot==='accessory'){
   if(!config.accessories.includes(variant))config.accessories.push(variant);
  }else{
   config[slot]=variant;
   const color=colorOf(item);
   if(typeof color==='string'&&/^#[a-f0-9]{6}$/i.test(color))config.colors[slot]=color;
   else delete config.colors[slot];
  }
 }
 return {config,sources,accessorySources,statuses};
}
