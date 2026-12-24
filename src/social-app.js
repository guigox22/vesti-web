import {LAND_IDS,LAND_UPGRADES,landLevel,LAND_MAX_LEVEL,greenPlot,fieldPlot,garageStage,garageSize,landPreviewWorld,estateRoofHeight,houseHeight,nextLandUpgrade,purchaseLandUpgrade,homeWalker,stepHomeWalker,paintHomeMap,canStandHome} from './home-land.js?v=36';
import {PREMIUM_PRODUCTS,hasPremium,restrictPremium,dressPremium,formatBRL,normalizePremiumInventory} from './premium-products.js?v=29';
import {animatePremium} from './studio-expansion.js?v=29';
import {studioCatalog,toggleAccessory,hideHairFor} from './studio-catalog.js?v=29';
import {defaultCustomization,sanitizeCustomization} from './avatar-config.js?v=29';
import {studioOptions,sanitizeStudio,studioSkinColors} from './studio-config.js?v=29';
import {faceSliderGroups,eyeColors,sanitizeFace} from './face-customization.js?v=15';
import {openVestiStore,withAvatarSettings,withCompleteLook,withoutLook} from './storage.js?v=36';
import {verifiedAppearance} from './look-snapshot.js?v=29';
import {initializeCloud,loginWithGoogle} from './cloud-auth.js?v=36';
import {environmentFor,phaseLabel,weatherLabel} from './environment.js?v=11';
import {forecastURL,normalizeForecast} from './recommendations.js?v=32';
import {STUDIO_MODELS,neutralBody,loadAvatarWorkspace,serializeAvatarWorkspace,hasSavedStudio,hasLocalStudio,importLocalStudio,createAvatarAutosave} from './avatar-account.js?v=36';
import {normalizeWorld,PET_COATS,PET_BREEDS,hasDog,availableBreeds,selectPetBreed} from './world-state.js?v=36';
import {createRound,moveRound,directionTarget,adjacent,roundReward,awardRound,awardMission,buyItem,toggleItem,levelInfo,achievements,SHOP,RARITIES,itemRequirements,canBuyItem,equippedEffect,BOARD_SIZE,CRYSTALS} from './progression.js?v=36';
import {newWalker,stepWalker,walkAngles} from './explore-motion.js?v=32';
import {connectExploreInput} from './explore-input.js?v=32';
import {paintExploreMap} from './explore-park.js?v=36';
import {MISSIONS,createMission,stepMission,missionReward,nearestTarget,targetRadius,timeLabel,actionMode,fishingTiming,ACTIVE_MISSIONS,DIFFICULTIES,difficultyFor,arcadeSpec,missionSpec,missionRadius,missionSpeed,skillTiming,repairStatus,CODE_SYMBOLS,gateOpen,missionMedal,droneStatus} from './minigames.js?v=36';
import {paintMissionRadar} from './mission-scene.js?v=36';
import {createAvatarRewards,createCarryProp,createFishingProp} from './avatar-rewards.js?v=32';
import {createSceneWeather} from './scene-weather.js?v=24';
import {newOrbit,rotateOrbit,zoomOrbit,orbitPosition,frameDistance,cameraRelative,connectOrbitGestures,sceneViewport} from './orbit-camera.js?v=24';
import {createSocialGateway,createParkConnection,codeFor,CODE,socialError} from './social-online.js?v=36';
import {createSocialAvatars} from './social-avatars.js?v=36';
import {GOOGLE_CLIENT_ID,GUEST_SESSION_KEY,entryMode,displayGoogleProfile} from './entry-session.js?v=18';

const $=id=>document.getElementById(id), app=$('app'),stage=$('stage'), panel=$('panel'),content=$('panel-content');
const models=STUDIO_MODELS;
const guest=await openVestiStore(),cloud=await initializeCloud(),store=cloud.store||guest;
let entered=false,googleProfile=null,googleLoad=null;
const socialGateway=cloud.user&&cloud.client?createSocialGateway(cloud.client,cloud.user.id):null;
let socialData=null,socialBusy=false,socialMessage='',socialRefresh=null,onlinePark=false,peers=[],findFriend=null,localWave=0;
let onlineStatus='offline',onlineDetail='',chatPeer=null,chatTimer=null,chatBusy=false,chatGeneration=0,chatVersion=null;
const socialLook=()=>({...appearance(),effect:equippedEffect(world.progress),pin:world.progress.equipped.includes('prismPin')});
const connection=socialGateway?createParkConnection({gateway:socialGateway,pose:()=>walker,look:socialLook,
 onPeers:value=>{peers=value;viewer?.socialPeers?.(value);updateOnlineHud()},
 onStatus:(status,detail='')=>{onlineStatus=status;onlineDetail=detail;updateOnlineHud()}}):null;
const guestChoice=()=>{try{return sessionStorage.getItem(GUEST_SESSION_KEY)==='yes'}catch{return false}};
function rememberGuest(value){try{if(value)sessionStorage.setItem(GUEST_SESSION_KEY,'yes');else sessionStorage.removeItem(GUEST_SESSION_KEY)}catch{}}
let {preset,customizations,bodyByPreset,world}=loadAvatarWorkspace(store.state);
let premiumOwned=new Set(),premiumState='loading',previewPremium=null;
let arcadeTier=null,round=null,gameTab='play',shopFilter='all',previewReward=null,mission=null,missionPaused=false,watering=0,radarElapsed=0,missionSettlement=null;
const defaultExploreOrbit=()=>newOrbit({pitch:.53});
let exploreOrbit=defaultExploreOrbit(),wideView=false;
let exploreArea='park',walker=newWalker(),exploreReturn='home',exploreMode='map',mapFrame=0,mapLast=0;
let page='home',tab='appearance',focused=false,paused=false,busy=false,leaving=false,sessionLocked=false,viewer=null,weather=null,environment=environmentFor(null);
let writeTail=Promise.resolve(),writes=0;
const config=()=>customizations[preset],body=()=>bodyByPreset[preset];
const effectiveConfig=()=>restrictPremium(config(),premiumOwned);
const settings=()=>serializeAvatarWorkspace(store.state,{preset,customizations,bodyByPreset,world});
// Serialize avatar autosaves, style edits and first-account imports into one
// write stream. Each transaction starts from the last confirmed store state.
function queueWrite(transform){
 if(!entered||sessionLocked||store.readOnly)return Promise.reject(Error(store.message||'Sessão indisponível.'));
 writes++;
 const work=writeTail.then(()=>{if(sessionLocked||store.readOnly)throw Error('Sessão encerrada ou indisponível.');return store.save(transform(store.state))});
 writeTail=work.catch(()=>{});return work.finally(()=>{writes--})
}
const autosave=createAvatarAutosave({read:settings,write:value=>queueWrite(s=>withAvatarSettings(s,value)),onStatus:updateSaveUI});
function updateSaveUI(){
 const status=$('avatar-save-status'),state=store.readOnly?'error':autosave.status;
 if(state==='closed')return;
 const label=state==='pending'?'Alterações pendentes…':state==='saving'?'Salvando personagem…':state==='error'?'Não foi possível salvar · tente novamente':state==='blocked'?'Dados alterados em outro dispositivo · recarregue':hasSavedStudio(store.state)?(cloud.user?'Salvo na sua conta Google':'Salvo neste dispositivo'):'Ainda não salvo';
 status.textContent=store.readOnly?'Salvamento indisponível':label;status.dataset.state=state;
 if(autosave.error)status.title=autosave.error.message;else status.removeAttribute('title');
 const save=$('save-character');if(save){save.textContent=state==='saving'?'Salvando…':state==='error'?'Tentar salvar':state==='blocked'?'Recarregar para sincronizar':'Salvar personagem'+(autosave.dirty?' •':'');save.disabled=store.readOnly||state==='saving'||leaving;save.onclick=state==='blocked'?reloadAccount:saveCharacter}
 if(page==='games'&&state==='blocked')for(const control of content.querySelectorAll('.game-tile,.game-primary,.shop-item button,.game-controls button'))control.disabled=true;
 for(const id of ['account-save-status','studio-save-status','game-save-status','mission-result-save']){const indicator=$(id);if(indicator){indicator.textContent=status.textContent;indicator.dataset.state=state}}
}
const appearance=()=>({preset,...body(),manual:sanitizeCustomization(preset,effectiveConfig())});
const reduced=matchMedia('(prefers-reduced-motion: reduce)'),compact=matchMedia('(max-width:760px)');
function toast(message){$('toast').textContent=message;$('toast').classList.add('show');clearTimeout(toast.timer);toast.timer=setTimeout(()=>$('toast').classList.remove('show'),4400)}
function node(tag,cls,txt){const e=document.createElement(tag);if(cls)e.className=cls;if(txt!==undefined)e.textContent=txt;return e}
function button(label,action,cls='',active){const b=node('button',cls,label);b.type='button';b.onclick=action;if(active!==undefined){b.classList.toggle('selected',active);b.setAttribute('aria-pressed',String(active))}return b}
let landSelection=null,landBusy=false,landMessage='',previewLand=null;
const visualWorld=()=>previewLand?.visual||world;
const landDialog=$('land-dialog'),landPins=new Map();
for(const id of LAND_IDS){
 const def=LAND_UPGRADES[id],pin=button('＋ '+def.label,()=>openLand(id),'land-pin glass');pin.hidden=true;pin.setAttribute('aria-label','Evoluir '+def.label);$('land-pins').append(pin);landPins.set(id,pin)
}
function hideLandPins(){for(const pin of landPins.values())pin.hidden=true}
function placeLandPins(project,w,h){
 if((page!=='home'&&!(page==='explore'&&exploreArea==='home'))||focused&&page==='home'||previewPremium||previewReward||previewLand||landDialog.open){hideLandPins();return}
 const inside=world.place==='indoor',used=[];
 for(const id of LAND_IDS){
  const b=landPins.get(id);
  if(inside&&id!=='pet'){b.hidden=true;continue}
  const pos=project(LAND_UPGRADES[id].anchor);
  const top=page==='explore'?116:compact.matches?112:135,bottom=page==='explore'?148:compact.matches?205:110;
  if(!pos?.visible||pos.x<42||pos.x>w-42||pos.y<top||pos.y>h-bottom||used.some(q=>Math.abs(q.x-pos.x)<79&&Math.abs(q.y-pos.y)<41)){b.hidden=true;continue}
  used.push(pos);b.hidden=false;b.style.left=pos.x+'px';b.style.top=pos.y+'px';
  const text=(world.land[id]<LAND_UPGRADES[id].levels.length-1?'＋ ':'✓ ')+LAND_UPGRADES[id].label;if(b.textContent!==text)b.textContent=text
 }
}
function openLand(id=null){
 if(!entered||sessionLocked)return;
 if(previewLand)endLandPreview(false);
 landSelection=LAND_IDS.includes(id)?id:null;landMessage='';exploreControls.clear();hideLandPins();renderLandDialog();
 if(!landDialog.open)landDialog.showModal()
}
function renderLandDialog(){
 $('land-dialog-title').textContent=landSelection?LAND_UPGRADES[landSelection].label:'Evoluir terreno';
 $('land-wallet').textContent='◈ '+world.progress.coins.toLocaleString('pt-BR')+' moedas Vesti';
 $('land-items').replaceChildren();$('land-back').hidden=!landSelection;
 for(const id of landSelection?[landSelection]:LAND_IDS){
  const def=LAND_UPGRADES[id],current=world.land[id],next=nextLandUpgrade(world,id),card=node('article','land-card');
  const top=node('div','land-card-head');top.append(node('h3','',def.label),node('span','land-level','Nível '+landLevel(current)+' / '+LAND_MAX_LEVEL));card.append(top);
  card.append(node('p','land-current',def.levels[current].name));
  if(id==='house'&&garageStage(world.land))card.append(node('small','note','Garagem incluída · '+LAND_UPGRADES.garage.levels[garageStage(world.land)].name));
  const rail=node('div','land-rail');for(let n=1;n<def.levels.length;n++){const dot=node('i');dot.dataset.done=String(n<=current);rail.append(dot)}card.append(rail);
  if(next){card.append(node('h4','', 'Nível '+next.level+' · '+next.name),node('p','',next.description));
   const buy=button((id==='pet'&&current===0?'Construir casinha':'Evoluir')+' · ◈ '+next.price.toLocaleString('pt-BR'),()=>buyLand(id),'primary');
   buy.disabled=landBusy||autosave.status==='error'||!economyReady()||world.progress.coins<next.price;card.append(buy);
   if(world.progress.coins<next.price)card.append(node('small','note','Faltam '+(next.price-world.progress.coins).toLocaleString('pt-BR')+' moedas. Jogue para ganhar mais.'));
  }else card.append(node('small','land-complete','Nível máximo · 100'));
  if(landSelection){
   const milestones=node('details','land-milestones');milestones.open=true;milestones.append(node('summary','','Ver todos os níveis'));
   for(let stage=0;stage<def.levels.length;stage++){const item=def.levels[stage],row=node('div','land-milestone');row.dataset.state=stage<=current?'done':stage===current+1?'next':'locked';
    row.append(node('span','land-milestone-level',String(item.level)),node('span','',item.name),node('small','',stage<=current?'✓':item.price.toLocaleString('pt-BR')+' ◈'));
    const see=button('Ver',()=>startLandPreview(id,stage),'land-peek');see.setAttribute('aria-label','Prévia '+def.label+' nível '+item.level);see.disabled=!viewer?.world;row.append(see);milestones.append(row)}
   if(!viewer?.world)milestones.append(node('small','note','As prévias visuais precisam do modo 3D.'));card.append(milestones)
  }else card.append(button('Ver evoluções',()=>{landSelection=id;renderLandDialog()},'land-details'));
  $('land-items').append(card)
 }
 if(autosave.status==='error')$('land-items').append(button('Tentar salvar novamente',async()=>{if(landBusy)return;landBusy=true;renderLandDialog();const ok=await autosave.settle();landBusy=false;landMessage=ok?'Melhorias salvas.':'Salvamento indisponível. Tente novamente.';if(landDialog.open)renderLandDialog()},'account-button'));
 $('land-message').textContent=landMessage||'Usa apenas moedas obtidas nos jogos. Nenhum pagamento real.';
}
function startLandPreview(id,stageNumber){
 if(!viewer?.world||landBusy||!entered||sessionLocked)return;
 if(landDialog.open)landDialog.close();
 if(page!=='home')navigate('home');
 previewLand={id,stage:stageNumber,wide:wideView,focused,visual:landPreviewWorld(world,id,stageNumber)};focused=false;wideView=true;syncWide();
 $('face-focus').textContent='Ver rosto';$('face-focus').setAttribute('aria-pressed','false');
 app.dataset.landPreview='true';$('land-preview-label').textContent=LAND_UPGRADES[id].label+' · Nível '+landLevel(stageNumber)+' · '+LAND_UPGRADES[id].levels[stageNumber].name;
 $('land-preview').hidden=false;hideLandPins();applyWorld();viewer.frame?.()
}
function endLandPreview(reopen=false){
 if(!previewLand)return;
 const {id,wide,focused:wasFocused}=previewLand;previewLand=null;wideView=wide;focused=wasFocused;syncWide();
 $('face-focus').textContent=focused?'Ver corpo':'Ver rosto';$('face-focus').setAttribute('aria-pressed',String(focused));
 delete app.dataset.landPreview;$('land-preview').hidden=true;applyWorld();viewer?.frame?.();if(reopen)openLand(id)
}
$('land-preview-close').onclick=()=>endLandPreview(true);
async function buyLand(id){
 if(landBusy||autosave.status==='error'||!economyReady())return;
 const result=purchaseLandUpgrade(world,id);if(!result.ok)return;
 landBusy=true;landMessage='Salvando melhoria…';world=normalizeWorld(result.world);
 autosave.mark();applyWorld();
 // A purchase and its coin debit are written in one revision of the private document.
 if(page==='explore'&&exploreArea==='home'&&!canStandHome(walker.x,walker.z,world)){walker=homeWalker(world.place);viewer?.resetExplore?.()}
 renderLandDialog();const saved=await autosave.settle();landBusy=false;
 landMessage=saved?'Nível '+result.upgrade.level+' · '+result.upgrade.name+' desbloqueado!':'Melhoria pendente de salvamento. Sincronize antes de sair.';
 if(landDialog.open)renderLandDialog();if(page==='pet')renderPanel(true);toast(landMessage)
}
$('land-open').onclick=()=>openLand();$('land-close').onclick=()=>landDialog.close();
$('land-back').onclick=()=>{landSelection=null;renderLandDialog()};
$('home-walk-upgrade').onclick=()=>openLand();
landDialog.addEventListener('close',()=>{exploreControls.clear();if(page==='pet')renderPanel(true)});
function heading(parent,label,description){const div=node('div','empty');div.append(node('h3','',label));if(description)div.append(node('p','',description));parent.append(div);return div}
function setDirty(){autosave.mark();apply()}
function apply(){viewer?.apply(previewPremium?dressPremium(effectiveConfig(),previewPremium,toggleAccessory):effectiveConfig(),body());$('avatar-title').textContent='Vesti Studio · '+models[preset]}
function changeModel(id){if(preset===id)return;preset=id;autosave.mark();focused=false;wideView=false;syncWide();$('face-focus').textContent='Ver rosto';viewer?.select(id);apply();renderPanel()}
function updateMissionHUD(force=false,dt=0){
 if(!mission)return;
 const def=missionSpec(mission),near=nearestTarget(mission,walker),inReach=near&&near.distance<=missionRadius(mission);
 const text=(id,value)=>{const el=$(id);if(el.textContent!==value)el.textContent=value};
 text('mission-count',mission.count+' / '+def.goal+' '+def.unit);
 text('mission-time',timeLabel(def.seconds-mission.elapsed));
 $('mission-time').classList.toggle('urgent',def.seconds-mission.elapsed<12);
 if($('mission-progress').max!==def.goal)$('mission-progress').max=def.goal;if($('mission-progress').value!==mission.count)$('mission-progress').value=mission.count;
 const timing=skillTiming(mission),code=repairStatus(mission),drone=droneStatus(mission),mode=mission.mode;
 const actionHint=mode==='delivery'?(mission.cargoStage==='scan'?(timing?'Confirme a leitura na zona de precisão.':'Leve a carga ao leitor e registre.'):mission.cargoStage==='drop'?'Leve a carga ao destino e entregue.':'Procure a encomenda e recolha.'):
  mode==='fishing'?(timing?(timing.ready?'AGORA! '+(timing.step===1?'Fisgue':'Recolha')+' o peixe.':'Espere a zona verde. Pulso '+timing.step+'/'+timing.total):'Vá até a margem e lance a linha.'):
  mode==='mining'?(near?.target.refinery?'Refine o minério na central.':timing?(timing.ready?'AGORA! Extraia o minério.':'Aguarde a zona de precisão.'):'Extraia minério. Volte à refinaria quando lotar.'):
  mode==='repair'?(code?(code.show?'Memorize os símbolos nesta ordem.':(code.reverse?'Repita os símbolos na ordem INVERSA.':'Repita a sequência pelos botões abaixo.')):'Aproxime-se da torre e inicie o diagnóstico.'):
  mode==='drones'?(mission.carrying?'Guie o drone à plataforma e confirme o resgate.':mission.lockActive?'Acompanhe o drone para manter o sinal.':'Aproxime-se do drone em movimento e sincronize.'):
  mode==='aurora'?(!gateOpen(mission)?'Portal fechado. Espere a abertura e atravesse.':'Atravesse o portal ativo e siga a rota.'):def.instruction;
 text('mission-instruction',missionPaused?'Jogo pausado. Retome quando quiser.':actionHint);
 text('mission-difficulty',def.difficulty||'Clássico');
 const detail=mode==='delivery'&&mission.carrying?'Prazo da carga: '+timeLabel(def.carryLimit-(mission.elapsed-mission.carrySince)):mode==='mining'?'Mochila: '+mission.oreHold+'/'+def.capacity:mode==='repair'&&code?'Circuito '+code.round+'/'+code.rounds+' · '+code.index+'/'+code.length:mode==='drones'?(drone.escorting?'Em resgate':drone.active?'Sinal '+drone.percent+'%':'Buscando sinal'):mode==='aurora'?'Portal '+Math.min(mission.count+1,def.goal)+' · '+(gateOpen(mission)?'ABERTO':'FECHADO'):'';
 text('mission-phase',detail);$('mission-phase').hidden=!detail;
 const fishHUD=$('fish-timing');fishHUD.hidden=!timing;
 if(timing){
  $('fish-marker').style.left=timing.percent+'%';const window=fishHUD.querySelector('.fish-window');window.style.left=timing.startPercent+'%';window.style.width=(timing.endPercent-timing.startPercent)+'%';
  fishHUD.classList.toggle('ready',Boolean(timing.ready));fishHUD.querySelector('.fish-track').setAttribute('aria-valuenow',String(Math.round(timing.percent)));
  text('fish-feedback',timing.ready?'Toque agora!':'Aguarde a zona verde · '+timing.step+'/'+timing.total);
 }
 const codePanel=$('mission-code');codePanel.hidden=!code;
 if(code){text('mission-code-display',code.show?code.code.map(i=>CODE_SYMBOLS[i]).join('  '):Array.from({length:code.length},(_,i)=>i<code.index?'✓':'•').join('  '));
  for(const b of codePanel.querySelectorAll('button'))b.disabled=code.show||missionPaused||!inReach||mission.finished;
 }
 text('mission-near',mission.finished?'':inReach?(mission.feedback||'Objetivo ao alcance!'):near?'Próximo objetivo · '+Math.ceil(near.distance)+' m':'');
 text('mission-pause',missionPaused?'▶ Retomar':'Ⅱ Pausar');$('mission-pause').setAttribute('aria-pressed',String(missionPaused));
 const action=$('mission-action');action.hidden=!actionMode(mode)||Boolean(code)||Boolean(drone?.active);
 text('mission-action',mode==='fishing'?(timing?(timing.step===1?'Fisgar':'Recolher'):'Lançar linha'):mode==='delivery'?(mission.cargoStage==='scan'?(timing?'Confirmar leitura':'Iniciar leitura'):mission.cargoStage==='drop'?'Entregar':'Recolher caixa'):mode==='mining'?(near?.target.refinery?'Refinar carga':timing?(timing.step===timing.total?'Extrair':'Perfurar'):'Preparar broca'):mode==='drones'?(mission.carrying?'Confirmar resgate':'Sincronizar'):'Diagnosticar');
 action.classList.toggle('fish-ready',Boolean(timing?.ready));
 action.disabled=missionPaused||mission.finished||watering>0||!economyReady()||!inReach;
 radarElapsed+=dt;if(force||radarElapsed>=.10){paintMissionRadar($('mission-radar'),mission,walker,exploreOrbit.yaw);radarElapsed=0}
}
function showMission(){
 const hud=$('mission-hud');hud.hidden=!mission;$('mission-finish').hidden=true;$('mission-action').hidden=!actionMode(mission?.mode);$('fish-timing').hidden=true;$('mission-code').hidden=true;
 $('explore-title').textContent=mission?MISSIONS[mission.mode].title:exploreArea==='home'?'Meu terreno':onlinePark?'Parque online':'Parque Vesti';
 $('explore-reset').textContent=mission?'↻ Recomeçar':'↻ Reiniciar';
 $('explore-reset').title=mission?'Recomeçar sem recompensa pela partida atual':'Retorna ao ponto inicial';
 if(mission){missionPaused=false;watering=0;missionSettlement=null;updateMissionHUD(true)}
}
function launchMission(mode,tier){
 if(!economyReady()){toast('O salvamento precisa estar disponível para jogar.');return}
 if(!ACTIVE_MISSIONS.includes(mode))return;
 mission=createMission(mode,crypto.randomUUID(),Math.random,{level:levelInfo(gameProgress()).level,tier});navigate('explore');
}
function settleMission(){
 if(!mission?.finished||missionSettlement?.id===mission.id)return;
 missionSettlement={id:mission.id,accepted:economyReady()};
 if(missionSettlement.accepted)saveGameProgress(awardMission(gameProgress(),mission));
}
function finishMission(){
 if(!mission?.finished||!$('mission-finish').hidden)return;
 settleMission();
 exploreControls.clear();missionPaused=false;
 const reward=missionReward(mission),def=missionSpec(mission),canSave=missionSettlement.accepted,medal=missionMedal(mission);
 $('mission-finish').dataset.medal=medal||'none';
 $('mission-result-icon').textContent=mission.success?(medal==='gold'?'🥇':medal==='silver'?'🥈':'🥉'):'◇';
 $('mission-result-title').textContent=mission.success?('Medalha de '+(medal==='gold'?'ouro':medal==='silver'?'prata':'bronze')):'Tempo esgotado';
 $('mission-result-detail').textContent=mission.count+' de '+def.goal+' '+def.unit+' · '+def.difficulty+' · '+(mission.elapsed.toFixed(2).replace('.',',')+' s')+' · '+mission.misses+' erros';
 $('mission-result-reward').textContent=canSave?'+'+reward.coins+' moedas · +'+reward.xp+' XP':'Recompensa indisponível';
 $('mission-finish').hidden=false;updateSaveUI();
 if(!canSave)$('mission-result-save').textContent='Não foi possível registrar o resultado nesta sessão.';
 $('mission-again').disabled=!economyReady();$('mission-result-title').focus({preventScroll:true});
}
function performMissionAction(codeKey=null){
 if(!mission||!actionMode(mission.mode)||missionPaused||mission.finished||watering>0||!economyReady())return;
 const next=stepMission(mission,walker,0,{interact:true,codeKey});if(next===mission)return;
 const p=mission.mode==='fishing'?{x:-5.9,z:-5.8}:nearestTarget(mission,walker)?.target;
 if(p)walker={...walker,yaw:Math.atan2(p.x-walker.x,p.z-walker.z),moving:false,blend:0};
 const completed=next.count>mission.count;mission=next;watering=completed?.22:0;settleMission();exploreControls.clear();updateMissionHUD(true);
}
function advanceExplorer(dt,activeDelta=dt){
 if(mission){
  if(!economyReady()&&!mission.finished){missionPaused=true;updateMissionHUD(true,dt)}
  if(!missionPaused)watering=Math.max(0,watering-activeDelta);
 }
 const stopped=mission&&(missionPaused||mission.finished||watering>0);
 // Substep low-frame-rate devices so a timed challenge is not slowed
 // disproportionately while collision checks stay at the original 50 ms limit.
 let remaining=mission?activeDelta:dt;
 while(remaining>1e-6){const slice=Math.min(.05,remaining);remaining-=slice;
  const input=stopped||landDialog.open?{x:0,z:0}:cameraRelative(exploreControls.input.read(slice),exploreOrbit.yaw);
  walker=exploreArea==='home'?stepHomeWalker(walker,input,slice,world):stepWalker(walker,input,slice,mission?{speed:missionSpeed(mission)}:{});
 }
 if(mission){
  if(!missionPaused&&!mission.finished)mission=stepMission(mission,walker,activeDelta);
  updateMissionHUD(false,dt);
  if(mission.finished&&watering===0)finishMission();
 }
 const status=watering>0?(mission?.mode==='garden'?'Regando':mission?.mode==='fishing'?'Pescando':'Entrega realizada'):missionPaused?'Pausado':mission?.mode==='drones'&&mission?.carrying?'Guiando drone':mission?.carrying?'Transportando':mission?.mode==='mining'&&skillTiming(mission)?'Minerando':fishingTiming(mission)?'Pescando':walker.moving?'Caminhando':'Parado';
 if(onlinePark){localWave=Math.max(0,localWave-dt);updateOnlineHud()}
 if($('explore-status').textContent!==status)$('explore-status').textContent=status;
 return walker
}
function drawMapFrame(time){
 if(page!=='explore'||exploreMode!=='map')return;
 const elapsed=Math.min(.25,Math.max(0,(time-mapLast)/1000)),dt=Math.min(.05,elapsed);mapLast=time;
 if(!document.hidden){advanceExplorer(dt,elapsed);drawCurrentMap()}
 mapFrame=requestAnimationFrame(drawMapFrame)
}
function drawCurrentMap(){
 const c=$('explore-map');
 if(exploreArea==='home'){const project=paintHomeMap(c,walker,exploreOrbit,environment,world);if(project)placeLandPins(project,c.clientWidth,c.clientHeight)}
 else {hideLandPins();paintExploreMap(c,walker,exploreOrbit,environment,mission,onlinePark?peers:[],findFriend)}
}
function resetExplorer(){
 if(mission){if(!economyReady()){toast('Sincronize seu progresso antes de jogar.');return}mission=createMission(mission.mode,crypto.randomUUID(),Math.random,{level:levelInfo(gameProgress()).level,tier:mission.tier});showMission()}
 walker=exploreArea==='home'?homeWalker(world.place):newWalker();exploreOrbit=defaultExploreOrbit();exploreControls.clear();$('explore-status').textContent='Parado';viewer?.resetExplore?.();
 if(mission){updateMissionHUD(true);$('explore-overlay').focus({preventScroll:true})}
 if(exploreMode==='map')drawCurrentMap()
}
function navigate(next,area='park'){
 if(!entered)return;
 if(previewLand)endLandPreview(false);
 hideLandPins();
 if(previewPremium&&next!=='home'){previewPremium=null;$('reward-preview').hidden=true;apply()}
 if(previewReward&&next!=='home'){previewReward=null;$('reward-preview').hidden=true;viewer?.preview?.(null)}
 if(!['home','studio','styles','friends','account','pet','games','explore'].includes(next))next='home';
 if(next==='explore'&&page==='explore')return;
 if($('friend-chat').open)$('friend-chat').close();
 if(page==='friends'&&next!=='friends'){clearInterval(socialRefresh);socialRefresh=null}
 if(page==='explore'){stopOnline();mapGestures.clear();exploreControls.clear();cancelAnimationFrame(mapFrame);viewer?.stopExplore?.();$('explore-overlay').hidden=true;$('home-walk-tools').hidden=true;delete app.dataset.exploreMode;delete app.dataset.exploreArea;mission=null;missionPaused=false;watering=0;missionSettlement=null;$('mission-finish').hidden=true}
 if(next==='explore'){
  exploreArea=area==='home'?'home':'park';exploreReturn=page==='games'?'games':page==='friends'?'friends':'home';walker=exploreArea==='home'?homeWalker(world.place):newWalker();exploreOrbit=defaultExploreOrbit();exploreControls.clear();
  try{exploreMode=viewer?.startExplore?.()?'3d':'map'}catch(error){console.warn('Exploração 3D indisponível:',error);viewer?.stopExplore?.();exploreMode='map'}
  app.dataset.exploreMode=exploreMode;app.dataset.exploreArea=exploreArea;$('explore-map').setAttribute('aria-label',exploreArea==='home'?'Mapa acessível do meu terreno':'Mapa acessível do Parque Vesti');$('explore-overlay').setAttribute('aria-label',exploreArea==='home'?'Controles do meu terreno':'Controles do Parque Vesti');$('home-walk-tools').hidden=exploreArea!=='home';$('explore-title').textContent=exploreArea==='home'?'Meu terreno':'Parque Vesti';updateHomeWalkUI();$('explore-mode-label').textContent=exploreMode==='3d'?'EXPLORAÇÃO 3D':'MAPA 2D · 3D INDISPONÍVEL';$('explore-overlay').hidden=false;$('explore-status').textContent='Parado';showMission();
 }
 const cameFromExplore=page==='explore';page=next;if(cameFromExplore&&page!=='explore')viewer?.frame?.();if(page==='studio'&&wideView){wideView=false;syncWide();viewer?.frame?.()}app.dataset.page=page;panel.hidden=page==='home'||page==='explore';
 for(const b of document.querySelectorAll('.scene-nav button')){if(b.dataset.page===next)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')}
 $('pet-open').setAttribute('aria-pressed',String(page==='pet'));
 if(page==='explore'){
  $('explore-overlay').focus({preventScroll:true});
  if(exploreMode==='map'){mapLast=performance.now();mapFrame=requestAnimationFrame(drawMapFrame)}
  else viewer?.resetExplore?.();
 }else if(page!=='home'){const labels={studio:'Personalizar',styles:'Meus estilos',friends:'Amigos',account:'Minha conta',pet:'Meu pet',games:'Jogos e loja'};$('panel-title').textContent=labels[page];$('panel-kicker').textContent=page==='games'?'VESTI JOGOS':'VESTI STUDIO';renderPanel();if(page==='friends'){void refreshSocial();clearInterval(socialRefresh);socialRefresh=setInterval(()=>{if(page==='friends'&&!document.hidden&&!socialBusy&&!content.contains(document.activeElement))void refreshSocial()},6000)}}
 requestAnimationFrame(()=>viewer?.resize());
}
const changeExploreAngle=(dx,dy)=>{exploreOrbit=rotateOrbit(exploreOrbit,dx,dy,{minPitch:.10,maxPitch:1.18})};
const changeExploreZoom=factor=>{exploreOrbit=zoomOrbit(exploreOrbit,factor,{minZoom:.62,maxZoom:1.55})};
const mapGestures=connectOrbitGestures($('explore-map'),{active:()=>page==='explore'&&exploreMode==='map'&&!landDialog.open,rotate:changeExploreAngle,zoom:changeExploreZoom,keyboard:()=>false});
$('explore-camera-reset').onclick=()=>{exploreOrbit=defaultExploreOrbit()};
const exploreControls=connectExploreInput($('explore-overlay'),{active:()=>page==='explore'&&!landDialog.open&&!$('friend-chat').open,onExit:()=>navigate(exploreReturn),onReset:resetExplorer});
$('explore-open').onclick=()=>navigate('explore');$('home-walk-open').onclick=()=>navigate('explore','home');
$('reward-preview-close').onclick=()=>{gameTab=previewPremium?'premium':'shop';navigate('games')};
function showRewardPreview(id){
 if(!viewer?.preview){toast('A prévia requer o modo 3D.');return}
 previewPremium=null;apply();previewReward=id;viewer.preview(id);focused=false;wideView=false;syncWide();$('face-focus').textContent='Ver rosto';$('face-focus').setAttribute('aria-pressed','false');viewer.reset?.();
 $('reward-preview-label').textContent='Experimentando · '+SHOP[id].name+' (não adquirido)';$('reward-preview').hidden=false;navigate('home')
}
$('mission-action').onclick=()=>performMissionAction();
for(const b of $('mission-code').querySelectorAll('button'))b.onclick=()=>performMissionAction(Number(b.dataset.code));
$('mission-pause').onclick=()=>{if(!mission||mission.finished)return;if(!economyReady()){toast('Sincronize o progresso antes de continuar.');return}missionPaused=!missionPaused;exploreControls.clear();updateMissionHUD(true)};
$('mission-again').onclick=resetExplorer;
$('mission-back').onclick=()=>navigate('games');
window.addEventListener('blur',()=>{if(page==='explore'&&mission&&!mission.finished){missionPaused=true;exploreControls.clear();updateMissionHUD(true)}});
window.addEventListener('keydown',e=>{
 if(page!=='explore'||!mission||e.repeat||e.ctrlKey||e.metaKey||e.altKey)return;
 if(mission.mode==='repair'&&/^Digit[1-4]$/.test(e.code)){e.preventDefault();performMissionAction(Number(e.code.slice(-1))-1);return}
 if(e.code==='KeyE'||(e.code==='Space'&&!e.target?.matches?.('button,input,select,textarea,[contenteditable=true]'))){e.preventDefault();performMissionAction()}
});
for(const b of document.querySelectorAll('.scene-nav button'))b.onclick=()=>navigate(b.dataset.page);
$('open-studio').onclick=()=>navigate('studio');$('close-panel').onclick=()=>navigate('home');document.querySelector('.brand').onclick=e=>{e.preventDefault();navigate('home')};
function syncWide(){ $('world-view').textContent=wideView?'Ver personagem':'Ver ambiente';$('world-view').setAttribute('aria-pressed',String(wideView)) }
function setWide(value){wideView=value;syncWide();viewer?.frame?.()}
$('world-view').onclick=()=>{focused=false;$('face-focus').textContent='Ver rosto';$('face-focus').setAttribute('aria-pressed','false');setWide(!wideView)};
$('face-focus').onclick=()=>{wideView=false;syncWide();focused=!focused;viewer?.focus(focused);$('face-focus').textContent=focused?'Ver corpo':'Ver rosto';$('face-focus').setAttribute('aria-pressed',String(focused))};
$('reset-view').onclick=()=>{wideView=false;syncWide();focused=false;$('face-focus').textContent='Ver rosto';$('face-focus').setAttribute('aria-pressed','false');viewer?.reset?.()};
function updateHomeWalkUI(){$('home-walk-door').textContent=world.place==='indoor'?'Sair de casa':'Entrar em casa';$('home-walk-coins').textContent='◈ '+world.progress.coins.toLocaleString('pt-BR');$('pet-open').textContent=hasDog(world)?'🐾 Pet':'🐾 Espaço pet'}
function applyWorld(){
 const display=visualWorld();stage.dataset.place=display.place;updateHomeWalkUI();
 $('house-label').textContent=world.place==='indoor'?'Sair de casa':'Entrar em casa';
 $('house-toggle').setAttribute('aria-pressed',String(world.place==='indoor'));
 viewer?.world?.(display);viewer?.lighting(environment);
}
function changeWorld(patch){world=normalizeWorld({...world,...patch});autosave.mark();applyWorld()}
$('house-toggle').onclick=()=>{
 if(!entered||!viewer?.world)return;
 if(focused){focused=false;$('face-focus').textContent='Ver rosto';$('face-focus').setAttribute('aria-pressed','false');viewer.focus(false)}
 changeWorld({place:world.place==='indoor'?'outdoor':'indoor'});wideView=world.place==='indoor';syncWide();viewer?.frame?.();
 stage.classList.remove('place-changing');void stage.offsetWidth;stage.classList.add('place-changing');
};
$('home-walk-door').onclick=()=>{if(page!=='explore'||exploreArea!=='home')return;changeWorld({place:world.place==='indoor'?'outdoor':'indoor'});walker=homeWalker(world.place);exploreControls.clear();viewer?.resetExplore?.();if(exploreMode==='map')drawCurrentMap()};
$('pet-open').onclick=()=>{if(focused){focused=false;$('face-focus').textContent='Ver rosto';$('face-focus').setAttribute('aria-pressed','false');viewer?.focus(false)}navigate(page==='pet'?'home':'pet')};
$('wave').onclick=()=>{if(focused){focused=false;$('face-focus').textContent='Ver rosto';$('face-focus').setAttribute('aria-pressed','false');viewer?.focus(false)}if(!viewer?.wave?.())toast('Aguarde o gesto atual terminar.')};
function motionState(){stage.dataset.paused=String(paused||reduced.matches);$('motion').textContent=reduced.matches?'Movimento reduzido':paused?'Retomar':'Pausar';$('motion').disabled=reduced.matches;$('motion').setAttribute('aria-pressed',String(paused||reduced.matches));$('wave').disabled=paused||reduced.matches||!viewer?.wave;const petAction=$('pet-interact');if(petAction)petAction.disabled=paused||reduced.matches||!viewer?.interact}
$('motion').onclick=()=>{paused=!paused;motionState()};reduced.addEventListener('change',motionState);motionState();
function colorControl(slot,defaultColor,container){const field=node('label','','Cor');const input=node('input');input.type='color';input.value=config().colors[slot]||defaultColor||'#b9c9ca';input.setAttribute('aria-label','Cor de '+slot);input.oninput=()=>{config().colors[slot]=input.value;setDirty()};field.append(input);container.append(field)}
function optionsSection(parent,slot,label,hair=false){
 const group=node('section','section'),head=node('div','section-head');head.append(node('h3','',label));const current=effectiveConfig()[slot]||(slot==='socks'?'none':'');
 colorControl(slot,studioCatalog[slot][current]?.color,head);group.append(head);
 const grid=node('div',hair?'hair-grid':'option-grid');
 for(const [i,[id,item]] of Object.entries(studioCatalog[slot]).entries()){
  if(!hasPremium(id,premiumOwned))continue;
  const b=button(hair?'':item.label,()=>{if(slot==='socks'&&id==='none')delete config().socks;else config()[slot]=id;delete config().colors[slot];setDirty();renderPanel(true)},hair?'hair-card':'choice',current===id);
  if(hair){if(i<16){const pic=node('span','hair-img');pic.style.backgroundPosition=(i%4*100/3)+'% '+Math.floor(i/4)*100/3+'%';b.append(pic)}else b.classList.add('new-hair');b.append(node('span','',item.label));}
  else{const swatch=node('span','swatch');swatch.style.backgroundColor=item.color||'#888';b.prepend(swatch)}
  grid.append(b)
 }
 group.append(grid);parent.append(group)
}
function selectField(parent,label,options,value,handler){const field=node('label','field',label),select=node('select');for(const [id,label] of Object.entries(options)){const o=node('option','',label);o.value=id;select.append(o)}select.value=value;select.onchange=()=>{handler(select.value);setDirty()};field.append(select);parent.append(field)}
function sliderField(parent,label,value,min,max,handler){const field=node('label','field'),name=node('span','',label+' · '+value),range=node('input');range.type='range';range.min=min;range.max=max;range.value=value;range.oninput=()=>{name.textContent=label+' · '+range.value;handler(range.value);setDirty()};field.append(name,range);parent.append(field)}
function renderAppearance(parent){
 optionsSection(parent,'hair','Cabelo',true);
 if(hideHairFor(config().accessories))parent.append(node('p','note','O acessório escolhido cobre o cabelo. Retire-o para ver o penteado.'));
 const studio=sanitizeStudio(config().studio),face=sanitizeFace(config().face);
 const identity=node('details');identity.append(node('summary','','Pele e detalhes do rosto'));
 const beard=node('details');beard.append(node('summary','','Barba e bigode'));for(const key of ['beard','beardTone']){const field=studioOptions[key];selectField(beard,field.label,field.options,studio[key],value=>{config().studio={...sanitizeStudio(config().studio),[key]:value}})}parent.append(beard);
 for(const [key,field] of Object.entries(studioOptions).filter(([k])=>!['beard','beardTone'].includes(k)))selectField(identity,field.label,field.options,studio[key],value=>{config().studio={...sanitizeStudio(config().studio),[key]:value}});
 selectField(identity,'Cor dos olhos',{...eyeColors,original:'Azul acinzentado padrão'},face.eyeColor,value=>{config().face={...sanitizeFace(config().face),eyeColor:value}});parent.append(identity);
 for(const group of faceSliderGroups){const d=node('details');d.append(node('summary','',group.label));for(const [key,label] of group.fields)sliderField(d,label,face[key],-100,100,value=>{config().face={...sanitizeFace(config().face),[key]:Number(value)}});parent.append(d)}
 const proportion=node('details');proportion.append(node('summary','','Proporções e pose'));sliderField(proportion,'Altura',body().height,90,110,value=>{body().height=value});sliderField(proportion,'Largura',body().shape,-8,8,value=>{body().shape=value});selectField(proportion,'Pose',{idle:'Natural',vesti_pose:'Pose Vesti'},body().animation,value=>{body().animation=value;viewer?.pose(value)});parent.append(proportion);
 parent.append(button('Redefinir apenas este personagem',()=>{if(!confirm('Redefinir a aparência deste personagem?'))return;customizations[preset]=defaultCustomization(preset);bodyByPreset[preset]=neutralBody();viewer?.pose('idle');setDirty();renderPanel(true)},'account-button'))
}
const families={head:'Chapéus e bonés',eyes:'Óculos',neck:'Colares e lenços',wrist:'Relógios e pulseiras',bag:'Bolsas e mochilas',ears:'Acessórios de orelha',waist:'Cintos',face:'Acessórios de rosto',other:'Outros acessórios'};
function renderAccessories(parent){
 const groups=new Map();for(const [id,item] of Object.entries(studioCatalog.accessory)){if(!hasPremium(id,premiumOwned))continue;const key=item.family||'other';if(!groups.has(key))groups.set(key,[]);groups.get(key).push([id,item])}
 for(const [family,items] of groups){const section=node('section','section');section.append(node('h3','',families[family]||family));const grid=node('div','option-grid');
  for(const [id,item] of items){const active=config().accessories.includes(id),b=button(item.label,()=>{config().accessories=toggleAccessory(config().accessories,id);setDirty();renderPanel(true)},'choice',active);const swatch=node('span','swatch');swatch.style.backgroundColor=item.color; b.prepend(swatch);grid.append(b)}
  section.append(grid);
  for(const [id,item] of items.filter(([id])=>config().accessories.includes(id))){const row=node('div','section-head');row.style.marginTop='9px';row.append(node('span','note',item.label));colorControl('acc_'+id,item.color,row);section.append(row)}
  parent.append(section)
 }
}
function renderStudio(){
 const modelSwitch=node('div','model-switch');for(const [id,label] of Object.entries(models))modelSwitch.append(button(label,()=>changeModel(id),'',preset===id));content.append(modelSwitch);
 const tabs=node('div','tabs');for(const [id,label] of Object.entries({appearance:'Aparência',clothes:'Roupas',shoes:'Calçados',accessories:'Acessórios'}))tabs.append(button(label,()=>{tab=id;renderPanel()},'',tab===id));content.append(tabs);
 if(tab==='appearance')renderAppearance(content);else if(tab==='clothes'){optionsSection(content,'top','Parte de cima');optionsSection(content,'bottom','Parte de baixo')}else if(tab==='shoes'){optionsSection(content,'footwear','Calçados');optionsSection(content,'socks','Meias')}else renderAccessories(content);
 if(tab!=='appearance')content.append(button('Ver coleção premium na loja',()=>{gameTab='premium';navigate('games')},'premium-link'));
 const actions=node('div','actions'),save=button('Salvar personagem',saveCharacter,'primary');save.id='save-character';actions.append(save,button('Salvar estilo',()=>{$('style-name').value='';$('style-dialog').showModal()}));content.append(actions);const indicator=node('p','note');indicator.id='studio-save-status';indicator.setAttribute('role','status');indicator.setAttribute('aria-live','polite');content.append(indicator);updateSaveUI();
 if(store.readOnly)content.append(node('p','note',store.message))
}
async function persist(fn,success){if(!entered||sessionLocked||busy||leaving||store.readOnly){toast(store.message||'Aguarde ou recarregue antes de salvar.');return false}busy=true;try{await queueWrite(fn);toast(success);return true}catch(e){toast(e.message||'Não foi possível confirmar o salvamento.');return false}finally{busy=false;updateSaveUI()}}
async function saveCharacter(){
 if(!entered||sessionLocked||leaving||store.readOnly)return;
 if(!autosave.dirty&&!hasSavedStudio(store.state))autosave.mark();
 if(await autosave.settle())toast(cloud.user?'Personagem salvo na sua conta Google.':'Personagem salvo neste dispositivo.');
 else toast(autosave.error?.message||'Não foi possível salvar. Tente novamente.')
}
$('cancel-style').onclick=()=>$('style-dialog').close();
$('style-form').onsubmit=async e=>{e.preventDefault();const name=$('style-name').value.trim(),look=structuredClone(appearance());if(await persist(s=>withCompleteLook(s,[],look,name),'Estilo salvo!')){$('style-dialog').close();navigate('styles')}};
function renderStyles(){
 const looks=store.state.looks.flatMap(l=>{const a=verifiedAppearance(l);return a&&Object.hasOwn(models,a.preset)&&l.items.length===0?[{l,a}]:[]});
 if(!looks.length){const empty=heading(content,'Crie seu primeiro estilo','Salve combinações completas de roupas, acessórios, rosto e proporções para usar novamente.');empty.append(button('Criar estilo',()=>navigate('studio'),'primary account-button'));return}
 for(const {l,a} of looks){const card=node('article','style-card');card.append(node('h3','',l.name),node('p','note',models[a.preset]+' · '+(studioCatalog.top[a.manual.top]?.label||'')+' · '+(studioCatalog.bottom[a.manual.bottom]?.label||'')));
 const actions=node('div','actions');actions.append(button('Usar estilo',()=>{preset=a.preset;customizations[preset]=sanitizeCustomization(preset,a.manual);bodyByPreset[preset]={shape:String(a.shape),height:String(a.height),animation:a.animation};autosave.mark();viewer?.select(preset);apply();navigate('studio')},'primary'),button('Excluir',async()=>{if(confirm('Excluir este estilo salvo?')&&await persist(s=>withoutLook(s,l.id),'Estilo excluído.'))renderPanel()}));card.append(actions);content.append(card)}
}
function stopOnline(){
 onlinePark=false;findFriend=null;peers=[];localWave=0;void connection?.stop();viewer?.socialPeers?.([]);updateOnlineHud();
}
function updateOnlineHud(){
 $('online-hud').hidden=!onlinePark;$('online-wave').hidden=!onlinePark;$('explore-title').textContent=onlinePark?'Parque online':exploreArea==='home'?'Meu terreno':'Parque Vesti';
 if(!onlinePark)return;
 const text=(id,value)=>{if($(id).textContent!==value)$(id).textContent=value};
 text('online-status',onlineStatus==='online'?peers.length+' '+(peers.length===1?'amigo no parque':'amigos no parque'):onlineStatus==='error'?onlineDetail:'Conectando ao parque…');
 const target=peers.find(p=>p.code===findFriend);
 let direction='';if(target){const dx=target.x-walker.x,dz=target.z-walker.z,d=Math.hypot(dx,dz),a=Math.atan2(dx*Math.cos(exploreOrbit.yaw)-dz*Math.sin(exploreOrbit.yaw),-(dx*Math.sin(exploreOrbit.yaw)+dz*Math.cos(exploreOrbit.yaw)));direction=d<1.4?' · bem perto':' · '+['↑','↗','→','↘','↓','↙','←','↖'][(Math.round(a/(Math.PI/4))+8)%8]}
 text('online-target',target?target.nickname+' · '+Math.round(Math.hypot(target.x-walker.x,target.z-walker.z))+' m'+direction:findFriend?'Aguardando seu amigo no parque…':peers.length?peers.map(p=>p.nickname).join(' · '):'Convide seus amigos para entrar no parque.');
 $('online-wave').disabled=onlineStatus!=='online';
}
function joinOnline(code=null){
 if(!socialData?.profile||!connection||page==='explore')return;
 onlinePark=true;findFriend=code;mission=null;navigate('explore');updateOnlineHud();void connection.start();
}
$('online-wave').onclick=()=>{if(!onlinePark)return;localWave=1.65;connection?.wave();toast('Você acenou!')};
async function refreshSocial(){
 if(!socialGateway||socialBusy||sessionLocked)return;
 socialBusy=true;try{const data=await socialGateway.list();if(sessionLocked)return;socialData=data;socialMessage=''}catch(e){socialMessage=socialError(e)}finally{socialBusy=false;if(page==='friends'&&!sessionLocked&&!content.contains(document.activeElement))renderPanel(true)}
}
async function socialChange(action,value){
 if(!socialGateway||socialBusy||sessionLocked)return;
 socialBusy=true;socialMessage='';renderPanel(true);
 try{const data=await socialGateway.change(action,value);if(sessionLocked)return;socialData=data;toast(action==='send'?'Pedido enviado!':action==='accept'?'Agora vocês são amigos!':'Alteração salva.')}
 catch(e){socialMessage=socialError(e)}
 finally{socialBusy=false;if(page==='friends'&&!sessionLocked)renderPanel(true)}
}
function renderFriends(){
 if(!socialGateway){heading(content,'Encontre seus amigos','Entre com sua conta Google para adicionar amigos e jogar no parque online.');content.append(button('Entrar com Google',()=>returnToLogin(false),'primary account-button'));return}
 const section=(title,desc)=>heading(content,title,desc);
 content.append(node('p','social-intro','Convide amigos pelo código do Vesti. Somente amigos aceitos podem ver você no parque online.'));
 if(socialMessage){const msg=node('p','social-error',socialMessage);msg.setAttribute('role','status');content.append(msg)}
 if(!socialData){section(socialBusy?'Conectando…':'Conectar ao Vesti Social','Suas roupas, moedas e estilos permanecem privados.');const b=button('Tentar novamente',()=>{void refreshSocial();renderPanel(true)},'account-button');b.disabled=socialBusy;content.append(b);return}
 const field=(label,placeholder,max,value='')=>{const w=node('label','field',label),i=node('input');i.type='text';i.maxLength=max;i.placeholder=placeholder;i.value=value;i.autocomplete='off';w.append(i);return [w,i]};
 if(!socialData.profile){
  section('Crie seu perfil social','Escolha o nome que seus amigos verão. Seu e-mail não será mostrado.');
  const form=node('form'),[w,i]=field('Apelido','Ex.: Gui',24);i.required=true;i.minLength=2;const submit=node('button','primary account-button','Criar perfil');submit.type='submit';submit.disabled=socialBusy;form.append(w,submit);form.onsubmit=e=>{e.preventDefault();if(i.value.trim().length>=2)void socialChange('profile',i.value.trim())};content.append(form);return
 }
 const p=socialData.profile,box=node('article','friend-profile');box.append(node('small','','SEU CÓDIGO DE AMIGO'),node('h3','',p.nickname));
 const code=node('div','friend-code'),codeText=node('strong','',p.code.match(/.{1,4}/g).join('-'));code.append(codeText,button('Copiar',async()=>{try{await navigator.clipboard.writeText(p.code);toast('Código copiado!')}catch{toast('Selecione e copie o código.')}}));box.append(code);
 const edit=node('details');edit.append(node('summary','','Alterar apelido'));const editForm=node('form'),[ew,ei]=field('Novo apelido','',24,p.nickname);ei.required=true;ei.minLength=2;const es=node('button','account-button','Salvar apelido');es.type='submit';es.disabled=socialBusy;editForm.append(ew,es);editForm.onsubmit=e=>{e.preventDefault();if(ei.value.trim().length>=2)void socialChange('profile',ei.value.trim())};edit.append(editForm);box.append(edit);content.append(box);
 const join=button('Entrar no parque online',()=>joinOnline(),'primary account-button');join.disabled=socialBusy;content.append(join,node('p','note','Ao entrar, seus amigos poderão ver seu apelido, personagem e posição dentro do jogo. Sair do parque encerra a presença.'));
 const form=node('form','friend-add'),[fw,fi]=field('Adicionar amigo','Código de 16 caracteres',19);fi.required=true;const fs=node('button','primary','Enviar pedido');fs.type='submit';fs.disabled=socialBusy;form.append(fw,fs);form.onsubmit=e=>{e.preventDefault();const code=codeFor(fi.value);if(!CODE.test(code)){toast('Confira o código de 16 caracteres.');return}void socialChange('send',code)};content.append(form);
 const groups=[['received','Pedidos recebidos'],['accepted','Meus amigos'],['sent','Pedidos enviados'],['blocked','Bloqueados']];
 for(const [state,title] of groups){
  const list=socialData.links.filter(l=>l.state===state);if(!list.length&&state!=='accepted')continue;
  const group=node('section','friends-group');group.append(node('h3','',title+' ('+list.length+')'));
  if(!list.length)group.append(node('p','note','Envie seu código para alguém e aceite o pedido para se encontrarem.'));
  for(const l of list){const card=node('article','friend-card'),head=node('div','friend-head'),dot=node('span','friend-dot'+(l.inPark?' live':'')),details=node('div');details.append(node('strong','',l.nickname),node('small','',state==='accepted'?(l.inPark?'No parque online':'Fora do parque'):state==='received'?'Quer ser seu amigo':state==='sent'?'Aguardando resposta':'Bloqueado'));head.append(dot,details);card.append(head);
   const actions=node('div','friend-actions'),add=(label,action,cls='')=>{const b=button(label,action,cls);b.disabled=socialBusy;actions.append(b)};
   if(state==='accepted'){if(l.inPark)add('Encontrar',()=>joinOnline(l.code),'primary');add('Conversar',()=>openChat(l.code),l.inPark?'':'primary');add('Remover',()=>{if(confirm('Remover '+l.nickname+' dos amigos?'))void socialChange('remove',l.code)});add('Bloquear',()=>{if(confirm('Bloquear '+l.nickname+'?'))void socialChange('block',l.code)})}
   if(state==='received'){add('Aceitar',()=>socialChange('accept',l.code),'primary');add('Recusar',()=>socialChange('remove',l.code));add('Bloquear',()=>socialChange('block',l.code))}
   if(state==='sent')add('Cancelar',()=>socialChange('remove',l.code));if(state==='blocked')add('Desbloquear',()=>socialChange('unblock',l.code));
   card.append(actions);group.append(card)
  }content.append(group)
 }
 const refresh=button('Atualizar amigos',()=>{void refreshSocial();renderPanel(true)},'account-button');refresh.disabled=socialBusy;content.append(refresh)
}
function closeChat(){chatGeneration++;clearInterval(chatTimer);chatTimer=null;chatPeer=null;chatBusy=false;chatVersion=null;$('chat-input').value='';$('chat-messages').replaceChildren();$('chat-status').textContent=''}
$('friend-chat').addEventListener('close',closeChat);
$('chat-close').onclick=()=>$('friend-chat').close();
$('online-chat').onclick=()=>openChat(findFriend||peers[0]?.code);
function openChat(code=null){
 const friends=socialData?.links.filter(l=>l.state==='accepted')||[];if(!friends.length){toast('Adicione um amigo antes de conversar.');return}
 const select=$('chat-friend');select.replaceChildren();for(const f of friends){const option=node('option','',f.nickname);option.value=f.code;select.append(option)}
 select.value=friends.some(f=>f.code===code)?code:friends[0].code;exploreControls.clear();if(!$('friend-chat').open)$('friend-chat').showModal();switchChat();
}
function switchChat(){
 chatGeneration++;clearInterval(chatTimer);chatBusy=false;chatVersion=null;chatPeer=$('chat-friend').value;
 $('chat-title').textContent=$('chat-friend').selectedOptions[0]?.textContent||'Amigos';$('chat-messages').replaceChildren();$('chat-input').value='';$('chat-status').textContent='Carregando conversa…';$('chat-send').disabled=true;
 void readChat();chatTimer=setInterval(()=>{if(!document.hidden)void readChat()},2500);
}
$('chat-friend').onchange=switchChat;
function paintChat(messages){
 const key=messages.map(m=>m.id).join(',');if(key===chatVersion)return;chatVersion=key;
 const box=$('chat-messages'),nearBottom=box.scrollHeight-box.scrollTop-box.clientHeight<80;
 box.replaceChildren();if(!messages.length){box.append(node('p','note','Nenhuma mensagem ainda. Comece com um olá!'));return}
 for(const m of messages){const bubble=node('div','chat-bubble'+(m.mine?' mine':''));bubble.append(node('p','',m.body),node('small','',new Date(m.at).toLocaleString('pt-BR',{hour:'2-digit',minute:'2-digit'})));box.append(bubble)}
 if(nearBottom||messages.at(-1)?.mine)box.scrollTop=box.scrollHeight;
}
async function readChat(){
 if(!chatPeer||chatBusy||sessionLocked||!$('friend-chat').open)return;const generation=chatGeneration;chatBusy=true;
 try{const messages=await socialGateway.chat(chatPeer);if(generation!==chatGeneration)return;paintChat(messages);$('chat-status').textContent='';$('chat-send').disabled=false}
 catch(e){if(generation!==chatGeneration)return;$('chat-status').textContent=socialError(e);$('chat-send').disabled=true;if(String(e?.message).includes('VESTI_CHAT_UNAVAILABLE'))$('chat-messages').replaceChildren()}
 finally{if(generation===chatGeneration)chatBusy=false}
}
$('chat-form').onsubmit=async e=>{
 e.preventDefault();if(!chatPeer||sessionLocked||chatBusy)return;const msg=$('chat-input').value.trim().replace(/[\x00-\x1f\x7f]/g,' ');if(!msg)return;
 const generation=chatGeneration;chatBusy=true;$('chat-send').disabled=true;
 try{const messages=await socialGateway.sendChat(chatPeer,msg);if(generation!==chatGeneration)return;if($('chat-input').value.trim()===msg)$('chat-input').value='';paintChat(messages);$('chat-messages').scrollTop=$('chat-messages').scrollHeight;$('chat-status').textContent=''}
 catch(e){if(generation===chatGeneration)$('chat-status').textContent=socialError(e)}
 finally{if(generation===chatGeneration){chatBusy=false;$('chat-send').disabled=false}}
};
function exportBackup(){if(store.readOnly&&cloud.configured){toast('Dados da conta indisponíveis.');return}const blob=new Blob([JSON.stringify({exportVersion:1,source:cloud.user?'conta':'navegador',exportedAt:new Date().toISOString(),state:store.state},null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=node('a');a.href=url;a.download='vesti-backup.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1500)}
function renderAccount(){
 const info=cloud.user?(cloud.user.user_metadata?.full_name||cloud.user.email||'Conta Google'):googleProfile?.name||'Seu dispositivo';
 heading(content,info,cloud.user?'Personagens e estilos vinculados à conta Google.':googleProfile?'Perfil Google nesta sessão. Personagens e estilos são salvos localmente neste navegador.':cloud.configured?'Você está como visitante. Entre com Google para acessar seus personagens na nuvem.':'Você está como visitante. O salvamento local funciona normalmente; a sincronização na nuvem ainda precisa ser configurada.');
 if(cloud.error)content.append(node('p','note',cloud.error));
 const characters=node('section','section account-characters');
 characters.append(node('h3','','Meus personagens'));
 const modelSwitch=node('div','model-switch');
 for(const [id,label] of Object.entries(models))modelSwitch.append(button(label,()=>{changeModel(id);navigate('studio')},'',preset===id));
 characters.append(modelSwitch);const saveStatus=node('p','note');saveStatus.id='account-save-status';characters.append(saveStatus);content.append(characters);updateSaveUI();
 if(cloud.user){
  content.append(button('Atualizar dados da conta',reloadAccount,'account-button'));
  content.append(button('Sair da conta Google',()=>returnToLogin(true),'account-button'));
 }
 else{
  if(!googleProfile)content.append(button('Entrar com Google',()=>returnToLogin(false),'primary account-button'));
  content.append(button(googleProfile?'Desconectar perfil e sair':'Sair e voltar ao login',()=>returnToLogin(false),'account-button'));
 }
 if(store.readOnly)content.append(node('p','note',store.message));
 content.append(button('Exportar backup',exportBackup,'account-button'));
}
function entryStatus(message='',error=false){$('entry-status').textContent=message;$('entry-status').dataset.error=String(error)}
function loadGoogleIdentity(){
 if(window.google?.accounts?.id)return Promise.resolve(window.google.accounts.id);
 if(googleLoad)return googleLoad;
 googleLoad=new Promise((resolve,reject)=>{const script=node('script');script.src='https://accounts.google.com/gsi/client';script.async=true;script.onload=()=>window.google?.accounts?.id?resolve(window.google.accounts.id):reject(Error('Login Google indisponível.'));script.onerror=()=>reject(Error('Login Google indisponível.'));document.head.append(script)}).catch(error=>{googleLoad=null;throw error});
 return googleLoad;
}
async function showEntry(){
 const mode=entryMode(cloud,guestChoice());
 if(mode==='cloud'||mode==='guest'){enterApp(mode);return}
 if(mode==='blocked'){
  entryStatus(cloud.error||cloud.store?.message||'Não foi possível validar a sessão. Tente novamente.',true);
  $('entry-retry').hidden=false;$('entry-retry').onclick=()=>location.reload();
  if(cloud.client){$('entry-signout').hidden=false;$('entry-signout').onclick=async()=>{try{const {error}=await cloud.client.auth.signOut({scope:'local'});if(error)throw error;lockAndReload()}catch{entryStatus('Não foi possível encerrar a sessão. Tente novamente.',true)}}}
  return;
 }
 const google=$('entry-google');
 $('entry-guest').hidden=false;$('entry-divider').hidden=false;$('entry-guest').onclick=()=>enterApp('guest');
 if(cloud.configured){
  $('entry-note').textContent='Entre com sua conta Google para acessar seus personagens em diferentes dispositivos.';
  const signIn=button('Entrar com Google',async()=>{signIn.disabled=true;entryStatus('Conectando com Google…');try{await loginWithGoogle(cloud.client,location.origin+location.pathname)}catch(e){entryStatus(e.message||'Não foi possível iniciar o login.',true);signIn.disabled=false}});
  google.replaceChildren(signIn);entryStatus();
 }else{
  $('entry-note').textContent='Nesta versão, o Google identifica seu perfil nesta sessão. Seus personagens e estilos ainda ficam neste dispositivo.';
  entryStatus('Carregando login Google…');
  try{const identity=await loadGoogleIdentity();if(entered)return;
   identity.initialize({client_id:GOOGLE_CLIENT_ID,callback:({credential})=>{if(entered||sessionLocked)return;try{googleProfile=displayGoogleProfile(credential);enterApp('profile')}catch{entryStatus('Não foi possível ler o perfil Google. Tente novamente ou continue como visitante.',true)}},auto_select:false});
   google.replaceChildren();identity.renderButton(google,{type:'standard',theme:'filled_black',size:'large',shape:'rectangular',text:'signin_with',locale:'pt-BR',width:Math.min(390,Math.max(200,Math.floor(google.parentElement.getBoundingClientRect().width)))});
   entryStatus();
  }catch{if(!entered){entryStatus('O login Google está indisponível. Você pode acessar como visitante ou tentar novamente.',true);$('entry-retry').hidden=false;$('entry-retry').onclick=()=>location.reload()}}
 }
}
function enterApp(kind){
 if(entered||sessionLocked)return;
 if(kind==='cloud'&&entryMode(cloud)!=='cloud')return;
 if(kind!=='cloud'&&entryMode(cloud)!=='login')return;
 if(kind==='profile'&&!googleProfile)return;
 entered=true;rememberGuest(kind==='guest');
 $('entry').hidden=true;app.inert=false;app.hidden=false;app.focus({preventScroll:true});
 apply();applyWorld();updateSaveUI();if(kind==='cloud'&&!store.readOnly){if(store.exists===false&&hasLocalStudio(guest.state))showAccountImport();else if(!hasSavedStudio(store.state)){autosave.mark();void autosave.flush()}}weatherUpdate();refreshWeather();setInterval(weatherUpdate,60000);setInterval(refreshWeather,15*60000);initializeViewer();void loadPremium();
}
function showAccountImport(){
 const dialog=$('account-import-dialog'),useLocal=$('import-local-character'),startNew=$('new-account-character'),status=$('account-import-status');
 dialog.addEventListener('cancel',e=>e.preventDefault());
 useLocal.onclick=async()=>{
  useLocal.disabled=startNew.disabled=true;status.textContent='Importando personagens…';
  try{
   await queueWrite(s=>importLocalStudio(s,guest.state));
   ({preset,customizations,bodyByPreset,world}=loadAvatarWorkspace(store.state));round=null;
   viewer?.select(preset);apply();applyWorld();updateSaveUI();dialog.close();toast('Personagens e estilos importados para a conta Google.');
  }catch(error){status.textContent=error.message||'Não foi possível importar.';useLocal.disabled=startNew.disabled=false}
 };
 startNew.onclick=()=>{dialog.close();autosave.mark();void autosave.flush()};
 dialog.showModal();
}
async function reloadAccount(){
 if(leaving||sessionLocked)return;
 leaving=true;app.inert=true;updateSaveUI();
 try{if(!await autosave.settle()&&!confirm('As alterações não foram salvas. Atualizar mesmo assim?'))return;await writeTail;location.reload()}
 finally{leaving=false;if(!sessionLocked)app.inert=false;updateSaveUI()}
}
async function returnToLogin(signOutCloud=false){
 if(sessionLocked||leaving)return;
 leaving=true;app.inert=true;updateSaveUI();
 try{
  if(!await autosave.settle()&&!confirm('Não foi possível salvar as alterações. Sair mesmo assim?'))return;
  await writeTail;
  if(signOutCloud){await connection?.stop();const {error}=await cloud.client.auth.signOut({scope:'local'});if(error)throw error}
  window.google?.accounts?.id?.disableAutoSelect();lockAndReload();
 }catch{toast('Não foi possível sair. Tente novamente.')}finally{leaving=false;if(!sessionLocked)app.inert=false;updateSaveUI()}
}
function renderPet(){
 const level=levelInfo(world.progress).level,unlocked=availableBreeds(world),dog=hasDog(world);
 if(!world.land.pet){
  heading(content,'Espaço pet','Construa a casinha com moedas Vesti. Seu primeiro cachorro fica disponível no nível 5 do jogador.');
  content.append(button('Construir casinha · ◈ '+nextLandUpgrade(world,'pet').price,()=>openLand('pet'),'primary account-button'));
 }else if(!dog){
  heading(content,'Casinha pronta!','O espaço já está liberado. Chegue ao nível 5 nos minigames para desbloquear o primeiro cachorro.');
  content.append(node('p','note','Seu nível: '+level+' / 5'),button('Jogar para ganhar XP',()=>navigate('games'),'primary account-button'));
 }else{
  const intro=heading(content,world.petName,'Escolha qualquer raça já desbloqueada; a escolha fica salva na sua conta.');
  const field=node('label','field','Nome do pet'),name=node('input');name.type='text';name.maxLength=24;name.value=world.petName;name.autocomplete='off';
  name.onchange=()=>{changeWorld({petName:name.value});name.value=world.petName;intro.querySelector('h3').textContent=world.petName};field.append(name);content.append(field);
  if(world.petBreed==='mixed'){
   const section=node('section','section');section.append(node('h3','','Pelagem'));
   const choices=node('div','option-grid');for(const [id,label] of Object.entries(PET_COATS)){const b=button(label,()=>{changeWorld({petCoat:id});renderPanel(true)},'choice',world.petCoat===id);const swatch=node('span','swatch');swatch.style.backgroundColor={sable:'#bc8758',cream:'#e2c69a',charcoal:'#595d60'}[id];b.prepend(swatch);choices.append(b)}section.append(choices);content.append(section);
  }
  const action=button('Fazer carinho',()=>{if(viewer?.interact?.())toast(world.petName+' ficou feliz!')},'primary account-button');action.id='pet-interact';action.disabled=paused||reduced.matches||!viewer?.interact;content.append(action);
 }
 const section=node('section','section');section.append(node('h3','','Raças · Nível '+level));
 const options=node('div','option-grid');for(const [id,def] of Object.entries(PET_BREEDS)){const access=unlocked.includes(id),b=button(def.name+(access?'':' · 🔒 Nv. '+def.level),()=>{const next=selectPetBreed(world,id);if(next===world)return;changeWorld({petBreed:next.petBreed});renderPanel(true)},'choice',dog&&world.petBreed===id);b.disabled=!access;options.append(b)}section.append(options);content.append(section);
 if(world.land.pet)content.append(button('Evoluir espaço pet',()=>openLand('pet'),'account-button'));
}
function economyReady(){return entered&&!sessionLocked&&!leaving&&!store.readOnly&&autosave.status!=='blocked'}
function gameProgress(){return world.progress}
function saveGameProgress(progress){
 changeWorld({progress});
 // The same revision-aware queue used by the avatar serializes rewards and
 // purchases. A failed write remains pending; never falsely confirm a save.
 void autosave.settle();
}
function gameSummary(parent){
 const progress=gameProgress(),level=levelInfo(progress),stats=node('div','game-wallet');
 const levelBox=node('div','game-level');levelBox.append(node('span','game-label','NÍVEL'),node('strong','',String(level.level)));
 const xp=node('div','game-xp'),bar=node('progress','');bar.max=level.target;bar.value=level.progress;bar.setAttribute('aria-label','Progresso para o próximo nível');xp.append(node('span','game-label',level.progress+' / '+level.target+' XP'),bar);
 const coins=node('div','game-coins');coins.append(node('span','game-label','MOEDAS VESTI'),node('strong','','◈ '+progress.coins.toLocaleString('pt-BR')));
 stats.append(levelBox,xp,coins);parent.append(stats);
}
function startRound(){
 if(!economyReady()){toast('O salvamento precisa estar disponível para iniciar uma partida.');return}
 if(round&&!round.finished)return;
 round=createRound(crypto.randomUUID());renderPanel(true);$('game-board')?.focus({preventScroll:true})
}
function moveGame(target){
 if(!economyReady()||!round||round.finished)return;
 const next=moveRound(round,target);if(next===round)return;
 const picked=next.collected>round.collected;round=next;
 if(round.finished){
  const reward=roundReward(round);saveGameProgress(awardRound(gameProgress(),round));
  renderPanel(true);$('game-result')?.focus({preventScroll:true});toast('Rodada concluída · +'+reward.coins+' moedas · +'+reward.xp+' XP');
 }else{
  paintGameBoard();if(picked)$('game-round-status').textContent='Cristal coletado! '+round.collected+' de '+CRYSTALS;
 }
}
function paintGameBoard(){
 const board=$('game-board');if(!board||!round)return;
 $('game-moves').textContent=round.moves+' passos';
 $('game-crystals').textContent=round.collected+' / '+CRYSTALS+' cristais';
 for(const tile of board.querySelectorAll('button[data-tile]')){
  const position=Number(tile.dataset.tile),player=position===round.position,crystal=round.remaining.includes(position),step=adjacent(round.position,position);
  tile.dataset.player=String(player);tile.dataset.crystal=String(crystal);tile.dataset.step=String(step);
  tile.disabled=!step||!economyReady();tile.textContent=player?'●':crystal?'◆':step?'·':'';
  tile.setAttribute('aria-label',(player?'Você':crystal?'Cristal':'Caminho')+', linha '+(Math.floor(position/BOARD_SIZE)+1)+', coluna '+(position%BOARD_SIZE+1));
 }
}
function renderTrail(parent){
 const header=node('section','trail-header');header.append(node('div','trail-art','✦'),node('h3','','Trilha dos Cristais'),node('p','','Explore o jardim, caminhe até os cristais e use suas recompensas para personalizar o Vesti.'));parent.append(header);
 if(!round||round.finished){
  if(round?.finished){
   const reward=roundReward(round),result=node('div','game-result');result.id='game-result';result.tabIndex=-1;result.append(node('span','result-icon',round.collected===CRYSTALS?'✧':'◇'),node('h3','',round.collected===CRYSTALS?'Trilha completa!':'Fim da trilha'),node('p','',round.collected+' de '+CRYSTALS+' cristais coletados'),node('strong','','+'+reward.coins+' moedas · +'+reward.xp+' XP'));parent.append(result)
  }
  const rules=node('div','game-rules');rules.append(node('span','','18 passos'),node('span','','5 cristais'),node('span','','Até 40 moedas'));parent.append(rules);
  const play=button(round?.finished?'Jogar novamente':'Iniciar exploração',startRound,'primary game-primary');play.disabled=!economyReady();parent.append(play);
  return;
 }
 const status=node('div','game-round-info'),moves=node('strong'),crystals=node('strong');moves.id='game-moves';crystals.id='game-crystals';status.append(moves,crystals);parent.append(status);
 const board=node('div','game-board');board.id='game-board';board.tabIndex=0;board.setAttribute('aria-label','Mapa da trilha, use as setas ou toque nas casas vizinhas');
 board.onkeydown=e=>{const dir={ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right'}[e.key];if(dir){e.preventDefault();moveGame(directionTarget(round.position,dir))}};
 for(let i=0;i<BOARD_SIZE**2;i++){const tile=button('',()=>{moveGame(i);$('game-board')?.focus({preventScroll:true})},'game-tile');tile.dataset.tile=String(i);board.append(tile)}
 parent.append(board);
 const live=node('p','game-instructions','Toque nas casas vizinhas ou use as setas do teclado.');live.id='game-round-status';live.setAttribute('role','status');parent.append(live);
 const controls=node('div','game-controls');
 for(const [dir,label,symbol] of [['left','Esquerda','←'],['up','Cima','↑'],['down','Baixo','↓'],['right','Direita','→']]){
  const b=button(symbol,()=>moveGame(directionTarget(round.position,dir)),'');b.setAttribute('aria-label',label);controls.append(b)
 }
 parent.append(controls);paintGameBoard();
}
function renderArcade(parent){
 const explore=node('div','park-entry');const details=node('div');details.append(node('h3','','Parque Vesti'),node('p','','Passeie livremente com seu personagem.'));explore.append(details,button('Passear',()=>navigate('explore'),'primary'));parent.append(explore);
 const progress=gameProgress(),level=levelInfo(progress).level,maxTier=difficultyFor(level),chosen=Math.min(maxTier,arcadeTier??maxTier);
 const title=node('h3','arcade-title','Arcade Vesti');parent.append(title);
 const selector=node('div','arcade-selector'),label=node('label','game-label','DIFICULDADE'),select=node('select','arcade-select');select.id='arcade-tier';label.htmlFor=select.id;
 for(let i=0;i<DIFFICULTIES.length;i++){const d=DIFFICULTIES[i],o=node('option','',d.name+(i>maxTier?' · nível '+d.level:''));o.value=String(i);o.disabled=i>maxTier;o.selected=i===chosen;select.append(o)}
 select.onchange=()=>{arcadeTier=Number(select.value);renderPanel(true)};selector.append(label,select);parent.append(selector);
 const hint=chosen<maxTier?'Treino: recompensas reduzidas nesta dificuldade.':maxTier===DIFFICULTIES.length-1?'Dificuldade máxima desbloqueada.':'Próxima dificuldade no nível '+DIFFICULTIES[maxTier+1].level+'.';
 parent.append(node('p','arcade-hint',hint+' Ganhe bronze, prata ou ouro a cada missão concluída.'));
 const list=node('div','mission-list');
 for(const mode of ACTIVE_MISSIONS){
  const def=arcadeSpec(mode,level,chosen),card=node('article','mission-card');card.dataset.mode=mode;
  const art=node('div','mission-art',def.icon);art.setAttribute('aria-hidden','true');
  const details=node('div','mission-card-info');
  details.append(node('h3','',def.title),node('p','',def.description));
  const meta=node('div','mission-meta');meta.append(node('span','',timeLabel(def.seconds)),node('span','',def.goal+' '+def.unit),node('span','', '◈ '+def.maxCoins+' máx.'),node('span','',def.maxXP+' XP máx.'));details.append(meta);
  const record=progress.missions[mode],tierRecord=record.tiers?.[chosen];
  if(record.plays){const info=tierRecord?.medal?({gold:'🥇 Ouro',silver:'🥈 Prata',bronze:'🥉 Bronze'}[tierRecord.medal]+' · '+(tierRecord.bestTime/1000).toFixed(1)+' s'):'Sem medalha nesta dificuldade';details.append(node('p','mission-record',info+' · '+record.wins+' vitórias no total'))}
  const play=button('Jogar',()=>launchMission(mode,chosen),'primary game-primary');play.disabled=!economyReady();
  card.append(art,details,play);list.append(card);
 }
 parent.append(list);
}
function renderGameShop(parent){
 const progress=gameProgress();
 parent.append(node('p','game-intro','Use suas moedas e conquistas para liberar itens exclusivos. Os efeitos acompanham o personagem, inclusive nos jogos.'));
 const filters=node('div','shop-filters');
 for(const [id,label] of [['all','Todos'],['home','Casa'],['avatar','Personagem'],['owned','Coleção']])filters.append(button(label,()=>{shopFilter=id;renderPanel()},'',shopFilter===id));
 parent.append(filters);
 const items=Object.entries(SHOP).filter(([id,item])=>shopFilter==='all'||shopFilter==='owned'&&progress.owned.includes(id)||item.kind===shopFilter);
 if(!items.length)parent.append(node('p','note','Sua coleção ainda está vazia. Jogue para ganhar moedas e adquirir itens.'));
 for(const [id,item] of items){
  const owned=progress.owned.includes(id),equipped=progress.equipped.includes(id),card=node('article','shop-item loot-card');card.dataset.rarity=item.rarity;
  const preview=node('div','shop-preview',item.icon);preview.dataset.item=id;preview.setAttribute('aria-hidden','true');
  const detail=node('div','shop-detail');const rarity=node('span','loot-rarity',RARITIES[item.rarity]);detail.append(rarity,node('small','game-label',item.kind==='home'?'CASA':'PERSONAGEM'),node('h3','',item.name),node('p','',item.description));
  if(item.requirements.length&&!owned){
   const requirements=node('ul','loot-conditions');
   for(const r of itemRequirements(progress,id)){const li=node('li','', (r.done?'✓ ':'○ ')+r.label+' · '+r.progress);li.dataset.done=String(r.done);requirements.append(li)}
   detail.append(requirements)
  }
  if(owned)detail.append(node('span','shop-owned',equipped?'Equipado':'Na sua coleção'));
  const actions=node('div','loot-actions');
  if(item.slot==='aura'){const trial=button('Experimentar',()=>showRewardPreview(id),'loot-preview-button');trial.disabled=!viewer?.preview;trial.title=viewer?.preview?'Veja o efeito temporariamente no personagem':'A prévia requer WebGL (3D)';actions.append(trial)}
  const allowed=canBuyItem(progress,id);
  const action=button(owned?(equipped?'Retirar':'Equipar'):'◈ '+item.price.toLocaleString('pt-BR'),()=>{
   if(!economyReady())return;
   if(owned){saveGameProgress(toggleItem(gameProgress(),id));renderPanel(true);return}
   const purchase=buyItem(gameProgress(),id);if(!purchase.ok){toast('Complete os requisitos e junte moedas para liberar o item.');return}
   saveGameProgress(purchase.state);renderPanel(true);toast(item.name+' adquirido! '+(item.kind==='home'?'Entre em casa para conferir.':'O item está equipado no personagem.'))
  },owned?'':'primary');
  action.disabled=!economyReady()||(!owned&&!allowed);actions.append(action);
  card.append(preview,detail,actions);parent.append(card)
 }
 parent.append(node('p','note','Moedas virtuais de teste, sem valor monetário. Apenas um efeito especial pode ser equipado por vez.'));
}
async function loadPremium(){
 if(!cloud.user||!cloud.client){premiumState='guest';return}
 try{const {data,error}=await cloud.client.rpc('vesti_premium_inventory',{p_owner:cloud.user.id});if(error)throw error;premiumOwned=normalizePremiumInventory(data);premiumState='ready'}catch{premiumOwned=new Set();premiumState='unavailable'}
 if(sessionLocked)return;apply();if(page==='studio'||page==='games'&&gameTab==='premium')renderPanel(true)
}
function showPremiumPreview(id){
 if(!viewer?.preview){toast('A prévia requer o modo 3D.');return}
 previewReward=null;viewer.preview(null);previewPremium=id;focused=false;wideView=false;syncWide();$('face-focus').textContent='Ver rosto';$('face-focus').setAttribute('aria-pressed','false');viewer.reset?.();apply();
 $('reward-preview-label').textContent='Experimentando · '+PREMIUM_PRODUCTS[id].name+' (prévia temporária)';$('reward-preview').hidden=false;navigate('home')
}
function renderPremiumShop(parent){
 const header=node('div','premium-header');header.append(node('h3','','Coleções especiais'),node('p','','Conjuntos 3D com materiais luminosos e efeitos animados. Experimente antes de comprar.'));parent.append(header);
 const note=cloud.user?'Mercado Pago · Pix e cartão · pagamentos ainda não habilitados.':'Entre com Google para vincular suas futuras compras à conta. A prévia é gratuita.';
 parent.append(node('p','note',note));
 for(const [id,p] of Object.entries(PREMIUM_PRODUCTS)){
  const owned=premiumOwned.has(id),card=node('article','premium-card');card.style.setProperty('--premium',p.color);card.style.setProperty('--premium-accent',p.accent);
  const artwork=node('div','premium-art');const mark=node('span','premium-sigil',id==='neonPulse'?'ϟ':id==='solarRegal'?'☀':id==='prismDream'?'◇':'✦');artwork.append(mark,node('span','premium-art-name',p.name));
  const details=node('div','premium-details');details.append(node('h3','',p.name),node('p','',p.description),node('p','premium-pieces',Object.entries(p.pieces).map(([slot,code])=>studioCatalog[slot][code].label).join(' · ')));
  const actions=node('div','premium-actions');const trial=button('Experimentar em 3D',()=>showPremiumPreview(id),'');trial.disabled=!viewer?.preview;
  const buy=button(owned?'Equipar conjunto':formatBRL(p.price)+' · em breve',()=>{if(!premiumOwned.has(id)||store.readOnly)return;customizations[preset]=dressPremium(effectiveConfig(),id,toggleAccessory);setDirty();navigate('studio');toast('Conjunto equipado.')},'primary');buy.disabled=!owned||store.readOnly;actions.append(trial,buy);
  card.append(artwork,details,actions);parent.append(card)
 }
 if(premiumState==='unavailable')parent.append(button('Atualizar coleção da conta',loadPremium,'account-button'));
}
function renderGameAchievements(parent){
 for(const item of achievements(gameProgress())){
  const card=node('article','game-achievement');card.dataset.done=String(item.done);const icon=node('span','achievement-icon',item.done?'✓':'◇'),info=node('div');info.append(node('h3','',item.title),node('p','',item.description));card.append(icon,info);parent.append(card)
 }
}
function renderGames(){
 gameSummary(content);
 const tabs=node('div','tabs game-tabs');
 for(const [id,label] of [['play','Minigames'],['shop','Loja'],['premium','Premium'],['achievements','Conquistas']])tabs.append(button(label,()=>{gameTab=id;renderPanel()},'',gameTab===id));
 content.append(tabs);
 if(gameTab==='shop')renderGameShop(content);else if(gameTab==='premium')renderPremiumShop(content);else if(gameTab==='achievements')renderGameAchievements(content);else renderArcade(content);
 const status=node('p','note game-save');status.id='game-save-status';status.setAttribute('role','status');status.setAttribute('aria-live','polite');content.append(status);
 const sync=button('Sincronizar progresso',async()=>{if(autosave.status==='blocked'){await reloadAccount();return}const saved=await autosave.settle();toast(saved?'Progresso salvo.':'Não foi possível salvar. Tente novamente.');if(page==='games')renderPanel(true)},'account-button');sync.disabled=store.readOnly;content.append(sync);updateSaveUI();
}

function renderPanel(keepScroll=false){const top=keepScroll?content.scrollTop:0;content.replaceChildren();if(page==='studio')renderStudio();else if(page==='styles')renderStyles();else if(page==='friends')renderFriends();else if(page==='account')renderAccount();else if(page==='pet')renderPet();else if(page==='games')renderGames();content.scrollTop=top}

for(let i=0;i<54;i++){const dot=node('div','drop');dot.style.setProperty('--x',(i*83%103)+'%');dot.style.setProperty('--dur',(.7+(i%8)*.12)+'s');dot.style.setProperty('--delay',(-i*.17)+'s');$('weather-fx').append(dot)}
function weatherUpdate(){environment=environmentFor(weather);stage.dataset.phase=environment.phase;stage.dataset.weather=environment.weather;$('weather').textContent=weather?.current?Math.round(weather.current.temp)+'° · São Paulo · '+weatherLabel[environment.weather]:'⌁ '+phaseLabel[environment.phase]+' · clima indisponível';viewer?.lighting(environment)}
async function refreshWeather(){try{const resp=await fetch(forecastURL(-23.55,-46.63),{signal:AbortSignal.timeout(9000)});if(!resp.ok)throw Error();weather=normalizeForecast(await resp.json())}catch{weather=null}weatherUpdate()}
$('weather').onclick=refreshWeather;

async function initializeViewer(){
 const canvas=$('viewer');let root=null,renderer,scene,camera,gestures,lighting,rootPreset,idle,face,worldScene,prismPin,park,exploreRoot,exploreRig,exploreFace,rewardFX,exploreFX,carryProp,fishingProp;
 try{
  const [THREE,model,variant,{createIdleMotion},{createVestiWorld},{createExplorePark},{createStudioWalkRig}]=await Promise.all([import('three'),import('./stylized-avatar.js?v=29'),import('./vesti-avatar.js?v=29'),import('./idle-motion.js?v=20'),import('./vesti-world.js?v=36'),import('./explore-park.js?v=36'),import('./studio-walk-rig.js?v=22')]);
  renderer=new THREE.WebGLRenderer({alpha:false,antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio,1.6));renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.autoClear=false;
  const el=renderer.domElement;el.tabIndex=0;const homeLabel='Arraste para girar a câmera; pinça ou roda para aproximar. Use setas e teclas + e - quando a câmera estiver em foco.';el.setAttribute('aria-label',homeLabel);canvas.replaceChildren(el);
  // One scene and one perspective camera: all objects occlude and move
  // together in screen space, without changing their world transforms.
  scene=new THREE.Scene();camera=new THREE.PerspectiveCamera(42,1,.06,105);
  const hemi=new THREE.HemisphereLight(0xffffff,0x899486,1.4),key=new THREE.DirectionalLight(0xfff5db,2.3),fill=new THREE.DirectionalLight(0xcfe4ff,.75);key.position.set(3,5,4);fill.position.set(-4,2,-3);scene.add(hemi,key,fill);
  const shadow=new THREE.Mesh(new THREE.CircleGeometry(.40,48),new THREE.MeshBasicMaterial({color:0x15221d,transparent:true,opacity:.22,depthWrite:false}));shadow.rotation.x=-Math.PI/2;shadow.position.y=.026;scene.add(shadow);worldScene=createVestiWorld(THREE,scene);const atmosphere=createSceneWeather(THREE,scene,{lights:{hemi,key,fill},groundHeight:(x,z)=>estateRoofHeight(x,z,visualWorld().land)});
  const tan=Math.tan(THREE.MathUtils.degToRad(camera.fov/2));let lastWidth=0,lastHeight=0,viewFraction=1,viewAspect=1;
  let homeOrbit=newOrbit(),target=new THREE.Vector3(),baseDistance=5;
  function fit(){
   const height=2.36*Number(body().height)/100,aspect=Math.max(.15,viewAspect),visibleTan=tan*viewFraction;
   if(page==='explore'&&exploreArea==='home'){followHome(walker);return}
   if(focused){target.set(0,1.95*Number(body().height)/100,0);baseDistance=Math.max(.84,.54/(2*visibleTan*Math.min(aspect,1)))}
   else if(wideView){
    const show=visualWorld(),inside=show.place==='indoor';target.set(inside?0:-.65,inside?1.15:show.land.house>=4?1.85:1.15,inside?-.35:-2.7);
   }else{
    const isStudio=page==='studio';
    target.set(isStudio?0:.30,height*(isStudio?.49:.53),0);
    baseDistance=Math.max(height*(isStudio?1.16:1.75)/(2*visibleTan),(isStudio?1.55:2.75)/(2*visibleTan*aspect));
   }
   updateCamera();
  }
  function updateCamera(){
   if(wideView){
    const show=visualWorld(),inside=show.place==='indoor',big=Object.values(show.land).some(n=>n>=4);
    let bounds=inside?{min:{x:-3.8,y:0,z:-3.4},max:{x:3.8,y:3.15,z:2.7}}:big?{min:{x:-11.5,y:0,z:-10.4},max:{x:12,y:Math.max(5.7,houseHeight(show.land.house)),z:8.6}}:{min:{x:-10.8,y:0,z:-9.9},max:{x:10.3,y:3.8,z:5.4}};
    if(previewLand){
     const id=previewLand.id,n=previewLand.stage,gp=greenPlot(n),fp=fieldPlot(n),withGarage=garageStage(show.land)>0,areas={house:[withGarage?5.0:3.25,2.1,-3.65,withGarage?4.8:3.35,3.4,houseHeight(n)],tree:[gp.x,.6,gp.z,gp.rx+.6,gp.rz+.6,2.5],pond:[-6.5,.7,-6.5,5.0,3.8,2.4],field:[fp.x,.9,fp.z,fp.rx+.8,fp.rz+.8,2.85],pet:[-.4,.50,.9,2.05,1.6,1.65]};
     const [x,y,z,rx,rz,top]=areas[id];target.set(x,Math.min(y,top*.6),z);bounds={min:{x:x-rx,y:0,z:z-rz},max:{x:x+rx,y:top,z:z+rz}};
    }
    baseDistance=frameDistance(bounds,target,homeOrbit,tan*viewFraction,Math.max(.15,viewAspect),.80);
   }
   const p=orbitPosition(target,homeOrbit,baseDistance);
   camera.position.set(p.x,Math.max(.14,p.y),p.z);camera.lookAt(target);camera.updateProjectionMatrix();worldScene.view(camera)
  }
  function followHome(state){
   const inside=world.place==='indoor',pos={x:state.x,y:inside?.9:1.12,z:state.z};
   const distance=inside?Math.max(4,3.9/Math.max(.6,camera.aspect)):Math.max(6.4,5.2/Math.max(.68,camera.aspect));
   const p=orbitPosition(pos,exploreOrbit,distance);camera.position.set(p.x,Math.max(.22,p.y),p.z);camera.lookAt(pos.x,pos.y,pos.z);camera.updateProjectionMatrix();worldScene.view(camera)
  }
  const pinVector=new THREE.Vector3();
  function projectWorldPins(){
   if(!canvas.clientWidth)return;
   camera.updateMatrixWorld();
   placeLandPins(anchor=>{pinVector.set(...anchor).project(camera);return {x:(pinVector.x+1)*canvas.clientWidth/2,y:(1-pinVector.y)*canvas.clientHeight/2,visible:pinVector.z>=-1&&pinVector.z<=1}},canvas.clientWidth,canvas.clientHeight)
  }
  function resetHome(){homeOrbit=newOrbit({pitch:wideView?.51:.13,yaw:wideView?(world.place==='indoor'?-.34:-.53):0});fit()}
  gestures=connectOrbitGestures(el,{active:()=>entered&&!landDialog.open&&(page!=='explore'||exploreMode==='3d'),rotate:(dx,dy)=>{
    if(page==='explore')changeExploreAngle(dx,dy);
    else{homeOrbit=rotateOrbit(homeOrbit,dx,dy,{minPitch:focused?-.35:.01,maxPitch:1.32});updateCamera()}
   },zoom:factor=>{
    if(page==='explore')changeExploreZoom(factor);
    else{homeOrbit=zoomOrbit(homeOrbit,factor,{minZoom:.52,maxZoom:focused?1.52:wideView?2.1:1.65});updateCamera()}
   },keyboard:()=>page!=='explore',reset:resetHome});
  document.addEventListener('visibilitychange',()=>{if(document.hidden)gestures.clear()});window.addEventListener('blur',()=>gestures.clear());
  function resize(){
   const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;
   if(w!==lastWidth||h!==lastHeight){lastWidth=w;lastHeight=h;renderer.setSize(w,h,false)}
   const visible=compact.matches&&!panel.hidden&&page!=='explore'?h-panel.offsetHeight:h;
   const layout=sceneViewport(w,h,visible);viewFraction=layout.fraction;viewAspect=layout.aspect;
   camera.aspect=w/h;if(layout.offsetY>0)camera.setViewOffset(w,h,0,layout.offsetY,w,h);else camera.clearViewOffset();
   fit()
  }
  function makePrismPin(target=root){
   const chest=target.getObjectByName('chest'),pin=new THREE.Group();pin.position.set(-.16,.028,.182);
   const rim=new THREE.Mesh(new THREE.OctahedronGeometry(.061),new THREE.MeshStandardMaterial({color:0xe9bc60,metalness:.45,roughness:.3}));rim.scale.set(.85,1,.31);pin.add(rim);
   const stone=new THREE.Mesh(new THREE.OctahedronGeometry(.047),new THREE.MeshStandardMaterial({color:0x7cf4da,emissive:0x155a4e,roughness:.22}));stone.position.z=.018;stone.scale.z=.50;pin.add(stone);
   chest?.add(pin);pin.visible=(world.progress?.equipped||[]).includes('prismPin');return pin
  }
  function select(id){if(rootPreset===id&&root)return;if(root){rewardFX?.dispose();scene.remove(root);variant.releaseVesti(root);model.releaseStylizedAvatar(root)}root=model.createStylizedAvatar(id);variant.prepareVesti(root);rootPreset=id;scene.add(root);prismPin=makePrismPin();rewardFX=createAvatarRewards(THREE,root);rewardFX.set(previewReward||equippedEffect(world.progress));idle=createIdleMotion(root,{greetings:true});face=model.createStylizedFaceMotion(root);resetHome()}
  let lastPose,socialActors;
  function doApply(c,b){if(!root)return;variant.setVestiVariants(root,c);variant.setVestiColors(root,c.colors);model.applyStylizedAppearance(root,c);root.scale.set(1+Number(b.shape)/100,Number(b.height)/100,1+Number(b.shape)/100);if(lastPose!==b.animation){lastPose=b.animation;idle?.reset();variant.setVestiPose(root,b.animation==='vesti_pose')}if(prismPin){prismPin.position.z=['puffer','coat','parka','hoodie'].includes(c.top)?.205:.164;prismPin.visible=world.progress.equipped.includes('prismPin')}fit()}
  function stopExplore(){
   park?.missions.reset();socialActors?.clear();socialActors=null;
   if(exploreRoot){exploreFX?.dispose();carryProp?.dispose();fishingProp?.dispose();exploreFX=null;carryProp=null;fishingProp=null;exploreRoot.parent?.remove(exploreRoot);exploreRig?.dispose();model.releaseStylizedAvatar(exploreRoot);exploreRoot=null;exploreRig=null;exploreFace=null}
   if(root)root.visible=true;shadow.position.set(0,.026,0);shadow.visible=true;gestures.clear();el.setAttribute('aria-label',homeLabel);
  }
  function startExplore(){
   stopExplore();
   const privateLand=exploreArea==='home';
   if(!privateLand){if(!park)park=createExplorePark(THREE);socialActors=createSocialAvatars(THREE,park.scene,model,variant);park.atmosphere.set(environment);park.missions.update(mission,0,reduced.matches,walker)}
   // A separate copy preserves the studio pose, camera, and world. Only the
   // chosen visible outfit is rigged, avoiding skinning unused clothes.
   exploreRoot=model.createStylizedAvatar(preset);variant.prepareVesti(exploreRoot);
   const c=effectiveConfig(),b=body();
   variant.setVestiVariants(exploreRoot,c);variant.setVestiColors(exploreRoot,c.colors);model.applyStylizedAppearance(exploreRoot,c);
   const pin=makePrismPin(exploreRoot);pin.position.z=['puffer','coat','parka','hoodie'].includes(c.top)?.205:.164;
   exploreRig=createStudioWalkRig(THREE,exploreRoot);exploreFX=createAvatarRewards(THREE,exploreRoot);exploreFX.set(equippedEffect(world.progress));carryProp=createCarryProp(THREE,exploreRoot);fishingProp=createFishingProp(THREE,exploreRoot);exploreFace=model.createStylizedFaceMotion(exploreRoot);
   if(!exploreRig.count)throw Error('A roupa não possui malhas de caminhada.');
   exploreRoot.scale.set(1+Number(b.shape)/100,Number(b.height)/100,1+Number(b.shape)/100);(privateLand?scene:park.scene).add(exploreRoot);if(privateLand){root.visible=false;shadow.position.set(walker.x,.026,walker.z)}
   el.setAttribute('aria-label',(privateLand?'Meu terreno 3D.':'Parque Vesti 3D.')+' Use o joystick ou WASD para caminhar e arraste a tela para girar a câmera.');
   if(privateLand)followHome(walker);else park.follow(walker,camera.aspect,0,true,reduced.matches,exploreOrbit);return true
  }
  function resetExplore(){
   if(!exploreRoot)return;exploreRoot.position.set(walker.x,0,walker.z);exploreRoot.rotation.y=walker.yaw;
   exploreRig.apply(walkAngles(0,0));if(exploreArea==='home'){followHome(walker);shadow.position.set(walker.x,.026,walker.z)}else if(park){park.missions.update(mission,0,reduced.matches,walker);park.follow(walker,camera.aspect,0,true,reduced.matches,exploreOrbit)}
  }
  lighting=env=>{atmosphere.set(env,visualWorld().place==='indoor');park?.atmosphere.set(env)};
  viewer={startExplore,stopExplore,resetExplore,socialPeers:value=>socialActors?.sync(value),preview:id=>{rewardFX?.set(id||equippedEffect(world.progress));fit()},select:id=>{lastPose=null;select(id)},apply:doApply,resize,focus:()=>{homeOrbit=newOrbit({pitch:focused?0:.13});fit()},reset:resetHome,frame:resetHome,lighting,world:value=>{worldScene.apply(value);shadow.position.y=.026;worldScene.view(camera);if(prismPin)prismPin.visible=value.progress.equipped.includes('prismPin');rewardFX?.set(previewReward||equippedEffect(value.progress));exploreFX?.set(equippedEffect(value.progress))},wave:()=>!paused&&!reduced.matches&&idle?.greet(),interact:()=>!paused&&!reduced.matches&&worldScene.interact(),pose:a=>{lastPose=null;doApply(effectiveConfig(),{...body(),animation:a})}};
  stage.dataset.render='3d';wideView=world.place==='indoor';syncWide();
  select(preset);apply();applyWorld();motionState();resize();new ResizeObserver(resize).observe(canvas);
  let last=performance.now();renderer.setAnimationLoop(time=>{
   const elapsed=Math.min(.25,Math.max(0,(time-last)/1000)),dt=Math.min(.05,elapsed);last=time;
   if(document.hidden||!canvas.clientWidth||(page==='games'&&compact.matches))return;
   if(page==='explore'){
    if(exploreMode!=='3d'||!exploreRoot)return;
    const state=advanceExplorer(dt,elapsed),p=walkAngles(state.phase,state.blend,reduced.matches,['skirt','midiskirt','miniskirt','lux_prism_skirt'].includes(effectiveConfig().bottom));
    if(watering>0&&!reduced.matches){const bend=Math.sin(Math.PI*Math.min(1,watering/.85));p.armR=-.8*bend;p.lean=.15*bend}
    const carryingBox=mission?.mode==='delivery'&&mission.carrying||mission?.mode==='mining'&&mission.oreHold>0;carryProp?.set(Boolean(carryingBox));if(carryingBox){p.armL=-.75;p.armR=-.75}
    if(mission?.mode==='mining'&&skillTiming(mission)){p.armR=-.9;p.lean=.10}
    if(mission?.mode==='repair'&&repairStatus(mission)){p.armR=-.72;p.lean=.045}
    fishingProp?.set(fishingTiming(mission));if(fishingTiming(mission)&&!reduced.matches){p.armR=-.58;p.lean=.06}
    if(onlinePark&&localWave>0&&!reduced.matches)p.armR=-2.1+.32*Math.sin(localWave*18);
    socialActors?.update(dt,reduced.matches);animatePremium(exploreRoot,dt,reduced.matches);exploreFX?.update(dt,reduced.matches);
    exploreRoot.position.set(state.x,p.bob,state.z);exploreRoot.rotation.y=state.yaw;exploreRig.apply(p);
    if(exploreArea==='home'){if(!reduced.matches&&!paused){exploreFace?.update(dt);worldScene.update(dt)}shadow.position.set(state.x,.026,state.z);followHome(state);atmosphere.update(reduced.matches||paused?0:dt,camera);renderer.setClearColor(scene.background,1);renderer.clear();renderer.render(scene,camera);projectWorldPins();return}
    park.missions.update(mission,missionPaused?0:dt,reduced.matches,walker);
    if(!reduced.matches)exploreFace?.update(dt);
    park.follow(state,camera.aspect,dt,false,reduced.matches,exploreOrbit);
    park.atmosphere.update(reduced.matches||paused?0:dt,park.camera);renderer.setClearColor(park.scene.background,1);renderer.clear();renderer.render(park.scene,park.camera);return
   }
   if(!paused&&!reduced.matches){const natural=body().animation==='idle',greeting=idle?.greeting;if(natural||greeting){idle?.update(dt,{automatic:natural});if(!natural&&greeting&&!idle.greeting){idle.reset();variant.setVestiPose(root,true)}}face?.update(dt);worldScene.update(dt)}
   rewardFX?.update(dt,paused||reduced.matches);animatePremium(root,dt,paused||reduced.matches);
   atmosphere.update(paused||reduced.matches?0:dt,camera);renderer.setClearColor(scene.background,1);renderer.clear();renderer.render(scene,camera);projectWorldPins()
  });
  renderer.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();renderer.setAnimationLoop(null);if(previewLand)endLandPreview(false);delete stage.dataset.render;hideLandPins();if(page==='explore'){exploreMode='map';app.dataset.exploreMode='map';$('explore-mode-label').textContent='MAPA 2D · 3D INDISPONÍVEL';mapLast=performance.now();mapFrame=requestAnimationFrame(drawMapFrame)}toast('O 3D foi interrompido. Recarregue o Vesti para recuperar a prévia.')});
 }catch(error){console.warn('Vesti Studio 3D indisponível:',error);renderer?.dispose();delete stage.dataset.render;hideLandPins();const img=node('img');img.alt='Prévia estática do personagem padrão';canvas.replaceChildren(img);const select=id=>{img.src='modelagem/'+(id==='vesti_studio_female'?'vesti_studio_feminino_preview.webp':'vesti_studio_preview.webp')};viewer={select,apply(){},resize(){},focus(){},reset(){},lighting(){}};select(preset);motionState();$('viewer-hint').textContent='Prévia estática · jogos e salvamento funcionam sem 3D';for(const id of ['face-focus','reset-view','motion','wave','house-toggle','world-view'])$(id).disabled=true}
}
function lockAndReload(){if(sessionLocked)return;if($('friend-chat').open)$('friend-chat').close();stopOnline();sessionLocked=true;autosave.close();rememberGuest(false);store.close();if(store!==guest)guest.close();document.body.style.visibility='hidden';location.replace(new URL('./',location.href).href)}
if(cloud.configured)cloud.client?.auth.onAuthStateChange((event,session)=>{
 const changed=['SIGNED_IN','TOKEN_REFRESHED','INITIAL_SESSION'].includes(event)&&cloud.user&&session?.user?.id!==cloud.user.id;
 const signedOut=event==='SIGNED_OUT'&&Boolean(cloud.store),signedIn=event==='SIGNED_IN'&&!cloud.user&&!cloud.store&&session?.user?.id;
 if(changed||signedOut||signedIn)lockAndReload()
});
showEntry();
document.addEventListener('visibilitychange',()=>{if(document.hidden){if(onlinePark)void connection?.stop();if(page==='explore'&&mission&&!mission.finished){missionPaused=true;exploreControls.clear();updateMissionHUD(true)}if(entered&&!sessionLocked&&autosave.dirty)void autosave.flush()}else if(onlinePark&&page==='explore'&&!sessionLocked)void connection?.start()});
window.addEventListener('pagehide',()=>{if(onlinePark)void connection?.stop()});
window.addEventListener('beforeunload',e=>{if(!sessionLocked&&(autosave.dirty||writes)){e.preventDefault();e.returnValue=''}});
