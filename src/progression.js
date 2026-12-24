import {MISSIONS,validMission,validRoundId,missionReward,missionSpec,missionMedal,ACTIVE_MISSIONS,difficultyFor,DIFFICULTIES} from './minigames.js?v=36';
// Vesti's first economy prototype: virtual coins only, no real-money purchases.
// This client-side state is private per account, but is not anti-cheat authority.
export const BOARD_SIZE=5,MAX_MOVES=18,CRYSTALS=5,XP_PER_LEVEL=100;
export const RARITIES=Object.freeze({common:'Comum',rare:'Raro',epic:'Épico',legendary:'Lendário',mythic:'Mítico'});
const item=(value)=>Object.freeze({...value,requirements:Object.freeze((value.requirements||[]).map(Object.freeze))});
export const SHOP=Object.freeze({
 crystalPlant:item({rarity:'common',name:'Jardim de cristal',kind:'home',price:45,icon:'✿',description:'Uma planta luminosa para decorar a sala.'}),
 sunsetRug:item({rarity:'common',slot:'rug',name:'Tapete pôr do sol',kind:'home',price:70,icon:'▧',description:'Tons de laranja e dourado para o seu espaço.'}),
 prismPin:item({rarity:'common',name:'Broche Prisma',kind:'avatar',price:100,icon:'◆',description:'Um cristal lapidado para vestir no personagem.'}),
 moonLamp:item({name:'Luminária Lunar',kind:'home',rarity:'common',price:180,icon:'☾',description:'Luz azul suave para o cantinho da sala.'}),
 neonRug:item({name:'Tapete Nebulosa',kind:'home',rarity:'rare',slot:'rug',price:380,icon:'▧',description:'Tapete violeta com bordas luminosas.',requirements:[{type:'level',min:5}]}),
 fishTank:item({name:'Aquário Coral',kind:'home',rarity:'rare',price:550,icon:'◈',description:'Aquário decorativo com peixes e corais.',requirements:[{type:'wins',mode:'fishing',min:5}]}),
 starTrail:item({name:'Rastro Estelar',kind:'avatar',slot:'aura',rarity:'rare',price:650,icon:'✦',description:'Estrelas douradas flutuam ao redor de você.',requirements:[{type:'level',min:8},{type:'wins',mode:'delivery',min:5}]}),
 moonHalo:item({name:'Halo Lunar',kind:'avatar',slot:'aura',rarity:'rare',price:950,icon:'☾',description:'Anel prateado sobre a cabeça com órbitas azuis.',requirements:[{type:'level',min:12},{type:'wins',mode:'fishing',min:10}]}),
 auroraTrophy:item({name:'Troféu Aurora',kind:'home',rarity:'epic',price:1250,icon:'♜',description:'Um troféu de cristal para exibir suas vitórias.',requirements:[{type:'wins',mode:'aurora',min:5},{type:'level',min:14}]}),
 auroraAura:item({name:'Aura Aurora',kind:'avatar',slot:'aura',rarity:'epic',price:2200,icon:'✧',description:'Anéis de energia verde e violeta e partículas cintilantes.',requirements:[{type:'level',min:20},{type:'wins',mode:'aurora',min:8},{type:'wins',mode:'fishing',min:10}]}),
 solarCrown:item({name:'Coroa Solar',kind:'avatar',slot:'aura',rarity:'legendary',price:4500,icon:'♛',description:'Coroa de energia dourada, halo radiante e fagulhas solares.',requirements:[{type:'level',min:35},{type:'wins',mode:'aurora',min:20},{type:'time',mode:'aurora',max:36000},{type:'wins',mode:'delivery',min:15}]}),
 cosmicWings:item({name:'Asas Cósmicas',kind:'avatar',slot:'aura',rarity:'mythic',price:9000,icon:'✶',description:'Asas cristalinas violetas, halo estelar e órbitas de luz. A conquista suprema do parque.',requirements:[{type:'level',min:65},{type:'wins',mode:'aurora',min:40},{type:'time',mode:'aurora',max:34500},{type:'wins',mode:'fishing',min:25},{type:'wins',mode:'delivery',min:25}]})
});
const limit=(n,max)=>typeof n==='number'&&Number.isSafeInteger(n)?Math.max(0,Math.min(max,n)):0;
const valid=id=>typeof id==='string'&&Object.hasOwn(SHOP,id);
export function normalizeProgress(value){
 const owned=Array.isArray(value?.owned)?[...new Set(value.owned.filter(valid))]:[];
 const equipped=[];
 for(const id of Array.isArray(value?.equipped)?value.equipped:[]){
  if(!owned.includes(id)||equipped.includes(id))continue;
  const slot=SHOP[id].slot;if(slot){const i=equipped.findIndex(other=>SHOP[other].slot===slot);if(i>=0)equipped.splice(i,1)}
  equipped.push(id);
 }
 const rounds=Array.isArray(value?.recentRounds)?[...new Set(value.recentRounds.filter(id=>typeof id==='string'&&/^[a-zA-Z0-9-]{1,80}$/.test(id)))].slice(-32):[];
 const missions=Object.fromEntries(Object.keys(MISSIONS).map(mode=>{
  const m=value?.missions?.[mode],def=MISSIONS[mode];
  const tiers=Object.fromEntries(DIFFICULTIES.map((_,i)=>{const t=m?.tiers?.[i];return [i,{wins:limit(t?.wins,1000000),bestTime:limit(t?.bestTime,3600000),medal:['bronze','silver','gold'].includes(t?.medal)?t.medal:null}]}));
  return [mode,{plays:limit(m?.plays,1000000),wins:limit(m?.wins,limit(m?.plays,1000000)),best:limit(m?.best,ACTIVE_MISSIONS.includes(mode)?20:def.goal),bestTime:limit(m?.bestTime,3600000),tiers}];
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
 const def=missionSpec(mission);if(!def)return state;
 if(mission.rules===2&&(!ACTIVE_MISSIONS.includes(mission.mode)||mission.playerLevel!==levelInfo(state).level||!Number.isInteger(mission.tier)||mission.tier<0||mission.tier>difficultyFor(mission.playerLevel)))return state;
 const count=limit(mission.count,def.goal);
 if(!Array.isArray(mission.targets)||mission.targets.length!==def.goal||mission.targets.filter(t=>t.done===true).length!==count)return state;
 const success=mission.success===true&&count===def.goal;
 if(!success&&(def.seconds===null||!Number.isFinite(mission.elapsed)||mission.elapsed<def.seconds))return state;
 if(mission.rules===2&&(!Number.isFinite(mission.elapsed)||mission.elapsed<=0||mission.elapsed>def.seconds))return state;
 const reward=missionReward(mission),old=state.missions[mission.mode];
 const time=success&&Number.isFinite(mission.elapsed)?Math.max(1,Math.round(mission.elapsed*1000)):0;
 const tiers={...old.tiers};
 if(mission.rules===2&&success){const t=tiers[mission.tier],medal=missionMedal(mission),rank=['bronze','silver','gold'];tiers[mission.tier]={wins:t.wins+1,bestTime:Math.min(t.bestTime||time,time),medal:rank.indexOf(medal)>rank.indexOf(t.medal)?medal:t.medal}}
 // Historic shop time requirement uses the original Aurora layout (tier 0).
 const comparable=time&&(mission.rules!==2||mission.tier===0);
 const record={plays:old.plays+1,wins:old.wins+Number(success),best:Math.max(old.best,count),bestTime:comparable?Math.min(old.bestTime||time,time):old.bestTime,tiers};
 return normalizeProgress({...state,coins:state.coins+reward.coins,xp:state.xp+reward.xp,
  rounds:state.rounds+1,crystals:state.crystals+(mission.mode==='crystals'?count:0),
  missions:{...state.missions,[mission.mode]:record},recentRounds:[...state.recentRounds,mission.id]});
}
export function itemRequirements(value,id){
 const state=normalizeProgress(value);if(!valid(id))return [];
 return SHOP[id].requirements.map(r=>{
  const label=r.type==='level'?'Nível '+r.min:r.type==='wins'?r.min+' vitórias · '+MISSIONS[r.mode].title:'Recorde · '+MISSIONS[r.mode].title+' ≤ '+(r.max/1000).toLocaleString('pt-BR')+' s';
  const current=r.type==='level'?levelInfo(state).level:r.type==='wins'?state.missions[r.mode].wins:state.missions[r.mode].bestTime;
  const done=r.type==='time'?current>0&&current<=r.max:current>=r.min;
  const progress=r.type==='time'?(current?((current/1000).toFixed(2).replace('.',',')+' s'):'Sem recorde'):(Math.min(current,r.min)+' / '+r.min);
  return {label,done,progress};
 });
}
export function canBuyItem(value,id){
 const s=normalizeProgress(value);return valid(id)&&!s.owned.includes(id)&&s.coins>=SHOP[id].price&&itemRequirements(s,id).every(r=>r.done);
}
export function equippedEffect(value){return normalizeProgress(value).equipped.find(id=>SHOP[id].slot==='aura')||null}
export function buyItem(value,id){
 const state=normalizeProgress(value);
 if(!canBuyItem(state,id))return {ok:false,state};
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
 {title:'Explorador do parque',done:s.missions.crystals.wins>=1||s.missions.mining.wins>=1,description:'Complete uma expedição de mineração (ou caça clássica)'},
 {title:'Corredor Vesti',done:s.missions.circuit.wins>=1||s.missions.aurora.wins>=1,description:'Complete uma corrida'},
 {title:'Mãos verdes',done:s.missions.garden.wins>=1||s.missions.repair.wins>=1,description:'Restaure a rede de energia (ou o jardim clássico)'},
 {title:'Mestre dos jogos',done:['crystals','circuit','garden'].every(m=>s.missions[m].wins>=3)||ACTIVE_MISSIONS.every(m=>s.missions[m].wins>=3),description:'Vença três vezes em cada jogo ativo ou no trio clássico'},
 {title:'Pescador experiente',done:s.missions.fishing.wins>=10,description:'Conclua 10 pescarias'},
 {title:'Entrega expressa',done:s.missions.delivery.wins>=15,description:'Conclua 15 rodadas de entregas'},
 {title:'Campeão Aurora',done:s.missions.aurora.wins>=20,description:'Complete o desafio avançado 20 vezes'},
 {title:'Lenda do Vesti',done:s.owned.includes('solarCrown'),description:'Conquiste a Coroa Solar'},
 {title:'Mítico',done:s.owned.includes('cosmicWings'),description:'Conquiste as Asas Cósmicas'}];
};
