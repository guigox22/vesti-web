import {solarTime,validTimezone} from './environment.js?v=11';
// Pure, deterministic outfit suggestions. No wardrobe data leaves the device.
const fold=value=>String(value??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
const validNumber=(value,min,max)=>typeof value==='number'&&Number.isFinite(value)&&value>=min&&value<=max;
const dateValid=value=>typeof value==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(value)&&Number.isFinite(Date.parse(value))&&new Date(value).toISOString().slice(0,10)===value;
export const localDate=(d=new Date())=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
export function nextDates(start=localDate(),count=7){
 if(!dateValid(start))return [];
 return Array.from({length:Math.min(7,Math.max(0,count))},(_,i)=>{const d=new Date(start+'T00:00:00Z');d.setUTCDate(d.getUTCDate()+i);return d.toISOString().slice(0,10)});
}
export function forecastURL(latitude,longitude){
 if(!validNumber(latitude,-90,90)||!validNumber(longitude,-180,180))throw Error('Localização inválida.');
 const params=new URLSearchParams({latitude:String(latitude),longitude:String(longitude),current:'temperature_2m,apparent_temperature,weather_code,is_day',daily:'temperature_2m_min,temperature_2m_max,precipitation_probability_max,weather_code,sunrise,sunset',timezone:'auto',forecast_days:'7',temperature_unit:'celsius'});
 return 'https://api.open-meteo.com/v1/forecast?'+params;
}
export function weatherDescription(code){
 if(code===0)return 'Céu limpo';
 if(code===1||code===2)return 'Parcialmente nublado';
 if(code===3)return 'Nublado';
 if(code===45||code===48)return 'Nevoeiro';
 if([51,53,55,56,57].includes(code))return 'Garoa';
 if([61,63,65,66,67].includes(code))return 'Chuva';
 if([71,73,75,77,85,86].includes(code))return 'Neve';
 if([80,81,82].includes(code))return 'Pancadas de chuva';
 if([95,96,99].includes(code))return 'Tempestade';
 return 'Condição não informada';
}
const codeValid=value=>validNumber(value,0,99)&&Number.isInteger(value);
export function normalizeForecast(payload){
 const daily=payload?.daily,current=payload?.current;
 if(!Array.isArray(daily?.time))throw Error('Previsão sem datas.');
 const days=[],seen=new Set();
 for(const [i,date] of daily.time.slice(0,7).entries()){
  const min=daily.temperature_2m_min?.[i],max=daily.temperature_2m_max?.[i],rain=daily.precipitation_probability_max?.[i],code=daily.weather_code?.[i];
  if(!dateValid(date)||seen.has(date)||!validNumber(min,-90,65)||!validNumber(max,-90,65)||min>max)continue;
  seen.add(date);days.push({date,min,max,rain:validNumber(rain,0,100)?rain:null,code:codeValid(code)?code:null,sunrise:solarTime(daily.sunrise?.[i],date),sunset:solarTime(daily.sunset?.[i],date)});
 }
 days.sort((a,b)=>a.date.localeCompare(b.date));
 if(!days.length)throw Error('Previsão sem temperaturas válidas.');
 const now=validNumber(current?.temperature_2m,-90,65)?{temp:current.temperature_2m,feels:validNumber(current.apparent_temperature,-90,75)?current.apparent_temperature:null,code:codeValid(current.weather_code)?current.weather_code:null,isDay:current.is_day===0||current.is_day===1?current.is_day:null}:null;
 return {days,current:now,timezone:validTimezone(payload.timezone)};
}
export function climateFor(day){
 if(!day||!validNumber(day.min,-90,65)||!validNumber(day.max,-90,65)||day.min>day.max)return {type:'unknown',rain:false,text:'Sem previsão: sugestões baseadas apenas nas peças e na ocasião.'};
 const rain=(day.rain??0)>=50||[51,53,55,56,57,61,63,65,66,67,80,81,82,95,96,99].includes(day.code);
 const type=day.max<=18||day.min<=12?'cold':day.min<=17&&day.max>=25?'variable':day.max>=28&&day.min>=18?'hot':'mild';
 const notes={cold:'Priorize peças mais quentes.',variable:'Temperatura varia ao longo do dia: considere levar uma camada extra.',hot:'Priorize peças de verão e opções mais leves.',mild:'Priorize peças versáteis e de meia-estação.'};
 return {type,rain,text:notes[type]+(rain?' Há chance de chuva: considere guarda-chuva e calçado adequado.':'')};
}
const preferences={
 rotina:['casual','streetwear','elegante'],
 trabalho:['social','elegante','casual'],
 evento:['elegante','social','casual'],
 passeio:['casual','streetwear','esportivo'],
 esporte:['esportivo','casual','streetwear']
};
const coreSlots=[['Parte de cima','Agasalho'],['Parte de baixo'],['Calçado']];
const labels=['Parte de cima','Parte de baixo','Calçado'];
const variant=item=>item.representation?.version===1?item.representation.variant:null;
const seasonScore=(item,type)=>{
 const season=fold(item.season);
 if(type==='unknown')return 0;
 if(season==='todas')return 3;
 if(type==='hot')return {'verao':9,'meia-estacao':2,'inverno':-10}[season]??0;
 if(type==='cold')return {'inverno':9,'meia-estacao':3,'verao':-8}[season]??0;
 if(type==='variable')return {'meia-estacao':9,'inverno':3,'verao':1}[season]??0;
 return {'meia-estacao':8,'verao':2,'inverno':1}[season]??0;
};
function itemScore(item,climate,occasion){
 const style=fold(item.style),rank=preferences[occasion].indexOf(style),v=variant(item);
 let score=seasonScore(item,climate.type)+(rank>=0?[8,5,3][rank]:-2);
 if(climate.type==='hot'){
  if(v==='hoodie'||item.category==='Agasalho')score-=12;
  if(['tee','polo','shorts'].includes(v))score+=4;
 }else if(climate.type==='cold'){
  if(v==='hoodie'||item.category==='Agasalho')score+=7;
  if(v==='shorts')score-=10;
  if(['jeans','chino'].includes(v))score+=3;
 }else if(climate.type==='variable'&&v==='shorts')score-=2;
 if(v==='shorts'&&['trabalho','evento'].includes(occasion))score-=5;
 if(v==='runner'&&occasion==='esporte')score+=4;
 return score;
}
const neutral=new Set(['preto','branco','cinza','bege','marrom','azul marinho','off white','areia','creme']);
function cohesion(items){
 const colors=items.map(i=>fold(i.color)).filter(c=>c&&c!=='sem cor');
 // A small tie-break, not a claim about color accuracy or fabric.
 const seasons=new Set(items.map(i=>fold(i.season)));
 return colors.filter(c=>neutral.has(c)).length*.25-(seasons.has("inverno")&&seasons.has("verao")?5:0);
}
function accessoryScore(item,climate,occasion){
 const v=variant(item);let score=itemScore(item,climate,occasion);
 if(v==='glasses'&&climate.type==='hot'&&!climate.rain&&['rotina','passeio'].includes(occasion))score+=7;
 if(v==='watch'&&['trabalho','evento'].includes(occasion))score+=7;
 if(v==='cap'&&['passeio','esporte'].includes(occasion)&&climate.type==='hot')score+=5;
 if(v==='cap'&&['trabalho','evento'].includes(occasion))score-=8;
 return score;
}
const compare=(a,b)=>b.score-a.score||a.key.localeCompare(b.key);
export function recommendOutfits(wardrobe,day,occasion='rotina',limit=3){
 occasion=Object.hasOwn(preferences,occasion)?occasion:'rotina';
 const climate=climateFor(day),items=Array.isArray(wardrobe)?wardrobe.filter(i=>i&&typeof i.id==='string'&&i.id):[];
 const rank=(item,score)=>({item,score,key:item.id});
 const slots=coreSlots.map(categories=>items.filter(i=>categories.includes(i.category)).map(i=>rank(i,itemScore(i,climate,occasion))).sort(compare).slice(0,8));
 const missing=labels.filter((_,index)=>!slots[index].length);
 if(slots.every(s=>!s.length))return {climate,missing,outfits:[]};
 const candidates=[];
 for(const a of slots[0].length?slots[0]:[null])for(const b of slots[1].length?slots[1]:[null])for(const c of slots[2].length?slots[2]:[null]){
  const selected=[a,b,c].filter(Boolean),pieces=selected.map(x=>x.item),key=JSON.stringify(pieces.map(x=>x.id));
  candidates.push({pieces,key,score:selected.reduce((sum,x)=>sum+x.score,0)+cohesion(pieces),missing:[...missing]});
 }
 candidates.sort(compare);
 const chosen=[],available=[...candidates],count=Math.min(3,Math.max(0,Number.isInteger(limit)?limit:3));
 while(available.length&&chosen.length<count){
  // Prefer meaningful variation when scores are close, but never invent pieces.
  const adjusted=available.map((candidate,index)=>({candidate,index,score:candidate.score-(chosen.length?Math.max(...chosen.map(other=>candidate.pieces.filter(p=>other.pieces.some(o=>o.id===p.id)).length))*3:0),key:candidate.key})).sort(compare)[0];
  const [candidate]=available.splice(adjusted.index,1);chosen.push(candidate);
 }
 const accessories=items.filter(i=>i.category==='Acessório').map(i=>rank(i,accessoryScore(i,climate,occasion))).filter(x=>x.score>=7).sort(compare);
 return {climate,missing,outfits:chosen.map((candidate,index)=>{
  const accessory=accessories.length?accessories[index%Math.min(3,accessories.length)].item:null;
  const pieces=accessory?[...candidate.pieces,accessory]:candidate.pieces;
  return {items:pieces,missing:candidate.missing,unlinked:pieces.filter(i=>!variant(i)).length};
 })};
}
