// Catalog IDs are stable. Prices are proposals in integer BRL cents.
// Actual charge comes from the server-side catalog, never browser input.
export const PREMIUM_PRODUCTS=Object.freeze({
 neonPulse:Object.freeze({name:'Neon Pulse',price:1490,color:'#37f1ec',accent:'#756bff',description:'Streetwear tecnológico com trilhas de luz ciano e violeta pulsantes.',pieces:Object.freeze({top:'lux_neon_jacket',bottom:'lux_neon_cargo',footwear:'lux_neon_sneakers'})}),
 solarRegal:Object.freeze({name:'Solar Regal',price:1990,color:'#ffcb66',accent:'#fff0b5',description:'Sobretudo imperial, alfaiataria e botas com detalhes de ouro solar.',pieces:Object.freeze({top:'lux_solar_coat',bottom:'lux_solar_pants',footwear:'lux_solar_boots'})}),
 prismDream:Object.freeze({name:'Prism Dream',price:1790,color:'#e19cff',accent:'#76f1f1',description:'Moletom prismático, saia iridescente e tênis de plataforma iluminados.',pieces:Object.freeze({top:'lux_prism_hoodie',bottom:'lux_prism_skirt',footwear:'lux_prism_platform'})}),
 starRider:Object.freeze({name:'Star Rider',price:2290,color:'#8aaaff',accent:'#e9eaff',description:'Jaqueta cósmica, calça de órbita e visor estrelado animado.',pieces:Object.freeze({top:'lux_star_jacket',bottom:'lux_star_pants',accessory:'lux_star_visor'})})
});
const byPiece=new Map(Object.entries(PREMIUM_PRODUCTS).flatMap(([product,p])=>Object.values(p.pieces).map(id=>[id,product])));
export const premiumProductFor=id=>byPiece.get(id)||null;
export const isPremium=id=>typeof id==='string'&&id.startsWith('lux_');
export const hasPremium=(id,owned)=>!isPremium(id)||Boolean(premiumProductFor(id)&&owned?.has(premiumProductFor(id)));
export function restrictPremium(config,owned=new Set()){
 const c={...config,colors:{...config.colors},accessories:[...(config.accessories||[])]};
 for(const [slot,base] of Object.entries({hair:'short',top:'tee',bottom:'jeans',footwear:'casual',socks:'none'}))if(!hasPremium(c[slot],owned)){c[slot]=base;delete c.colors[slot]}
 c.accessories=c.accessories.filter(id=>hasPremium(id,owned));
 for(const key of Object.keys(c.colors))if(key.startsWith('acc_lux_')&&!hasPremium(key.slice(4),owned))delete c.colors[key];
 return c;
}
export function dressPremium(config,product,toggleAccessory){
 const p=PREMIUM_PRODUCTS[product];if(!p)return config;
 const c={...config,colors:{...config.colors},accessories:[...config.accessories]};
 for(const [slot,id] of Object.entries(p.pieces)){
  if(slot==='accessory'){c.accessories=toggleAccessory(c.accessories,id);if(!c.accessories.includes(id))c.accessories=toggleAccessory(c.accessories,id);delete c.colors['acc_'+id]}
  else{c[slot]=id;delete c.colors[slot]}
 }
 return c;
}
export const formatBRL=cents=>new Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL'}).format(cents/100);
export const normalizePremiumInventory=value=>new Set((Array.isArray(value)?value:[]).filter(id=>typeof id==='string'&&Object.hasOwn(PREMIUM_PRODUCTS,id)));
