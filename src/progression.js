import {MISSIONS,validMission,validRoundId,missionReward} from './minigames.js?v=25';
// Vesti's first economy prototype: virtual coins only, no real-money purchases.
// This client-side state is private per account, but is not anti-cheat authority.
export const BOARD_SIZE=5,MAX_MOVES=18,CRYSTALS=5,XP_PER_LEVEL=100;
export const SHOP=Object.freeze({
 crystalPlant:Object.freeze({name:'Jardim de cristal',kind:'home',price:45,icon:'✿',description:'Uma planta luminosa para decorar a sala.'}),
 sunsetRug:Object.freeze({name:'Tapete pôr do sol',kind:'home',price:70,icon:'▧',description:'Tons de laranja e dourado para o seu espaço.'}),
 prismPin:Object.freeze({name:'Broche Prisma',kind:'avatar',price:100,icon:'◆',description:'Um cristal lapidado para vestir no personagem.'})
});
const limit=(n,max)=>typeof n==='number'&&Number.isSafeInteger(n)?Math.max(0,Math.min(max,n)):0;
const valid=id=>typeof id==='string'&&Object.hasOwn(SHOP,id);
export function normalizeProgress(value){
 const owned=Array.isArray(value?.owned)?[...new Set(value.owned.filter(valid))]:[];
 const equipped=Array.isArray(value?.equipped)?[...new Set(value.equipped.filter(id=>owned.includes(id)))]:[];
 const rounds=Array.isArray(value?.recentRounds)?[...new Set(value.recentRounds.filter(id=>typeof id==='string'&&/^[a-zA-Z0-9-]{1,80}$/.test(id)))].slice(-32):[];
 const missions=Object.fromEntries(Object.keys(MISSIONS).map(mode=>{
  const m=value?.missions?.[mode],def=MISSIONS[mode];
  return [mode,{plays:limit(m?.plays,1000000),wins:limit(m?.wins,limit(m?.plays,1000000)),best:limit(m?.best,def.goal),bestTime:limit(m?.bestTime,3600000)}];
 }));
 return {missions,coins:limit(value?.coins,1000000),xp:limit(value?.xp,1000000),rounds:limit(value?.rounds,1000000),crystals:limit(value?.crystals,5000000),owned,equipped,recentRounds:rounds};
}
export function levelInfo(value){const {xp}=normalizeProgress(value);return {level:1+Math.floor(xp/XP_PER_LEVEL),progress:xp%XP_PER_LEVEL,target:XP_PER_LEVEL}}
export function createRound(id,random=Math.random){
 if(typeof id!=='string'||!/^[a-zA-Z0-9-]{1,80}$/.test(id))throw Error('Identificador de partida inválido.');
 const start=12,tiles=Array.from({length:BOARD_SIZE**2},(_,i)=>i).filter(i=>i!==start);
 for(let i=tiles.length-1;i>0;i--){const r=random(),j=Math.max(0,Math.min(i,Math.floor((Number.isFinite(r)?r:0)*(i+1))));[tiles[i],tiles[j]]=[tiles[j],tiles[i]]}
 return {id,position:start,remaining:tiles.slice(0,CRYSTALS),collected:0,moves:MAX_MOVES,finished:false};
}
export const adjacent=(a,b)=>Number.isInteger(a)&&Number.isInteger(b)&&a>=0&&a<BOARD_SIZE**2&&b>=0&&b<BOARD_SIZE**2&&Math.abs(a%BOARD_SIZE-b%BOARD_SIZE)+Math.abs(Math.floor(a/BOARD_SIZE)-Math.floor(b/BOARD_SIZE))===1;
export function moveRound(round,target){
 if(!round||round.finished||round.moves<=0||!adjacent(round.position,target))return round;
 const crystal=round.remaining.includes(target),remaining=crystal?round.remaining.filter(i=>i!==target):round.remaining,moves=round.moves-1;
 return {...round,position:target,remaining,collected:round.collected+(crystal?1:0),moves,finished:moves===0||remaining.length===0};
}
export function directionTarget(position,direction){
 if(!Number.isInteger(position)||position<0||position>=25)return -1;
 const offsets={left:-1,right:1,up:-BOARD_SIZE,down:BOARD_SIZE};if(!Object.hasOwn(offsets,direction))return -1;
 const next=position+offsets[direction];return adjacent(position,next)?next:-1;
}
export function roundReward(round){
 if(!round?.finished)return {coins:0,xp:0};
 const collected=limit(round.collected,CRYSTALS),bonus=collected===CRYSTALS;
 return {coins:collected*6+(bonus?10:0),xp:collected*10+(bonus?20:0)};
}
export function awardRound(value,round){
 const state=normalizeProgress(value);
 if(!round?.finished||typeof round.id!=='string'||!/^[a-zA-Z0-9-]{1,80}$/.test(round.id)||state.recentRounds.includes(round.id))return state;
 const reward=roundReward(round);
 return normalizeProgress({...state,coins:state.coins+reward.coins,xp:state.xp+reward.xp,crystals:state.crystals+limit(round.collected,CRYSTALS),rounds:state.rounds+1,recentRounds:[...state.recentRounds,round.id]});
}
// Same bounded wallet and idempotency ledger as the legacy board game.
export function awardMission(value,mission){
 const state=normalizeProgress(value);
 if(!mission?.finished||!validRoundId(mission.id)||!validMission(mission.mode)||state.recentRounds.includes(mission.id))return state;
 const def=MISSIONS[mission.mode],count=limit(mission.count,def.goal);
 if(!Array.isArray(mission.targets)||mission.targets.length!==def.goal||mission.targets.filter(t=>t.done===true).length!==count)return state;
 const success=mission.success===true&&count===def.goal;
 if(!success&&(def.seconds===null||!Number.isFinite(mission.elapsed)||mission.elapsed<def.seconds))return state;
 const reward=missionReward(mission),old=state.missions[mission.mode];
 const time=success&&Number.isFinite(mission.elapsed)?Math.max(1,Math.round(mission.elapsed*1000)):0;
 const record={plays:old.plays+1,wins:old.wins+Number(success),best:Math.max(old.best,count),bestTime:time?Math.min(old.bestTime||time,time):old.bestTime};
 return normalizeProgress({...state,coins:state.coins+reward.coins,xp:state.xp+reward.xp,
  rounds:state.rounds+1,crystals:state.crystals+(mission.mode==='crystals'?count:0),
  missions:{...state.missions,[mission.mode]:record},recentRounds:[...state.recentRounds,mission.id]});
}
export function buyItem(value,id){
 const state=normalizeProgress(value);
 if(!valid(id)||state.owned.includes(id)||state.coins<SHOP[id].price)return {ok:false,state};
 return {ok:true,state:normalizeProgress({...state,coins:state.coins-SHOP[id].price,owned:[...state.owned,id],equipped:[...state.equipped,id]})};
}
export function toggleItem(value,id){
 const state=normalizeProgress(value);
 if(!state.owned.includes(id))return state;
 return normalizeProgress({...state,equipped:state.equipped.includes(id)?state.equipped.filter(x=>x!==id):[...state.equipped,id]});
}
export const achievements=value=>{
 const s=normalizeProgress(value);
 return [{title:'Primeira trilha',done:s.rounds>=1,description:'Complete uma partida'},{title:'Colecionador',done:s.crystals>=25,description:'Colete 25 cristais'},{title:'Meu primeiro item',done:s.owned.length>=1,description:'Adquira um item na loja'},
 {title:'Explorador do parque',done:s.missions.crystals.wins>=1,description:'Complete a caça em 3D ou no mapa'},
 {title:'Corredor Vesti',done:s.missions.circuit.wins>=1,description:'Complete o circuito de portais'},
 {title:'Mãos verdes',done:s.missions.garden.wins>=1,description:'Faça todos os canteiros florescerem'},
 {title:'Mestre dos jogos',done:Object.values(s.missions).every(m=>m.wins>=3),description:'Vença três vezes em cada novo minigame'}];
};
