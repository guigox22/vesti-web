// The private account workspace stores two independent Studio presets and the
// active preset. Local guest data is never implicitly uploaded to a Google account.
import {sanitizeCustomization} from './avatar-config.js?v=29';
import {withAvatarSettings} from './storage.js?v=35';
import {normalizeWorld} from './world-state.js?v=35';
import {verifiedAppearance} from './look-snapshot.js?v=29';

export const STUDIO_MODELS=Object.freeze({vesti_studio:'Masculino',vesti_studio_female:'Feminino'});
export const neutralBody=()=>({shape:'0',height:'100',animation:'idle'});
const isStudio=preset=>Object.hasOwn(STUDIO_MODELS,preset);
const clamp=(value,min,max,fallback)=>value!==null&&value!==undefined&&String(value).trim()!==''&&Number.isFinite(Number(value))?String(Math.min(max,Math.max(min,Number(value)))):fallback;
function cleanBody(value){return {shape:clamp(value?.shape,-8,8,'0'),height:clamp(value?.height,90,110,'100'),animation:value?.animation==='vesti_pose'?'vesti_pose':'idle'}}

export function loadAvatarWorkspace(state){
 const saved=state?.avatarSettings||{};
 let preset=saved.preset==='vesti_studio_female'||saved.preset==='vesti_female'?'vesti_studio_female':'vesti_studio';
 const customizations={...saved.customizations,...Object.fromEntries(Object.keys(STUDIO_MODELS).map(id=>[id,sanitizeCustomization(id,saved.customizations?.[id])]))};
 const bodyByPreset={...saved.bodyByPreset};
 for(const id of Object.keys(STUDIO_MODELS)){
  bodyByPreset[id]=cleanBody(bodyByPreset[id]||(saved.preset===id?saved:neutralBody()));
 }
 return {preset,customizations,bodyByPreset,world:normalizeWorld(saved.world)};
}
export function serializeAvatarWorkspace(state,workspace){
 const {preset,customizations,bodyByPreset,world}=workspace;
 if(!isStudio(preset))throw Error('Personagem inválido.');
 const body=cleanBody(bodyByPreset[preset]);
 return {...state.avatarSettings,preset,...body,customizations,bodyByPreset,world:normalizeWorld(world??state.avatarSettings.world),outfitColors:{}};
}
export function hasSavedStudio(state){
 const saved=state?.avatarSettings;
 return isStudio(saved?.preset)||Object.keys(STUDIO_MODELS).some(id=>Object.hasOwn(saved?.customizations||{},id));
}
export function studioOnlyStyles(state){
 return (state?.looks||[]).filter(look=>look.items.length===0&&isStudio(verifiedAppearance(look)?.preset));
}
export function hasLocalStudio(state){return hasSavedStudio(state)||studioOnlyStyles(state).length>0}
// Only import into a new account, preserving the local copy and ignoring the
// historical wardrobe/photos. The server CAS is still required to prevent
// another device creating the account in the meantime.
export function importLocalStudio(account,local){
 if(account.revision!==0||account.looks.length||account.wardrobe.length||Object.keys(account.avatarSettings||{}).length)throw Error('A conta já possui dados. Nenhum personagem foi substituído.');
 if(!hasLocalStudio(local))throw Error('Não há personagens salvos para importar.');
 const workspace=loadAvatarWorkspace(local);
 // Don't carry legacy settings for non-Studio avatars into the account.
 workspace.customizations=Object.fromEntries(Object.keys(STUDIO_MODELS).map(id=>[id,workspace.customizations[id]]));
 workspace.bodyByPreset=Object.fromEntries(Object.keys(STUDIO_MODELS).map(id=>[id,workspace.bodyByPreset[id]]));
 const next=withAvatarSettings(account,serializeAvatarWorkspace(account,workspace));
 next.looks=structuredClone(studioOnlyStyles(local));return next;
}

// Debounced, revision-aware autosaving. A confirmed write is the only event
// that can clear the dirty flag. Changes while a request is in flight are not
// lost. Failure stops auto-retry until another edit or an explicit retry.
export function createAvatarAutosave({read,write,onStatus=()=>{},delay=750,schedule=setTimeout,cancel=clearTimeout}){
 let version=0,saved=0,timer=null,inFlight=null,closed=false,error=null,blocked=false;
 function clear(){if(timer!==null){cancel(timer);timer=null}}
 const dirty=()=>version!==saved;
 function report(){onStatus({state:closed?'closed':blocked?'blocked':error?'error':inFlight?'saving':dirty()?'pending':'saved',dirty:dirty(),error})}
 function plan(){clear();if(!closed&&!error&&!blocked&&dirty()){timer=schedule(()=>{timer=null;void flush()},delay)}}
 function mark(){if(closed)return;version++;if(!blocked)error=null;report();plan()}
 async function flush(){
  clear();
  if(closed||blocked)return false;
  if(inFlight)return inFlight;
  if(!dirty())return true;
  error=null;
  const target=version;
  const work=Promise.resolve().then(()=>{if(closed)throw Error('Sessão encerrada.');return write(structuredClone(read()))});
  inFlight=work.then(()=>{
   if(closed)return false;saved=target;return true
  },reason=>{
   if(!closed){error=reason instanceof Error?reason:Error('Não foi possível salvar.');if(error.name==='StorageConflict')blocked=true}return false
  }).finally(()=>{
   inFlight=null;report();if(!closed&&!error&&dirty())plan();
  });
  report();return inFlight;
 }
 async function settle(){
  clear();
  while(!closed&&dirty()){
   if(!await flush())return false;
   clear()
  }
  return !closed&&!dirty();
 }
 function close(){closed=true;clear();report()}
 return {mark,flush,settle,close,get dirty(){return dirty()},get status(){return closed?'closed':blocked?'blocked':error?'error':inFlight?'saving':dirty()?'pending':'saved'},get error(){return error}};
}
