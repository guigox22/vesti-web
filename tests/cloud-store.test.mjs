import test from 'node:test';
import assert from 'node:assert/strict';
import {emptyState,withWardrobeItem,withCompleteLook,withUpdatedWardrobeItem,withoutWardrobeItem,withAvatarSettings,photoFor,StorageConflict} from '../src/storage.js';
import {openCloudStore,splitCloudDocument,supabaseGateway} from '../src/cloud-store.js';
import {defaultCustomization} from '../src/avatar-config.js';
import {representationFor} from '../src/wardrobe-3d.js';
import {verifiedAppearance} from '../src/look-snapshot.js';
import {initializeCloud,isCloudConfigured,loginWithGoogle} from '../src/cloud-auth.js';

const photo='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jGfQAAAAASUVORK5CYII=';
const piece={id:'polo',name:'Polo',category:'Parte de cima',color:'Azul',previewColor:'#123456',style:'Casual',season:'Todas',representation:representationFor('Parte de cima','polo')};
const settings={preset:'vesti_female',shape:5,height:104,animation:'vesti_pose',manual:defaultCustomization('vesti_female')};
function mockBackend(){
 const accounts=new Map(),uploads=[];
 function forUser(owner){
  if(!accounts.has(owner))accounts.set(owner,{row:null,photos:new Map()});
  const a=accounts.get(owner);
  return {async getDocument(){return structuredClone(a.row)},async getRevision(){return a.row?.revision??null},async getPhoto(id){return a.photos.get(id)||null},
   async stagePhoto(id,uri){uploads.push([owner,id]);if(a.photos.has(id)&&a.photos.get(id)!==uri)throw Error('Collision');a.photos.set(id,uri)},
   async commit(expected,document){if(expected!==(a.row?.revision??-1))throw new StorageConflict();for(const id of document.photoIds)if(!a.photos.has(id))throw Error('missing');
    const revision=expected===-1?1:expected+1;a.row={revision,document:structuredClone(document)};return revision}
  }
 }
 return {forUser,accounts,uploads};
}
const makeLocal=()=>{let state=withWardrobeItem(emptyState(),piece,photo);state=withAvatarSettings(state,{preset:'vesti_female',height:104});return withCompleteLook(state,state.wardrobe.map(item=>({item,photo:photoFor(state,item)})),settings,'Trabalho')};

test('same Google account recovers avatar, historical look and photo on another device; another user cannot see them',async()=>{
 const backend=mockBackend(),local=makeLocal(),a=await openCloudStore(backend.forUser('A'));
 assert.equal(a.exists,false);assert.equal(a.state.wardrobe.length,0);
 await a.save(local);assert.equal(a.exists,true);assert.equal(a.state.revision,1);
 const phone=await openCloudStore(backend.forUser('A'));
 assert.equal(verifiedAppearance(phone.state.looks[0]).effective.top,'polo');
 assert.deepEqual(phone.state.avatarSettings,local.avatarSettings);
 assert.equal(photoFor(phone.state,phone.state.looks[0].items[0]),photo);
 assert.deepEqual(await openCloudStore(backend.forUser('B')).then(x=>x.state),emptyState());
 assert.equal(backend.uploads.length,1);assert.ok(!Object.hasOwn(backend.accounts.get('A').row.document,'photos'));
 await phone.save(withUpdatedWardrobeItem(phone.state,'polo',{name:'Alterada'}));
 assert.equal(backend.uploads.length,1,'unchanged image not reuploaded');
 await phone.save(withoutWardrobeItem(phone.state,'polo'));
 const desktop=await openCloudStore(backend.forUser('A'));assert.equal(desktop.state.wardrobe.length,0);assert.equal(photoFor(desktop.state,desktop.state.looks[0].items[0]),photo);assert.ok(verifiedAppearance(desktop.state.looks[0]));
});
test('import keeps local document unchanged and cannot overwrite a concurrently created account',async()=>{
 const backend=mockBackend(),local=makeLocal(),original=structuredClone(local);
 const first=await openCloudStore(backend.forUser('A')),other=await openCloudStore(backend.forUser('A'));
 await first.save(local);await assert.rejects(other.save(makeLocal()),StorageConflict);
 assert.deepEqual(local,original);assert.equal(other.state.looks.length,0);assert.equal(other.exists,false);
});
test('cloud failure and uncertain response never replace confirmed local view or report success',async()=>{
 const backend=mockBackend(),gateway=backend.forUser('A'),store=await openCloudStore(gateway);
 const fail={...gateway,async commit(){throw Error('Network error')}};
 const draft=await openCloudStore(fail);await assert.rejects(draft.save(makeLocal()),/Network/);
 assert.equal(draft.state.looks.length,0);assert.equal(draft.exists,false);
 await store.save(makeLocal());
 const errorStore=await openCloudStore({...gateway,async getPhoto(){return null}});
 assert.equal(errorStore.readOnly,true);assert.equal(errorStore.exists,null);assert.equal(errorStore.state.looks.length,0);await assert.rejects(errorStore.save(makeLocal()),/indisponível/);
 const readError=await openCloudStore({...gateway,async getDocument(){throw Error('Offline')}});
 assert.equal(readError.readOnly,true);assert.equal(readError.state.wardrobe.length,0);
});
test('revision rechecking avoids mixing photos from concurrent devices',async()=>{
 const backend=mockBackend(),gateway=backend.forUser('A'),store=await openCloudStore(gateway);
 await store.save(makeLocal());let changed=false;
 const reader=await openCloudStore({...gateway,async getPhoto(id){
  if(!changed){changed=true;await store.save(withUpdatedWardrobeItem(store.state,'polo',{name:'Nova versão'}))}
  return gateway.getPhoto(id);
 }});
 assert.equal(reader.state.revision,2);assert.equal(reader.state.wardrobe[0].name,'Nova versão');
});
test('session closes before commit: never send draft under changed session',async()=>{
 const backend=mockBackend(),gateway=backend.forUser('A');let release;
 const waiting=new Promise(r=>{release=r});
 const store=await openCloudStore({...gateway,async stagePhoto(id,uri){await waiting;return gateway.stagePhoto(id,uri)}});
 const save=store.save(makeLocal());store.close();release();await assert.rejects(save,/Sessão encerrada/);assert.equal(await gateway.getRevision(),null);
});
test('cloud configuration requires public key and HTTPS project URL; auth user verified by server',async()=>{
 const config={url:'https://example.supabase.co',publishableKey:'sb_publishable_test123'};
 assert.ok(isCloudConfigured(config));assert.equal(isCloudConfigured({...config,publishableKey:'sb_secret_test123'}),false);assert.equal(isCloudConfigured({...config,url:'http://example.supabase.co'}),false);
 assert.equal(isCloudConfigured({...config,url:'https://example.supabase.co.evil.test'}),false);
 const unconfigured=await initializeCloud({config:{url:'',publishableKey:''},loadSdk(){throw Error('Must not load')}});
 assert.equal(unconfigured.configured,false);
 let verified=0;
 const result=await initializeCloud({config,loadSdk:async()=>({createClient(){return {auth:{async getSession(){return {data:{session:{user:{id:'forged'}}}}},async getUser(){verified++;return {error:Error('Invalid token')}}}}}})});
 assert.equal(verified,1);assert.equal(result.store.readOnly,true);assert.equal(result.user,null);
 const wrongProvider=await initializeCloud({config,loadSdk:async()=>({createClient(){return {auth:{async getSession(){return {data:{session:{user:{id:'not-google'}}}}},async getUser(){return {data:{user:{id:'not-google',app_metadata:{provider:'email'}}}}}}}}})});
 assert.equal(wrongProvider.store.readOnly,true);assert.equal(wrongProvider.user,null);
 let options;await loginWithGoogle({auth:{async signInWithOAuth(value){options=value;return {error:null}}}},'https://example.test/vesti/');
 assert.equal(options.provider,'google');assert.equal(options.options.redirectTo,'https://example.test/vesti/');
});
test('gateway pins every database read/write to the verified user and maps conflicts',async()=>{
 const calls=[];
 const client={from(table){const chain={select(fields){calls.push([table,fields]);return chain},eq(k,v){calls.push([k,v]);return chain},async maybeSingle(){return {data:null,error:null}}};return chain},async rpc(name,args){calls.push([name,args]);return {data:null,error:{code:'40001',message:'VESTI_CONFLICT'}}}};
 const gateway=supabaseGateway(client,'A');await gateway.getDocument();await gateway.getPhoto('photo-id');
 await assert.rejects(gateway.commit(1,{}),{name:'StorageConflict'});
 assert.deepEqual(calls.filter(x=>x[0]==='user_id'),[['user_id','A'],['user_id','A']]);
 assert.equal(calls.at(-1)[1].p_owner,'A');
});
test('uploaded photos must be bounded, referenced and deduplicated',()=>{
 let state=makeLocal();state.photos.unused=photo;
 const split=splitCloudDocument(state);assert.equal(Object.keys(split.images).length,1);assert.equal(split.document.photoIds.length,1);assert.equal(split.document.looks.length,1);
 const id=split.document.photoIds[0];state.photos[id]='data:image/png;base64,'+'A'.repeat(2200000);
 assert.throws(()=>splitCloudDocument(state),/limite/);
});
