// Account-scoped upgrades paid exclusively with the existing virtual wallet.
import {normalizeProgress} from './progression.js?v=30';
import {newWalker,stepWalker} from './explore-motion.js?v=30';
const level=(name,price,description)=>Object.freeze({name,price,description});
export const LAND_UPGRADES=Object.freeze({
 house:{label:'Casa',anchor:[1.7,1.4,-2.55],levels:[level('Cabana',0,'Sua primeira casa.'),level('Varanda florida',180,'Varanda de madeira, vasos e iluminação da entrada.'),level('Chalé acolhedor',450,'Janelas emolduradas, telhado renovado e floreiras.'),level('Casa de campo',1100,'Fachada refinada, beiral decorativo e varanda ampliada.')]},
 tree:{label:'Árvores',anchor:[-2.8,1.05,-2.7],levels:[level('Árvore jovem',0,'Uma árvore no jardim.'),level('Árvore florida',90,'Copa mais cheia com flores.'),level('Pomar',280,'Árvore frutífera e uma nova muda.'),level('Bosque',650,'Árvores maiores e um novo exemplar.')]},
 pond:{label:'Lago',anchor:[-3.7,.48,-5.3],levels:[level('Lago pequeno',0,'Um lago natural.'),level('Lago com pedras',140,'Margem maior e pedras decorativas.'),level('Lago com píer',400,'Água ampliada e pequeno píer.'),level('Lago ornamental',950,'Lago amplo com flores aquáticas e juncos.')]},
 field:{label:'Terreno',anchor:[6.3,.8,3.4],levels:[level('Campo aberto',0,'Espaço para futuras construções.'),level('Cercado de madeira',100,'Cerca baixa com passagem aberta.'),level('Jardim cercado',300,'Cerca clara e canteiros floridos.'),level('Jardim de luxo',750,'Arco de entrada, arbustos e flores adicionais.')]},
 garage:{label:'Garagem',anchor:[5.9,.9,-.9],levels:[level('Área livre',0,'Espaço reservado.'),level('Vaga coberta',380,'Piso e cobertura para estacionar.'),level('Garagem',900,'Garagem com paredes laterais, portão aberto e iluminação.')]},
 pet:{label:'Pet',anchor:[1.1,.85,.66],levels:[level('Sem pet',0,'Adote um companheiro usando moedas Vesti.'),level('Adotar cachorro',160,'Desbloqueie seu primeiro cachorro.'),level('Pet confortável',350,'Caminha, pote e coleira especial.'),level('Pet mimado',700,'Cachorro maior, plaquinha dourada e brinquedo.')]}
});
for(const def of Object.values(LAND_UPGRADES)){Object.freeze(def.anchor);Object.freeze(def.levels);Object.freeze(def)}
export const LAND_IDS=Object.freeze(Object.keys(LAND_UPGRADES));
export function normalizeLand(value,{legacyPet=false}={}){
 return Object.fromEntries(LAND_IDS.map(id=>[id,Number.isInteger(value?.[id])?Math.max(0,Math.min(LAND_UPGRADES[id].levels.length-1,value[id])):id==='pet'&&legacyPet?1:0]))
}
export function nextLandUpgrade(world,id){
 if(!Object.hasOwn(LAND_UPGRADES,id))return null;
 return LAND_UPGRADES[id].levels[normalizeLand(world?.land)[id]+1]||null
}
export function purchaseLandUpgrade(world,id){
 const land=normalizeLand(world?.land),progress=normalizeProgress(world?.progress),next=nextLandUpgrade({land},id);
 if(!next||progress.coins<next.price)return {ok:false,world};
 return {ok:true,world:{...world,land:{...land,[id]:land[id]+1},progress:{...progress,coins:progress.coins-next.price}},upgrade:next};
}
// Shared dimensions for the actual 3D terrain, collision and fallback map.
export const HOME_POND=Object.freeze({x:-6.5,z:-6.5,rx:3.19,rz:2.36});
export function pondSize(land){const n=normalizeLand(land).pond;return {rx:HOME_POND.rx+n*.34,rz:HOME_POND.rz+n*.23}}
export const HOME_TREES=Object.freeze([[-4,-2.9,2.8],[6.6,-4.5,3.1],[5.8,3.6,2.6],[-5.1,3.2,3.0],[-9.5,-1,3.5],[9.8,-10,4.1],[-10.2,-9,3.6],[0,-10.5,3.4],[9.5,7,3.4],[-8,8,3.1]].map(Object.freeze));
export const EXTRA_TREES=Object.freeze([[-3.0,1.7,2.1],[-1.7,-6.9,2.7]].map(Object.freeze));
export const GARAGE=Object.freeze({x:7.3,z:-.9,w:2.85,d:3.25});
export const FIELD_FENCES=Object.freeze([{x:9.8,z:2.25,w:.16,d:5.8},{x:7.95,z:5.15,w:3.7,d:.16},{x:4.85,z:5.15,w:1.2,d:.16}].map(Object.freeze));
export function homeWalker(place){return {...newWalker(),x:0,z:place==='indoor'?1.35:.75}}
export function homeObstacles(world){
 const land=normalizeLand(world?.land);
 if(world?.place==='indoor')return [
  {x:-1.5,z:-2.25,w:2.1,d:.99},{x:1.55,z:-1.9,w:.82,d:.82},
  {x:2.75,z:-2.6,w:.54,d:.54},{x:-2.85,z:-2.4,w:.45,d:.45},
  ...(world.progress?.equipped?.includes('fishTank')?[{x:2.23,z:-2.16,w:.95,d:.5}]:[])
 ];
 const trees=[...HOME_TREES,...(land.tree>=2?[EXTRA_TREES[0]]:[]),...(land.tree>=3?[EXTRA_TREES[1]]:[])];
 const {rx,rz}=pondSize(land);
 return [{x:3.25,z:-3.65,w:3.64,d:2.92+(land.house>=1?.45:0)}, {x:HOME_POND.x,z:HOME_POND.z,rx,rz},
  ...trees.map(([x,z,h],i)=>({x,z,rx:h*.15*(i===0?1+land.tree*.075:1),rz:h*.15*(i===0?1+land.tree*.075:1)})),
  ...(land.field>=1?FIELD_FENCES:[]),
  ...(land.garage>=1?[{x:GARAGE.x-GARAGE.w/2+.13,z:GARAGE.z,w:.26,d:GARAGE.d},{x:GARAGE.x+GARAGE.w/2-.13,z:GARAGE.z,w:.26,d:GARAGE.d},{x:GARAGE.x,z:GARAGE.z-GARAGE.d/2+.13,w:GARAGE.w,d:.26}]:[])
 ];
}
export function canStandHome(x,z,world,obstacles=homeObstacles(world)){
 if(!Number.isFinite(x)||!Number.isFinite(z))return false;
 const indoors=world?.place==='indoor';
 if(indoors?(x< -3.40||x>3.40||z< -3.05||z>2.30):(x< -12||x>12||z< -11.8||z>8.5))return false;
 return obstacles.every(o=>o.rx?((x-o.x)/(o.rx+.25))**2+((z-o.z)/(o.rz+.25))**2>=1:Math.abs(x-o.x)>=o.w/2+.24||Math.abs(z-o.z)>=o.d/2+.24)
}
export function stepHomeWalker(state,input,dt,world){
 const obstacles=homeObstacles(world);
 return stepWalker(state,input,dt,{speed:world.place==='indoor'?1.65:2.35,stand:(x,z)=>canStandHome(x,z,world,obstacles)})
}
// When WebGL is unavailable, a walkable map of the same private plot is used.
export function paintHomeMap(canvas,state,orbit,environment,world){
 const ctx=canvas.getContext('2d');if(!ctx)return null;
 const w=Math.max(1,canvas.clientWidth),h=Math.max(1,canvas.clientHeight),ratio=Math.min(globalThis.devicePixelRatio||1,1.8);
 if(canvas.width!==Math.round(w*ratio)||canvas.height!==Math.round(h*ratio)){canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio)}
 const inside=world.place==='indoor',land=normalizeLand(world.land),u=Math.max(1,Math.min(w/(inside?9:26),h/(inside?10:26)))*orbit.zoom,cx=w/2,cy=h/2;
 const x=v=>cx+(v-state.x)*u,z=v=>cy+(v-state.z)*u;
 ctx.setTransform(ratio,0,0,ratio,0,0);ctx.fillStyle=inside?'#29363d':'#659467';ctx.fillRect(0,0,w,h);ctx.save();ctx.translate(cx,cy);ctx.rotate(orbit.yaw);ctx.translate(-cx,-cy);
 const rect=(px,pz,a,b,c)=>{ctx.fillStyle=c;ctx.fillRect(x(px-a/2),z(pz-b/2),a*u,b*u)};
 const oval=(px,pz,rx,rz,c)=>{ctx.beginPath();ctx.ellipse(x(px),z(pz),rx*u,rz*u,0,0,Math.PI*2);ctx.fillStyle=c;ctx.fill()};
 if(inside){rect(0,-.35,7.6,6.1,'#c5a77e');rect(0,-.55,3.3,2.7,'#9fc6ac');for(const o of homeObstacles(world))rect(o.x,o.z,o.w,o.d,'#597671')}
 else{
  const p=pondSize(land);oval(HOME_POND.x,HOME_POND.z,p.rx+.26,p.rz+.24,'#c7c197');oval(HOME_POND.x,HOME_POND.z,p.rx,p.rz,'#6eb8c9');
  rect(3.25,-3.65,3.64,2.92,land.house?'#e0b989':'#8d684d');rect(3.25,-3.65,3.8,.26,'#314e51');
  if(land.house>=1)rect(3.25,-1.95,2.8,.85,'#d7c29c');
  for(let i=0;i<10;i++){const t=i/9;oval(2.42*(1-t)-.22*t,-1.93+4.1*t,.42,.28,'#d5c09a')}
  for(const [tx,tz,th] of [...HOME_TREES,...EXTRA_TREES.slice(0,Math.max(0,land.tree-1))])oval(tx,tz,th*.36,th*.36,'#34724f');
  if(land.field)for(const f of FIELD_FENCES)rect(f.x,f.z,f.w,f.d,land.field>1?'#eee1cd':'#aa8156');
  if(land.garage){rect(GARAGE.x,GARAGE.z,GARAGE.w,GARAGE.d,'#a5aaa3');rect(GARAGE.x,GARAGE.z,GARAGE.w,.25,'#3c5052')}
 }
 if(land.pet)oval(.85,.38,.28,.28,'#f2cd9b');
 oval(state.x,state.z,.40,.40,'#1c3534');oval(state.x,state.z,.26,.26,'#fff1c6');
 ctx.beginPath();ctx.moveTo(x(state.x),z(state.z));ctx.lineTo(x(state.x+Math.sin(state.yaw)*.68),z(state.z+Math.cos(state.yaw)*.68));ctx.strokeStyle='#fff1c6';ctx.lineWidth=2;ctx.stroke();ctx.restore();
 if(!inside&&environment.phase==='night'){ctx.fillStyle='#182d6259';ctx.fillRect(0,0,w,h)}
 return ([px,py,pz])=>{const dx=(px-state.x)*u,dz=(pz-state.z)*u,c=Math.cos(orbit.yaw),s=Math.sin(orbit.yaw);return {x:cx+dx*c-dz*s,y:cy+dx*s+dz*c,visible:true}}
}
