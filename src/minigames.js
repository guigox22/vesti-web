// Local, single-player rules. Game sessions are ephemeral; only earned progress
// is persisted. All targets use the park's existing collision geometry.
import {canStand,SPAWN} from './explore-motion.js?v=23';
const freezePoints=points=>Object.freeze(points.map(([x,z])=>Object.freeze({x,z})));
const crystalPoints=freezePoints([[0,-2],[0,-6],[0,7],[-4,2],[4,2],[-6,-1],[6,-1],[-3,-5],[6,7],[-6,8],[8,-3],[-1,9]]);
const circuitPoints=freezePoints([[0,6],[5,2],[6,-2],[0,-5],[-5,0],[-4,3],[0,2.6]]);
const gardenPoints=freezePoints([[-2,3],[2,3],[-2,-3],[2,-3]]);
export const MISSIONS=Object.freeze({
 crystals:Object.freeze({title:'Caça aos Cristais',icon:'◆',description:'Explore o parque e encontre 6 cristais brilhantes antes que o tempo acabe.',goal:6,seconds:80,maxCoins:58,speed:2.65,instruction:'Caminhe até os cristais para coletá-los.',unit:'cristais'}),
 circuit:Object.freeze({title:'Circuito Vesti',icon:'⚑',description:'Passe por 7 portais na ordem certa e tente bater seu recorde.',goal:7,seconds:55,maxCoins:65,speed:3.55,instruction:'Atravesse o portal dourado. Siga a rota em ordem.',unit:'portais'}),
 garden:Object.freeze({title:'Jardim em Flor',icon:'✿',description:'Encontre 4 canteiros, aproxime-se e regue cada planta para fazer o jardim florescer.',goal:4,seconds:null,maxCoins:44,speed:2.55,instruction:'Aproxime-se de um canteiro e toque em Regar (ou use Espaço).',unit:'canteiros'})
});
export const validMission=mode=>typeof mode==='string'&&Object.hasOwn(MISSIONS,mode);
export const validRoundId=id=>typeof id==='string'&&/^[a-zA-Z0-9-]{1,80}$/.test(id);
export const targetRadius=mode=>mode==='garden'?1.35:mode==='circuit'?1.05:.80;
export function createMission(mode,id,random=Math.random){
 if(!validMission(mode)||!validRoundId(id))throw Error('Missão inválida.');
 const def=MISSIONS[mode];
 let points=Array.from(mode==='crystals'?crystalPoints:mode==='circuit'?circuitPoints:gardenPoints);
 if(mode==='crystals'){
  for(let i=points.length-1;i>0;i--){const r=random(),j=Math.max(0,Math.min(i,Math.floor((Number.isFinite(r)?r:0)*(i+1))));[points[i],points[j]]=[points[j],points[i]]}
  points=points.slice(0,def.goal);
 }
 if(points.length!==def.goal||points.some(p=>!canStand(p.x,p.z)))throw Error('Rota inválida.');
 return {mode,id,targets:points.map((p,i)=>({...p,id:i,done:false})),count:0,elapsed:0,finished:false,success:false};
}
export function availableTargets(mission){
 if(!mission||mission.finished)return [];
 const pending=mission.targets.filter(p=>!p.done);
 return mission.mode==='circuit'?pending.slice(0,1):pending;
}
export function nearestTarget(mission,position){
 if(!position||!Number.isFinite(position.x)||!Number.isFinite(position.z))return null;
 let target=null,distance=Infinity;
 for(const p of availableTargets(mission)){const d=Math.hypot(p.x-position.x,p.z-position.z);if(d<distance){target=p;distance=d}}
 return target?{target,distance}:null;
}
export function stepMission(mission,position,delta=0,{interact=false}={}){
 if(!mission||mission.finished)return mission;
 const def=MISSIONS[mission.mode];if(!def)return mission;
 const dt=Number.isFinite(delta)?Math.max(0,Math.min(delta,.25)):0;
 const elapsed=def.seconds===null?Math.min(3600,mission.elapsed+dt):Math.min(def.seconds,mission.elapsed+dt);
 if(def.seconds!==null&&elapsed>=def.seconds)return {...mission,elapsed,finished:true};
 const next=nearestTarget(mission,position);
 if(!next||next.distance>targetRadius(mission.mode)||(mission.mode==='garden'&&!interact))return elapsed===mission.elapsed?mission:{...mission,elapsed};
 const targets=mission.targets.map(p=>p.id===next.target.id?{...p,done:true}:p),count=mission.count+1,success=count===def.goal;
 return {...mission,elapsed,targets,count,success,finished:success};
}
export function missionReward(mission){
 if(!mission?.finished||!validMission(mission.mode))return {coins:0,xp:0};
 const {mode,success}=mission,def=MISSIONS[mode];
 const n=Math.max(0,Math.min(def.goal,Number.isSafeInteger(mission.count)?mission.count:0)),complete=success&&n===def.goal;
 if(mode==='crystals')return {coins:8*n+(complete?10:0),xp:12*n+(complete?20:0)};
 if(!complete)return {coins:0,xp:0};
 if(mode==='garden')return {coins:44,xp:65};
 const speedBonus=Math.max(0,Math.min(15,Math.floor((def.seconds-(Number.isFinite(mission.elapsed)?mission.elapsed:def.seconds))/2)));
 return {coins:50+speedBonus,xp:80+speedBonus};
}
export const missionStart=()=>({...SPAWN});
export function timeLabel(seconds){
 const secs=Math.max(0,Math.ceil(Number.isFinite(seconds)?seconds:0));return Math.floor(secs/60)+':'+String(secs%60).padStart(2,'0');
}
