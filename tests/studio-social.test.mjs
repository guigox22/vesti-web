import test from 'node:test';
import assert from 'node:assert/strict';
import {IDBFactory} from 'fake-indexeddb';
import {studioCatalog,toggleAccessory,hideHairFor} from '../src/studio-catalog.js';
import {defaultCustomization,sanitizeCustomization,paletteForPreset} from '../src/avatar-config.js';
import {emptyState,withAvatarSettings,withCompleteLook,withWardrobeItem,openVestiStore} from '../src/storage.js';
import {verifiedAppearance} from '../src/look-snapshot.js';

test('the Studio collection exposes new unique models and a valid color for each',()=>{
 const counts={hair:26,top:29,bottom:21,footwear:20,socks:5,accessory:35};
 for(const [slot,count] of Object.entries(counts)){
  const entries=Object.entries(studioCatalog[slot]);assert.equal(entries.length,count);
  for(const [id,item] of entries){assert.ok(id&&item.label);assert.match(item.color,/^#[abcdef0-9]{6}$/i)}
 }
});
test('only one accessory per family, independent groups remain, covered hair is intentional',()=>{
 const ids=toggleAccessory(['cap','glasses','watch'],'beanie');assert.ok(ids.includes('beanie')&&!ids.includes('cap')&&ids.includes('glasses')&&ids.includes('watch'));assert.equal(hideHairFor(ids),true);
 assert.equal(hideHairFor(toggleAccessory(ids,'beanie')),false);
});
test('new items and independent colors are saved exactly by both Studio presets',async()=>{
 const factory=new IDBFactory(),options={indexedDB:factory,getLegacy:()=>({getItem:()=>null})};
 let store=await openVestiStore(options);
 for(const preset of ['vesti_studio','vesti_studio_female']){
  const manual=sanitizeCustomization(preset,{...defaultCustomization(preset),top:'puffer',bottom:'midiskirt',footwear:'hightop',socks:'striped',accessories:['fedora','sportglasses','scarf','smartwatch','tote'],colors:{top:'#123456',socks:'#aa5511',acc_fedora:'#aabbcc',acc_tote:'#abcdef'},face:{mouthWidth:30},studio:{skin:'deep'}});
  let state=withAvatarSettings(store.state,{preset,customizations:{...store.state.avatarSettings.customizations,[preset]:manual}});
  state=withCompleteLook(state,[],{preset,shape:4,height:102,animation:'idle',manual},preset);
  await store.save(state);
 }
 store.close();store=await openVestiStore(options);
 assert.equal(store.state.looks.length,2);
 for(const look of store.state.looks){const a=verifiedAppearance(look);assert.ok(a);assert.equal(a.manual.socks,'striped');assert.equal(a.manual.colors.acc_fedora,'#aabbcc');assert.equal(a.manual.top,'puffer');assert.equal(a.manual.studio.skin,'deep');assert.deepEqual(a.manual,a.effective);assert.equal(store.state.avatarSettings.customizations[a.preset].colors.acc_tote,'#abcdef')}
 store.close()
});
test('legacy clothing records remain untouched when creating a new social style',()=>{
 const legacy=withWardrobeItem(emptyState(),{id:'old',name:'Old',category:'Parte de cima',color:'branco'});
 const m=defaultCustomization('vesti_studio');const next=withCompleteLook(legacy,[],{preset:'vesti_studio',shape:0,height:100,animation:'idle',manual:m},'Social');
 assert.deepEqual(next.wardrobe,legacy.wardrobe);assert.equal(next.looks[0].items.length,0);assert.ok(verifiedAppearance(next.looks[0]));
 assert.ok(!Object.hasOwn(paletteForPreset('vesti').top,'puffer'))
});
