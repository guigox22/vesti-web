// Original cosmetic reward geometry. No shaders that require post-processing,
// no paid assets, textures generated locally, fixed small particle budgets.
export const EFFECTS=Object.freeze({
 starTrail:{primary:0xffdc87,secondary:0xfff4bb,particles:9},
 moonHalo:{primary:0xb6d7ff,secondary:0xe8fdff,particles:12},
 auroraAura:{primary:0x6dffd0,secondary:0xb698ff,particles:18},
 solarCrown:{primary:0xffbd41,secondary:0xffffb9,particles:22},
 cosmicWings:{primary:0xb798ff,secondary:0x85f4ff,particles:26}
});
export function createAvatarRewards(THREE,root){
 const anchor=new THREE.Group();anchor.name='vesti-reward-effect';root.add(anchor);
 let current=null,layer=null,particles=[],spinners=[],glows=[],wings=[],clock=0,ownedMaterials=[];
 const dispose=()=>{if(!layer)return;const geometry=new Set(),material=new Set(),textures=new Set();
  layer.traverse(o=>{if(o.geometry)geometry.add(o.geometry);if(o.material){material.add(o.material);if(o.material.map)textures.add(o.material.map)}});
  root.updateMatrixWorld();anchor.remove(layer);geometry.forEach(g=>g.dispose());for(const m of ownedMaterials)material.add(m);material.forEach(m=>m.dispose());ownedMaterials=[];textures.forEach(t=>t.dispose());layer=null;particles=[];spinners=[];glows=[];wings=[];
 };
 // Soft additive halo sprites around bright physical geometry; the glow is
 // visible even without a bloom pipeline or depending on time of day.
 function glowTexture(){
  const size=32,bytes=new Uint8Array(size*size*4);
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){const d=Math.hypot((x+0.5)/size*2-1,(y+0.5)/size*2-1),i=(y*size+x)*4;bytes[i]=bytes[i+1]=bytes[i+2]=255;bytes[i+3]=Math.round(255*Math.max(0,1-d)**2.6)}
  const tex=new THREE.DataTexture(bytes,size,size);tex.needsUpdate=true;return tex;
 }
 function set(id){
  if(!Object.hasOwn(EFFECTS,id||''))id=null;
  if(current===id)return;dispose();current=id;clock=0;if(!id)return;
  const style=EFFECTS[id],bright=new THREE.MeshBasicMaterial({color:style.primary,toneMapped:false}),light=new THREE.MeshBasicMaterial({color:style.secondary,toneMapped:false});
  const rim=new THREE.MeshStandardMaterial({color:style.primary,emissive:style.primary,emissiveIntensity:.55,metalness:.5,roughness:.22});
  const translucent=new THREE.MeshBasicMaterial({color:style.primary,transparent:true,opacity:.28,side:THREE.DoubleSide,depthWrite:false,toneMapped:false});
  ownedMaterials=[bright,light,rim,translucent];layer=new THREE.Group();layer.name=id;anchor.add(layer);
  const oct=new THREE.OctahedronGeometry(1),tex=glowTexture(),spriteM=new THREE.SpriteMaterial({map:tex,color:style.primary,transparent:true,opacity:.65,blending:THREE.AdditiveBlending,depthWrite:false,toneMapped:false});
  const add=(parent,geo,mat,x,y,z,sx=1,sy=1,sz=1)=>{const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);m.scale.set(sx,sy,sz);parent.add(m);return m};
  function gem(parent,x,y,z,r=.07,mat=bright){return add(parent,oct,mat,x,y,z,r,r*1.6,r)}
  function glow(parent,x,y,z,size){const s=new THREE.Sprite(spriteM);s.position.set(x,y,z);s.scale.set(size,size,1);parent.add(s);glows.push(s);return s}
  function ring(parent,r,y,mat=bright,tube=.019){
   const o=add(parent,new THREE.TorusGeometry(r,tube,7,48),mat,0,y,0);o.rotation.x=Math.PI/2;
   return o;
  }
  for(let i=0;i<style.particles;i++){
   const group=new THREE.Group();layer.add(group);const r=.018+(i%3)*.009;
   gem(group,0,0,0,r,i%2?bright:light);glow(group,0,0,0,r*9);
   particles.push(group);
  }
  if(id==='starTrail'){
   ring(layer,.43,.035,rim,.012);
  }else if(id==='moonHalo'){
   ring(layer,.275,2.36,bright,.017);ring(layer,.30,2.36,translucent,.012);
   const stars=new THREE.Group();stars.position.y=2.36;layer.add(stars);spinners.push(stars);
   for(let i=0;i<3;i++){const a=i*2.094;gem(stars,Math.cos(a)*.32,.03,Math.sin(a)*.32,.045,light)}
   glow(layer,0,2.36,0,.70);
  }else if(id==='auroraAura'){
   ring(layer,.57,.05,bright,.021);ring(layer,.63,.055,translucent,.018);
   for(let i=0;i<2;i++){const orbit=new THREE.Group();orbit.position.y=1.04;orbit.rotation.z=i?.49:-.49;layer.add(orbit);ring(orbit,.69,0,i?light:bright,.012);
    const stars=new THREE.Group();orbit.add(stars);spinners.push(stars);gem(stars,.69,0,0,.055,i?light:bright);glow(stars,.69,0,0,.38)}
  }else if(id==='solarCrown'){
   ring(layer,.25,2.29,rim,.025);ring(layer,.30,2.38,bright,.014);
   for(let i=0;i<9;i++){const a=i*Math.PI*2/9,x=Math.cos(a)*.255,z=Math.sin(a)*.255;
    const ray=gem(layer,x,2.34+(i%2)*.045,z,i%2?.060:.047,bright);ray.rotation.z=Math.cos(a)*.25;glow(layer,x,2.4,z,.26)}
   ring(layer,.60,.065,bright,.024);ring(layer,.69,.065,translucent,.016);
   glow(layer,0,2.37,0,1.04);
  }else if(id==='cosmicWings'){
   ring(layer,.31,2.40,light,.017);ring(layer,.66,.06,bright,.025);ring(layer,.76,.06,translucent,.018);
   for(const side of [-1,1]){
    const wing=new THREE.Group();wing.position.set(side*.15,1.44,-.26);layer.add(wing);wings.push({wing,side});
    // Five overlapping faceted crystal feathers per wing, each a solid
    // asymmetric prism. Narrow tips, luminous veins, visible from both sides.
    for(let i=0;i<5;i++){
     const length=.67-i*.078,baseY=.24-i*.125,tipX=side*(.62+length*.42),tipY=.48-i*.29;
     const verts=new Float32Array([0,baseY,0,side*.31,baseY+.17,-.08,tipX,tipY,-.14,side*.48,baseY-.09,-.04,side*.32,baseY+.035,.075]);
     const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(verts,3));geo.setIndex([0,1,4,1,2,4,2,3,4,3,0,4,0,3,2,0,2,1]);geo.computeVertexNormals();
     add(wing,geo,i%2?rim:translucent,0,0,0);
     const vein=new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(.02*side,baseY,0.08),new THREE.Vector3(side*.32,baseY+.035,.08),new THREE.Vector3(tipX,tipY,-.14)]),new THREE.LineBasicMaterial({color:i%2?style.primary:style.secondary,toneMapped:false}));wing.add(vein);
     gem(wing,tipX,tipY,-.14,.035,light);glow(wing,tipX,tipY,-.14,.25);
    }
   }
   glow(layer,0,1.46,-.29,1.20);
  }
  update(0,true);
 }
 function update(dt=0,reduced=false){
  if(!layer)return;if(!reduced)clock+=Math.min(.1,Math.max(0,Number.isFinite(dt)?dt:0));
  for(let i=0;i<particles.length;i++){const p=particles[i],a=i*2.399+clock*(current==='solarCrown'?1.8:.85),height=((i/particles.length)+(reduced?0:clock*.15))%1,rad=current==='starTrail'?.38+.28*height:current==='cosmicWings'?.68+.18*Math.sin(a):.48+.12*Math.sin(i);
   p.position.set(Math.cos(a)*rad,.12+height*2.15,Math.sin(a)*rad);p.rotation.y=a;p.scale.setScalar(reduced?1:.75+.25*Math.sin(clock*3+i));
  }
  spinners.forEach((s,i)=>s.rotation.y=clock*(i%2?-.9:1.1));wings.forEach(({wing,side})=>wing.rotation.y=side*(.13+(reduced?0:.13*Math.sin(clock*1.7))));
 }
 return {set,update,dispose(){dispose();root.remove(anchor);current=null},anchor,get current(){return current}};
}
// Parcel follows the same avatar as its clothes; no effect on collisions.
export function createCarryProp(THREE,root){
 const g=new THREE.Group();g.name='vesti-delivery-parcel';g.position.set(0,1.19,.37);root.add(g);
 const box=new THREE.BoxGeometry(.30,.26,.25),ribbon=new THREE.BoxGeometry(.065,.265,.258);
 const paper=new THREE.MeshStandardMaterial({color:0xd4a16b,roughness:.8}),tape=new THREE.MeshStandardMaterial({color:0x65bfae,roughness:.7});
 g.add(new THREE.Mesh(box,paper),new THREE.Mesh(ribbon,tape));g.visible=false;
 return {set(value){g.visible=Boolean(value)},dispose(){root.remove(g);box.dispose();ribbon.dispose();paper.dispose();tape.dispose()}};
}
// The fishing tackle is only visible during a cast, and is not an inventory
// cosmetic. The line, floating lure and rod follow the player's heading.
export function createFishingProp(THREE,root){
 const g=new THREE.Group();g.name='vesti-fishing-tackle';root.add(g);g.visible=false;
 const rodMat=new THREE.MeshStandardMaterial({color:0x57432e,roughness:.7});
 const gripMat=new THREE.MeshStandardMaterial({color:0x253b43,roughness:.65});
 const lureMat=new THREE.MeshBasicMaterial({color:0xffb653,toneMapped:false});
 const start=new THREE.Vector3(.20,1.23,.28),tip=new THREE.Vector3(.27,1.85,1.42),end=new THREE.Vector3(.27,.07,2.03);
 const segment=(a,b,r,material)=>{const v=b.clone().sub(a),geo=new THREE.CylinderGeometry(r*.55,r,v.length(),8),mesh=new THREE.Mesh(geo,material);mesh.position.copy(a).addScaledVector(v,.5);mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),v.normalize());g.add(mesh);return geo};
 const rod=segment(start,tip,.025,rodMat),grip=segment(start,start.clone().lerp(tip,.14),.037,gripMat);
 const lineGeo=new THREE.BufferGeometry().setFromPoints([tip,new THREE.Vector3(.27,1.15,1.83),end]),lineMat=new THREE.LineBasicMaterial({color:0xd5eaff,transparent:true,opacity:.85});
 g.add(new THREE.Line(lineGeo,lineMat));
 const lureGeo=new THREE.SphereGeometry(.056,10,8),lure=new THREE.Mesh(lureGeo,lureMat);lure.position.copy(end);g.add(lure);
 return {set(value){g.visible=Boolean(value)},dispose(){root.remove(g);for(const geo of [rod,grip,lineGeo,lureGeo])geo.dispose();for(const m of [rodMat,gripMat,lureMat,lineMat])m.dispose()}};
}
