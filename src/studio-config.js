// Options for the original procedural Studio characters only. Keys are stable
// snapshot values; labels and colors are presentation. Neutral is omitted
// from persistence so the first Studio's existing looks remain compatible.
export const isStudioPreset=p=>p==='vesti_studio'||p==='vesti_studio_female';
export const studioHairLabels=Object.freeze({
 short:'Curto modelado',buzz:'Raspado',quiff:'Topete',wavy:'Ondulado curto',long:'Longo',pony:'Rabo de cavalo',
 bald:'Sem cabelo',sidepart:'Repartido de lado',pixie:'Pixie',bob:'Chanel',curly:'Cacheado',afro:'Afro',bun:'Coque',braids:'Duas tranças',longwave:'Longo ondulado',fringe:'Franja',fade:'Degradê texturizado',undercut:'Undercut',slickback:'Penteado para trás',mohawk:'Moicano',coils:'Crespo definido',locs:'Locs',spacebuns:'Coques duplos',highpony:'Rabo de cavalo alto',curtain:'Franja cortina',shoulderwaves:'Ondas nos ombros'
});
export const studioOptions=Object.freeze({
 skin:{label:'Tom de pele',options:{original:'Padrão',porcelain:'Porcelana',fair:'Clara',peach:'Pêssego',olive:'Oliva',tan:'Bronzeada',brown:'Marrom',deep:'Retinta'}},
 lips:{label:'Cor dos lábios',options:{original:'Natural',rose:'Rosado',coral:'Coral',red:'Vermelho',berry:'Vinho',nude:'Nude'}},
 brow:{label:'Cor das sobrancelhas',options:{original:'Padrão',hair:'Igual ao cabelo',dark:'Escura',blond:'Loura',red:'Ruiva',gray:'Grisalha'}},
 beard:{label:'Barba e bigode',options:{none:'Sem barba',mustache:'Bigode',goatee:'Cavanhaque',short:'Barba curta',stubble:'Barba por fazer',full:'Barba cheia',pointed:'Barba pontuda',boxed:'Barba quadrada',mutton:'Costeletas',handlebar:'Bigode curvado',vandyke:'Van Dyke'}},
 beardTone:{label:'Cor da barba',options:{hair:'Igual ao cabelo',dark:'Preta',blond:'Loura',red:'Ruiva',gray:'Grisalha'}},
 freckles:{label:'Sardas',options:{none:'Sem sardas',light:'Leves',full:'Marcadas'}},
 earrings:{label:'Brincos',options:{none:'Sem brincos',stud:'Pontos de luz',hoop:'Argolas'}}
});
export const studioDefaults=()=>({skin:'original',lips:'original',brow:'original',beard:'none',beardTone:'hair',freckles:'none',earrings:'none'});
export const studioSkinColors=Object.freeze({original:'#c98b63',porcelain:'#f2c5a8',fair:'#e4af88',peach:'#d99b77',olive:'#b58c64',tan:'#a8714b',brown:'#815136',deep:'#523126'});
export const studioLipColors=Object.freeze({original:'#77443b',rose:'#b65d72',coral:'#b86047',red:'#a63241',berry:'#71354f',nude:'#986b59'});
export const studioBrowColors=Object.freeze({original:'#4a322a',dark:'#292122',blond:'#af8150',red:'#8e402a',gray:'#8d929a'});
export const studioEyeColors=Object.freeze({original:'#385666',castanho:'#513523',avela:'#8a683d',verde:'#4f7954',azul:'#4381ac',cinza:'#7c929c'});
export function sanitizeStudio(value){
 const result=studioDefaults();for(const [key,field] of Object.entries(studioOptions))if(Object.hasOwn(field.options,value?.[key]))result[key]=value[key];return result
}
export function compactStudio(value){
 const defaults=studioDefaults(),clean=sanitizeStudio(value);return Object.keys(clean).some(k=>clean[k]!==defaults[k])?clean:undefined
}
export function canonicalStudio(value){
 if(value===undefined)return studioDefaults();
 if(!value||typeof value!=='object'||Array.isArray(value))return null;
 for(const [k,v] of Object.entries(value))if(!Object.hasOwn(studioOptions,k)||!Object.hasOwn(studioOptions[k].options,v))return null;
 return sanitizeStudio(value)
}
