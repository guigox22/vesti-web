import test from 'node:test';
import assert from 'node:assert/strict';
import {IDBFactory,IDBObjectStore} from 'fake-indexeddb';
import {defaultCustomization,itemColor} from '../src/avatar-config.js';
import {createLookAppearance,verifiedAppearance,appearanceStatus,MODEL_REVISION} from '../src/look-snapshot.js';
import {representationFor,resolveWardrobeOutfit} from '../src/wardrobe-3d.js';
import {emptyState,withWardrobeItem,withUpdatedWardrobeItem,withoutWardrobeItem,withCompleteLook,withLook,withoutLook,withAvatarSettings,photoFor,isValidState,openVestiStore,StorageConflict} from '../src/storage.js';

const photo='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jGfQAAAAASUVORK5CYII=';
const other='data:image/png;base64,AAAB';
const piece=(id,category,variant,color='#395984')=>({id,name:id,category,color:'Azul',previewColor:color,style:'Casual',season:'Todas',representation:representationFor(category,variant)});
const makeSettings=(preset='vesti_female')=>({preset,shape:5,height:108,animation:'vesti_pose',manual:{...defaultCustomization(preset),hair:'pony',colors:{hair:'#302013',top:'#AABBCC',bottom:'#465477'},accessories:['watch','necklace']}});
const entries=state=>state.wardrobe.map(item=>({item,photo:photoFor(state,item)}));
const open=factory=>openVestiStore({indexedDB:factory??new IDBFactory(),getLegacy:()=>({getItem:()=>null})});

test('male and female snapshots save manual AND exact effective geometry, colors, body and pose',()=>{
 for(const preset of ['vesti','vesti_female']){
  const settings=makeSettings(preset),items=[piece('shirt','Parte de cima','polo'),piece('hoodie','Agasalho','hoodie','#231122'),piece('chino','Parte de baixo','chino'),piece('runner','Calçado','runner'),piece('cap','Acessório','cap'),piece('backpack','Acessório','backpack')];
  let state=emptyState();for(const p of items)state=withWardrobeItem(state,p,photo);
  const before=structuredClone(settings);
  state=withCompleteLook(state,entries(state),settings,'Reunião','2026-12-23');
  const look=state.looks[0],a=verifiedAppearance(look);
  assert.equal(appearanceStatus(look),'complete');assert.equal(a.preset,preset);assert.equal(a.shape,5);assert.equal(a.height,108);assert.equal(a.animation,'vesti_pose');assert.equal(a.modelRevision,MODEL_REVISION);
  assert.equal(a.manual.top,'tee');assert.equal(a.manual.colors.top,'#aabbcc');assert.equal(a.effective.top,'hoodie');assert.equal(a.effective.colors.top,'#231122');assert.equal(a.effective.hair,'pony');assert.equal(a.effective.bottom,'chino');assert.equal(a.effective.footwear,'runner');
  assert.deepEqual(a.effective.accessories,['watch','necklace','cap','backpack']);assert.deepEqual(settings,before);
  assert.equal(look.date,'2026-12-23');assert.equal(Object.keys(state.photos).length,1);assert.ok(isValidState(state));
  assert.deepEqual(state.avatarSettings,{});
  assert.deepEqual(verifiedAppearance(look),look.appearance);
 }
});
test('old item edited, recategorized and removed: frozen look remains exact and keeps own photograph',()=>{
 let state=withWardrobeItem(emptyState(),piece('polo','Parte de cima','polo','#aa0033'),photo);
 state=withCompleteLook(state,entries(state),makeSettings('vesti'),'Original');
 const original=structuredClone(state.looks[0]);
 state=withUpdatedWardrobeItem(state,'polo',{name:'Tênis',category:'Calçado',representation:representationFor('Calçado','casual'),previewColor:'#ffffff'},other);
 state=withoutWardrobeItem(state,'polo');
 assert.deepEqual(state.looks[0],original);assert.equal(verifiedAppearance(state.looks[0]).effective.top,'polo');assert.equal(photoFor(state,state.looks[0].items[0]),photo);assert.equal(Object.keys(state.photos).length,1);
 const a=verifiedAppearance(original),restored=resolveWardrobeOutfit(a.manual,original.items,itemColor);
 assert.equal(restored.config.top,a.effective.top);assert.equal(restored.config.colors.top,a.effective.colors.top);
 state=withCompleteLook(state,original.items.map(item=>({item,photo:photoFor(state,item)})),a,'Cópia');
 assert.deepEqual(state.looks[0].appearance,original.appearance);assert.equal(Object.keys(state.photos).length,1);
});
test('historical photo can be saved again after deleting last saved look during its preview',()=>{
 let state=withWardrobeItem(emptyState(),piece('polo','Parte de cima','polo'),photo);
 state=withCompleteLook(state,entries(state),makeSettings(),'Original');
 const original=state.looks[0],draft=original.items.map(item=>({item,photo:photoFor(state,item)}));
 state=withoutWardrobeItem(state,'polo');state=withoutLook(state,original.id);
 assert.deepEqual(state.photos,{});
 state=withCompleteLook(state,draft,verifiedAppearance(original),'Cópia');
 assert.equal(photoFor(state,state.looks[0].items[0]),photo);assert.ok(verifiedAppearance(state.looks[0]));
});
test('avatar-only look and explicit accessory choices are supported; profile not overwritten',()=>{
 let state=withAvatarSettings(emptyState(),{preset:'vesti',height:99});
 const saved=structuredClone(state.avatarSettings);
 state=withCompleteLook(state,[],makeSettings(),'Só avatar');
 assert.deepEqual(state.looks[0].items,[]);
 assert.deepEqual(state.looks[0].appearance.effective,state.looks[0].appearance.manual);
 assert.deepEqual(state.avatarSettings,saved);
});
test('legacy and incompatible snapshots remain readable and do not masquerade as exact',()=>{
 let state=withWardrobeItem(emptyState(),piece('polo','Parte de cima','polo'),photo);
 state=withLook(state,['polo'],'Antigo');assert.equal(appearanceStatus(state.looks[0]),'legacy');assert.equal(verifiedAppearance(state.looks[0]),null);
 state=withCompleteLook(state,entries(state),makeSettings(),'Novo');
 const fresh=state.looks[0],unknown=structuredClone(fresh);unknown.appearance.modelRevision='future';
 assert.equal(appearanceStatus(unknown),'incompatible');
 const wrong=structuredClone(fresh);wrong.appearance.effective.top='hoodie';assert.equal(verifiedAppearance(wrong),null);
 const changed=structuredClone(fresh);changed.items[0].previewColor='#ffffff';assert.equal(verifiedAppearance(changed),null);
 state.looks.unshift({...unknown,id:'future'});
 assert.ok(isValidState(state));assert.equal(verifiedAppearance(state.looks[0]),null);assert.equal(state.looks[0].items.length,1);
 assert.equal(verifiedAppearance({appearance:{version:999},items:[]}),null);
});
test('malformed settings, imported GLB and impossible selections are rejected; dates validated',()=>{
 assert.throws(()=>createLookAppearance({...makeSettings(),preset:'importado'},[]),/incompatível/);
 assert.throws(()=>createLookAppearance({...makeSettings(),height:125},[]),/incompatível/);
 assert.throws(()=>createLookAppearance({...makeSettings(),manual:{...makeSettings().manual,top:'bogus'}},[]),/incompatível/);
 assert.throws(()=>createLookAppearance(makeSettings(),[piece('a','Parte de cima','tee'),piece('b','Parte de cima','polo')]),/incompatível/);
 assert.throws(()=>withCompleteLook(emptyState(),[],makeSettings(),'   '),/nome/);
 assert.throws(()=>withCompleteLook(emptyState(),[],makeSettings(),'Look','2026-02-30'),/data/);
});
test('complete look persists through IndexedDB reopen with old look and original photo',async()=>{
 const factory=new IDBFactory();let store=await open(factory);
 await store.save(withWardrobeItem(store.state,piece('polo','Parte de cima','polo'),photo));
 await store.save(withLook(store.state,['polo'],'Antigo'));
 await store.save(withCompleteLook(store.state,entries(store.state),makeSettings(),'Novo','2026-12-24'));
 const saved=structuredClone(store.state.looks[0]);store.close();
 store=await open(factory);assert.deepEqual(store.state.looks[0],saved);
 assert.equal(appearanceStatus(store.state.looks[1]),'legacy');assert.equal(photoFor(store.state,saved.items[0]),photo);
 assert.ok(verifiedAppearance(store.state.looks[0]));store.close();
});
test('save failure and cross-tab conflict never announce a complete snapshot as committed',async()=>{
 const factory=new IDBFactory(),store=await open(factory),otherStore=await open(factory);
 const candidate=withCompleteLook(store.state,[],makeSettings(),'Novo');
 const put=IDBObjectStore.prototype.put;
 IDBObjectStore.prototype.put=function(){throw new DOMException('Quota exceeded','QuotaExceededError')};
 try{await assert.rejects(store.save(candidate),{name:'QuotaExceededError'});assert.equal(store.state.looks.length,0)}finally{IDBObjectStore.prototype.put=put}
 await store.save(candidate);
 await assert.rejects(otherStore.save(withCompleteLook(otherStore.state,[],makeSettings(),'Outra aba')),StorageConflict);
 assert.equal(otherStore.state.looks.length,0);store.close();otherStore.close();
});

test('Studio saves its own revision, outfit and selected preset without altering existing avatars',async()=>{
 const factory=new IDBFactory();let store=await open(factory);
 const studio=makeSettings('vesti_studio');
 await store.save(withAvatarSettings(store.state,{preset:'vesti_studio',customizations:{vesti:defaultCustomization('vesti'),vesti_studio:studio.manual}}));
 await store.save(withCompleteLook(store.state,[],studio,'Studio'));
 const saved=structuredClone(store.state.looks[0]);store.close();store=await open(factory);
 assert.equal(store.state.avatarSettings.preset,'vesti_studio');
 assert.equal(store.state.avatarSettings.customizations.vesti.hair,'original');
 assert.equal(store.state.avatarSettings.customizations.vesti_studio.hair,'pony');
 assert.equal(saved.appearance.modelRevision,'vesti-studio-v01');
 assert.deepEqual(verifiedAppearance(store.state.looks[0]),saved.appearance);
 assert.equal(verifiedAppearance({...saved,appearance:{...saved.appearance,modelRevision:MODEL_REVISION}}),null);
 assert.equal(createLookAppearance({...studio,manual:{...studio.manual,face:{noseWidth:30}}},[]).manual.face.noseWidth,30);
 store.close();
});

test('Studio female and male customizations persist separately with new hair and validated appearance',async()=>{
 const factory=new IDBFactory();let store=await open(factory);
 const female={...makeSettings('vesti_studio_female'),manual:{...defaultCustomization('vesti_studio_female'),hair:'braids',colors:{hair:'#734d2d'},face:{noseWidth:40,eyeColor:'verde'},studio:{skin:'deep',lips:'berry',earrings:'hoop',freckles:'light'}}};
 const male={...makeSettings('vesti_studio'),manual:{...defaultCustomization('vesti_studio'),hair:'afro',face:{browShape:-65},studio:{beard:'goatee'}}};
 await store.save(withAvatarSettings(store.state,{preset:female.preset,bodyByPreset:{vesti_studio:{shape:5,height:104,animation:'vesti_pose'},vesti_studio_female:{shape:-3,height:97,animation:'idle'}},customizations:{vesti_studio:male.manual,vesti_studio_female:female.manual}}));
 await store.save(withCompleteLook(store.state,[],female,'Studio feminino'));
 await store.save(withCompleteLook(store.state,[],male,'Studio masculino'));
 const saved=structuredClone(store.state.looks);store.close();store=await open(factory);
 assert.equal(store.state.avatarSettings.preset,'vesti_studio_female');assert.equal(store.state.avatarSettings.bodyByPreset.vesti_studio.height,'104');assert.equal(store.state.avatarSettings.bodyByPreset.vesti_studio_female.shape,'-3');
 assert.equal(store.state.avatarSettings.customizations.vesti_studio_female.studio.earrings,'hoop');
 assert.equal(store.state.avatarSettings.customizations.vesti_studio_female.face.noseWidth,40);assert.equal(store.state.avatarSettings.customizations.vesti_studio.face.browShape,-65);assert.equal(store.state.avatarSettings.customizations.vesti_studio.studio.beard,'goatee');
 assert.deepEqual(store.state.looks,saved);
 const a=verifiedAppearance(saved.find(l=>l.name==='Studio feminino'));assert.equal(a.modelRevision,'vesti-studio-female-v01');assert.equal(a.manual.hair,'braids');assert.equal(a.manual.studio.skin,'deep');assert.equal(a.version,2);
 const b=verifiedAppearance(saved.find(l=>l.name==='Studio masculino'));assert.equal(b.manual.hair,'afro');assert.equal(b.manual.studio.beard,'goatee');
 assert.throws(()=>createLookAppearance({...female,manual:{...female.manual,studio:{skin:'bad'}}},[]),/incompatível/);
 assert.throws(()=>createLookAppearance({...female,preset:'vesti_female'},[]),/incompatível/);
 const old=createLookAppearance(makeSettings('vesti_studio'),[]);assert.equal(old.version,1);assert.equal(old.modelRevision,'vesti-studio-v01');
 store.close();
});
