import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {IDBFactory} from 'fake-indexeddb';
import {optionsForCategory,representationFor,normalizeRepresentation,representationLabel,resolveWardrobeOutfit} from '../src/wardrobe-3d.js';
import {emptyState,isValidState,withWardrobeItem,withUpdatedWardrobeItem,withLook,withoutWardrobeItem,photoFor,openVestiStore,DB_NAME,DB_VERSION} from '../src/storage.js';

const garment=(id,category,variant,previewColor='#305080')=>({id,name:id,category,previewColor,color:'Azul',style:'Casual',season:'Todas',representation:representationFor(category,variant)});
const manual=()=>({hair:'long',top:'tee',bottom:'jeans',footwear:'boots',colors:{top:'#112233',bottom:'#445566'},accessories:['watch']});
const resolve=(base,items)=>resolveWardrobeOutfit(base,items,x=>x.previewColor);
const photo='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jGfQAAAAASUVORK5CYII=';
const otherPhoto='data:image/png;base64,AAAB';
const categories=['Parte de cima','Parte de baixo','Calçado','Agasalho','Acessório'];

test('every offered geometry exists in BOTH bundled GLB files',()=>{
 for(const file of ['vesti_avatar_01.glb','vesti_avatar_01_feminino.glb']){
  const b=readFileSync(new URL('../src/assets/'+file,import.meta.url)),gltf=JSON.parse(b.subarray(20,20+b.readUInt32LE(12)).toString());
  const meshes=new Set(gltf.nodes.filter(x=>x.mesh!==undefined).map(x=>x.extras.vesti_variant_slot+':'+x.extras.vesti_variant));
  for(const category of categories)for(const {slot,variant} of optionsForCategory(category))assert.ok(meshes.has(slot+':'+variant),file+': '+slot+':'+variant);
 }
});
test('only category-compatible, versioned mappings are accepted',()=>{
 assert.deepEqual(representationFor('Parte de cima','polo'),{version:1,slot:'top',variant:'polo'});
 assert.equal(representationFor('Parte de baixo','polo'),null);
 assert.equal(normalizeRepresentation('Agasalho',{version:1,slot:'top',variant:'polo'}),null);
 assert.equal(normalizeRepresentation('Acessório',{version:2,slot:'accessory',variant:'watch'}),null);
 assert.equal(representationLabel(garment('a','Calçado','runner')),'Tênis esportivo');
 assert.equal(representationLabel({category:'Calçado'}),'Sem equivalente 3D');
 assert.deepEqual(optionsForCategory('__proto__'),[]);
});
test('linked garments override geometry AND color, deselection restores manual preferences',()=>{
 const base=manual(),original=structuredClone(base);
 const result=resolve(base,[garment('polo','Parte de cima','polo'),garment('chino','Parte de baixo','chino','#d4b890'),garment('runner','Calçado','runner')]);
 assert.equal(result.config.top,'polo');assert.equal(result.config.bottom,'chino');assert.equal(result.config.footwear,'runner');
 assert.equal(result.config.colors.top,'#305080');assert.equal(result.config.colors.bottom,'#d4b890');
 assert.equal(result.sources.top.item.id,'polo');assert.deepEqual(base,original);assert.deepEqual(resolve(base,[]).config,original);
});
test('unlinked pieces do not dye unrelated geometry; unknown linked color uses original material',()=>{
 const base=manual();
 assert.deepEqual(resolve(base,[garment('unknown','Parte de cima','unknown')]).config,base);
 const result=resolve(base,[garment('hoodie','Parte de cima','hoodie',null)]);
 assert.equal(result.config.top,'hoodie');assert.equal(result.config.colors.top,undefined);
});
test('coat replaces top regardless of ordering and releases it after deselect; accessories merge without duplicates',()=>{
 const base=manual(),top=garment('polo','Parte de cima','polo'),coat=garment('coat','Agasalho','hoodie');
 const glasses=garment('glasses','Acessório','glasses'),watch=garment('watch','Acessório','watch'),other=garment('watch2','Acessório','watch');
 const result=resolve(base,[coat,top,glasses,watch,other]);
 assert.equal(result.config.top,'hoodie');assert.equal(result.statuses.find(x=>x.item.id==='polo').state,'replaced');
 assert.deepEqual(result.config.accessories,['watch','glasses']);assert.equal(result.statuses.find(x=>x.item.id==='watch').state,'replaced');
 assert.equal(resolve(base,[top]).config.top,'polo');assert.deepEqual(base.accessories,['watch']);
});
test('editing preserves ID, photo, look history and can change or remove a binding',()=>{
 let state=withWardrobeItem(emptyState(),garment('shirt','Parte de cima','tee'),photo);
 state=withLook(state,['shirt'],'Antes');const oldPhoto=state.wardrobe[0].photoId;
 const updated=withUpdatedWardrobeItem(state,'shirt',{name:'Polo',representation:representationFor('Parte de cima','polo')});
 assert.equal(updated.wardrobe[0].id,'shirt');assert.equal(updated.wardrobe[0].photoId,oldPhoto);assert.equal(updated.wardrobe[0].representation.variant,'polo');assert.equal(updated.looks[0].items[0].representation.variant,'tee');
 const recategorized=withUpdatedWardrobeItem(updated,'shirt',{category:'Calçado'},otherPhoto);
 assert.equal(recategorized.wardrobe[0].representation,null);assert.equal(photoFor(recategorized,recategorized.looks[0].items[0]),photo);
 assert.equal(Object.keys(recategorized.photos).length,2);
 assert.equal(Object.keys(withoutWardrobeItem(recategorized,'shirt').photos).length,1);
 assert.ok(isValidState(recategorized));assert.ok(isValidState(state));
});
test('a 0.5.2 IndexedDB document missing the optional binding stays readable and editable after upgrade',async()=>{
 const factory=new IDBFactory();
 let state=withWardrobeItem(emptyState(),garment('old','Parte de cima','tee'),photo);
 state=withLook(state,['old'],'Antigo');delete state.wardrobe[0].representation;delete state.looks[0].items[0].representation;
 assert.ok(isValidState(state));
 // Insert the exact old document before opening the new app.
 await new Promise((ok,no)=>{
  const req=factory.open(DB_NAME,DB_VERSION);req.onupgradeneeded=()=>req.result.createObjectStore('documents');
  req.onsuccess=()=>{const db=req.result,tx=db.transaction('documents','readwrite');tx.objectStore('documents').put(state,'state');tx.oncomplete=()=>{db.close();ok()};tx.onerror=no};
  req.onerror=no;
 });
 let store=await openVestiStore({indexedDB:factory,getLegacy(){throw Error('Migration should not run')}});
 assert.equal(store.readOnly,false);assert.equal(store.state.wardrobe[0].representation,undefined);
 await store.save(withUpdatedWardrobeItem(store.state,'old',{representation:representationFor('Parte de cima','polo')}));store.close();
 store=await openVestiStore({indexedDB:factory,getLegacy(){throw Error('Migration should not run')}});
 assert.equal(store.state.wardrobe[0].representation.variant,'polo');assert.equal(photoFor(store.state,store.state.wardrobe[0]),photo);assert.equal(store.state.looks[0].items[0].representation,undefined);store.close();
});
