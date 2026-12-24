// Local, single-player rules. Game sessions are ephemeral; only earned progress
// is persisted. All targets use the park's existing collision geometry.
import {canStand,SPAWN} from './explore-motion.js?v=32';
const freezePoints=points=>Object.freeze(points.map(([x,z])=>Object.freeze({x,z})));
const crystalPoints=freezePoints([[0,-2],[0,-6],[0,7],[-4,2],[4,2],[-6,-1],[6,-1],[-3,-5],[6,7],[-6,8],[8,-3],[-1,9]]);
const circuitPoints=freezePoints([[0,6],[5,2],[6,-2],[0,-5],[-5,0],[-4,3],[0,2.6]]);
const gardenPoints=freezePoints([[-2,3],[2,3],[-2,-3],[2,-3]]);
const fishingPoints=freezePoints([[-3.1,-5.8],[-5.9,-2.9],[-8.7,-5.8],[-5.9,-8.8]]);
const deliveryPoints=Object.freeze([
 {x:0,z:5,dropX:6,dropZ:1},{x:6,z:1,dropX:0,dropZ:-4},
 {x:0,z:-4,dropX:-6,dropZ:1},{x:-6,z:1,dropX:0,dropZ:8},
 {x:0,z:8,dropX:2,dropZ:2}
].map(Object.freeze));
const auroraPoints=freezePoints([[0,8],[8,-2],[-7,5],[7,7],[-3,-8],[8,0],[-8,0],[6,-7],[-6,7],[0,0]]);
export const MISSIONS=Object.freeze({
 crystals:Object.freeze({title:'Caça aos Cristais',icon:'◆',description:'Explore o parque e encontre 6 cristais brilhantes antes que o tempo acabe.',goal:6,seconds:80,maxCoins:58,speed:2.65,instruction:'Caminhe até os cristais para coletá-los.',unit:'cristais'}),
 circuit:Object.freeze({title:'Circuito Vesti',icon:'⚑',description:'Passe por 7 portais na ordem certa e tente bater seu recorde.',goal:7,seconds:55,maxCoins:65,speed:3.55,instruction:'Atravesse o portal dourado. Siga a rota em ordem.',unit:'portais'}),
 garden:Object.freeze({title:'Jardim em Flor',icon:'✿',description:'Encontre 4 canteiros, aproxime-se e regue cada planta para fazer o jardim florescer.',goal:4,seconds:null,maxCoins:44,speed:2.55,instruction:'Aproxime-se de um canteiro e toque em Regar (ou use Espaço).',unit:'canteiros'}),
 fishing:Object.freeze({title:'Pesca de Precisão',icon:'◈',description:'Domine a fisgada e controle a linha em capturas de várias etapas.',goal:4,seconds:100,maxCoins:100,speed:2.75,instruction:'Vá até um ponto de pesca, lance e recolha na zona verde.',unit:'peixes'}),
 delivery:Object.freeze({title:'Logística Expressa',icon:'▣',description:'Retire, registre e entregue cargas com prazo de transporte individual.',goal:5,seconds:95,maxCoins:110,speed:3.05,instruction:'Pegue a encomenda e leve-a ao destino indicado.',unit:'entregas'}),
 aurora:Object.freeze({title:'Rally Aurora',icon:'✧',description:'Corrida técnica com checkpoints, portais de ritmo e medalhas por precisão.',goal:10,seconds:39,maxCoins:150,speed:4.15,instruction:'Atravesse os 10 portais em ordem, o mais rápido que puder.',unit:'portais',expert:true}),
 mining:Object.freeze({title:'Mina de Relíquias',icon:'◈',description:'Extraia minerais com precisão, gerencie a mochila e refine sua carga na central.',goal:4,seconds:95,maxCoins:88,speed:3.1,instruction:'Encontre um veio mineral e prepare a broca.',unit:'minérios'}),
 repair:Object.freeze({title:'Rede de Energia',icon:'ϟ',description:'Reative torres do parque memorizando códigos de energia cada vez mais complexos.',goal:3,seconds:95,maxCoins:90,speed:3.15,instruction:'Procure uma estação e memorize o código.',unit:'torres'}),
 drones:Object.freeze({title:'Patrulha de Drones',icon:'✣',description:'Localize drones em movimento, mantenha o sinal travado e conduza cada um à estação de resgate.',goal:3,seconds:90,maxCoins:75,speed:3.2,instruction:'Aproxime-se do drone e sincronize o sinal.',unit:'drones'})
});
export const validMission=mode=>typeof mode==='string'&&Object.hasOwn(MISSIONS,mode);
export const validRoundId=id=>typeof id==='string'&&/^[a-zA-Z0-9-]{1,80}$/.test(id);
export const portalMode=mode=>mode==='circuit'||mode==='aurora';
export const actionMode=mode=>['garden','fishing','delivery','mining','repair','drones'].includes(mode);
export const targetRadius=mode=>mode==='garden'||mode==='fishing'||mode==='delivery'?1.35:portalMode(mode)?1.05:.80;
export const FISH_WINDOW=Object.freeze({start:1.35,end:2.05,limit:2.6});
export function fishingTiming(mission){
 if(mission?.mode!=='fishing'||!Number.isFinite(mission.castAt))return null;
 if(mission.rules===2)return skillTiming(mission);
 const elapsed=Math.max(0,mission.elapsed-mission.castAt);
 return {elapsed,percent:Math.min(100,elapsed/FISH_WINDOW.limit*100),ready:elapsed>=FISH_WINDOW.start&&elapsed<=FISH_WINDOW.end};
}
export function createMission(mode,id,random=Math.random,options){
 if(!validMission(mode)||!validRoundId(id))throw Error('Missão inválida.');
 if((options&&ACTIVE_MISSIONS.includes(mode))||mode==='mining'||mode==='repair'||mode==='drones')return createAdvancedMission(mode,id,random,options||{});
 const def=MISSIONS[mode];
 let points=Array.from(mode==='crystals'?crystalPoints:mode==='circuit'?circuitPoints:mode==='garden'?gardenPoints:mode==='fishing'?fishingPoints:mode==='delivery'?deliveryPoints:auroraPoints);
 if(mode==='crystals'){
  for(let i=points.length-1;i>0;i--){const r=random(),j=Math.max(0,Math.min(i,Math.floor((Number.isFinite(r)?r:0)*(i+1))));[points[i],points[j]]=[points[j],points[i]]}
  points=points.slice(0,def.goal);
 }
 if(points.length!==def.goal||points.some(p=>!canStand(p.x,p.z)||(mode==='delivery'&&!canStand(p.dropX,p.dropZ))))throw Error('Rota inválida.');
 return {mode,id,targets:points.map((p,i)=>({...p,id:i,done:false})),count:0,elapsed:0,finished:false,success:false,carrying:false,castAt:null,misses:0,feedback:''};
}
export function availableTargets(mission){
 if(!mission||mission.finished)return [];
 if(mission.rules===2)return advancedTargets(mission);
 const pending=mission.targets.filter(p=>!p.done);
 if(portalMode(mission.mode))return pending.slice(0,1);
 if(mission.mode==='delivery'){
  const p=pending[0];return p?[mission.carrying?{...p,x:p.dropX,z:p.dropZ}:p]:[];
 }
 return pending;
}
export function nearestTarget(mission,position){
 if(!position||!Number.isFinite(position.x)||!Number.isFinite(position.z))return null;
 let target=null,distance=Infinity;
 for(const p of availableTargets(mission)){const d=Math.hypot(p.x-position.x,p.z-position.z);if(d<distance){target=p;distance=d}}
 return target?{target,distance}:null;
}
export function stepMission(mission,position,delta=0,{interact=false}={}){
 if(!mission||mission.finished)return mission;
 if(mission.rules===2)return stepAdvanced(mission,position,delta,arguments[3]||{});
 const def=MISSIONS[mission.mode];if(!def)return mission;
 const dt=Number.isFinite(delta)?Math.max(0,Math.min(delta,.25)):0;
 const elapsed=def.seconds===null?Math.min(3600,mission.elapsed+dt):Math.min(def.seconds,mission.elapsed+dt);
 if(def.seconds!==null&&elapsed>=def.seconds)return {...mission,elapsed,finished:true};
 let updated=elapsed===mission.elapsed?mission:{...mission,elapsed};
 const next=nearestTarget(updated,position),near=next&&next.distance<=targetRadius(mission.mode);
 if(mission.mode==='fishing'){
  const timing=fishingTiming(updated);
  if(timing&&(!near||timing.elapsed>FISH_WINDOW.limit))return {...updated,castAt:null,misses:updated.misses+1,feedback:'O peixe escapou. Lance novamente.'};
  if(!near||!interact)return updated;
  if(!timing)return {...updated,castAt:elapsed,feedback:'Linha lançada. Espere a zona verde!'};
  if(!timing.ready)return {...updated,castAt:null,misses:updated.misses+1,feedback:'Ainda não! Tente novamente.'};
  updated={...updated,castAt:null,feedback:'Peixe capturado!'};
 }else if(mission.mode==='delivery'){
  if(!near||!interact)return updated;
  if(!mission.carrying)return {...updated,carrying:true,feedback:'Encomenda recolhida! Vá ao destino.'};
  updated={...updated,carrying:false,feedback:'Entrega realizada!'};
 }else if(!near||(actionMode(mission.mode)&&!interact))return updated;
 const targets=mission.targets.map(p=>p.id===next.target.id?{...p,done:true}:p),count=mission.count+1,success=count===def.goal;
 return {...updated,elapsed,targets,count,success,finished:success};
}
export function missionReward(mission){
 if(!mission?.finished||!validMission(mission.mode))return {coins:0,xp:0};
 if(mission.rules===2)return advancedReward(mission);
 const {mode,success}=mission,def=MISSIONS[mode];
 const n=Math.max(0,Math.min(def.goal,Number.isSafeInteger(mission.count)?mission.count:0)),complete=success&&n===def.goal;
 if(mode==='crystals')return {coins:8*n+(complete?10:0),xp:12*n+(complete?20:0)};
 if(!complete)return {coins:0,xp:0};
 if(mode==='garden')return {coins:44,xp:65};
 if(mode==='fishing')return {coins:100,xp:135};
 if(mode==='delivery')return {coins:110,xp:145};
 if(mode==='aurora'){
  const time=Number.isFinite(mission.elapsed)?mission.elapsed:def.seconds;
  const bonus=time<=34.5?30:time<=36?15:0;
  return {coins:120+bonus,xp:170+bonus};
 }
 const speedBonus=Math.max(0,Math.min(15,Math.floor((def.seconds-(Number.isFinite(mission.elapsed)?mission.elapsed:def.seconds))/2)));
 return {coins:50+speedBonus,xp:80+speedBonus};
}
export const missionStart=()=>({...SPAWN});
export function timeLabel(seconds){
 const secs=Math.max(0,Math.ceil(Number.isFinite(seconds)?seconds:0));return Math.floor(secs/60)+':'+String(secs%60).padStart(2,'0');
}

// Arcade season 2. Archived activities keep their identifiers and records.
export const ACTIVE_MISSIONS=Object.freeze(['fishing','delivery','aurora','mining','repair','drones']);
export const DIFFICULTIES=Object.freeze([
 {name:'Iniciante',level:1},{name:'Veterano',level:10},{name:'Especialista',level:25},{name:'Elite',level:50},{name:'Mestre',level:75}
].map(Object.freeze));
export const difficultyFor=level=>DIFFICULTIES.reduce((out,d,i)=>level>=d.level?i:out,0);
const clip=(n,a,b)=>Math.max(a,Math.min(b,n));
const safeLevel=n=>Number.isSafeInteger(n)?clip(n,1,10001):1;
const TUNING={
 fishing:{goals:[3,4,4,5,6],times:[66,85,95,120,145],coins:[48,64,70,88,105],xp:[100,130,140,165,185],speed:3.0,radius:1.35},
 delivery:{goals:[3,3,4,4,5],times:[91,89,115,112,145],coins:[48,51,72,80,95],xp:[122,135,155,175,200],speed:3.4,radius:1.35},
 aurora:{goals:[10,11,12,13,14],times:[39,48,54,60,69],coins:[48,60,70,82,93],xp:[90,110,135,151,170],speed:4.15,radius:1.05},
 mining:{goals:[4,5,6,7,8],times:[75,90,107,122,145],coins:[49,62,74,84,101],xp:[125,140,158,176,200],speed:3.2,radius:1.35},
 repair:{goals:[3,3,4,4,5],times:[58,58,87,99,125],coins:[41,48,69,81,98],xp:[110,125,150,165,188],speed:3, radius:1.4},
 drones:{goals:[3,3,4,4,5],times:[78,80,98,105,135],coins:[40,46,68,75,92],xp:[110,125,142,165,185],speed:3.25,radius:1.4}
};
export function arcadeSpec(mode,level=1,selectedTier=difficultyFor(level)){
 if(!ACTIVE_MISSIONS.includes(mode))return MISSIONS[mode]||null;
 level=safeLevel(level);const unlocked=difficultyFor(level),tier=clip(Number.isInteger(selectedTier)?selectedTier:unlocked,0,unlocked),t=TUNING[mode];
 // No retroactive XP changes: only new earnings slow 15%, then gradually
 // slow a little more; practicing easier tiers yields less than current tier.
 const practice=1-.11*(unlocked-tier),xpFactor=.85/Math.min(1.65,1+(level-1)*.008);
 return {...MISSIONS[mode],tier,level,difficulty:DIFFICULTIES[tier].name,goal:t.goals[tier],seconds:t.times[tier],
  maxCoins:Math.round(t.coins[tier]*practice),maxXP:Math.round(t.xp[tier]*xpFactor*practice),
  speed:t.speed,radius:mode==='aurora'?t.radius-tier*.055:t.radius,fishSteps:3+Math.floor(tier/2),mineSteps:2+Math.floor(tier/3),
  capacity:tier>=3?2:3,codeLength:3+tier,codeRounds:tier>=2?2:1,carryLimit:32-tier*1.5,lockTime:2.2+tier*.65};
}
export const missionSpec=m=>m?.rules===2?arcadeSpec(m.mode,m.playerLevel,m.tier):MISSIONS[m?.mode];
export const missionRadius=m=>missionSpec(m)?.radius??targetRadius(m?.mode);
const fishSpots=freezePoints([[-3.1,-5.8],[-5.9,-2.9],[-8.7,-5.8],[-5.9,-8.8],[-3.7,-7.9],[-8,-3.7]]);
const extraGates=freezePoints([[0,4.8],[6,4],[-4,1],[0,-3]]);
const scanStops=freezePoints([[-6,7],[7,-6],[0,8],[7,1],[-2.8,-9]]);
const oreSpots=freezePoints([[2,3],[6,7],[8,-3],[0,-6],[-6,1],[-3,6],[-1,9],[6,-1],[1,-8],[-6,8]]);
const towers=freezePoints([[0,6],[6,-1],[-4,2],[0,-5],[-6,8],[8,-3]]);
const droneSites=Object.freeze([{x:0,z:6,dropX:5,dropZ:3},{x:6,z:-1,dropX:0,dropZ:-4},{x:-4,z:2,dropX:-6,dropZ:7},{x:0,z:-5,dropX:2,dropZ:2},{x:-5.5,z:8.2,dropX:0,dropZ:4}].map(Object.freeze));
const depot=Object.freeze({x:0,z:2.6,id:-1,refinery:true});
const rand=(random,max)=>{const r=random();return Math.min(max-1,Math.max(0,Math.floor((Number.isFinite(r)?r:0)*max)))};
function shuffled(points,random){const arr=[...points];for(let i=arr.length-1;i>0;i--){const j=rand(random,i+1);[arr[i],arr[j]]=[arr[j],arr[i]]}return arr}
function createAdvancedMission(mode,id,random,{level=1,tier}={}){
 const spec=arcadeSpec(mode,level,tier),n=spec.goal;
 let points=mode==='fishing'?shuffled(fishSpots,random).slice(0,n):mode==='aurora'?[...auroraPoints,...extraGates.slice(0,n-10)]:mode==='mining'?shuffled(oreSpots,random).slice(0,n):mode==='repair'?shuffled(towers,random).slice(0,n):mode==='drones'?shuffled(droneSites,random).slice(0,n):deliveryPoints.map((p,i)=>({...p,scanX:scanStops[i].x,scanZ:scanStops[i].z}));
 if(mode==='delivery'){const offset=rand(random,points.length);points=points.slice(offset).concat(points.slice(0,offset)).slice(0,n)}
 if(points.length!==n||points.some(p=>!canStand(p.x,p.z)||(mode==='delivery'&&(!canStand(p.dropX,p.dropZ)||!canStand(p.scanX,p.scanZ)))||(mode==='drones'&&!canStand(p.dropX,p.dropZ))))throw Error('Rota avançada inválida.');
 return {rules:2,mode,id,playerLevel:spec.level,tier:spec.tier,targets:points.map((p,i)=>({...p,id:i,done:false,extracted:false,phase:rand(random,5),code:mode==='repair'?Array.from({length:spec.codeLength},()=>rand(random,4)):null,code2:mode==='repair'&&spec.codeRounds>1?Array.from({length:spec.codeLength},()=>rand(random,4)):null})),
  count:0,elapsed:0,finished:false,success:false,carrying:false,cargoStage:'pickup',carrySince:null,castAt:null,skillStep:0,skillTarget:null,oreHold:0,codeAt:null,codeIndex:0,codeTarget:null,codeRound:0,droneLock:0,lockActive:false,misses:0,feedback:''};
}
function advancedTargets(m){
 if(m.finished)return [];
 const pending=m.targets.filter(p=>!p.done);
 if(m.mode==='aurora'||m.mode==='repair')return pending.slice(0,1);
 if(m.mode==='drones'){const p=pending[0];return p?[m.carrying?{...p,x:p.dropX,z:p.dropZ,landing:true}:{...p,...dronePosition(m,p)}]:[]}
 if(m.mode==='delivery'){
  const p=pending[0];if(!p)return [];
  return [m.cargoStage==='scan'?{...p,x:p.scanX,z:p.scanZ,scan:true}:m.cargoStage==='drop'?{...p,x:p.dropX,z:p.dropZ}:p]
 }
 if(m.mode==='mining'){
  const unmined=pending.filter(p=>!p.extracted);
  if(m.oreHold>=missionSpec(m).capacity||!unmined.length)return m.oreHold?[depot]:[];
  if(m.castAt!==null)return unmined.filter(p=>p.id===m.skillTarget);
  return m.oreHold?[...unmined,depot]:unmined;
 }
 if(m.mode==='fishing'&&m.castAt!==null)return pending.filter(p=>p.id===m.skillTarget);
 return pending;
}
export function skillTiming(m){
 if(!m||!Number.isFinite(m.castAt))return null;
 const spec=missionSpec(m),p=m.targets.find(p=>p.id===m.skillTarget),elapsed=Math.max(0,m.elapsed-m.castAt);
 if(!p||!spec)return null;
 const limit=m.mode==='fishing'?3.65:m.mode==='delivery'?2.6:2.85,center=(m.mode==='fishing'?1.55:1.15)+(p.phase||0)*.15+(m.skillStep%3)*.14;
 const width=Math.max(.33,.82-spec.tier*.105);
 const start=clip(center-width/2,.18,limit-width-.12),end=start+width;
 return {elapsed,limit,start,end,percent:clip(elapsed/limit*100,0,100),startPercent:start/limit*100,endPercent:end/limit*100,ready:elapsed>=start&&elapsed<=end,step:m.skillStep+1,total:m.mode==='fishing'?spec.fishSteps:m.mode==='mining'?spec.mineSteps:1};
}
export const CODE_SYMBOLS=Object.freeze(['▲','●','◆','■']);
export function repairStatus(m){
 if(m?.rules!==2||m.mode!=='repair'||m.codeAt===null)return null;
 const spec=missionSpec(m),target=m.targets.find(p=>p.id===m.codeTarget);if(!target)return null;
 const reveal=Math.max(2.3,3.7-spec.tier*.34),show=m.elapsed-m.codeAt<reveal,code=m.codeRound===1?target.code2:target.code,reverse=m.tier>=2&&m.codeRound===1;
 return {show,code,answer:reverse?[...code].reverse():code,reverse,round:m.codeRound+1,rounds:spec.codeRounds,index:m.codeIndex,length:code.length,remaining:Math.max(0,reveal-(m.elapsed-m.codeAt))};
}
export function gateOpen(m,p=availableTargets(m)[0]){
 if(m?.rules!==2||m.mode!=='aurora'||!p||m.tier===0||(p.id+1)%3!==0)return true;
 const period=3.2,phase=(m.elapsed+(p.phase||0)*.38)%period;
 return phase<Math.max(1.05,2.2-m.tier*.25);
}
export function missionSpeed(m){
 const spec=missionSpec(m);if(!spec)return 2.35;
 if(m.rules!==2)return spec.speed;
 if(m.mode==='delivery'&&m.carrying)return spec.speed*.87;
 if(m.mode==='drones'&&m.carrying)return spec.speed*.85;
 if(m.mode==='mining'&&m.oreHold)return spec.speed*(1-.055*m.oreHold);
 return spec.speed
}
export function dronePosition(m,p){
 const speed=.70+m.tier*.24,angle=m.elapsed*speed+p.phase*1.3,r=.75+m.tier*.12;
 const x=p.x+Math.cos(angle)*r,z=p.z+Math.sin(angle)*r;
 return canStand(x,z)?{x,z}:{x:p.x,z:p.z}
}
export function droneStatus(m){return m?.mode==='drones'?{active:m.lockActive,percent:Math.min(100,Math.round(m.droneLock/missionSpec(m).lockTime*100)),escorting:m.carrying}:null}
function advancedDone(m,target,feedback,patch={}){
 const targets=m.targets.map(p=>p.id===target.id?{...p,done:true}:p),count=targets.filter(p=>p.done).length,success=count===missionSpec(m).goal;
 return {...m,...patch,targets,count,success,finished:success,feedback}
}
function stepAdvanced(m,position,delta,{interact=false,codeKey=null}={}){
 const spec=missionSpec(m),dt=Number.isFinite(delta)?clip(delta,0,.25):0,elapsed=Math.min(spec.seconds,m.elapsed+dt);
 if(elapsed>=spec.seconds)return {...m,elapsed,finished:true};
 let u=elapsed===m.elapsed?m:{...m,elapsed},next=nearestTarget(u,position),near=next&&next.distance<=missionRadius(u),p=next?.target;
 if(m.mode==='aurora'){
  if(!near||!gateOpen(u,p))return u;
  return advancedDone(u,p,'Checkpoint confirmado!')
 }
 if(m.mode==='drones'){
  if(u.carrying){if(!near||!interact)return u;return advancedDone(u,p,'Drone resgatado!',{carrying:false,lockActive:false,droneLock:0})}
  if(u.lockActive&&!near)return {...u,lockActive:false,droneLock:0,misses:u.misses+1,feedback:'Sinal perdido. Aproxime-se e sincronize novamente.'};
  if(u.lockActive&&near){const lock=u.droneLock+dt;if(lock>=spec.lockTime)return {...u,droneLock:spec.lockTime,lockActive:false,carrying:true,feedback:'Sinal conectado. Guie o drone à plataforma.'};return {...u,droneLock:lock}}
  if(near&&interact)return {...u,lockActive:true,droneLock:0,feedback:'Mantenha-se próximo do drone em movimento.'};
  return u
 }
 if(m.mode==='delivery'){
  if(u.carrying&&elapsed-u.carrySince>spec.carryLimit)return {...u,carrying:false,cargoStage:'pickup',carrySince:null,castAt:null,skillTarget:null,misses:u.misses+1,feedback:'Prazo da carga expirou. Retire outra no ponto inicial.'};
  const timing=skillTiming(u);
  if(timing&&(!near||timing.elapsed>timing.limit))return {...u,castAt:null,skillTarget:null,misses:u.misses+1,feedback:'Leitura cancelada. Tente novamente.'};
  if(!near||!interact)return u;
  if(!u.carrying)return {...u,carrying:true,cargoStage:'scan',carrySince:elapsed,feedback:'Carga recolhida. Passe pelo leitor.'};
  if(u.cargoStage==='scan'){
   if(!timing)return {...u,castAt:elapsed,skillTarget:p.id,skillStep:0,feedback:'Carregando o leitor. Confirme na zona verde.'};
   if(!timing.ready)return {...u,castAt:null,skillTarget:null,misses:u.misses+1,feedback:'Leitura inválida. Repita.'};
   return {...u,cargoStage:'drop',castAt:null,skillTarget:null,feedback:'Carga registrada. Entregue no destino!'}
  }
  return advancedDone(u,p,'Entrega confirmada!',{carrying:false,cargoStage:'pickup',carrySince:null})
 }
 if(m.mode==='repair'){
  const status=repairStatus(u);
  if(status&&!near)return {...u,codeAt:null,codeIndex:0,codeTarget:null,codeRound:0,misses:u.misses+1,feedback:'Estação desconectada. Reinicie o código.'};
  if(!near)return u;
  if(!status&&interact)return {...u,codeAt:elapsed,codeIndex:0,codeTarget:p.id,codeRound:0,feedback:'Memorize a sequência.'};
  if(!status||status.show||!Number.isInteger(codeKey)||codeKey<0||codeKey>3)return u;
  if(codeKey!==status.answer[status.index])return {...u,codeAt:elapsed,codeIndex:0,misses:u.misses+1,feedback:'Código incorreto. Tente novamente.'};
  if(status.index+1<status.length)return {...u,codeIndex:status.index+1,feedback:'Pulso confirmado.'};
  if(u.codeRound+1<spec.codeRounds)return {...u,codeAt:elapsed,codeIndex:0,codeRound:u.codeRound+1,feedback:'Primeiro circuito reativado. Complete o código inverso.'};
  return advancedDone(u,p,'Estação restaurada!',{codeAt:null,codeIndex:0,codeTarget:null,codeRound:0})
 }
 if(m.mode==='mining'&&p?.refinery&&near&&interact&&!Number.isFinite(u.castAt)){
  const targets=u.targets.map(t=>t.extracted?{...t,done:true}:t),count=targets.filter(t=>t.done).length,success=count===spec.goal;
  return {...u,targets,count,success,finished:success,oreHold:0,feedback:'Carga refinada!'}
 }
 const timing=skillTiming(u);
 if(timing&&(!near||p?.id!==u.skillTarget||timing.elapsed>timing.limit))return {...u,castAt:null,skillStep:0,skillTarget:null,misses:u.misses+1,feedback:m.mode==='fishing'?'O peixe escapou. Lance novamente.':'Broca superaquecida. Prepare novamente.'};
 if(!near||!interact||p?.refinery)return u;
 if(!timing)return {...u,castAt:elapsed,skillStep:0,skillTarget:p.id,feedback:m.mode==='fishing'?'Linha lançada. Faça a fisgada na zona verde.':'Broca preparada. Toque na zona de precisão.'};
 if(!timing.ready)return {...u,castAt:null,skillStep:0,skillTarget:null,misses:u.misses+1,feedback:'Fora da zona. Tente novamente.'};
 if(u.skillStep+1<(m.mode==='fishing'?spec.fishSteps:spec.mineSteps))return {...u,castAt:elapsed,skillStep:u.skillStep+1,feedback:m.mode==='fishing'?'Boa fisgada! Mantenha a tensão no próximo pulso.':'Perfuração iniciada. Acerte o próximo pulso.'};
 if(m.mode==='mining'){
  const targets=u.targets.map(t=>t.id===p.id?{...t,extracted:true}:t);
  return {...u,targets,castAt:null,skillStep:0,skillTarget:null,oreHold:u.oreHold+1,feedback:'Minério extraído. Leve a carga à refinaria.'}
 }
 return advancedDone(u,p,'Captura confirmada!',{castAt:null,skillStep:0,skillTarget:null})
}
export function missionMedal(m){
 if(!m?.success||m.rules!==2)return null;
 const spec=missionSpec(m),ratio=m.elapsed/spec.seconds;
 return m.misses===0&&ratio<=.84?'gold':m.misses<=2&&ratio<=.96?'silver':'bronze'
}
function advancedReward(m){
 const spec=missionSpec(m);if(!spec||!m.success||m.count!==spec.goal||!Number.isFinite(m.elapsed)||m.elapsed<=0||m.elapsed>spec.seconds)return {coins:0,xp:0};
 const medal=missionMedal(m),factor=medal==='gold'?1:medal==='silver'?.90:.80;
 return {coins:Math.round(spec.maxCoins*factor),xp:Math.round(spec.maxXP*factor)}
}
