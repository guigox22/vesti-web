import {normalizeWorld} from './world-state.js?v=35';
import {slotsForPreset,colorKeysForPreset} from './avatar-config.js?v=29';
import {isStudioPreset,compactStudio} from './studio-config.js?v=29';
import {compactFace} from './face-customization.js?v=15';
import {normalizeRepresentation} from './wardrobe-3d.js?v=29';
import {createLookAppearance} from './look-snapshot.js?v=29';
// Vesti 0.6.0: versioned local persistence, independent from the UI/Three.js.
// The three legacy localStorage keys are read once; never overwritten automatically.
export const DB_NAME='vesti-local', DB_VERSION=1, SCHEMA_VERSION=1;
const STORE='documents', KEY='state';
const LEGACY={wardrobe:'vestiWardrobe',looks:'vestiLooks',avatarSettings:'vestiAvatarSettings'};
const CATEGORIES=new Set(['Parte de cima','Parte de baixo','Calçado','Acessório','Agasalho','Sem categoria']);
const PRESETS=['vesti','vesti_female','vesti_studio','vesti_studio_female'];
const record=value=>value!==null&&typeof value==='object'&&!Array.isArray(value);
const string=(v,fallback='')=>typeof v==='string'&&v.trim()?v.trim():fallback;
const color=v=>typeof v==='string'&&/^#[0-9a-f]{6}$/i.test(v)?v:null;
const uid=()=>globalThis.crypto.randomUUID();
const clone=globalThis.structuredClone;
export const emptyState=()=>({schemaVersion:SCHEMA_VERSION,revision:0,wardrobe:[],looks:[],photos:{},avatarSettings:{},recovery:[]});

// Accept only embedded raster images. Never render a stored remote URL or SVG.
export const isPhoto=value=>typeof value==='string'&&/^data:image\/(?:jpeg|jpg|png|webp|gif|avif|bmp|heic|heif);base64,[A-Za-z0-9+/]+={0,2}$/i.test(value);
const keys=['hair','top','bottom','footwear'];
function normalizeColors(value,allowed=keys){const out={};for(const k of allowed)if(color(value?.[k]))out[k]=value[k];return out}
function normalizeSettings(value){
 if(!record(value))return {};
 const clamp=(v,lo,hi,fallback)=>typeof v==='number'||typeof v==='string'&&v.trim()!==''?Number.isFinite(Number(v))?String(Math.min(hi,Math.max(lo,Number(v)))):fallback:fallback;
 const customizations={};
 for(const k of PRESETS){const c=value.customizations?.[k];if(!record(c))continue;const sanitized={colors:normalizeColors(c.colors,colorKeysForPreset(k)),accessories:Array.isArray(c.accessories)?c.accessories.filter(x=>typeof x==='string'):[]};for(const slot of slotsForPreset(k))if(typeof c[slot]==='string')sanitized[slot]=c[slot];const face=compactFace(c.face);if(face)sanitized.face=face;const studio=isStudioPreset(k)?compactStudio(c.studio):undefined;if(studio)sanitized.studio=studio;customizations[k]=sanitized}
 const normalized={build:'0.6.0',preset:value.preset==='feminino'?'vesti_female':PRESETS.includes(value.preset)?value.preset:'vesti',shape:clamp(value.shape,-8,8,'0'),height:clamp(value.height,90,110,'100'),animation:value.animation==='vesti_pose'?'vesti_pose':'idle',customizations,outfitColors:normalizeColors(value.outfitColors)};
 const bodyByPreset={};for(const key of PRESETS){const b=value.bodyByPreset?.[key];if(record(b))bodyByPreset[key]={shape:clamp(b.shape,-8,8,'0'),height:clamp(b.height,90,110,'100'),animation:b.animation==='vesti_pose'?'vesti_pose':'idle'}}
 if(Object.keys(bodyByPreset).length)normalized.bodyByPreset=bodyByPreset;
 if(record(value.world))normalized.world=normalizeWorld(value.world);return normalized;
}
function parse(raw,label,issues){
 if(raw===null||raw===undefined)return undefined;
 try{return JSON.parse(raw)}catch{issues.push(label+': JSON inválido; original preservado.');return undefined}
}
function list(value,label,issues){
 if(value===undefined)return [];
 if(Array.isArray(value))return value;
 // Recover common older wrappers or a single recognisable entry.
 if(record(value)){
  const wrapped=label==='Armário'?value.wardrobe??value.items:value.looks;
  if(Array.isArray(wrapped)){issues.push(label+': lista recuperada de formato antigo.');return wrapped}
  if((label==='Armário'&&(value.id!==undefined||value.name))||(label==='Looks'&&Array.isArray(value.items))){issues.push(label+': registro individual recuperado.');return [value]}
 }
 issues.push(label+': formato inválido; original preservado.');return [];
}
const photoEntries=state=>Object.entries(state.photos);
function putPhoto(state,data,cache){
 if(!isPhoto(data))return null;
 const existing=cache?cache.get(data):photoEntries(state).find(([,v])=>v===data)?.[0];
 if(existing)return existing;
 let id=uid();while(Object.hasOwn(state.photos,id))id=uid();
 state.photos[id]=data;cache?.set(data,id);return id;
}
function itemMetadata(value,id,photoId){
 return {id,name:string(value.name,'Peça recuperada'),category:CATEGORIES.has(value.category)?value.category:'Sem categoria',color:string(value.color,'Sem cor'),previewColor:color(value.previewColor),style:string(value.style,'Casual'),season:string(value.season,'Todas'),photoId:photoId||null,representation:normalizeRepresentation(value.category,value.representation)};
}
function itemIdentity(value){return typeof value==='string'||typeof value==='number'?String(value).trim():''}
function validItem(value){return record(value)&&(itemIdentity(value.id)||string(value.name)||CATEGORIES.has(value.category))}
function normalizeItem(value,state,issues,label,cache,id){
 if(!validItem(value)){issues?.push(label+': peça inválida preservada apenas no backup.');return null}
 const photoId=putPhoto(state,value.photo,cache);
 if(value.photo&&!photoId)issues?.push(label+': foto inválida preservada apenas no backup.');
 return itemMetadata(value,id||itemIdentity(value.id)||uid(),photoId);
}
function compactIssues(issues){const counts=new Map();for(const message of issues)counts.set(message,(counts.get(message)||0)+1);return [...counts].map(([message,n])=>n>1?message+' ('+n+' ocorrências)':message)}

// Inputs are raw legacy localStorage strings (or null). The originals remain untouched.
export function migrateLegacy(raw){
 const state=emptyState(),issues=[],cache=new Map(),ids=new Set();
 const wardrobe=list(parse(raw.wardrobe,'Armário',issues),'Armário',issues);
 for(const value of wardrobe){
  if(!validItem(value)){issues.push('Armário: peça inválida preservada apenas no backup.');continue}
  let id=itemIdentity(value.id)||uid();
  if(ids.has(id)){issues.push('Armário: identificador duplicado corrigido.');id=uid()}
  ids.add(id);const item=normalizeItem(value,state,issues,'Armário',cache,id);state.wardrobe.push(item);
 }
 const lookIds=new Set();
 const looks=list(parse(raw.looks,'Looks',issues),'Looks',issues);
 for(const value of looks){
  if(!record(value)||!Array.isArray(value.items)){issues.push('Looks: registro inválido preservado apenas no backup.');continue}
  let id=itemIdentity(value.id)||uid();if(lookIds.has(id))id=uid();lookIds.add(id);
  const items=[];
  for(const item of value.items){
   if(!validItem(item)){issues.push('Looks: peça inválida preservada apenas no backup.');continue}
   const itemId=itemIdentity(item.id)||uid(),current=state.wardrobe.find(x=>x.id===itemId);
   const snapshot=normalizeItem(item,state,issues,'Looks',cache,itemId);
   if(!snapshot.photoId&&current?.photoId)snapshot.photoId=current.photoId;
   items.push(snapshot);
  }
  // Empty or partially damaged historical looks remain visible rather than disappearing.
  state.looks.push({id,name:string(value.name,'Look recuperado'),date:string(value.date),createdAt:string(value.createdAt),items});
 }
 const avatar=parse(raw.avatarSettings,'Personagem',issues);
 if(avatar!==undefined&&!record(avatar))issues.push('Personagem: configuração inválida; original preservado.');
 state.avatarSettings=normalizeSettings(avatar);state.recovery=compactIssues(issues);
 return state;
}

function recognizedItem(item,photos){return record(item)&&typeof item.id==='string'&&typeof item.name==='string'&&CATEGORIES.has(item.category)&&typeof item.color==='string'&&typeof item.style==='string'&&typeof item.season==='string'&&(item.representation==null||normalizeRepresentation(item.category,item.representation)!==null)&&(item.photoId===null||typeof item.photoId==='string'&&Object.hasOwn(photos,item.photoId))}
export function isValidState(state){
 if(!record(state)||state.schemaVersion!==SCHEMA_VERSION||!Number.isSafeInteger(state.revision)||state.revision<0||!Array.isArray(state.wardrobe)||!Array.isArray(state.looks)||!record(state.photos)||!record(state.avatarSettings)||!Array.isArray(state.recovery)||!state.recovery.every(x=>typeof x==='string'))return false;
 if(!Object.values(state.photos).every(isPhoto)||!state.wardrobe.every(x=>recognizedItem(x,state.photos))||new Set(state.wardrobe.map(x=>x.id)).size!==state.wardrobe.length)return false;
 return state.looks.every(x=>record(x)&&typeof x.id==='string'&&typeof x.name==='string'&&Array.isArray(x.items)&&x.items.every(item=>recognizedItem(item,state.photos)))&&new Set(state.looks.map(x=>x.id)).size===state.looks.length;
}
const compactPhotos=state=>{const used=new Set([...state.wardrobe,...state.looks.flatMap(look=>look.items)].map(item=>item.photoId).filter(Boolean));for(const id of Object.keys(state.photos))if(!used.has(id))delete state.photos[id];return state};
export function withWardrobeItem(state,value,photo=null){
 const next=clone(state),id=itemIdentity(value.id)||uid();if(next.wardrobe.some(x=>x.id===id))throw Error('Identificador de peça duplicado.');
 if(photo&&!isPhoto(photo))throw Error('Formato de foto inválido.');
 const item=itemMetadata(value,id,putPhoto(next,photo));next.wardrobe.unshift(item);return next;
}
// Undefined photo means preserve the original. Historical look snapshots are untouched.
export function withUpdatedWardrobeItem(state,id,value,photo=undefined){
 const next=clone(state),index=next.wardrobe.findIndex(x=>x.id===id);
 if(index<0)throw Error('A peça não existe mais no armário.');
 if(photo!==undefined&&photo!==null&&!isPhoto(photo))throw Error('Formato de foto inválido.');
 const current=next.wardrobe[index],photoId=photo===undefined?current.photoId:putPhoto(next,photo);
 next.wardrobe[index]=itemMetadata({...current,...value},id,photoId);
 return compactPhotos(next);
}
export function withoutWardrobeItem(state,id){const next=clone(state);next.wardrobe=next.wardrobe.filter(x=>x.id!==id);return compactPhotos(next)}
export function withLook(state,ids,name,date=''){
 const next=clone(state),items=[...new Set(ids)].map(id=>next.wardrobe.find(item=>item.id===id)).filter(Boolean);
 if(!items.length)throw Error('Escolha ao menos uma peça para montar o look.');
 // Only metadata + photoId; the actual photo remains in the one central collection.
 next.looks.unshift({id:uid(),name:string(name,'Meu look'),date:string(date),createdAt:new Date().toISOString(),items:clone(items)});
 return next;
}
// Each selection can come from today's wardrobe OR from an earlier historical
// look; never resolve its original ID against today's edited catalog.
export function withCompleteLook(state,selections,settings,name,date=''){
 const next=clone(state);
 if(!Array.isArray(selections))throw Error('Seleção do look inválida.');
 const items=selections.map(entry=>{
  const item=entry?.item;if(!validItem(item)||!itemIdentity(item.id))throw Error('Peça inválida no look.');
  const photoId=typeof item.photoId==='string'&&Object.hasOwn(next.photos,item.photoId)?item.photoId:putPhoto(next,entry.photo);
  return itemMetadata(item,itemIdentity(item.id),photoId);
 });
 const title=string(name);
 if(!title||title.length>100)throw Error('Informe um nome de até 100 caracteres.');
 const planned=string(date);
 if(planned&&(!/^\d{4}-\d{2}-\d{2}$/.test(planned)||!Number.isFinite(Date.parse(planned))||new Date(planned).toISOString().slice(0,10)!==planned))throw Error('Informe uma data válida.');
 const appearance=createLookAppearance(settings,items);
 next.looks.unshift({id:uid(),name:title,date:planned,createdAt:new Date().toISOString(),items,appearance});
 return next;
}
export function withoutLook(state,id){const next=clone(state);next.looks=next.looks.filter(x=>x.id!==id);return compactPhotos(next)}
export function withAvatarSettings(state,value){const next=clone(state);next.avatarSettings=normalizeSettings(value);return next}
export const photoFor=(state,item)=>{const photo=state.photos[item?.photoId];return isPhoto(photo)?photo:null};

export class StorageConflict extends Error{constructor(){super('Os dados mudaram em outra aba. Recarregue a página antes de salvar novamente.');this.name='StorageConflict'}}
function openDatabase(factory){
 return new Promise((resolve,reject)=>{
  if(!factory){reject(Error('IndexedDB indisponível.'));return}
  let request,settled=false;
  const timeout=setTimeout(()=>finish(Error('Abertura do armazenamento expirou.')),5000);
  function finish(error,db){if(settled){db?.close();return}settled=true;clearTimeout(timeout);error?reject(error):resolve(db)}
  try{request=factory.open(DB_NAME,DB_VERSION)}catch(err){finish(err);return}
  request.onupgradeneeded=()=>{const db=request.result;if(!db.objectStoreNames.contains(STORE))db.createObjectStore(STORE)};
  request.onsuccess=()=>finish(null,request.result);
  request.onerror=()=>finish(request.error||Error('Não foi possível abrir o armazenamento.'));
  request.onblocked=()=>finish(Error('Feche outras abas do Vesti e recarregue.'));
 });
}
function transact(db,mode,work){
 return new Promise((resolve,reject)=>{
  let tx,result,reason;
  try{tx=db.transaction(STORE,mode)}catch(err){reject(err);return}
  const abort=err=>{reason=err;try{tx.abort()}catch{reject(err)}};
  tx.oncomplete=()=>resolve(result);
  tx.onabort=()=>reject(reason||tx.error||Error('Gravação cancelada.'));
  tx.onerror=()=>{}; // let transaction abort; never report success from request.onsuccess
  try{work(tx.objectStore(STORE),value=>{result=value},abort)}catch(err){abort(err)}
 });
}
function readLegacy(getStorage){
 const storage=getStorage();if(!storage)throw Error('Armazenamento anterior inacessível.');
 const raw={};for(const [name,key] of Object.entries(LEGACY))raw[name]=storage.getItem(key);
 return raw;
}
function initialize(db,getStorage){
 return transact(db,'readwrite',(store,done,abort)=>{
  const req=store.get(KEY);
  req.onsuccess=()=>{
   try{
    if(req.result!==undefined){if(!isValidState(req.result))throw Error('Formato da base local incompatível ou danificado.');done(req.result);return}
    const state=migrateLegacy(readLegacy(getStorage));store.add(state,KEY);done(state);
   }catch(err){abort(err)}
  };
 });
}
function write(db,next,expected){
 return transact(db,'readwrite',(store,done,abort)=>{
  const req=store.get(KEY);
  req.onsuccess=()=>{
   try{
    if(!isValidState(req.result))throw Error('A base local está indisponível ou incompatível.');
    if(req.result.revision!==expected)throw new StorageConflict();
    const candidate={...next,revision:expected+1};if(!isValidState(candidate))throw Error('Dados inválidos; gravação cancelada.');
    store.put(candidate,KEY);done(candidate);
   }catch(err){abort(err)}
  };
 });
}
export async function openVestiStore(options={}){
 // Access the browser getters inside try/catch: in some privacy modes they throw.
 const getLegacy=options.getLegacy??(()=>globalThis.localStorage);
 let db,state;
 try{
  db=await openDatabase(options.indexedDB??globalThis.indexedDB);
  state=await initialize(db,getLegacy);
 }catch(err){
  db?.close();
  try{state=migrateLegacy(readLegacy(getLegacy))}catch{state=emptyState()}
  console.warn('Armazenamento Vesti em modo leitura:',err?.name||'erro');
  return {state,readOnly:true,message:'Não foi possível abrir o armazenamento local. Os dados antigos disponíveis estão em modo leitura. Nenhuma alteração será salva; tente recarregar o Vesti.',async save(){throw Error('Armazenamento indisponível. Nenhuma alteração foi salva.')},close(){}};
 }
 let busy=false,closed=false;
 db.onversionchange=()=>{closed=true;db.close()};
 return {get state(){return state},get readOnly(){return closed},message:'',async save(next){
  if(closed)throw Error('Armazenamento fechado. Recarregue a página.');
  if(busy)throw Error('Já existe uma gravação em andamento.');
  busy=true;
  try{const confirmed=await write(db,next,state.revision);state=confirmed;return confirmed}finally{busy=false}
 },close(){closed=true;db.close()}};
}
