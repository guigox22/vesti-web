import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {IDBFactory} from 'fake-indexeddb';
import {faceSliderKeys,defaultFace,sanitizeFace,canonicalFace,faceCustomDelta,applyFaceCustomization} from '../src/face-customization.js';
import {faceProfiles,faceChannels,faceDelta,facialWeights,createFacialMotion} from '../src/facial-motion.js';
import {subdivideFaceData} from '../src/face-geometry.js';
import {defaultCustomization,sanitizeCustomization,itemColor} from '../src/avatar-config.js';
import {createLookAppearance,verifiedAppearance} from '../src/look-snapshot.js';
import {representationFor,resolveWardrobeOutfit} from '../src/wardrobe-3d.js';
import {emptyState,openVestiStore,withAvatarSettings,withCompleteLook} from '../src/storage.js';
import {splitCloudDocument} from '../src/cloud-store.js';

// Independent quality gates on the actual files shipped with the app. These
// verify finite/non-collapsing geometry, not photorealism; a render is still needed.
const types={5126:Float32Array,5121:Uint8Array,5123:Uint16Array,5125:Uint32Array};
const sizes={VEC2:2,VEC3:3,VEC4:4,SCALAR:1};
const map={POSITION:'position',NORMAL:'normal',TEXCOORD_0:'uv',JOINTS_0:'skinIndex',WEIGHTS_0:'skinWeight'};
function readGLB(file){
 const data=fs.readFileSync(new URL('../src/assets/'+file,import.meta.url)),len=data.readUInt32LE(12);
 const d=JSON.parse(data.subarray(20,20+len)),bin=20+len+8;
 const attr=i=>{
  const a=d.accessors[i],v=d.bufferViews[a.bufferView],Type=types[a.componentType],itemSize=sizes[a.type],start=bin+(v.byteOffset||0)+(a.byteOffset||0);
  assert.ok(!v.byteStride||v.byteStride===itemSize*Type.BYTES_PER_ELEMENT,'Unexpected interleaved accessor');
  const bytes=data.subarray(start,start+a.count*itemSize*Type.BYTES_PER_ELEMENT);
  return {array:new Type(Uint8Array.from(bytes).buffer),itemSize,count:a.count};
 };
 return name=>{
  const n=d.nodes.find(n=>n.name===name),p=d.meshes[n.mesh].primitives[0];
  return {attributes:Object.fromEntries(Object.entries(map).map(([k,v])=>[v,attr(p.attributes[k])])),index:attr(p.indices)};
 };
}
function triangleNormal(p,a,b,c,out){
 const ax=p[b]-p[a],ay=p[b+1]-p[a+1],az=p[b+2]-p[a+2],bx=p[c]-p[a],by=p[c+1]-p[a+1],bz=p[c+2]-p[a+2];
 out[0]=ay*bz-az*by;out[1]=az*bx-ax*bz;out[2]=ax*by-ay*bx;
}
function qualityGate(p,idx,np,label){
 const n0=[0,0,0],n1=[0,0,0];
 let worst=Infinity,minDot=Infinity,inversions=0,collapsed=0;
 for(let i=0;i<idx.length;i+=3){
  const a=idx[i]*3,b=idx[i+1]*3,c=idx[i+2]*3;
  triangleNormal(p,a,b,c,n0);const area=Math.hypot(...n0);
  if(area<1e-10)continue;// Skip degenerate/near-degenerate source triangles only.
  triangleNormal(np,a,b,c,n1);const newArea=Math.hypot(...n1);
  const ratio=newArea/area,dot=(n0[0]*n1[0]+n0[1]*n1[1]+n0[2]*n1[2])/(area*newArea||1);
  worst=Math.min(worst,ratio);minDot=Math.min(minDot,dot);
  if(ratio<.05)collapsed++;if(dot<0)inversions++;
 }
 assert.equal(inversions,0,label+' triangle flips; area ratio '+worst+'; min normal dot '+minDot);
 assert.equal(collapsed,0,label+' triangles shrunk below 5% of original area; min ratio '+worst);
}
const settings=(preset,face)=>{
 const manual={...defaultCustomization(preset),hair:'pony',colors:{hair:'#302013',top:'#ABCDEF'},accessories:['watch'],face};
 return {preset,shape:5,height:108,animation:'idle',manual};
};
const faceWith=(sign=1)=>({...defaultFace(),...Object.fromEntries(faceSliderKeys.map((key,i)=>[key,sign*(i%2?35:-35)]))});

test('face settings are bounded, deterministic, reject corrupted input in exact snapshots',()=>{
 const neutral=defaultFace(),other=defaultFace();
 assert.notEqual(neutral,other);
 assert.ok(faceSliderKeys.length>=12,'Include a varied set of real facial controls');
 for(const key of faceSliderKeys)assert.equal(neutral[key],0);
 const malicious={...Object.fromEntries(faceSliderKeys.map((key,i)=>[key,i%2?1e15:-1e15])),bogus:100};
 const clean=sanitizeFace(malicious);
 assert.ok(faceSliderKeys.every(k=>Number.isInteger(clean[k])&&Math.abs(clean[k])<=100));
 assert.ok(!Object.hasOwn(clean,'bogus'));assert.ok(!Object.hasOwn(neutral,'bogus'));
 assert.deepEqual(sanitizeFace(clean),clean);
 assert.deepEqual(sanitizeFace(null),neutral);
 for(const key of faceSliderKeys){
  const bad=sanitizeFace({...neutral,[key]:NaN});
  assert.equal(bad[key],0);
 }
 assert.equal(canonicalFace({...neutral,[faceSliderKeys[0]]:101}),null);
 assert.equal(canonicalFace({...neutral,eyeColor:'#BADBAD'}),null);
 assert.equal(sanitizeFace({...neutral,eyeColor:'#BADBAD'}).eyeColor,'original');
});
test('face customization survives wardrobe override, saved profile, exact look, IndexedDB and metadata; a legacy look is neutral',async()=>{
 const normal=faceWith(),inverted=faceWith(-1);
 for(const preset of ['vesti','vesti_female']){
  const data=settings(preset,normal),original=structuredClone(data);
  assert.deepEqual(sanitizeCustomization(preset,data.manual).face,normal);
  const linked={id:'polo',name:'Polo',category:'Parte de cima',color:'Azul',previewColor:'#395984',style:'Casual',season:'Todas',photoId:null,representation:representationFor('Parte de cima','polo')};
  const effective=resolveWardrobeOutfit(data.manual,[linked],itemColor).config;
  assert.deepEqual(effective.face,normal);assert.equal(effective.top,'polo');assert.deepEqual(data,original);
  const factory=new IDBFactory(),open=()=>openVestiStore({indexedDB:factory,getLegacy:()=>({getItem:()=>null})});
  let store=await open();
  const profile={preset,shape:0,height:100,customizations:{vesti:settings('vesti',normal).manual,vesti_female:settings('vesti_female',inverted).manual}};
  await store.save(withAvatarSettings(store.state,profile));
  await store.save(withCompleteLook(store.state,[{item:linked}],data,'Rosto + roupa'));
  let saved=structuredClone(store.state.looks[0]);
  assert.equal(saved.appearance.version,2,'Customized faces require a new snapshot version');
  const downgraded=structuredClone(saved);downgraded.appearance.version=1;
  assert.equal(verifiedAppearance(downgraded),null,'A v1 look cannot claim exact face restoration');
  store.close();store=await open();
  assert.deepEqual(store.state.avatarSettings.customizations.vesti.face,normal);
  assert.deepEqual(store.state.avatarSettings.customizations.vesti_female.face,inverted);
  assert.deepEqual(verifiedAppearance(store.state.looks[0]).manual.face,normal);
  assert.deepEqual(verifiedAppearance(store.state.looks[0]).effective.face,normal);
  assert.deepEqual(splitCloudDocument(store.state).document.avatarSettings.customizations.vesti.face,normal);
  assert.deepEqual(splitCloudDocument(store.state).document.looks[0],saved);
  // Subsequent profile edits must not mutate the look's frozen face.
  await store.save(withAvatarSettings(store.state,{...profile,customizations:{...profile.customizations,[preset]:settings(preset,inverted).manual}}));
  assert.deepEqual(store.state.looks[0],saved);
  saved.appearance.effective.face[faceSliderKeys[0]]=100;
  assert.equal(verifiedAppearance(saved),null,'A corrupted effective face is not advertised as exact');
  store.close();
  const legacy=createLookAppearance(settings(preset,defaultFace()),[]);
  assert.equal(legacy.version,1,'Neutral faces retain the legacy snapshot version');
  delete legacy.manual.face;delete legacy.effective.face;
  assert.ok(verifiedAppearance({appearance:legacy,items:[]}), 'Existing neutral v1 snapshot stays valid');
 }
});

test('facial animation and reset preserve user-selected shape; visible and home previews have separate morph state',()=>{
 const names=[...faceChannels,...faceSliderKeys.map(k=>'custom_'+k)];
 const mesh=()=>({morphTargetDictionary:Object.fromEntries(names.map((name,i)=>[name,i])),morphTargetInfluences:new Array(names.length).fill(0)});
 const view=()=>({userData:{vesti:{face:{meshes:[mesh(),mesh(),mesh()]}}}});
 const a=view(),b=view(),motion=createFacialMotion(a),other=createFacialMotion(b),appearance=faceWith();
 assert.ok(applyFaceCustomization(a,appearance));assert.ok(applyFaceCustomization(b,faceWith(-1)));
 const m=a.userData.vesti.face.meshes, n=b.userData.vesti.face.meshes;
 assert.deepEqual(m[0].morphTargetInfluences.slice(faceChannels.length),faceSliderKeys.map(k=>appearance[k]/100));
 motion.setDemo(true);for(let i=0;i<50;i++)motion.update(.05);
 for(const mesh of m)assert.deepEqual(mesh.morphTargetInfluences.slice(faceChannels.length),faceSliderKeys.map(k=>appearance[k]/100));
 assert.deepEqual(n[0].morphTargetInfluences.slice(0,faceChannels.length),faceChannels.map(()=>0));
 motion.reset();other.reset();
 assert.deepEqual(m[0].morphTargetInfluences.slice(0,faceChannels.length),faceChannels.map(()=>0));
 assert.deepEqual(m[0].morphTargetInfluences.slice(faceChannels.length),faceSliderKeys.map(k=>appearance[k]/100));
 assert.deepEqual(n[0].morphTargetInfluences.slice(faceChannels.length),faceSliderKeys.map(k=>-appearance[k]/100));
 assert.equal(applyFaceCustomization(null,appearance),false);
});

// Compare all sliders at single extrema, all positive/negative together,
// alternating and seeded mixed extrema, plus worst blink/smile. The check is
// stronger than simply observing that slider numbers are saved.
for(const [preset,file] of [['vesti','vesti_avatar_01.glb'],['vesti_female','vesti_avatar_01_feminino.glb']]){
 test(preset+' customization at extrema preserves topology and eyes/lips seam continuity',()=>{
  const get=readGLB(file),profile=faceProfiles[preset],names=['Body_Head','Body_Neck'];
  const geometry=names.map(name=>subdivideFaceData(get(name)));
  const transformed=geometry.map(({attributes,indices},mesh)=>{
   const p=attributes.position.array;
   const axis=Object.fromEntries(faceSliderKeys.map(key=>[key,new Float64Array(p.length)]));
   const expr=Object.fromEntries(faceChannels.map(key=>[key,new Float64Array(p.length)]));
   for(let i=0;i<p.length;i+=3){
    for(const key of faceSliderKeys){
     const delta=faceCustomDelta(profile,key,p[i],p[i+1],p[i+2]);
     assert.ok(delta.length===3&&delta.every(Number.isFinite),preset+' non-finite '+key);
     assert.ok(Math.hypot(...delta)<.025,preset+' too much displacement '+key);
     axis[key].set(delta,i);
    }
    for(const key of faceChannels){
     const delta=faceDelta(profile,key,p[i],p[i+1],p[i+2]);
     assert.ok(delta.length===3&&delta.every(Number.isFinite),preset+' non-finite expression '+key);
     expr[key].set(delta,i);
    }
   }
   const scenarios=[['jaw demonstration',{}, {jawOpen:.68}]];
   for(const key of faceSliderKeys)for(const s of [-1,1])scenarios.push([key+' '+s,{[key]:s},{}]);
   for(const s of [-1,1]){
    scenarios.push(['all '+s,Object.fromEntries(faceSliderKeys.map(k=>[k,s])),{}]);
    scenarios.push(['all '+s+'+jaw',Object.fromEntries(faceSliderKeys.map(k=>[k,s])),{jawOpen:.68,blink:1,smile:.7,brow:.6,attention:.5}]);
   }
   let seed=71287;
   const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
   for(let j=0;j<10;j++){
    const vals=faceSliderKeys.map(k=>[k,rand()>.5?1:-1]);
    scenarios.push(['mixed-'+j,Object.fromEntries(vals),{}]);
    scenarios.push(['mixed-'+j+'+blink/smile',Object.fromEntries(vals),{blink:1,smile:.7,brow:.6,attention:.5}]);
    scenarios.push(['mixed-'+j+'+jaw',Object.fromEntries(vals),{jawOpen:.68,blink:1,smile:.7,brow:.6,attention:.5}]);
   }
   const np=new Float64Array(p.length);
   for(const [label,weights,expressions] of scenarios){
    np.set(p);
    for(const [key,value] of Object.entries(weights)){
     const a=axis[key];for(let i=0;i<np.length;i++)np[i]+=value*a[i];
    }
    for(const [key,value] of Object.entries(expressions)){
     const a=expr[key];for(let i=0;i<np.length;i++)np[i]+=value*a[i];
    }
    qualityGate(p,indices,np,preset+' '+names[mesh]+' '+label);
   }
   return {p,axis,expr};
  });
  for(const key of faceSliderKeys){
   assert.ok(transformed.some(({axis})=>axis[key].some(v=>Math.abs(v)>.0001)),preset+' slider has no actual effect: '+key);
  }
  assert.ok(transformed[0].expr.jawOpen.some((v,i)=>i%3===1&&v<-.002),'Jaw must move the lower face downward');
  // Static forehead and upper lip are unaffected by jaw motion.
  assert.ok(faceDelta(profile,'jawOpen',0,profile.mouthY+.007,profile.front+.035).every(v=>Math.abs(v)<1e-9));
  const keyFor=(p,i)=>[p[i],p[i+1],p[i+2]].map(v=>Math.round(v*1e6)).join(',');
  const [head,neck]=transformed,shared=new Map();
  for(let i=0;i<head.p.length;i+=3)shared.set(keyFor(head.p,i),i);
  let seamPairs=0;
  for(let i=0;i<neck.p.length;i+=3){
   const j=shared.get(keyFor(neck.p,i));if(j===undefined)continue;
   seamPairs++;
   for(const key of faceSliderKeys)for(let xyz=0;xyz<3;xyz++)
    assert.ok(Math.abs(head.axis[key][j+xyz]-neck.axis[key][i+xyz])<2e-6,
      preset+' seam mismatch '+key);
   for(const key of faceChannels)for(let xyz=0;xyz<3;xyz++)
    assert.ok(Math.abs(head.expr[key][j+xyz]-neck.expr[key][i+xyz])<2e-6,
      preset+' seam mismatch expression '+key);
  }
  assert.ok(seamPairs>20,'Actual head/neck seam is covered');
 });
}
