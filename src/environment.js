// Visual ambience only: never turn a daily forecast into an observed condition.
const validDateTime=value=>typeof value==='string'&&/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)&&Number.isFinite(Date.parse(value+'Z'))&&new Date(value+'Z').toISOString().slice(0,16)===value;
export const solarTime=(value,date)=>validDateTime(value)&&value.slice(0,10)===date?value:null;
export function validTimezone(zone){
 if(typeof zone!=='string'||!zone||zone.length>100)return null;
 try{new Intl.DateTimeFormat('en',{timeZone:zone});return zone}catch{return null}
}
function timeParts(date,timezone){
 const parts=Object.fromEntries(new Intl.DateTimeFormat('en-CA',{timeZone:timezone||undefined,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(date).map(p=>[p.type,p.value]));
 return {date:parts.year+'-'+parts.month+'-'+parts.day,minute:Number(parts.hour)*60+Number(parts.minute)};
}
const mins=value=>Number(value.slice(11,13))*60+Number(value.slice(14,16));
export function weatherKind(code){
 if(code===0)return 'clear';
 if(code===1||code===2)return 'partly';
 if(code===3)return 'cloudy';
 if([45,48].includes(code))return 'fog';
 if([51,53,55,56,57,61,63,65,66,67,80,81,82].includes(code))return 'rain';
 if([71,73,75,77,85,86].includes(code))return 'snow';
 if([95,96,99].includes(code))return 'storm';
 return 'unknown';
}
export const phaseLabel={dawn:'Amanhecer',day:'Dia',dusk:'Entardecer',night:'Noite'};
export const weatherLabel={clear:'Céu limpo',partly:'Parcialmente nublado',cloudy:'Nublado',fog:'Nevoeiro',rain:'Chuva',snow:'Neve',storm:'Tempestade',unknown:'Clima indisponível'};
// Local time is calculated for the weather location, not the computer's zone.
// An approximate clock is used only when astronomy data are unavailable.
export function environmentFor(forecast,now=new Date(),fallbackZone='America/Sao_Paulo'){
 const timezone=validTimezone(forecast?.timezone)||validTimezone(fallbackZone);
 const {date,minute}=timeParts(now,timezone);
 const today=forecast?.days?.find(d=>d.date===date),rise=solarTime(today?.sunrise,date),set=solarTime(today?.sunset,date);
 const hasSun=Boolean(rise&&set&&mins(rise)<mins(set));
 let phase;
 if(hasSun){
  const a=mins(rise),b=mins(set);
  phase=Math.abs(minute-a)<=35&&Math.abs(minute-a)<=Math.abs(minute-b)?'dawn':Math.abs(minute-b)<=40?'dusk':minute>=a&&minute<b?'day':'night';
 }else if(forecast?.current?.isDay===0||forecast?.current?.isDay===1){
  phase=forecast.current.isDay===1?'day':'night';
 }else{
  phase=minute>=330&&minute<=390?'dawn':minute>=1050&&minute<=1110?'dusk':minute>390&&minute<1050?'day':'night';
 }
 const weather=weatherKind(forecast?.current?.code);
 return {phase,weather,minute,precise:hasSun||forecast?.current?.isDay===0||forecast?.current?.isDay===1,timezone};
}
// Night lighting is intentionally readable so clothing remains visible.
const lighting={
 day:{sky:0xffffff,ground:0x899486,hemisphere:1.4,keyColor:0xfff5db,key:2.3,fillColor:0xcfe4ff,fill:.75},
 dawn:{sky:0xffe1ca,ground:0x707a87,hemisphere:1.05,keyColor:0xffcb99,key:1.85,fillColor:0x91b9ee,fill:.85},
 dusk:{sky:0xffd3b3,ground:0x657187,hemisphere:1.05,keyColor:0xffb47c,key:1.75,fillColor:0x9ab9ed,fill:.85},
 night:{sky:0xa6c0f8,ground:0x596779,hemisphere:1.0,keyColor:0xc9dafa,key:1.25,fillColor:0x7ca6ec,fill:.75}
};
export function sceneLighting({phase,weather}){
 const base={...(lighting[phase]||lighting.day)};
 if(['cloudy','rain','storm','fog','snow'].includes(weather)){
  base.sky=phase==='night'?0x9cb7da:0xcad7e5;
  base.keyColor=phase==='night'?0xb8d2f3:0xdce5ec;
  base.key*=weather==='storm'?.65:.78;base.hemisphere*=.95;base.fill+=.17;
 }
 return base;
}
// Small, fixed vector paths (not user or API markup).
const icons={
 clear:'M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M19 5l-2 2M7 17l-2 2 M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0',
 moon:'M20 15A9 9 0 0 1 9 4a9 9 0 1 0 11 11Z',
 partly:'M12 3v2m6.36.64-1.4 1.4M21 12h-2M6.64 5.64l1.4 1.4M3 12h2M8 13a4 4 0 0 1 7.8-1.2M8 20a3 3 0 0 1 0-6 4.5 4.5 0 0 1 8.6-1.15A3.6 3.6 0 1 1 18 20Z',
 cloudy:'M6 17a4 4 0 1 1 1-7.87A6 6 0 0 1 18.5 10 3.5 3.5 0 1 1 18.5 17Z',
 fog:'M6 14a3 3 0 0 1 1-6 5 5 0 0 1 10 1 3 3 0 1 1 1 5M3 17h18M6 21h12',
 rain:'M6 14a3 3 0 0 1 1-6 5 5 0 0 1 10 1 3 3 0 1 1 1 5M8 17l-1 3m5-3-1 4m5-4-1 3',
 storm:'M6 14a3 3 0 0 1 1-6 5 5 0 0 1 10 1 3 3 0 1 1 1 5M13 14l-4 4h4l-2 4',
 snow:'M6 14a3 3 0 0 1 1-6 5 5 0 0 1 10 1 3 3 0 1 1 1 5M8 17v1m4 1v1m4-3v1',
 unknown:'M9 9a3 3 0 1 1 4 3c-1 .6-1 1-1 2m0 4h.01M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0'
};
export const environmentIcon=({phase,weather})=>icons[phase==='night'&&['clear','partly'].includes(weather)?'moon':weather]||icons.unknown;
