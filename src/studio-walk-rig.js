// Add a small four-bone skin to the visible lower garment of an exploration
// copy. Rest positions are exact; studio meshes and original materials are not changed.
const smooth=x=>{const v=Math.max(0,Math.min(1,x));return v*v*(3-2*v)};
export function legWeights(y){
 if(y>=.87){const h=1-smooth((y-.87)/.115);return [1-h,h,0,0]}
 if(y>.44){const h=smooth((y-.44)/.20);return [0,h,1-h,0]}
 const k=smooth((y-.095)/.13);return [0,0,k,1-k]
}
export function createStudioWalkRig(THREE,root){
 root.updateMatrixWorld(true);
 const sides=new Map(),base=new THREE.Bone();base.name='walkBase';root.add(base);
 for(const side of [-1,1]){
  const hip=new THREE.Bone(),knee=new THREE.Bone(),ankle=new THREE.Bone();
  hip.name='walkHip'+side;knee.name='walkKnee'+side;ankle.name='walkAnkle'+side;
  hip.position.set(side*.10,.96,0);knee.position.set(0,-.41,0);ankle.position.set(0,-.42,0);
  root.add(hip);hip.add(knee);knee.add(ankle);sides.set(side,{hip,knee,ankle});
 }
 root.updateMatrixWorld(true);
 for(const side of sides.values())side.skeleton=new THREE.Skeleton([base,side.hip,side.knee,side.ankle]);
 const counts=new Map(),items=[];
 root.traverse(o=>{if(o.isMesh)counts.set(o.geometry,(counts.get(o.geometry)||0)+1)});
 function scan(o,side=0,visible=true){
  side=o.userData.walkSide||side;visible=visible&&o.visible;
  if(o.isMesh&&side&&visible)items.push({o,side});
  for(const child of o.children)scan(child,side,visible);
 }
 scan(root);
 const point=new THREE.Vector3(),inv=new THREE.Matrix4().copy(root.matrixWorld).invert(),matrix=new THREE.Matrix4();
 for(const {o,side} of items){
  const g=counts.get(o.geometry)>1?o.geometry.clone():o.geometry,position=g.getAttribute('position');
  const ix=new Uint16Array(position.count*4),weights=new Float32Array(position.count*4);
  matrix.multiplyMatrices(inv,o.matrixWorld);
  for(let i=0;i<position.count;i++){point.fromBufferAttribute(position,i).applyMatrix4(matrix);ix.set([0,1,2,3],i*4);weights.set(legWeights(point.y),i*4)}
  g.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(ix,4));g.setAttribute('skinWeight',new THREE.Float32BufferAttribute(weights,4));
  const skinned=new THREE.SkinnedMesh(g,o.material);skinned.name=o.name;skinned.userData={...o.userData};skinned.position.copy(o.position);skinned.quaternion.copy(o.quaternion);skinned.scale.copy(o.scale);skinned.visible=o.visible;skinned.frustumCulled=false;
  const parent=o.parent;parent.add(skinned);parent.remove(o);skinned.updateMatrixWorld(true);skinned.bind(sides.get(side).skeleton,skinned.matrixWorld);
 }
 const chest=root.getObjectByName('chest'),armL=root.getObjectByName('upper_armL'),armR=root.getObjectByName('upper_armR');
 const foreL=root.getObjectByName('forearmL'),foreR=root.getObjectByName('forearmR');
 return {count:items.length,apply(p){
  for(const [sign,key] of [[-1,'left'],[1,'right']]){
   const d=sides.get(sign);d.hip.rotation.x=p[key].hip;d.knee.rotation.x=p[key].knee;d.ankle.rotation.x=p[key].ankle
  }
  if(chest)chest.rotation.x=p.lean;if(armL)armL.rotation.x=p.armL;if(armR)armR.rotation.x=p.armR;
  if(foreL)foreL.rotation.x=-.06*Math.abs(p.armL);if(foreR)foreR.rotation.x=-.06*Math.abs(p.armR);
 },dispose(){for(const side of sides.values())side.skeleton.dispose()}};
}
