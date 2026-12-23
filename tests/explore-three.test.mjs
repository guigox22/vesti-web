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
test('real Three: home and dog stay fixed; cabin is grounded and pond separated; cutaway walls follow only view',{skip:!THREE},async()=>{
 const {createVestiWorld}=await import('../src/vesti-world.js');const {newOrbit,orbitPosition}=await import('../src/orbit-camera.js');
 const scene=new THREE.Scene(),world=createVestiWorld(THREE,scene),{indoor,outdoor,pet,garden,rearWall,frontWall,sideWalls}=world.objects;
 world.apply({place:'outdoor',petCoat:'sable'});scene.updateMatrixWorld(true);
 const cabinBox=new THREE.Box3().setFromObject(outdoor),petBox=new THREE.Box3().setFromObject(pet);
 assert.ok(cabinBox.min.y>=-.0001&&petBox.min.y>=-.01);assert.ok(cabinBox.min.x>0);
 const pondMin=-6.5-3.45,pondMax=-6.5+3.45;assert.ok(cabinBox.min.x>pondMax&&pondMin<pondMax);
 assert.equal(garden.visible,true);const fixed=[outdoor.position.clone(),pet.position.clone(),outdoor.quaternion.clone()];
 const cam=new THREE.PerspectiveCamera(42,1,.06,105);
 for(let yaw=0;yaw<2*Math.PI;yaw+=.2){const p=orbitPosition({x:0,y:1,z:0},newOrbit({yaw,pitch:.5}),14);cam.position.set(p.x,p.y,p.z);world.view(cam)}
 assert.ok(outdoor.position.equals(fixed[0])&&pet.position.equals(fixed[1])&&outdoor.quaternion.equals(fixed[2]));
 world.apply({place:'indoor',petCoat:'cream'});assert.equal(indoor.visible,true);assert.equal(outdoor.visible,false);assert.equal(garden.visible,false);
 cam.position.set(5,6,7);world.view(cam);assert.equal(frontWall.visible,false);assert.equal(sideWalls[1].visible,false);assert.equal(rearWall.visible,true);
 cam.position.set(-5,6,-7);world.view(cam);assert.equal(rearWall.visible,false);assert.equal(sideWalls[0].visible,false);assert.equal(frontWall.visible,true);
});

test('real Three: wide home framing contains the whole room at portrait and desktop aspect',{skip:!THREE},async()=>{
 const {newOrbit,orbitPosition,frameDistance}=await import('../src/orbit-camera.js');
 const bounds={min:{x:-3.8,y:0,z:-3.4},max:{x:3.8,y:3.15,z:2.7}},target={x:0,y:1.15,z:-.35};
 for(const aspect of [.46,1.7])for(const yaw of [0,.5,1.6,3,4.9])for(const pitch of [.1,.51,1.1]){
  const camera=new THREE.PerspectiveCamera(42,aspect,.06,105),orbit=newOrbit({yaw,pitch});
  const pos=orbitPosition(target,orbit,frameDistance(bounds,target,orbit,Math.tan(42*Math.PI/360),aspect,.8));
  camera.position.set(pos.x,pos.y,pos.z);camera.lookAt(target.x,target.y,target.z);camera.updateMatrixWorld();
  for(const x of [bounds.min.x,bounds.max.x])for(const y of [bounds.min.y,bounds.max.y])for(const z of [bounds.min.z,bounds.max.z]){
   const p=new THREE.Vector3(x,y,z).project(camera);assert.ok(Math.abs(p.x)<=.801&&Math.abs(p.y)<=.801&&Math.abs(p.z)<=1);
  }
 }
});
