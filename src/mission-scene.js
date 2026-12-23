import {availableTargets,targetRadius} from './minigames.js?v=25';
import {PARK_BOUNDS,PARK_OBSTACLES} from './explore-motion.js?v=23';

// A small pool of original low-poly game props. All are in park world space,
// so the camera, weather, and existing character occlusion still apply.
export function createMissionScene(THREE,scene){
 const layer=new THREE.Group();layer.name='vesti-missions';scene.add(layer);
 const geo={
  gem:new THREE.OctahedronGeometry(.34),ring:new THREE.TorusGeometry(1,.045,8,40),
  cylinder:new THREE.CylinderGeometry(1,1,1,16),sphere:new THREE.SphereGeometry(1,10,8),
  box:new THREE.BoxGeometry(1,1,1),soil:new THREE.CylinderGeometry(1,1,.18,20)
 };
 const mat=(color,emissive=0)=>new THREE.MeshStandardMaterial({color,emissive,roughness:.65});
 const materials={gem:mat(0x65f5e7,0x167f81),teal:mat(0x58e1d1,0x0c6f67),gold:mat(0xffd165,0x805209),green:mat(0x91e4a2,0x176631),iron:mat(0x455e66),pot:mat(0xb76b4e),soil:mat(0x6e4a36),stem:mat(0x458e52),petal:mat(0xffaa99,0x42191b),center:mat(0xffcd59,0x553a0c),droplet:mat(0x70c7eb,0x16425b),beam:new THREE.MeshBasicMaterial({color:0xffe08c,transparent:true,opacity:.19,depthWrite:false})};
 const add=(parent,key,material,x,y,z,sx=1,sy=1,sz=1)=>{
  const o=new THREE.Mesh(geo[key],materials[material]);o.position.set(x,y,z);o.scale.set(sx,sy,sz);parent.add(o);return o;
 };
 const ring=(parent,material,r)=>{const o=add(parent,'ring',material,0,.048,0,r,r,1);o.rotation.x=-Math.PI/2;return o};
 let id=null,props=[],lastCount=-1,clock=0;
 function reset(){for(const p of props)layer.remove(p.group);props=[];id=null;lastCount=-1;clock=0}
 function build(mission){
  reset();id=mission.id;
  props=mission.targets.map(p=>{
   const group=new THREE.Group();group.position.set(p.x,0,p.z);layer.add(group);
   const radius=targetRadius(mission.mode),ground=ring(group,mission.mode==='crystals'?'teal':'gold',radius);
   const prop={group,ground,done:false,active:false};
   if(mission.mode==='crystals'){
    prop.gem=add(group,'gem','gem',0,.95,0,1,1.55,1);
    add(group,'cylinder','teal',0,.115,0,.24,.17,.24);
   }else if(mission.mode==='circuit'){
    prop.gate=new THREE.Group();group.add(prop.gate);
    for(const x of [-.85,.85]){
     add(prop.gate,'cylinder','iron',x,.88,0,.08,1.75,.08);
     add(prop.gate,'sphere','gold',x,1.82,0,.13,.13,.13);
    }
    prop.top=add(prop.gate,'box','gold',0,1.81,0,1.7,.16,.18);
    prop.beam=add(group,'cylinder','beam',0,1.28,0,.13,2.5,.13);
   }else{
    add(group,'soil','pot',0,.12,0,.51,1,.51);
    add(group,'soil','soil',0,.22,0,.45,.40,.45);
    prop.plant=new THREE.Group();prop.plant.position.y=.22;group.add(prop.plant);
    for(const [x,z] of [[-.19,.12],[.18,.08],[0,-.18]]){
     add(prop.plant,'cylinder','stem',x,.32,z,.035,.64,.035);
     const leaf=add(prop.plant,'sphere','stem',x+.09,.24,z,.16,.045,.08);leaf.rotation.z=.45;
     const blossom=new THREE.Group();blossom.position.set(x,.66,z);prop.plant.add(blossom);
     for(let j=0;j<5;j++){const a=j*Math.PI*2/5;add(blossom,'sphere','petal',Math.cos(a)*.12,0,Math.sin(a)*.12,.084,.05,.084)}
     add(blossom,'sphere','center',0,.035,0,.077,.055,.077);
    }
    prop.drops=new THREE.Group();group.add(prop.drops);
    for(let i=0;i<6;i++)add(prop.drops,'sphere','droplet',Math.sin(i*2.4)*.36,.8+i*.11,Math.cos(i*2.4)*.36,.035,.07,.035);
    prop.drops.visible=false;prop.waterUntil=0;
   }
   return prop;
  });
 }
 function update(mission,dt=0,reduced=false){
  if(!mission){if(id!==null)reset();return}
  const fresh=id!==mission.id;if(fresh)build(mission);
  clock+=Math.max(0,Number.isFinite(dt)?dt:0);
  if(fresh||lastCount!==mission.count||mission.finished){
   const active=new Set(availableTargets(mission).map(p=>p.id));
   for(const [i,p] of mission.targets.entries()){
    const o=props[i],wasDone=o.done;o.done=p.done;o.active=active.has(p.id);
    o.ground.material=p.done?materials.green:mission.mode==='crystals'?materials.teal:materials.gold;
    if(mission.mode==='crystals')o.group.visible=!p.done;
    if(mission.mode==='circuit'){o.gate.visible=o.active||p.done;o.beam.visible=o.active;o.top.material=p.done?materials.green:materials.gold;o.ground.visible=o.active||p.done}
    if(mission.mode==='garden'){
     o.plant.scale.setScalar(p.done?1:.42);
     if(!fresh&&!wasDone&&p.done&&!reduced)o.waterUntil=clock+.9;
    }
   }
   lastCount=mission.count;
  }
  for(const [i,o] of props.entries()){
   if(o.gem){o.gem.rotation.y=reduced?0:clock*1.45+i;o.gem.position.y=.95+(reduced?0:Math.sin(clock*2.8+i)*.12)}
   if(o.drops){o.drops.visible=!reduced&&o.waterUntil>clock;o.drops.position.y=-(1-Math.max(0,o.waterUntil-clock)/.9)*.65}
  }
 }
 return {update,reset,layer,dispose(){reset();scene.remove(layer);for(const g of Object.values(geo))g.dispose();for(const m of Object.values(materials))m.dispose()}};
}

// The full-size fallback map and the little radar share the target positions.
export function drawMissionTargets(ctx,mission,x,z,unit){
 if(!mission)return;
 const active=new Set(availableTargets(mission).map(p=>p.id));
 for(const p of mission.targets){
  if(mission.mode==='crystals'&&p.done)continue;
  if(mission.mode==='circuit'&&!active.has(p.id)&&!p.done)continue;
  const px=x(p.x),py=z(p.z),r=Math.max(3,unit*.48);
  ctx.beginPath();ctx.arc(px,py,Math.max(r+2,unit*targetRadius(mission.mode)),0,Math.PI*2);
  ctx.strokeStyle=p.done?'#81e4a3':mission.mode==='crystals'?'#b1fff2':'#ffdc86';ctx.lineWidth=2;ctx.stroke();
  ctx.fillStyle=p.done?'#b2e9ad':mission.mode==='crystals'?'#aafbeb':'#ffd47b';
  if(mission.mode==='crystals'){ctx.beginPath();ctx.moveTo(px,py-r);ctx.lineTo(px+r,py);ctx.lineTo(px,py+r);ctx.lineTo(px-r,py);ctx.closePath();ctx.fill()}
  else{ctx.beginPath();ctx.arc(px,py,r,0,Math.PI*2);ctx.fill();if(mission.mode==='circuit'&&unit>4){ctx.fillStyle='#203e43';ctx.font='bold '+Math.max(9,unit*.67)+'px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(String(p.id+1),px,py)}}
 }
}
export function paintMissionRadar(canvas,mission,walker,yaw=0){
 const ctx=canvas.getContext('2d');if(!ctx||!mission)return;
 const side=canvas.width,unit=side/(PARK_BOUNDS*2+2)/Math.max(1,Math.abs(Math.sin(yaw))+Math.abs(Math.cos(yaw))),x=v=>side/2+v*unit,z=x;
 ctx.clearRect(0,0,side,side);ctx.fillStyle='#264a41';ctx.fillRect(0,0,side,side);ctx.save();ctx.translate(side/2,side/2);ctx.rotate(yaw);ctx.translate(-side/2,-side/2);
 ctx.fillStyle='#758b76';ctx.fillRect(x(-1.15),z(-10.6),2.3*unit,21.2*unit);ctx.fillRect(x(-10.6),z(-.85),21.2*unit,1.7*unit);
 for(const o of PARK_OBSTACLES){ctx.beginPath();ctx.arc(x(o.x),z(o.z),o.r*unit,0,Math.PI*2);ctx.fillStyle=o.kind==='pond'?'#4f92a6':'#193e38';ctx.fill()}
 drawMissionTargets(ctx,mission,x,z,unit);
 ctx.beginPath();ctx.arc(x(walker.x),z(walker.z),4,0,Math.PI*2);ctx.fillStyle='#fff';ctx.fill();ctx.beginPath();ctx.moveTo(x(walker.x),z(walker.z));ctx.lineTo(x(walker.x+Math.sin(walker.yaw)*1.3),z(walker.z+Math.cos(walker.yaw)*1.3));ctx.strokeStyle='#fff';ctx.lineWidth=2;ctx.stroke();ctx.restore();
}
