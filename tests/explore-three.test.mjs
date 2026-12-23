// Optional integration checks use the same Three version as the deployed import
// map. If Three is absent in a minimal checkout, the pure tests still run.
import test from 'node:test';
import assert from 'node:assert/strict';
let THREE=null;
try{THREE=await import('three')}catch{}
test('real Three: both Studio bodies keep rest geometry and articulate footwear', {skip:!THREE},async()=>{
 const {createStylizedAvatar,releaseStylizedAvatar,applyStylizedAppearance}=await import('../src/stylized-avatar.js');
 const {prepareVesti,setVestiVariants,setVestiColors}=await import('../src/vesti-avatar.js');
 const {defaultCustomization,sanitizeCustomization}=await import('../src/avatar-config.js');
 const {createStudioWalkRig}=await import('../src/studio-walk-rig.js');
 const {walkAngles}=await import('../src/explore-motion.js');
 const {createExplorePark}=await import('../src/explore-park.js');
 for(const [preset,bottom,footwear,socks] of [['vesti_studio','cargo','hiking','striped'],['vesti_studio_female','midiskirt','hiking','knee'],['vesti_studio','jeans','casual','none'],['vesti_studio_female','shorts','sandal','ankle']]){
  const root=createStylizedAvatar(preset);prepareVesti(root);const config=sanitizeCustomization(preset,{...defaultCustomization(preset),bottom,footwear,socks});
  setVestiVariants(root,config);setVestiColors(root,config.colors);applyStylizedAppearance(root,config);
  const rig=createStudioWalkRig(THREE,root);assert.ok(rig.count>10);
  let shoe;root.traverse(o=>{if(o.isSkinnedMesh&&o.parent.userData.vesti_variant_slot==='footwear')shoe=o});assert.ok(shoe);
  root.updateMatrixWorld(true);const vertex=new THREE.Vector3().fromBufferAttribute(shoe.geometry.attributes.position,0);
  const rest=shoe.applyBoneTransform(0,vertex.clone());assert.ok(vertex.distanceTo(rest)<1e-5);
  rig.apply(walkAngles(1.6,1));root.updateMatrixWorld(true);assert.ok(rest.distanceTo(shoe.applyBoneTransform(0,vertex.clone()))>.05);
  rig.apply(walkAngles(0,0));root.updateMatrixWorld(true);assert.ok(rest.distanceTo(shoe.applyBoneTransform(0,vertex.clone()))<1e-5);
  root.scale.set(1.04,1.1,1.04);root.position.set(3,0,-2);root.rotation.y=Math.PI/3;root.updateMatrixWorld(true);
  assert.ok(rest.distanceTo(shoe.applyBoneTransform(0,vertex.clone()))<1e-5);
  rig.dispose();assert.doesNotThrow(()=>releaseStylizedAvatar(root));
 }
 const park=createExplorePark(THREE);park.follow({x:0,z:2.6},.6,0,true);assert.ok(park.scene.children.length>50);
 const first=park.camera.position.clone();park.follow({x:2,z:4},.6,.05,true);assert.ok(park.camera.position.x>first.x&&park.camera.position.z>first.z);
});
