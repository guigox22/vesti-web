import test from 'node:test';
import assert from 'node:assert/strict';
import {IDBFactory,IDBObjectStore} from 'fake-indexeddb';
import {emptyState,migrateLegacy,isValidState,withWardrobeItem,withoutWardrobeItem,withLook,withoutLook,withAvatarSettings,photoFor,openVestiStore,StorageConflict} from '../src/storage.js';

const photo='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jGfQAAAAASUVORK5CYII=';
const tee={id:'tee',name:'Camiseta',category:'Parte de cima',color:'Branco',style:'Casual',season:'Todas',previewColor:'#ffffff'};
const pants={id:'pants',name:'Calça',category:'Parte de baixo',color:'Azul',style:'Casual',season:'Todas'};
const legacy=(entries={})=>({getItem(key){return Object.hasOwn(entries,key)?entries[key]:null},setItem(){throw Error('The legacy backup must not be changed')},removeItem(){throw Error('The legacy backup must not be removed')}});
const open=(factory=new IDBFactory(),source=legacy())=>openVestiStore({indexedDB:factory,getLegacy:()=>source});

test('bad JSON, null, wrong type and invalid entries recover without crashing',()=>{
 const a=migrateLegacy({wardrobe:'{"invalid":',looks:'null',avatarSettings:'[]'});
 assert.ok(isValidState(a));assert.deepEqual(a.wardrobe,[]);assert.deepEqual(a.looks,[]);assert.equal(a.recovery.length,3);
 const b=migrateLegacy({wardrobe:JSON.stringify({items:[tee,null,pants,{name:'Peça sem categoria'}]}),looks:JSON.stringify([{name:'Antigo',items:[tee,null]},7])});
 assert.ok(isValidState(b));assert.equal(b.wardrobe.length,3);assert.equal(b.looks[0].items.length,1);assert.equal(b.wardrobe[2].category,'Sem categoria');assert.ok(b.recovery.length>=3);
 const c=migrateLegacy({wardrobe:'{}',looks:'123'});assert.ok(isValidState(c));assert.equal(c.recovery.length,2);
});

test('duplicate photos, orphan look items and female customizations migrate',()=>{
 const orphan={...pants,id:'old',name:'Calça antiga',photo};
 const data=migrateLegacy({wardrobe:JSON.stringify([{...tee,photo},{...tee,id:'another',photo}]),looks:JSON.stringify([{name:'Look 1',items:[{...tee,photo},orphan]},{name:'Look 2',items:[{...tee,photo}]}]),avatarSettings:JSON.stringify({preset:'feminino',shape:'1000',height:90,animation:'vesti_pose',customizations:{vesti:{hair:'short',colors:{top:'#abcdef'}},vesti_female:{hair:'pony',accessories:['watch'],colors:{bottom:'#abcdef'}}}})});
 assert.ok(isValidState(data));
 assert.equal(Object.keys(data.photos).length,1);
 assert.equal(photoFor(data,data.looks[0].items[1]),photo);
 assert.equal(data.looks[0].items[1].name,'Calça antiga');
 assert.equal(data.looks[0].items[1].id,'old');
 assert.ok(!Object.hasOwn(data.looks[0].items[0],'photo'));
 assert.equal(data.avatarSettings.preset,'vesti_female');assert.equal(data.avatarSettings.shape,'8');
 assert.equal(data.avatarSettings.customizations.vesti.hair,'short');assert.equal(data.avatarSettings.customizations.vesti_female.hair,'pony');
});

test('invalid remote or SVG photo cannot be rendered; duplicate IDs are repaired',()=>{
 const state=migrateLegacy({wardrobe:JSON.stringify([{...tee,photo:'https://example.org/x.png'},{...tee,photo:'data:image/svg+xml;base64,AAAA'}])});
 assert.ok(isValidState(state));assert.equal(Object.keys(state.photos).length,0);assert.notEqual(state.wardrobe[0].id,state.wardrobe[1].id);assert.ok(state.recovery.length>0);
 assert.throws(()=>withWardrobeItem(emptyState(),tee,'https://example.org/x.png'),/inválido/);
});

test('new looks reference a single image; keep history if original piece removed; prune when unused',()=>{
 let state=withWardrobeItem(emptyState(),tee,photo);
 state=withLook(state,['tee'],'Primeiro');state=withLook(state,['tee'],'Segundo');
 assert.equal(Object.keys(state.photos).length,1);
 assert.equal(state.looks[0].items[0].photoId,state.wardrobe[0].photoId);
 assert.ok(!Object.hasOwn(state.looks[0].items[0],'photo'));
 state=withoutWardrobeItem(state,'tee');assert.equal(state.wardrobe.length,0);assert.equal(photoFor(state,state.looks[0].items[0]),photo);
 state=withoutLook(state,state.looks[0].id);assert.equal(Object.keys(state.photos).length,1);
 state=withoutLook(state,state.looks[0].id);assert.equal(Object.keys(state.photos).length,0);
 assert.ok(isValidState(state));
});

test('one-time migration preserves legacy and restores confirmed state after reload',async()=>{
 const factory=new IDBFactory(),source=legacy({vestiWardrobe:JSON.stringify([{...tee,photo}]),vestiLooks:JSON.stringify([{name:'Antigo',items:[{...tee,photo}]}])});
 let store=await open(factory,source);assert.equal(store.readOnly,false);assert.equal(store.state.wardrobe.length,1);
 const before=store.state;const next=withWardrobeItem(before,pants,photo);
 assert.equal(before.wardrobe.length,1);await store.save(next);assert.equal(store.state.revision,1);assert.equal(store.state.wardrobe.length,2);store.close();
 store=await open(factory,legacy({vestiWardrobe:'[]'}));assert.equal(store.state.wardrobe.length,2);assert.equal(store.state.looks.length,1);assert.equal(Object.keys(store.state.photos).length,1);
 await store.save(withAvatarSettings(store.state,{preset:'vesti_female',height:'103',customizations:{vesti_female:{hair:'long'}}}));store.close();
 store=await open(factory);assert.equal(store.state.avatarSettings.preset,'vesti_female');assert.equal(store.state.avatarSettings.customizations.vesti_female.hair,'long');assert.equal(store.state.revision,2);store.close();
});

test('quota and late abort do not confirm state, including save/delete/look',async()=>{
 const factory=new IDBFactory();const store=await open(factory);
 await store.save(withWardrobeItem(store.state,tee,photo));
 const revision=store.state.revision,originalPut=IDBObjectStore.prototype.put;
 IDBObjectStore.prototype.put=function(){throw new DOMException('Quota exceeded','QuotaExceededError')};
 try{
  await assert.rejects(store.save(withWardrobeItem(store.state,pants)),{name:'QuotaExceededError'});
  await assert.rejects(store.save(withoutWardrobeItem(store.state,'tee')),{name:'QuotaExceededError'});
  await assert.rejects(store.save(withLook(store.state,['tee'],'Teste')),{name:'QuotaExceededError'});
  assert.equal(store.state.revision,revision);assert.equal(store.state.wardrobe.length,1);assert.equal(store.state.looks.length,0);
 }finally{IDBObjectStore.prototype.put=originalPut}
 IDBObjectStore.prototype.put=function(...args){const req=originalPut.apply(this,args);req.addEventListener('success',()=>this.transaction.abort());return req};
 try{await assert.rejects(store.save(withLook(store.state,['tee'],'Abortado')));assert.equal(store.state.looks.length,0)}finally{IDBObjectStore.prototype.put=originalPut}
 store.close();const restored=await open(factory);assert.equal(restored.state.wardrobe.length,1);assert.equal(restored.state.looks.length,0);restored.close();
});

test('concurrent tabs cannot silently overwrite a newer revision',async()=>{
 const factory=new IDBFactory();const a=await open(factory),b=await open(factory);
 await a.save(withWardrobeItem(a.state,tee));await assert.rejects(b.save(withWardrobeItem(b.state,pants)),StorageConflict);assert.equal(b.state.wardrobe.length,0);
 a.close();b.close();const c=await open(factory);assert.equal(c.state.wardrobe[0].id,'tee');c.close();
});

test('unavailable storage keeps recoverable legacy read-only',async()=>{
 const store=await openVestiStore({indexedDB:{open(){throw Error('unavailable')}},getLegacy:()=>legacy({vestiWardrobe:JSON.stringify([tee])})});
 assert.equal(store.readOnly,true);assert.equal(store.state.wardrobe.length,1);await assert.rejects(store.save(withWardrobeItem(store.state,pants)),/indisponível/);
 const blocked=await openVestiStore({indexedDB:new IDBFactory(),getLegacy(){throw Error('Permission denied')}});
 assert.equal(blocked.readOnly,true);assert.equal(blocked.state.wardrobe.length,0);
});
