// Real embedded eye geometry and an oral cavity for the two bundled scans.
// Only frontal triangles inside the calibrated openings are removed. The
// UVs, normals, skin weights and *all* existing shape keys are interpolated
// into every generated vertex; clothing/scalp/neck are never replaced.
// No overlays or remote models. The original GLB is preserved as fallback.
import {facePoint,sanitizeFace} from './face-customization.js?v=13';
import {mouthSeamY,jawOpenDelta} from './face-jaw.js?v=13';
const geometryCache=new WeakMap();
const TAU=Math.PI*2,clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
const colors={original:0x483124,castanho:0x60402a,avela:0x7d6539,verde:0x637b4f,azul:0x6589a0,cinza:0x879394};
export function detailLandmarks(p){
 const sx=p.scaleX,sy=p.scaleY;
 return {eyes:[-1,1].map(side=>({
  kind:'eye',side,x:side*p.eyeX,y:p.eyeY+.0006*sy,
  width:.0134*sx,height:.0036*sy,lower:.0031*sy,
  front:sx<.95?.0783:.0868,radius:.0154*sx,depth:.0106*sx
 })),mouth:{kind:'mouth',x:0,y:mouthSeamY(p,0),width:p.mouthX-.003*sx,height:.0009*sy,lower:.0011*sy,front:sx<.95?.0997:.1115}};
}
function aperturePolygon(p,o){
 return Array.from({length:56},(_,i)=>{
  const theta=TAU*i/56,c=Math.cos(theta),s=Math.sin(theta),x=o.x+c*o.width;
  // An almond, not a circular or rectangular hole. Outer corner is slightly
  // higher than inner corner. Cupid's-bow/commissures follow the neutral scan.
  let mid=o.kind==='mouth'?mouthSeamY(p,x):o.y+o.side*c*.00045*p.scaleY;
  return [x,mid+s*(s>=0?o.height:o.lower)*( .76+.24*Math.abs(s))];
 });
}
const cross=(a,b,x,y)=>(b[0]-a[0])*(y-a[1])-(b[1]-a[1])*(x-a[0]);
// Polygon vertices contain their original triangle barycentric weights.
// Splitting against each half-plane emits only the outside pieces; shared
// intersection coordinates match exactly despite the UV-atlas splits.
function split(poly,a,b){
 const inside=[],outside=[],eps=1e-12;
 for(let i=0;i<poly.length;i++){
  const u=poly[i],v=poly[(i+1)%poly.length],du=cross(a,b,u.x,u.y),dv=cross(a,b,v.x,v.y);
  const ui=du>=-eps,vi=dv>=-eps;
  if(ui)inside.push(u);else outside.push(u);
  if(ui!==vi){
   const t=clamp(du/(du-dv),0,1),w={x:u.x+(v.x-u.x)*t,y:u.y+(v.y-u.y)*t,b:u.b.map((n,j)=>n+(v.b[j]-n)*t)};
   inside.push(w);outside.push(w);
  }
 }
 return [inside,outside];
}
const triangleArea=(a,b,c)=>Math.abs(cross([a.x,a.y],[b.x,b.y],c.x,c.y));
function clipOpenings(original,p,THREE){
 const cached=geometryCache.get(original);if(cached)return cached;
 const attrs=original.attributes,indices=original.index?.array;
 if(!indices||!attrs.position||!attrs.uv||!attrs.skinIndex||!attrs.skinWeight)return null;
 const openings=[...detailLandmarks(p).eyes,detailLandmarks(p).mouth].map(o=>({...o,polygon:aperturePolygon(p,o)}));
 const arrays=Object.fromEntries(Object.entries(attrs).map(([n,a])=>[n,Array.from(a.array)]));
 const morphs=Object.fromEntries(Object.entries(original.morphAttributes).map(([k,v])=>[k,v.map(a=>Array.from(a.array))]));
 const pos=attrs.position,idx=[],oldCount=pos.count;let count=oldCount,cutFaces=0;
 function addVertex(v,tri){
  const exact=v.b.findIndex(x=>x>1-1e-10);if(exact>=0)return tri[exact];
  const weights=new Map();
  for(let k=0;k<3;k++)for(let j=0;j<4;j++){
   const old=tri[k]*4+j,w=attrs.skinWeight.array[old]*v.b[k];
   if(w>0){const bone=attrs.skinIndex.array[old];weights.set(bone,(weights.get(bone)||0)+w)}
  }
  const slots=[...weights].sort((a,b)=>b[1]-a[1]).slice(0,4),sum=slots.reduce((a,b)=>a+b[1],0)||1;
  for(const [key,attr] of Object.entries(attrs)){
   const target=arrays[key];
   if(key==='skinIndex'||key==='skinWeight'){
    for(let j=0;j<4;j++)target.push(slots[j]?(key==='skinIndex'?slots[j][0]:slots[j][1]/sum):0);
   }else{
    const start=target.length;
    for(let j=0;j<attr.itemSize;j++)target.push(v.b.reduce((n,w,k)=>n+w*attr.array[tri[k]*attr.itemSize+j],0));
    if(key==='normal'){
     const n=Math.hypot(...target.slice(start,start+3))||1;
     for(let j=0;j<3;j++)target[start+j]/=n;
    }
   }
  }
  for(const [key,channels] of Object.entries(original.morphAttributes))channels.forEach((attr,i)=>{
   const target=morphs[key][i],start=target.length;
   for(let j=0;j<attr.itemSize;j++)target.push(v.b.reduce((n,w,k)=>n+w*attr.array[tri[k]*attr.itemSize+j],0));
   // The slit is deliberately thin. Lower-lip motion is evaluated at the
   // actual intersection instead of being averaged across a wide triangle.
   if(key==='position'&&attr.name==='jawOpen')target.splice(start,3,...jawOpenDelta(p,...arrays.position.slice(count*3,count*3+3)));
  });
  return count++;
 }
 for(let i=0;i<indices.length;i+=3){
  const tri=[indices[i],indices[i+1],indices[i+2]];
  const points=tri.map((j,k)=>({x:pos.getX(j),y:pos.getY(j),z:pos.getZ(j),b:[+(k===0),+(k===1),+(k===2)]}));
  const opening=openings.find(o=>points.some(v=>v.z>p.front)&&Math.min(...points.map(v=>v.x))<o.x+o.width&&Math.max(...points.map(v=>v.x))>o.x-o.width&&Math.min(...points.map(v=>v.y))<o.y+o.height+.0015&&Math.max(...points.map(v=>v.y))>o.y-o.lower-.0015);
  if(!opening){idx.push(...tri);continue}
  let remaining=points,keep=[];
  for(let j=0;j<opening.polygon.length&&remaining.length>=3;j++){
   const [inside,outside]=split(remaining,opening.polygon[j],opening.polygon[(j+1)%opening.polygon.length]);
   if(outside.length>=3)keep.push(outside);
   remaining=inside;
  }
  // No overlap with the actual opening: avoid unnecessary vertices.
  if(remaining.length<3||!remaining.some((b,j)=>j>1&&triangleArea(remaining[0],remaining[j-1],b)>1e-13)){idx.push(...tri);continue}
  cutFaces++;
  for(const poly of keep){
   const vi=poly.map(v=>addVertex(v,tri));
   for(let j=1;j<vi.length-1;j++)if(triangleArea(poly[0],poly[j],poly[j+1])>1e-13)idx.push(vi[0],vi[j],vi[j+1]);
  }
 }
 if(cutFaces<6||count>oldCount*2)return null;
 const mesh=new THREE.BufferGeometry();
 for(const [key,a] of Object.entries(attrs))mesh.setAttribute(key,new THREE.BufferAttribute(new a.array.constructor(arrays[key]),a.itemSize,a.normalized));
 mesh.setIndex(idx);mesh.morphTargetsRelative=original.morphTargetsRelative;
 for(const [key,channels] of Object.entries(original.morphAttributes))mesh.morphAttributes[key]=channels.map((a,i)=>{const n=new THREE.BufferAttribute(new a.array.constructor(morphs[key][i]),a.itemSize,a.normalized);n.name=a.name;return n});
 mesh.computeBoundingBox();mesh.computeBoundingSphere();geometryCache.set(original,mesh);return mesh;
}
function iriData(THREE){
 const size=192,data=new Uint8Array(size*size*4);
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const u=(x+.5-size/2)/(size/2),v=(y+.5-size/2)/(size/2),r=Math.hypot(u,v),a=Math.atan2(v,u);
  const detail=.16*Math.sin(a*87+Math.sin(r*19)*2)+.09*Math.sin(a*147+Math.sin(a*12)+r*7)+.12*Math.sin(a*33-r*12);
  const pupil=clamp((r-.295)/.034,0,1),limbus=1-.67*clamp((r-.87)/.13,0,1),ring=.10*Math.exp(-(((r-.42)/.12)**2));
  const val=clamp((.70+detail+ring)*limbus*pupil+.018*(1-pupil),0,1),i=(y*size+x)*4;
  data[i]=data[i+1]=data[i+2]=Math.round(val*255);data[i+3]=255;
 }
 const tex=new THREE.DataTexture(data,size,size,THREE.RGBAFormat);
 tex.colorSpace=THREE.SRGBColorSpace;tex.magFilter=THREE.LinearFilter;tex.minFilter=THREE.LinearMipmapLinearFilter;tex.generateMipmaps=true;tex.needsUpdate=true;return tex;
}
function irisGeometry(radius,depth,THREE){
 const ir=.0057,vertices=[],uvs=[],inds=[],rings=10,segments=64;
 for(let j=0;j<=rings;j++)for(let i=0;i<=segments;i++){
  const q=j/rings,theta=TAU*i/segments,x=ir*q*Math.cos(theta),y=ir*q*Math.sin(theta);
  const z=depth*Math.sqrt(Math.max(0,1-(x*x+y*y)/(radius*radius)))+.00023;
  vertices.push(x,y,z);uvs.push(.5+q*Math.cos(theta)*.5,.5+q*Math.sin(theta)*.5);
  if(j<rings&&i<segments){const a=j*(segments+1)+i,b=a+segments+1;inds.push(a,b,b+1,a,b+1,a+1)}
 }
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));g.setIndex(inds);g.computeVertexNormals();return g;
}
function toothGeometry(THREE){
 const vertices=[],inds=[],n=24,m=12,signed=(x,p)=>Math.sign(x)*Math.abs(x)**p;
 for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){
  const theta=TAU*i/n,phi=Math.PI*j/m;
  vertices.push(signed(Math.sin(phi),.48)*signed(Math.cos(theta),.42),signed(Math.cos(phi),.48),signed(Math.sin(phi),.48)*signed(Math.sin(theta),.42));
  if(j<m&&i<n){const a=j*(n+1)+i,b=a+n+1;inds.push(a,b+1,b,a,a+1,b+1)}
 }
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));g.setIndex(inds);g.computeVertexNormals();return g;
}
function makeEye(o,p,THREE,irisTexture){
 const group=new THREE.Group();group.name='Vesti_Eyeball_'+(o.side<0?'L':'R');
 const sphere=new THREE.SphereGeometry(1,40,28);
 // Soft off-white sclera, slightly warmer at the corners. No featureless
 // solid bright-white balls; the iris has generated radial fibers/limbus.
 const weights=sphere.attributes.position,cols=[];
 for(let i=0;i<weights.count;i++){
  const corner=Math.pow(Math.abs(weights.getX(i)),2.2);
  cols.push(.86+.045*corner,.83-.065*corner,.79-.075*corner);
 }
 sphere.setAttribute('color',new THREE.Float32BufferAttribute(cols,3));
 const globe=new THREE.Mesh(sphere,new THREE.MeshPhysicalMaterial({vertexColors:true,roughness:.28,clearcoat:.45,clearcoatRoughness:.15}));
 // A separate convex iris and corneal sheen, rotate with the eyeball.
 const iris=new THREE.Mesh(irisGeometry(.0154,.0106,THREE),new THREE.MeshPhysicalMaterial({map:irisTexture,color:colors.original,roughness:.40,clearcoat:.9,clearcoatRoughness:.08}));
 globe.scale.set(.0154,.0147,.0106);group.add(globe,iris);
 return {group,iris,o};
}
function makeMouth(p,THREE){
 const group=new THREE.Group();group.name='Vesti_OralCavity';
 // A scan's lips curve backwards substantially at each commissure. A
 // spherical pocket at the centre would cross the skin near the corners.
 // This concave backing sits inside the head at all x positions and does
 // not cast broad specular highlights through the lip slit.
 const pos=[],ind=[],columns=32,rows=8;
 for(let j=0;j<=rows;j++)for(let i=0;i<=columns;i++){
  const u=(i/columns)*2-1,v=j/rows;
  pos.push(u*.031,.006-v*.024,-.010-.021*u*u-.003*Math.abs(v-.40));
  if(j<rows&&i<columns){const a=j*(columns+1)+i,b=a+columns+1;ind.push(a,b,a+1,b,b+1,a+1)}
 }
 const cavity=new THREE.BufferGeometry();cavity.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));cavity.setIndex(ind);cavity.computeVertexNormals();
 const pocket=new THREE.Mesh(cavity,new THREE.MeshStandardMaterial({color:0x29171b,roughness:1,side:THREE.DoubleSide}));group.add(pocket);
 const enamel=new THREE.MeshPhysicalMaterial({color:0xd8ceb8,roughness:.49,clearcoat:.15,clearcoatRoughness:.26});
 const t=toothGeometry(THREE),upper=new THREE.Group(),lower=new THREE.Group();upper.name='Vesti_UpperTeeth';lower.name='Vesti_LowerTeeth';group.add(upper,lower);
 for(let i=0;i<8;i++){
  const x=(i-3.5)*.0054,z=-.008-.017*Math.pow(Math.abs(x)/.024,2),wide=Math.abs(x)<.01?.0029:.0026;
  const u=new THREE.Mesh(t,enamel);u.position.set(x,.0015,z);u.scale.set(wide,.003,.0015);u.rotation.y=x*.8;upper.add(u);
  const l=new THREE.Mesh(t,enamel);l.position.set(x,-.0049,z-.0013);l.scale.set(wide*.85,.0021,.0014);lower.add(l);
 }
 upper.visible=lower.visible=false;return {group,pocket,upper,lower};
}
function disposeParts(group){
 const geo=new Set(),mat=new Set();
 group.traverse(o=>{if(o.isMesh){geo.add(o.geometry);mat.add(o.material)}});
 for(const g of geo)g.dispose();for(const m of mat)m.dispose();
}
// Attachment container carries the exact GLB-bind matrix relative to the
// head bone. Its children's locations stay in calibrated GLB rest space,
// including during normal head turns and changes of avatar height.
export function prepareFaceDetail(root,preset,THREE){
 const face=root?.userData?.vesti?.face;if(!face?.profile||face.detail||!THREE)return null;
 const head=face.meshes.find(m=>m.name==='Body_Head'),scalp=face.meshes.find(m=>m.name==='Body_Head_Scalp');
 const bone=root.userData.vesti.bones.get('head')?.bone;
 if(!head||!scalp||!bone)return null;
 const clipped=clipOpenings(head.geometry,face.profile,THREE);if(!clipped)return null;
 const morphWeights=mesh=>Object.fromEntries(Object.entries(mesh.morphTargetDictionary||{}).map(([k,i])=>[k,mesh.morphTargetInfluences[i]]));
 const original=[head.geometry,scalp.geometry],targets=[head,scalp],weights=targets.map(morphWeights);
 const container=new THREE.Group();container.name='Vesti_FacialDetails';
 const landmarks=detailLandmarks(face.profile),irisTexture=iriData(THREE);
 const eyes=landmarks.eyes.map(o=>makeEye(o,face.profile,THREE,irisTexture)),mouth=makeMouth(face.profile,THREE);
 for(const e of eyes)container.add(e.group);container.add(mouth.group);
 // Temporarily put the coordinate frame at the head mesh's world matrix.
 root.updateMatrixWorld(true);root.add(container);
 container.matrix.copy(root.matrixWorld.clone().invert().multiply(head.matrixWorld));
 container.matrix.decompose(container.position,container.quaternion,container.scale);
 container.updateMatrixWorld(true);bone.attach(container);
 targets.forEach((m,j)=>{m.geometry=clipped;m.updateMorphTargets();for(const [key,v] of Object.entries(weights[j]))if(m.morphTargetDictionary[key]!==undefined)m.morphTargetInfluences[m.morphTargetDictionary[key]]=v});
 const detail={profile:face.profile,targets,original,container,eyes,mouth,irisTexture,face:sanitizeFace(null),weights:{},elapsed:0};
 face.detail=detail;setFaceDetail(root,face.customization);return detail;
}
export function setFaceDetail(root,faceConfig){
 const detail=root?.userData?.vesti?.face?.detail;if(!detail)return false;
 const p=detail.profile,face=sanitizeFace(faceConfig);
 detail.face=face;
 for(const {group,iris,o} of detail.eyes){
  const origin=facePoint(p,face,o.x,o.y,o.front);
  const a=facePoint(p,face,o.x-o.width,o.y,o.front),b=facePoint(p,face,o.x+o.width,o.y,o.front);
  const width=Math.abs(a[0]-b[0])/(2*o.width);
  group.position.set(origin[0],origin[1],origin[2]-.0106*p.scaleX);
  group.scale.set(p.scaleX*clamp(width,.92,1.14),p.scaleY,p.scaleX);
  iris.material.color.setHex(colors[face.eyeColor]||colors.original);
 }
 const o=detailLandmarks(p).mouth,a=facePoint(p,face,-o.width,o.y,o.front),b=facePoint(p,face,o.width,o.y,o.front),c=facePoint(p,face,0,o.y,o.front);
 detail.mouth.group.position.set(c[0],c[1],c[2]);detail.mouth.group.scale.set(p.scaleX*clamp((b[0]-a[0])/(2*o.width),.78,1.22),p.scaleY,p.scaleX);
 updateFaceDetail(root,detail.weights,detail.elapsed);return true;
}
export function updateFaceDetail(root,weights={},time=0,demo=false){
 const d=root?.userData?.vesti?.face?.detail;if(!d)return;
 d.weights=weights;d.elapsed=Number.isFinite(time)?time:0;
 const t=d.elapsed,blink=clamp(weights.blink||0,0,1),jaw=clamp(weights.jawOpen||0,0,1);
 // Small coordinated gaze shifts: both eyes look at the same point, not
 // uncorrelated rolling. Eyelid motion comes from the skin blendshape.
 const lookX=(.08*Math.sin(t*.49)+.045*Math.sin(t*.93))*(1-blink);
 const lookY=(.035*Math.sin(t*.36))*(1-blink);
 for(const {group} of d.eyes){group.rotation.set(-lookY,lookX,0);}
 d.mouth.upper.visible=jaw>.13;d.mouth.lower.visible=jaw>.32;
 d.mouth.lower.position.y=-.005*jaw;d.mouth.lower.position.z=-.0035*jaw;d.mouth.lower.rotation.x=.083*jaw;
}
export function releaseFaceDetail(root){
 const face=root?.userData?.vesti?.face,d=face?.detail;if(!d)return;
 // Cached cut geometry belongs to the shared source GLTF; do NOT dispose it
 // when one viewer is removed. The generated eyes/mouth materials are local.
 d.targets.forEach((m,j)=>{m.geometry=d.original[j];m.updateMorphTargets()});
 d.container.removeFromParent();disposeParts(d.container);d.irisTexture.dispose();delete face.detail;
}
