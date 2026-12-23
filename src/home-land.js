// Account-scoped upgrades paid exclusively with the existing virtual wallet.
import {normalizeProgress} from './progression.js?v=32';
import {newWalker,stepWalker} from './explore-motion.js?v=32';
export const LAND_LEVEL_STEP=10, LAND_MAX_LEVEL=100;
export const landLevel=stage=>stage*LAND_LEVEL_STEP;
// Store stage indices, not the displayed levels, so saves from 0.29 retain all purchases.
const levels=entries=>entries.map(([name,price,description],stage)=>Object.freeze({name,price,description,level:landLevel(stage)}));
export const LAND_UPGRADES=Object.freeze({
 house:{label:'Casa',anchor:[1.7,1.4,-2.55],levels:levels([
 ['Cabana',0,'Sua primeira casa.'],
 ['Varanda florida',180,'Varanda de madeira, vasos e iluminação da entrada.'],
 ['Chalé acolhedor',450,'Janelas emolduradas, telhado renovado e floreiras.'],
 ['Casa de campo',1100,'Fachada refinada, beiral decorativo e varanda ampliada.'],
 ['Sobrado elegante',1800,'Dois andares, sacada, telhado inclinado e grandes janelas.'],
 ['Residência com garagem',2800,'Residência de dois andares e garagem integrada.'],
 ['Solar com garagem',4200,'Ala envidraçada, garagem renovada e luminárias.'],
 ['Villa contemporânea',6200,'Arquitetura contemporânea, painéis de madeira e vidro panorâmico.'],
 ['Mansão panorâmica',9000,'Terraço, fachada envidraçada e garagem panorâmica.'],
 ['Mansão de vidro',13500,'Três pavimentos modernos, vidro do piso ao teto e terraços.'],
 ['Villa Horizon',20000,'Residência contemporânea monumental, três pisos, cobertura panorâmica, iluminação e garagem de luxo.']
 ])},
 tree:{label:'Área verde',anchor:[-5.6,.45,3.1],levels:levels([
 ['Área inicial',0,'Pequeno espaço verde disponível.'],
 ['Clareira',90,'Primeira parcela de terreno liberada.'],
 ['Clareira ampliada',280,'Mais espaço reservado para construções futuras.'],
 ['Parcela arborizada',650,'Área maior, com borda de vegetação.'],
 ['Quadra verde',1000,'Amplie a clareira e os caminhos.'],
 ['Jardim aberto',1600,'Mais espaço livre e iluminação lateral.'],
 ['Reserva particular',2400,'Novas parcelas para projetos futuros.'],
 ['Parque aberto',3500,'Mais área livre com paisagismo ao redor.'],
 ['Reserva ampla',5200,'Expansão do terreno e caminhos decorativos.'],
 ['Parque nobre',7800,'Área quase completa, com mais enfeites nas bordas.'],
 ['Reserva Horizon',12000,'Toda a área disponível, pronta para futuras construções.']
 ])},
 pond:{label:'Lago',anchor:[-3.7,.48,-5.3],levels:levels([
 ['Lago pequeno',0,'Um lago natural.'],
 ['Lago com pedras',140,'Margem maior e pedras decorativas.'],
 ['Lago com píer',400,'Água ampliada e pequeno píer.'],
 ['Lago ornamental',950,'Lago amplo com flores aquáticas e juncos.'],
 ['Lago de carpas',1500,'Carpas, nenúfares e jet ski decorativo desbloqueado.'],
 ['Lago com cascata',2400,'Rochedo com cascata, água luminosa e vegetação.'],
 ['Lago com fonte',3600,'Fonte central com jatos de água animados.'],
 ['Lago zen',5300,'Pequena ilha com pavilhão e jardim aquático.'],
 ['Lago cristalino',7800,'Cristais de luz, píer iluminado e fontes em anel.'],
 ['Lago imperial',11500,'Fonte monumental, colunatas e borda arquitetônica.'],
 ['Lago Aurora',17000,'Fonte celestial, águas turquesa e cascatas brilhantes.']
 ])},
 field:{label:'Terreno e jardim',anchor:[6.3,.8,3.4],levels:levels([
 ['Campo aberto',0,'Pequeno espaço inicial para futuras construções.'],
 ['Primeira expansão',100,'Nova parcela e cerca de madeira.'],
 ['Jardim cercado',300,'Mais área livre e flores nas bordas.'],
 ['Jardim ampliado',750,'Ampliação, arco e arbustos.'],
 ['Jardim paisagístico',1200,'Mais espaço, caminho de pedras e bancos na borda.'],
 ['Praça florida',1900,'Mais terreno, iluminação e pérgola lateral.'],
 ['Jardim botânico',2900,'Área livre maior com estufa ornamental na borda.'],
 ['Parque particular',4400,'Nova parcela e pavilhão lateral.'],
 ['Jardim de esculturas',6500,'Mais área reservada e esculturas no perímetro.'],
 ['Jardim real',9800,'Expansão, fonte e sebes decorativas ao redor.'],
 ['Jardim celestial',14500,'Área completa para projetos futuros, com pavilhão de cristal.']
 ])},
 garage:{label:'Garagem',anchor:[5.9,.9,-.9],levels:levels([
 ['Área livre',0,'Espaço reservado.'],
 ['Vaga coberta',380,'Piso e cobertura para estacionar.'],
 ['Garagem',900,'Garagem com paredes laterais, portão aberto e iluminação.'],
 ['Garagem moderna',1450,'Fachada nova, piso polido e armazenamento lateral.'],
 ['Oficina premium',2200,'Bancada, armários e letreiro iluminado.'],
 ['Garagem inteligente',3400,'Painéis solares, iluminação e estação de recarga decorativa.'],
 ['Garagem panorâmica',5000,'Estrutura maior, paredes de vidro e luzes embutidas.'],
 ['Showroom',7400,'Vitrine com piso de exposição e detalhes metálicos.'],
 ['Pavilhão automotivo',10500,'Cobertura flutuante, vidros amplos e entrada monumental.'],
 ['Galeria de coleção',15000,'Fachada de luxo, colunas e piso marmorizado.'],
 ['Garagem Aurora',22000,'Pavilhão futurista, arcos luminosos e acabamento dourado.']
 ])},
 pet:{label:'Espaço pet',anchor:[1.1,.85,.66],levels:levels([
 ['Sem espaço pet',0,'Construa o espaço antes de desbloquear um cachorro.'],
 ['Casinha inicial',160,'Libere a casinha. O cachorro chega no nível 5 do jogador.'],
 ['Espaço confortável',350,'Caminha e pote.'],
 ['Espaço de brincar',700,'Plaquinha dourada e brinquedo.'],
 ['Pet aventureiro',1150,'Casinha de madeira renovada.'],
 ['Pet elegante',1800,'Casinha decorada com floreiras.'],
 ['Pet de gala',2700,'Almofada especial e acabamento refinado.'],
 ['Pet mágico',4000,'Cantinho místico com cristais.'],
 ['Pet estelar',6000,'Cristais luminosos.'],
 ['Pet real',9000,'Palacete para o pet com acabamento dourado.'],
 ['Pet celestial',13500,'Palacete celestial e estrelas luminosas.']
 ])}
});
for(const def of Object.values(LAND_UPGRADES)){Object.freeze(def.anchor);Object.freeze(def.levels);Object.freeze(def)}
export const LAND_IDS=Object.freeze(Object.keys(LAND_UPGRADES).filter(id=>id!=='garage'));
export function normalizeLand(value,{legacyPet=false}={}){
 return Object.fromEntries(Object.keys(LAND_UPGRADES).map(id=>[id,Number.isInteger(value?.[id])?Math.max(0,Math.min(LAND_UPGRADES[id].levels.length-1,value[id])):id==='pet'&&legacyPet?1:0]))
}
export function nextLandUpgrade(world,id){
 if(!LAND_IDS.includes(id))return null;
 return LAND_UPGRADES[id].levels[normalizeLand(world?.land)[id]+1]||null
}
// Read-only visualization. It never changes the wallet, purchased stages or place.
export function landPreviewWorld(world,id,stage){
 if(!LAND_IDS.includes(id)||!Number.isInteger(stage)||stage<0||stage>=LAND_UPGRADES[id].levels.length)return world;
 return {...world,place:'outdoor',land:{...normalizeLand(world?.land),[id]:stage}}
}
export function purchaseLandUpgrade(world,id){
 const land=normalizeLand(world?.land),progress=normalizeProgress(world?.progress),next=nextLandUpgrade({land},id);
 if(!next||progress.coins<next.price)return {ok:false,world};
 return {ok:true,world:{...world,land:{...land,[id]:land[id]+1},progress:{...progress,coins:progress.coins-next.price}},upgrade:next};
}
// Shared dimensions for the actual 3D terrain, collision and fallback map.
export const HOME_POND=Object.freeze({x:-6.5,z:-6.5,rx:3.19,rz:2.36});
export function pondSize(land){const n=normalizeLand(land).pond;return {rx:HOME_POND.rx+Math.min(n,3)*.34+Math.max(0,n-3)*.055,rz:HOME_POND.rz+Math.min(n,3)*.23+Math.max(0,n-3)*.03}}
export const HOME_TREES=Object.freeze([[-4,-2.9,2.8],[10.45,-5.15,3.1],[11.15,1.0,2.6],[-10.75,3.2,3.0],[-9.5,-1,3.5],[9.8,-10,4.1],[-10.2,-9,3.6],[0,-10.5,3.4],[11.2,7.7,3.4],[-8,8,3.1]].map(Object.freeze));
export const EXTRA_TREES=Object.freeze([[-3.0,1.7,2.1],[-1.3,-7.3,2.7]].map(Object.freeze));
export const GARAGE=Object.freeze({x:7.06,z:-3.20,w:2.85,d:3.25});
export function garageStage(land){return Math.max(Math.max(0,Math.min(10,Number.isInteger(land?.garage)?land.garage:0)),[0,0,0,0,0,2,3,6,7,8,10][land?.house]||0)}
// Buildable parcels expand cumulatively, preserving a clear central construction area.
export function greenPlot(stage){return {x:-6.8,z:4.4,rx:1.55+stage*.36,rz:1.30+stage*.24}}
export function fieldPlot(stage){return {x:8.0,z:5.1,rx:1.35+stage*.215,rz:1.05+stage*.17}}
export const availableTrees=()=>HOME_TREES;
export function jetSkiPosition(land){const {rx,rz}=pondSize(land);return {x:HOME_POND.x+rx*.57,z:HOME_POND.z+rz*.47}}

// Dimensions correspond to the high-tier building footprints. All coordinates are metres in the scene.
export function houseSize(stage){return stage<4?{w:3.64,d:2.92+(stage>=1?.45:0)}:stage<7?{w:4.3+(stage-4)*.20,d:3.30}:stage<9?{w:4.8,d:3.65}:{w:stage===10?5.35:5.10,d:stage===10?4.05:3.85}}
export function houseHeight(stage){return stage<4?3.16:stage<7?4.15+(stage-4)*.16:stage<9?(stage===8?4.25:3.80):stage===9?5.55:6.20}
export function estateRoofHeight(x,z,land){
 const hs=houseSize(land.house),g=garageSize(garageStage(land));
 if(Math.abs(x-3.25)<hs.w/2+.09&&Math.abs(z+3.65)<hs.d/2+.10)return houseHeight(land.house);
 if(garageStage(land)&&Math.abs(x-g.x)<g.w/2+.10&&Math.abs(z-g.z)<g.d/2+.10)return garageStage(land)>=8?3:2.46;
 return 0
}
export function garageSize(stage){return stage<6?GARAGE:{...GARAGE,x:7.65,w:3.35,d:3.65}}
export const FIELD_FEATURES=Object.freeze([
 {stage:4,x:10.4,z:2.4,w:1.35,d:.6},
 {stage:5,x:9.8,z:7.2,w:1.8,d:1.55},
 {stage:6,x:5.7,z:7.3,w:1.35,d:1.6},
 {stage:7,x:9.8,z:7.2,w:2.05,d:1.75},
 {stage:8,x:11.0,z:4.8,w:.72,d:.72},
 {stage:9,x:5.0,z:2.65,rx:.7,rz:.7},
 {stage:10,x:9.8,z:7.2,w:2.2,d:1.9}
].map(Object.freeze));
export const FIELD_FENCES=Object.freeze([{x:11.7,z:4.5,w:.16,d:6.8},{x:8.7,z:8.25,w:6.0,d:.16},{x:4.1,z:6.9,w:.16,d:2.6}].map(Object.freeze));
export function homeWalker(place){return {...newWalker(),x:0,z:place==='indoor'?1.35:.75}}
export function homeObstacles(world){
 const land=normalizeLand(world?.land);
 if(world?.place==='indoor')return [
  {x:-1.5,z:-2.25,w:2.1,d:.99},{x:1.55,z:-1.9,w:.82,d:.82},
  {x:2.75,z:-2.6,w:.54,d:.54},{x:-2.85,z:-2.4,w:.45,d:.45},
  ...(world.progress?.equipped?.includes('fishTank')?[{x:2.23,z:-2.16,w:.95,d:.5}]:[])
 ];
 const trees=HOME_TREES;
 const {rx,rz}=pondSize(land),hs=houseSize(land.house),g=garageSize(garageStage(land));
 return [{x:3.25,z:-3.65+(land.house>=4?.12:0),w:hs.w,d:hs.d+(land.house>=4?.48:0)}, {x:HOME_POND.x,z:HOME_POND.z,rx,rz},
  ...trees.map(([x,z,h])=>({x,z,rx:h*.15,rz:h*.15})),
  ...(land.field>=1?FIELD_FENCES:[]),...FIELD_FEATURES.filter(f=>land.field>=f.stage),...(land.pet>=1?[{x:-1.50,z:1.50,w:1.20,d:1.0}]:[]),
  ...(garageStage(land)>=1?[{x:g.x-g.w/2+.13,z:g.z,w:.26,d:g.d},{x:g.x+g.w/2-.13,z:g.z,w:.26,d:g.d},{x:g.x,z:g.z-g.d/2+.13,w:g.w,d:.26}]:[])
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
  const hs=houseSize(land.house);rect(3.25,-3.65,hs.w,hs.d,land.house>=7?'#9bd6e1':land.house?'#e0b989':'#8d684d');rect(3.25,-3.65,hs.w,.26,'#314e51');
  if(land.house>=1)rect(3.25,-1.95,2.8,.85,'#d7c29c');
  for(let i=0;i<10;i++){const t=i/9;oval(2.42*(1-t)-.22*t,-1.93+4.1*t,.42,.28,'#d5c09a')}
  const gp=greenPlot(land.tree),fp=fieldPlot(land.field);oval(gp.x,gp.z,gp.rx,gp.rz,'#a6c58b');oval(fp.x,fp.z,fp.rx,fp.rz,'#a6c58b');for(const [tx,tz,th] of HOME_TREES)oval(tx,tz,th*.36,th*.36,'#34724f');
  if(land.field)for(const f of FIELD_FENCES)rect(f.x,f.z,f.w,f.d,land.field>1?'#eee1cd':'#aa8156');
  for(const f of FIELD_FEATURES.filter(f=>land.field>=f.stage)){if(f.rx)oval(f.x,f.z,f.rx,f.rz,'#7abecb');else rect(f.x,f.z,f.w,f.d,land.field>=9?'#e7cd95':'#c4be9a')}
  if(land.pond>=4){const j=jetSkiPosition(land);oval(j.x,j.z,.20,.54,'#fa6949')}
  if(land.pond>=6)oval(HOME_POND.x,HOME_POND.z,.7,.7,'#e8e5d2');
  if(garageStage(land)){const g=garageSize(garageStage(land));rect(g.x,g.z,g.w,g.d,garageStage(land)>=6?'#a4d6da':'#a5aaa3');rect(g.x,g.z,g.w,.25,'#3c5052')}
 }
 if(land.pet&&!inside)rect(-1.5,1.5,.9,.85,'#8d684d');
 if(land.pet&&(world.legacyPetAccess||world.progress?.xp>=400))oval(.85,.38,.28,.28,'#f2cd9b');
 oval(state.x,state.z,.40,.40,'#1c3534');oval(state.x,state.z,.26,.26,'#fff1c6');
 ctx.beginPath();ctx.moveTo(x(state.x),z(state.z));ctx.lineTo(x(state.x+Math.sin(state.yaw)*.68),z(state.z+Math.cos(state.yaw)*.68));ctx.strokeStyle='#fff1c6';ctx.lineWidth=2;ctx.stroke();ctx.restore();
 if(!inside&&environment.phase==='night'){ctx.fillStyle='#182d6259';ctx.fillRect(0,0,w,h)}
 return ([px,py,pz])=>{const dx=(px-state.x)*u,dz=(pz-state.z)*u,c=Math.cos(orbit.yaw),s=Math.sin(orbit.yaw);return {x:cx+dx*c-dz*s,y:cy+dx*s+dz*c,visible:true}}
}
