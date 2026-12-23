import {normalizeWorld} from '../src/world-state.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {emptyState,withAvatarSettings,withCompleteLook,withWardrobeItem,StorageConflict} from '../src/storage.js';
import {loadAvatarWorkspace,serializeAvatarWorkspace,importLocalStudio,hasLocalStudio,createAvatarAutosave} from '../src/avatar-account.js';
import {sanitizeCustomization} from '../src/avatar-config.js';
import {openCloudStore} from '../src/cloud-store.js';

const male='vesti_studio',female='vesti_studio_female';
function customized(){
 const workspace=loadAvatarWorkspace(emptyState());
 const {customizations,bodyByPreset}=workspace;
 Object.assign(customizations[male],{hair:'buzz',top:'puffer',accessories:['cap','watch'],colors:{top:'#123456'},face:{mouthWidth:22},studio:{skin:'deep'}});
 Object.assign(customizations[female],{hair:'longwave',top:'hoodie',bottom:'midiskirt',accessories:['fedora'],colors:{hair:'#772211'},face:{noseWidth:-30}});
 bodyByPreset[male]={shape:'4',height:'105',animation:'vesti_pose'};
 bodyByPreset[female]={shape:'-3',height:'96',animation:'idle'};
 workspace.preset=female;
 for(const id of [male,female])customizations[id]=sanitizeCustomization(id,customizations[id]);
 return workspace;
}
test('persist and restore active model and two independent complete appearances',()=>{
 const workspace=customized(),state=withAvatarSettings(emptyState(),serializeAvatarWorkspace(emptyState(),workspace)),restored=loadAvatarWorkspace(state);
 assert.deepEqual(restored,workspace);
 assert.equal(state.avatarSettings.preset,female);
 assert.equal(state.avatarSettings.height,'96');
});
test('import only Studio avatars and Studio styles, never share wardrobe/photos or overwrite account',()=>{
 const workspace=customized(),original=emptyState();
 let local=withAvatarSettings(original,serializeAvatarWorkspace(original,workspace));
 local=withWardrobeItem(local,{name:'Peça antiga',category:'Parte de cima'},'data:image/png;base64,AAAA');
 local=withCompleteLook(local,[],{preset:male,...workspace.bodyByPreset[male],manual:workspace.customizations[male]},'Estilo Studio');
 local=withCompleteLook(local,[],{preset:'vesti',shape:0,height:100,animation:'idle',manual:sanitizeCustomization('vesti',{})},'Legado');
 const unchanged=structuredClone(local);
 assert.equal(hasLocalStudio(local),true);assert.equal(hasLocalStudio(emptyState()),false);
 const imported=importLocalStudio(emptyState(),local);
 assert.deepEqual(loadAvatarWorkspace(imported),workspace);
 assert.deepEqual(imported.wardrobe,[]);assert.deepEqual(imported.photos,{});
 assert.equal(imported.looks.length,1);assert.equal(imported.looks[0].name,'Estilo Studio');
 assert.deepEqual(local,unchanged);assert.throws(()=>importLocalStudio(imported,local),/já possui dados/);
 assert.throws(()=>importLocalStudio({...emptyState(),revision:1},local),/já possui dados/);
});
test('autosave debounces many edits, takes immutable snapshots and confirms only on successful write',async()=>{
 let data={hair:'a'},task,id=0,writes=[],status=[];
 const auto=createAvatarAutosave({read:()=>data,write:async value=>writes.push(value),onStatus:s=>status.push(s.state),schedule:fn=>(task=fn,++id),cancel:()=>{task=null}});
 auto.mark();data.hair='b';auto.mark();data.hair='c';auto.mark();
 assert.equal(auto.dirty,true);assert.equal(writes.length,0);
 assert.equal(typeof task,'function');task();
 assert.equal(await auto.settle(),true);
 assert.deepEqual(writes,[{hair:'c'}]);assert.equal(auto.dirty,false);assert.equal(status.at(-1),'saved');
 data.hair='d';assert.deepEqual(writes,[{hair:'c'}]);auto.close();
});
test('edits during a pending write are saved without losing either change',async()=>{
 let data={value:1},release,started,writes=[];
 const begin=new Promise(r=>started=r),wait=new Promise(r=>release=r);
 const auto=createAvatarAutosave({read:()=>data,write:async value=>{writes.push(value);if(writes.length===1){started();await wait}},delay:10000});
 auto.mark();const first=auto.flush();await begin;
 data.value=2;auto.mark();const finish=auto.settle();
 assert.equal(auto.dirty,true);release();assert.equal(await first,true);assert.equal(await finish,true);assert.deepEqual(writes,[{value:1},{value:2}]);assert.equal(auto.status,'saved');
 auto.close();
});
test('failed save stays dirty; retry succeeds; concurrent version conflict blocks overwrite',async()=>{
 let attempts=0,fail=Error('Offline');
 const auto=createAvatarAutosave({read:()=>({value:1}),write:async()=>{attempts++;if(fail)throw fail},delay:10000});
 auto.mark();assert.equal(await auto.settle(),false);assert.equal(auto.status,'error');assert.equal(auto.dirty,true);
 fail=null;assert.equal(await auto.settle(),true);assert.equal(auto.dirty,false);
 fail=new StorageConflict();auto.mark();assert.equal(await auto.settle(),false);assert.equal(auto.status,'blocked');
 auto.mark();assert.equal(await auto.settle(),false);assert.equal(attempts,3);auto.close();
});
test('closing a session cancels queued autosaves and never confirms a stale write',async()=>{
 let count=0,release,started;
 const begin=new Promise(r=>started=r),wait=new Promise(r=>release=r);
 const auto=createAvatarAutosave({read:()=>({x:1}),write:async()=>{count++;started();await wait},delay:10000});
 auto.mark();const saving=auto.flush();await begin;auto.mark();auto.close();release();
 assert.equal(await saving,false);assert.equal(await auto.settle(),false);assert.equal(count,1);
});
test('confirmed account avatar is recovered on other device and isolated from other account',async()=>{
 const accounts=new Map();
 const gateway=uid=>({
  async getDocument(){return structuredClone(accounts.get(uid)||null)},
  async getRevision(){return accounts.get(uid)?.revision??null},
  async getPhoto(){return null},
  async commit(expected,document){const current=accounts.get(uid)?.revision??-1;if(current!==expected)throw new StorageConflict();const revision=current===-1?1:current+1;accounts.set(uid,{revision,document:structuredClone(document)});return revision}
 });
 const desktop=await openCloudStore(gateway('verified-user-a')),workspace=customized();
 workspace.world=normalizeWorld({place:'indoor',petName:'Pingo',petCoat:'charcoal',progress:{coins:120,xp:180,crystals:15,rounds:3,owned:['prismPin'],equipped:['prismPin']}});
 const auto=createAvatarAutosave({read:()=>serializeAvatarWorkspace(desktop.state,workspace),write:value=>desktop.save(withAvatarSettings(desktop.state,value)),delay:10000});
 auto.mark();assert.equal(await auto.settle(),true);desktop.close();
 const phone=await openCloudStore(gateway('verified-user-a')),other=await openCloudStore(gateway('verified-user-b'));
 assert.deepEqual(loadAvatarWorkspace(phone.state),workspace);
 assert.equal(phone.state.revision,1);assert.deepEqual(other.state,emptyState());
 auto.close();phone.close();other.close();
});
