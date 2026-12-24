import {availableTargets,targetRadius,portalMode,fishingTiming,missionRadius,gateOpen,repairStatus,skillTiming,dronePosition,droneStatus} from './minigames.js?v=36';
import {PARK_BOUNDS,PARK_OBSTACLES} from './explore-motion.js?v=32';

// A small pool of original low-poly game props. All are in park world space,
// so the camera, weather, and existing character occlusion still apply.
export function createMissionScene(THREE,scene){
 const layer=new THREE.Group();layer.name='vesti-missions';scene.add(layer);
 const geo={
  gem:new THREE.OctahedronGeometry(.34),ring:new THREE.TorusGeometry(1,.045,8,40),
  cone:new THREE.CylinderGeometry(0,1,1,12),cylinder:new THREE.CylinderGeometry(1,1,1,16),sphere:new THREE.SphereGeometry(1,10,8),
  box:new THREE.BoxGeometry(1,1,1),soil:new THREE.CylinderGeometry(1,1,.18,20)
 };
 const mat=(color,emissive=0)=>new THREE.MeshStandardMaterial({color,emissive,roughness:.65});
 const materials={gem:mat(0x65f5e7,0x167f81),teal:mat(0x58e1d1,0x0c6f67),gold:mat(0xffd165,0x805209),green:mat(0x91e4a2,0x176631),violet:mat(0xd0a0ff,0x6532b1),parcel:mat(0xba8954),ribbon:mat(0x7ddbc8),blue:mat(0x76c6ff,0x204d99),iron:mat(0x455e66),pot:mat(0xb76b4e),soil:mat(0x6e4a36),stem:mat(0x458e52),petal:mat(0xffaa99,0x42191b),center:mat(0xffcd59,0x553a0c),droplet:mat(0x70c7eb,0x16425b),dark:mat(0x202f41),cream:mat(0xe3cfaa),copper:mat(0xa96c3b),energy:mat(0x61f7b8,0x299e69),closed:mat(0xff766a,0x9e2520),beam:new THREE.MeshBasicMaterial({color:0xffe08c,transparent:true,opacity:.19,depthWrite:false})};
 const add=(parent,key,material,x,y,z,sx=1,sy=1,sz=1)=>{
  const o=new THREE.Mesh(geo[key],materials[material]);o.position.set(x,y,z);o.scale.set(sx,sy,sz);parent.add(o);return o;
 };
 const ring=(parent,material,r)=>{const o=add(parent,'ring',material,0,.048,0,r,r,1);o.rotation.x=-Math.PI/2;return o};
 let id=null,props=[],lastCount=-1,clock=0,lastCarrying=false,lastVariant='',refinery=null;
 function reset(){for(const p of props)layer.remove(p.group);if(refinery)layer.remove(refinery);refinery=null;props=[];id=null;lastCount=-1;clock=0;lastCarrying=false;lastVariant=''}
 function build(mission){
  reset();id=mission.id;
  props=mission.targets.map(p=>{
   const group=new THREE.Group();group.position.set(p.x,0,p.z);layer.add(group);
   const radius=missionRadius(mission),ground=ring(group,mission.mode==='crystals'?'teal':'gold',radius);
   const prop={group,ground,done:false,active:false};
   if(mission.mode==='crystals'){
    prop.gem=add(group,'gem','gem',0,.95,0,1,1.55,1);
    add(group,'cylinder','teal',0,.115,0,.24,.17,.24);
   }else if(portalMode(mission.mode)){
    prop.gate=new THREE.Group();group.add(prop.gate);
    for(const x of [-.85,.85]){
     add(prop.gate,'cylinder','iron',x,.88,0,.08,1.75,.08);
     add(prop.gate,'sphere','gold',x,1.82,0,.13,.13,.13);
    }
    prop.top=add(prop.gate,'box',mission.mode==='aurora'?'violet':'gold',0,1.81,0,1.7,.16,.18);
    prop.beam=add(group,'cylinder','beam',0,1.28,0,.13,2.5,.13);
    if(mission.rules===2){
     for(const x of [-1,1]){add(prop.gate,'box','dark',x,.12,0,.48,.24,.48);add(prop.gate,'box','violet',x,.92,0,.12,1.58,.17);add(prop.gate,'box','gold',x,1.84,0,.3,.16,.31)}
     const arch=add(prop.gate,'ring','violet',0,1.16,0,1.10,1.10,1);prop.arch=arch;
     prop.signal=add(prop.gate,'sphere','energy',0,2.04,0,.12,.12,.12);
     add(prop.gate,'box','iron',0,.045,0,2.16,.09,.40);
    }
   }else if(mission.mode==='fishing'){
    add(group,'cylinder','blue',0,.075,0,.48,.13,.48);
    prop.bobber=add(group,'sphere','gold',0,.58,0,.14,.14,.14);
    add(group,'cylinder','iron',0,.30,0,.045,.6,.045);
    prop.marker=add(group,'gem','blue',0,1.05,0,.7,1,.7);
    if(mission.rules===2){
     const dock=new THREE.Group();dock.rotation.y=Math.atan2(-5.9-p.x,-5.8-p.z);group.add(dock);
     for(let j=0;j<5;j++)add(dock,'box','cream',0,.095,j*.16-.24,1.03,.11,.145);
     for(const x of [-.48,.48]){add(dock,'cylinder','copper',x,.29,.40,.045,.49,.045);add(dock,'sphere','gold',x,.54,.4,.08,.08,.08)}
     add(group,'box','dark',.42,.24,-.18,.29,.35,.32);add(group,'box','blue',.42,.43,-.18,.33,.055,.36);
     prop.fish=add(dock,'sphere','blue',0,.06,.65,.12,.08,.24);add(dock,'cone','blue',0,.06,.84,.085,.20,.09).rotation.x=-Math.PI/2;
    }
   }else if(mission.mode==='delivery'){
    prop.parcel=new THREE.Group();group.add(prop.parcel);
    add(prop.parcel,'box','parcel',0,.37,0,.61,.62,.61);
    add(prop.parcel,'box','ribbon',0,.69,0,.13,.025,.63);
    add(prop.parcel,'box','ribbon',0,.37,.315,.13,.62,.025);
    prop.destination=new THREE.Group();group.add(prop.destination);
    add(prop.destination,'cylinder','teal',0,.14,0,.58,.24,.58);
    add(prop.destination,'gem','gold',0,1.0,0,.85,1.15,.85);
    if(mission.rules===2){
     add(prop.parcel,'box','dark',0,.055,0,.92,.11,.92);add(prop.parcel,'box','cream',0,.45,.326,.21,.16,.022);
     prop.scan=new THREE.Group();group.add(prop.scan);
     for(const x of [-.50,.50]){add(prop.scan,'box','dark',x,.54,0,.15,1.08,.24);add(prop.scan,'box','energy',x,.59,.14,.045,.78,.04)}
     add(prop.scan,'box','iron',0,1.12,0,1.25,.16,.26);prop.scanLine=add(prop.scan,'box','energy',0,.68,0,1.05,.028,.11);
     add(prop.scan,'box','dark',0,.055,0,1.38,.11,.80);
     add(prop.destination,'box','dark',0,.47,-.35,.96,.90,.34);add(prop.destination,'box','energy',0,.66,-.14,.55,.32,.04);
     add(prop.destination,'box','gold',0,.20,-.03,.7,.08,.14);
    }
   }else if(mission.mode==='drones'){
    prop.drone=new THREE.Group();group.add(prop.drone);prop.drone.position.y=1.12;
    add(prop.drone,'sphere','dark',0,0,0,.32,.17,.24);add(prop.drone,'box','blue',0,.09,.05,.32,.065,.24);
    add(prop.drone,'sphere','energy',0,-.03,.23,.075,.065,.05);prop.rotors=[];
    for(const x of [-1,1])for(const z of [-1,1]){
     const arm=add(prop.drone,'box','iron',x*.26,0,z*.24,.43,.055,.074);arm.rotation.y=-x*z*.70;
     add(prop.drone,'cylinder','dark',x*.43,.03,z*.36,.095,.14,.095);
     const rotor=new THREE.Group();rotor.position.set(x*.43,.13,z*.36);prop.drone.add(rotor);
     add(rotor,'box','gold',0,0,0,.44,.025,.055);add(rotor,'box','gold',0,0,0,.055,.025,.44);prop.rotors.push(rotor);
    }
    prop.pad=new THREE.Group();group.add(prop.pad);
    add(prop.pad,'cylinder','dark',0,.055,0,.70,.11,.70);ring(prop.pad,'energy',.58);add(prop.pad,'box','cream',0,.13,0,.65,.022,.075);add(prop.pad,'box','cream',0,.13,0,.075,.022,.65);prop.pad.visible=false;
   }else if(mission.mode==='mining'){
    add(group,'cylinder','dark',0,.09,0,.75,.16,.75);
    for(let i=0;i<6;i++){const a=i*2.399;const ore=add(group,'sphere',i%2?'iron':'copper',Math.cos(a)*.38,.25,Math.sin(a)*.38,.29,.3,.27);ore.rotation.y=a}
    prop.gem=add(group,'gem','gold',0,.61,0,1.25,1.35,1.1);
    for(let i=0;i<3;i++){const a=i*2.1;const c=add(group,'gem','blue',Math.cos(a)*.37,.48,Math.sin(a)*.37,.55,.9,.55);c.rotation.z=.23}
    prop.drill=new THREE.Group();group.add(prop.drill);
    add(prop.drill,'cylinder','dark',0,.78,0,.17,.32,.17);add(prop.drill,'cone','iron',0,.48,0,.13,.38,.13).rotation.x=Math.PI;
    prop.sparks=add(prop.drill,'ring','gold',0,.28,0,.35,.35,1);prop.sparks.rotation.x=Math.PI/2;prop.drill.visible=false;
   }else if(mission.mode==='repair'){
    add(group,'cylinder','dark',0,.09,0,.68,.18,.68);add(group,'box','iron',0,.69,0,.55,1.05,.55);
    add(group,'box','dark',0,.69,.31,.50,.60,.09);add(group,'box','energy',0,.76,.37,.36,.27,.035);
    for(const x of [-.235,.235])add(group,'cylinder','copper',x,1.26,0,.04,.54,.04);
    add(group,'cylinder','iron',0,1.45,0,.25,.13,.25);prop.core=add(group,'gem','violet',0,1.69,0,.65,.90,.65);
    prop.signalRing=ring(group,'teal',.68);prop.lights=[];
    for(let i=0;i<4;i++)prop.lights.push(add(group,'sphere',['gold','blue','violet','energy'][i],-.18+i*.12,.46,.37,.045,.045,.035));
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
  if(mission.mode==='mining'){
   refinery=new THREE.Group();refinery.name='vesti-refinery';refinery.position.set(0,0,2.6);layer.add(refinery);
   ring(refinery,'energy',1.35);
   add(refinery,'box','dark',0,.12,0,1.48,.24,1.18);
   add(refinery,'box','iron',0,.58,-.26,1.32,.88,.52);
   add(refinery,'box','energy',0,.80,.04,.73,.28,.055);
   for(const x of [-.48,.48]){add(refinery,'cylinder','copper',x,.85,-.34,.13,.85,.13);add(refinery,'sphere','gold',x,1.31,-.34,.14,.12,.14)}
   add(refinery,'box','cream',0,.37,.32,.75,.13,.42);
  }
 }
 function update(mission,dt=0,reduced=false,player=null){
  if(!mission){if(id!==null)reset();return}
  const fresh=id!==mission.id;if(fresh)build(mission);
  clock+=Math.max(0,Number.isFinite(dt)?dt:0);
  const variant=[mission.cargoStage,mission.oreHold,mission.skillTarget,mission.codeTarget].join(':');
  if(fresh||lastCount!==mission.count||lastCarrying!==mission.carrying||lastVariant!==variant||mission.finished){
   const active=new Set(availableTargets(mission).map(p=>p.id));
   for(const [i,p] of mission.targets.entries()){
    const o=props[i],wasDone=o.done;o.done=p.done;o.active=active.has(p.id);
    o.ground.material=p.done?materials.green:mission.mode==='crystals'?materials.teal:materials.gold;
    if(mission.mode==='crystals')o.group.visible=!p.done;
    if(portalMode(mission.mode)){o.gate.visible=o.active||p.done&&(mission.rules!==2||i>=mission.count-2);o.beam.visible=o.active;o.top.material=p.done?materials.green:mission.mode==='aurora'?materials.violet:materials.gold;o.ground.visible=o.active||p.done&&(mission.rules!==2||i>=mission.count-2)}
    if(mission.mode==='fishing'){o.marker.visible=!p.done;o.bobber.material=p.done?materials.green:materials.gold}
    if(mission.mode==='delivery'){
     o.group.visible=o.active;
     const delivery=mission.carrying&&o.active;
     const scan=delivery&&mission.cargoStage==='scan',dest=delivery&&!scan;
     o.group.position.set(scan?p.scanX:dest?p.dropX:p.x,0,scan?p.scanZ:dest?p.dropZ:p.z);
     o.parcel.visible=!delivery;o.destination.visible=dest;if(o.scan)o.scan.visible=scan;
    }
    if(mission.mode==='drones'){o.group.visible=o.active;o.pad.visible=o.active&&mission.carrying}
    if(mission.mode==='mining'){o.group.visible=!p.extracted&&!p.done;o.drill.visible=mission.skillTarget===p.id&&mission.castAt!==null;if(o.gem)o.gem.visible=!o.drill.visible}
    if(mission.mode==='repair'){o.group.visible=o.active||p.done;o.core.material=p.done?materials.green:materials.violet;o.ground.material=p.done?materials.green:materials.teal}
    if(mission.mode==='garden'){
     o.plant.scale.setScalar(p.done?1:.42);
     if(!fresh&&!wasDone&&p.done&&!reduced)o.waterUntil=clock+.9;
    }
   }
   lastCount=mission.count;lastCarrying=mission.carrying;lastVariant=variant;
  }
  for(const [i,o] of props.entries()){
   if(o.gem){o.gem.rotation.y=reduced?0:clock*1.45+i;o.gem.position.y=.95+(reduced?0:Math.sin(clock*2.8+i)*.12)}
   if(o.bobber){const timing=fishingTiming(mission);o.bobber.position.y=.58+(reduced?0:Math.sin(clock*(timing?.ready?12:3)+i)*.1);if(o.marker)o.marker.rotation.y=reduced?0:clock*.9}
   if(o.drone&&o.active){const p=mission.targets[i],pos=mission.carrying?{x:p.dropX,z:p.dropZ}:dronePosition(mission,p);
    o.group.position.set(pos.x,0,pos.z);
    o.drone.position.x=mission.carrying&&player?player.x-pos.x:0;o.drone.position.z=mission.carrying&&player?player.z-pos.z-.65:0;
    o.drone.position.y=1.16+(reduced?0:Math.sin(clock*3)*.085);
    o.rotors.forEach((r,j)=>{r.rotation.y=reduced?0:clock*(j%2?16:-16)});
   }
   if(o.signal){const open=gateOpen(mission,mission.targets[i]);o.signal.material=open?materials.energy:materials.closed;o.arch.material=open?materials.violet:materials.closed}
   if(o.scanLine&&o.scan?.visible)o.scanLine.position.y=reduced?.65:.65+Math.sin(clock*6)*.33;
   if(o.drill?.visible&&!reduced){o.drill.rotation.y=clock*10;o.sparks.scale.setScalar(.7+.3*Math.sin(clock*8))}
   if(o.core){o.core.rotation.y=reduced?0:clock*.8;const code=repairStatus(mission);if(o.active&&code?.show){const index=Math.min(code.code.length-1,Math.floor((mission.elapsed-mission.codeAt)*code.code.length/Math.max(.1,mission.elapsed-mission.codeAt+code.remaining)));o.lights.forEach((l,j)=>l.scale.setScalar(j===code.code[index]?.085:.045))}else o.lights.forEach(l=>l.scale.setScalar(.045))}
   if(o.drops){o.drops.visible=!reduced&&o.waterUntil>clock;o.drops.position.y=-(1-Math.max(0,o.waterUntil-clock)/.9)*.65}
  }
 }
 return {update,reset,layer,dispose(){reset();scene.remove(layer);for(const g of Object.values(geo))g.dispose();for(const m of Object.values(materials))m.dispose()}};
}

// The full-size fallback map and the little radar share the target positions.
export function drawMissionTargets(ctx,mission,x,z,unit){
 if(!mission)return;
 if(mission.rules===2){
  const active=availableTargets(mission);
  for(const p of active){
   const px=x(p.x),py=z(p.z),r=Math.max(3,unit*.50),open=mission.mode!=='aurora'||gateOpen(mission,p);
   ctx.beginPath();ctx.arc(px,py,Math.max(r+2,unit*missionRadius(mission)),0,Math.PI*2);ctx.strokeStyle=open?'#ffdc86':'#ff766a';ctx.lineWidth=2;ctx.stroke();
   ctx.fillStyle=p.refinery?'#8bffe7':open?'#ffcf72':'#ff766a';ctx.beginPath();ctx.arc(px,py,r,0,Math.PI*2);ctx.fill();
   if(unit>4){ctx.fillStyle='#203e43';ctx.font='bold '+Math.max(8,unit*.67)+'px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(p.refinery?'R':mission.mode==='aurora'?String(p.id+1):p.scan?'S':'+',px,py)}
  }
  return
 }
 const active=new Set(availableTargets(mission).map(p=>p.id));
 for(const p of mission.targets){
  if(mission.mode==='crystals'&&p.done)continue;
  if(portalMode(mission.mode)&&!active.has(p.id)&&!p.done)continue;
  if(mission.mode==='delivery'&&!active.has(p.id))continue;
  const point=mission.mode==='delivery'&&mission.carrying?{x:p.dropX,z:p.dropZ}:p;
  const px=x(point.x),py=z(point.z),r=Math.max(3,unit*.48);
  ctx.beginPath();ctx.arc(px,py,Math.max(r+2,unit*targetRadius(mission.mode)),0,Math.PI*2);
  ctx.strokeStyle=p.done?'#81e4a3':mission.mode==='crystals'?'#b1fff2':'#ffdc86';ctx.lineWidth=2;ctx.stroke();
  ctx.fillStyle=p.done?'#b2e9ad':mission.mode==='crystals'?'#aafbeb':'#ffd47b';
  if(mission.mode==='crystals'){ctx.beginPath();ctx.moveTo(px,py-r);ctx.lineTo(px+r,py);ctx.lineTo(px,py+r);ctx.lineTo(px-r,py);ctx.closePath();ctx.fill()}
  else{ctx.beginPath();ctx.arc(px,py,r,0,Math.PI*2);ctx.fill();if(portalMode(mission.mode)&&unit>4){ctx.fillStyle='#203e43';ctx.font='bold '+Math.max(9,unit*.67)+'px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(String(p.id+1),px,py)}}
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
