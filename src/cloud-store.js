// Online account storage. This module doesn't use the browser or auth SDK
// directly; its gateway is bound to a server-verified account UUID.
import {emptyState,isValidState,isPhoto,StorageConflict} from './storage.js?v=33';

const CLONE=globalThis.structuredClone;
const photoIdsFor=state=>[...new Set([...state.wardrobe,...state.looks.flatMap(x=>x.items)].map(x=>x.photoId).filter(Boolean))].sort();
export function splitCloudDocument(state){
 if(!isValidState(state))throw Error('Dados locais inválidos; nenhuma alteração enviada.');
 const photoIds=photoIdsFor(state),{photos,revision,...metadata}=state;
 const document={...CLONE(metadata),photoIds};
 if(new TextEncoder().encode(JSON.stringify(document)).length>2000000)throw Error('O catálogo excede o limite atual de metadados da nuvem. Exporte um backup.');
 const images=Object.fromEntries(photoIds.map(id=>{
  const value=photos[id];
  if(id.length>128||!isPhoto(value)||value.length>2200000)throw Error('Uma foto excede o limite de armazenamento da nuvem. Exporte seu backup e reduza a foto antes de tentar novamente.');
  return [id,value];
 }));
 return {document,images};
}
function raise(error){
 if(!error)return;
 if(error.code==='40001'||error.message?.includes('VESTI_CONFLICT'))throw new StorageConflict();
 if(error.message?.includes('VESTI_ACCOUNT_QUOTA'))throw Error('Limite de fotos da conta atingido. Exporte um backup e libere espaço ou ajuste o plano de armazenamento.');
 if(error.message?.includes('VESTI_MISSING_PHOTO'))throw Error('Uma foto deixou de estar disponível. Atualize os dados e tente novamente.');
 if(error.message?.includes('VESTI_INVALID_DOCUMENT')||error.message?.includes('VESTI_INVALID_MANIFEST'))throw Error('A combinação excede os limites ou está incompatível com o banco. Exporte um backup.');
 if(error.code==='42501'||error.message?.includes('VESTI_ACCOUNT_MISMATCH'))throw Error('Sessão Google inválida ou alterada. Entre novamente; nada foi salvo nesta sessão.');
 throw Error('Não foi possível acessar o banco de dados da conta. Tente novamente.');
}
export function supabaseGateway(client,owner){
 return {
  async getDocument(){
   const {data,error}=await client.from('vesti_documents').select('revision,document').eq('user_id',owner).maybeSingle();raise(error);return data;
  },
  async getRevision(){
   const {data,error}=await client.from('vesti_documents').select('revision').eq('user_id',owner).maybeSingle();raise(error);return data?.revision??null;
  },
  async getPhoto(id){
   const {data,error}=await client.from('vesti_photos').select('data_uri').eq('user_id',owner).eq('photo_id',id).maybeSingle();raise(error);return data?.data_uri??null;
  },
  async stagePhoto(id,uri){
   const {error}=await client.rpc('vesti_stage_photo',{p_owner:owner,p_photo_id:id,p_data_uri:uri});raise(error);
  },
  async commit(expected,document){
   const {data,error}=await client.rpc('vesti_commit_document',{p_owner:owner,p_expected:expected,p_document:document});raise(error);return data;
  }
 };
}
async function inBatches(list,fn,size=3){
 for(let i=0;i<list.length;i+=size)await Promise.all(list.slice(i,i+size).map(fn));
}
async function fetchState(gateway){
 // A different device can commit while image rows are downloading. Check the
 // revision again and retry rather than display a mixed snapshot.
 for(let attempt=0;attempt<3;attempt++){
  const row=await gateway.getDocument();
  if(!row)return {state:emptyState(),revision:-1,exists:false};
  const {document,revision}=row;
  if(!Number.isSafeInteger(revision)||revision<1||!Array.isArray(document?.photoIds)||new Set(document.photoIds).size!==document.photoIds.length||!document.photoIds.every(x=>typeof x==='string'&&x.length>0&&x.length<=128))throw Error('Documento da conta incompatível; nenhum dado foi sobrescrito.');
  const {photoIds,...metadata}=document,photos=Object.create(null);
  let incomplete=false;
  await inBatches(photoIds,async id=>{const uri=await gateway.getPhoto(id);if(!isPhoto(uri))incomplete=true;else photos[id]=uri});
  if(await gateway.getRevision()!==revision)continue;
  const state={...metadata,revision,photos};
  if(incomplete||!isValidState(state)||JSON.stringify(photoIdsFor(state))!==JSON.stringify([...photoIds].sort()))throw Error('Os dados da conta estão incompletos; nenhum dado foi sobrescrito.');
  return {state,revision,exists:true};
 }
 throw Error('Os dados estão mudando em outro dispositivo. Atualize e tente novamente.');
}
export function unavailableCloudStore(message='Não foi possível carregar os dados da sua conta. Atualize a página; o armário local não será usado como substituto.'){
 return {kind:'cloud',state:emptyState(),readOnly:true,exists:null,message,async save(){throw Error('Conta indisponível. Nenhum dado foi salvo.')},close(){}};
}
export async function openCloudStore(gateway){
 let initial;
 try{initial=await fetchState(gateway)}catch{return unavailableCloudStore()}
 let {state,revision,exists}=initial,busy=false,closed=false;
 return {kind:'cloud',get state(){return state},get readOnly(){return closed},get exists(){return exists},message:'',
  async save(next){
   if(closed)throw Error('Sessão encerrada. Entre novamente.');
   if(busy)throw Error('Já existe uma gravação em andamento.');
   busy=true;
   try{
    const {document,images}=splitCloudDocument(next);
    // Only send photos absent from the confirmed snapshot (or a changed byte
    // string which the server refuses if its ID was reused).
    const added=Object.entries(images).filter(([id,uri])=>state.photos[id]!==uri);
    await inBatches(added,([id,uri])=>gateway.stagePhoto(id,uri));
    if(closed)throw Error('Sessão encerrada antes da gravação.');
    const newRevision=await gateway.commit(revision,document);
    const expected=revision===-1?1:revision+1;
    if(newRevision!==expected||closed)throw Error('Não foi possível confirmar a gravação. Atualize para consultar a versão no servidor.');
    const confirmed={...CLONE(next),photos:images,revision:newRevision};
    state=confirmed;revision=newRevision;exists=true;return confirmed;
   }finally{busy=false}
  },
  close(){closed=true}
 };
}
