// Local, single-player rules. Game sessions are ephemeral; only earned progress
// is persisted. All targets use the park's existing collision geometry.
import {canStand,SPAWN} from './explore-motion.js?v=23';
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
 fishing:Object.freeze({title:'Pesca no Lago',icon:'◈',description:'Pesque em 4 pontos da margem. Lance a linha e recolha no momento certo, quando a barra entrar na zona verde.',goal:4,seconds:100,maxCoins:100,speed:2.75,instruction:'Vá até um ponto de pesca, lance e recolha na zona verde.',unit:'peixes'}),
 delivery:Object.freeze({title:'Entregador Vesti',icon:'▣',description:'Recolha 5 encomendas e leve cada uma ao destino indicado, sem perder tempo.',goal:5,seconds:95,maxCoins:110,speed:3.05,instruction:'Pegue a encomenda e leve-a ao destino indicado.',unit:'entregas'}),
 aurora:Object.freeze({title:'Desafio Aurora',icon:'✧',description:'Circuito avançado de 10 portais atravessando o parque. Só completar rende moedas; o melhor tempo libera itens lendários.',goal:10,seconds:39,maxCoins:150,speed:4.15,instruction:'Atravesse os 10 portais em ordem, o mais rápido que puder.',unit:'portais',expert:true})
});
export const validMission=mode=>typeof mode==='string'&&Object.hasOwn(MISSIONS,mode);
export const validRoundId=id=>typeof id==='string'&&/^[a-zA-Z0-9-]{1,80}$/.test(id);
export const portalMode=mode=>mode==='circuit'||mode==='aurora';
export const actionMode=mode=>['garden','fishing','delivery'].includes(mode);
export const targetRadius=mode=>mode==='garden'||mode==='fishing'||mode==='delivery'?1.35:portalMode(mode)?1.05:.80;
export const FISH_WINDOW=Object.freeze({start:1.35,end:2.05,limit:2.6});
export function fishingTiming(mission){
 if(mission?.mode!=='fishing'||!Number.isFinite(mission.castAt))return null;
 const elapsed=Math.max(0,mission.elapsed-mission.castAt);
 return {elapsed,percent:Math.min(100,elapsed/FISH_WINDOW.limit*100),ready:elapsed>=FISH_WINDOW.start&&elapsed<=FISH_WINDOW.end};
}
export function createMission(mode,id,random=Math.random){
 if(!validMission(mode)||!validRoundId(id))throw Error('Missão inválida.');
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
