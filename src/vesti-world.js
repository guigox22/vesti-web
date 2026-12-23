// Original little Vesti home and dog built from reusable geometry.
// House, ground and pet are fixed objects in one world; the camera orbits them.
export function createVestiWorld(THREE,scene){
 const material=(color,roughness=.83)=>new THREE.MeshStandardMaterial({color,roughness});
 const unitBox=new THREE.BoxGeometry(1,1,1),sphere=new THREE.SphereGeometry(1,20,14),cylinder=new THREE.CylinderGeometry(1,1,1,24);
 const group=(parent,x=0,y=0,z=0)=>{const g=new THREE.Group();g.position.set(x,y,z);parent.add(g);return g};
 function shape(parent,geometry,mat,x,y,z,sx,sy,sz){
  const mesh=new THREE.Mesh(geometry,mat);mesh.position.set(x,y,z);mesh.scale.set(sx,sy,sz);parent.add(mesh);return mesh
 }
 const box=(p,m,x,y,z,w,h,d)=>shape(p,unitBox,m,x,y,z,w,h,d);
 const ell=(p,m,x,y,z,w,h,d)=>shape(p,sphere,m,x,y,z,w,h,d);
 const tube=(p,m,x,y,z,w,h,d=w)=>shape(p,cylinder,m,x,y,z,w,h,d);
 const oak=material(0x946d4e),plank=material(0xbfa384),wall=material(0xe8e0cb),trim=material(0xf5eee3),dark=material(0x364c50),green=material(0x699676),teal=material(0x527e79),cushion=material(0xe7bb80),rug=material(0xc8d7c8),line=material(0x9cafad),glass=material(0x82b5c7,.25);
 const indoor=group(scene);indoor.visible=false;
 box(indoor,plank,0,-.06,-.35,7.6,.12,6.1);
 for(let i=-7;i<=7;i++)box(indoor,oak,i*.50,-.003,-.35,.012,.006,6.1);
 const roomBack=group(indoor),rearWall=group(indoor),sideWalls=[],frontWall=group(indoor);
 // Rear wall, framed broad window, paneling and cosy living room.
 box(rearWall,wall,0,1.55,-3.32,7.6,3.1,.16);
 box(rearWall,trim,0,.10,-3.20,7.6,.20,.06);
 box(rearWall,oak,0,3.07,-3.20,7.6,.12,.08);
 const window=group(rearWall,.55,1.99,-3.185);
 box(window,trim,0,0,0,2.72,1.55,.10);box(window,glass,0,0,.06,2.54,1.38,.04);
 box(window,trim,0,0,.10,.065,1.42,.05);box(window,trim,0,0,.10,2.55,.065,.05);
 box(window,oak,0,-.78,.12,2.85,.09,.25);
 // Cutaway walls: the wall nearest the camera disappears, never its furniture.
 for(const sign of [-1,1]){
  const side=group(indoor,sign*3.72,0,-.35);sideWalls.push(side);
  box(side,wall,0,1.55,0,.16,3.1,6.1);
  box(side,trim,-sign*.11,.10,0,.06,.20,6.1);
  box(side,oak,-sign*.11,3.07,0,.08,.1,6.1);
  box(side,trim,-sign*.115,1.98,.3,.08,1.30,1.90);
  box(side,glass,-sign*.16,1.98,.3,.04,1.13,1.73);
  box(side,trim,-sign*.19,1.98,.3,.04,1.13,.06);
 }
 box(frontWall,wall,0,1.55,2.62,7.6,3.1,.16);
 box(frontWall,trim,0,.1,2.5,7.6,.20,.06);
 box(frontWall,oak,0,3.07,2.5,7.6,.10,.08);
 box(frontWall,trim,-1.70,1.05,2.5,1.15,2.10,.09);
 box(frontWall,teal,-1.70,1.05,2.44,.91,1.98,.06);
 ell(frontWall,cushion,-1.36,1.0,2.39,.035,.035,.025);
 // Couch to one side; low furniture leaves the central avatar unobscured.
 const couch=group(roomBack,-1.5,0,-2.25);
 box(couch,oak,0,.11,0,1.85,.20,.79);
 box(couch,teal,0,.38,0,1.9,.37,.88);
 box(couch,teal,0,.68,-.34,1.9,.53,.19);
 for(const s of [-1,1]){
  box(couch,teal,s*.87,.61,0,.22,.35,.89);
  box(couch,green,s*.40,.59,.06,.75,.15,.63);
 }
 const pillow=box(couch,cushion,.57,.86,-.25,.32,.32,.17);pillow.rotation.z=-.17;
 const pillow2=box(couch,trim,-.58,.83,-.23,.34,.32,.17);pillow2.rotation.z=.18;
 // Carpet with a double accent border, table, lamp and plants.
 box(indoor,rug,0,.006,-.55,3.3,.018,2.7);
 for(const s of [-1,1]){box(indoor,line,s*1.58,.017,-.55,.055,.009,2.6);box(indoor,line,0,.017,-.55+s*1.27,3.14,.009,.055)}
 const table=group(roomBack,1.55,0,-1.9);
 tube(table,oak,0,.42,0,.39,.09);for(let i=0;i<3;i++){const a=i*Math.PI*2/3;tube(table,dark,Math.cos(a)*.23,.205,Math.sin(a)*.23,.035,.41)}
 box(table,trim,-.08,.49,0,.23,.055,.26);box(table,cushion,-.08,.53,0,.19,.035,.22);
 const lamp=group(roomBack,2.75,0,-2.6);tube(lamp,dark,0,.025,0,.22,.05);tube(lamp,dark,0,.72,0,.035,1.4);shape(lamp,new THREE.CylinderGeometry(.24,.39,.42,32),cushion,0,1.46,0,1,1,1);
 function plant(parent,x,z){
  const p=group(parent,x,0,z);shape(p,new THREE.CylinderGeometry(.20,.15,.34,20),trim,0,.17,0,1,1,1);
  tube(p,oak,0,.337,0,.18,.02);tube(p,green,0,.63,0,.025,.65);
  for(let i=0;i<7;i++){const angle=i*2.39,y=.50+(i%4)*.16;const leaf=ell(p,green,Math.cos(angle)*.16,y,Math.sin(angle)*.16,.085,.21,.065);leaf.rotation.z=(i%2?1:-1)*.50;leaf.rotation.y=angle}
 }
 plant(roomBack,-2.85,-2.4);
 // Earned décor: a complete crystal planter, not a cosmetic flag only.
 const rewardPlant=group(roomBack,1.05,0,-1.95);rewardPlant.visible=false;
 const crystalMat=material(0x79d9ca,.28);crystalMat.emissive?.set(0x235e52);
 const gold=material(0xd1aa68,.42);
 tube(rewardPlant,gold,0,.09,0,.15,.18);
 tube(rewardPlant,dark,0,.184,0,.145,.018);
 for(let i=0;i<5;i++){
  const angle=i*2.4;const crystal=shape(rewardPlant,new THREE.OctahedronGeometry(1),crystalMat,Math.cos(angle)*.075,.29+(i%3)*.055,Math.sin(angle)*.075,.065,.17+(i%3)*.025,.065);crystal.rotation.z=Math.sin(angle)*.25;
 }
 // Additional earned décor, all anchored to the room rather than the avatar.
 const moonLamp=group(roomBack,2.62,0,-1.47);moonLamp.visible=false;
 const moonBlue=material(0x9cd9ff,.32);moonBlue.emissive?.set(0x305eae);
 tube(moonLamp,dark,0,.05,0,.24,.10);
 tube(moonLamp,gold,0,.38,0,.032,.68);
 ell(moonLamp,moonBlue,0,.88,0,.29,.29,.29);
 for(let i=0;i<5;i++){const a=i*2.4;ell(moonLamp,trim,Math.cos(a)*.16,.89+Math.sin(a)*.10,.24,.035,.045,.027)}
 const fishTank=group(roomBack,2.23,0,-2.16);fishTank.visible=false;
 box(fishTank,oak,0,.34,0,.92,.68,.42);
 const aquarium=material(0x74bbcf,.32);aquarium.transparent=true;aquarium.opacity=.35;aquarium.depthWrite=false;
 box(fishTank,aquarium,0,.96,0,.88,.55,.39);
 box(fishTank,trim,0,.68,0,.94,.06,.45);box(fishTank,teal,0,1.25,0,.94,.06,.45);
 const fish=[];
 const orangeFish=material(0xeaa848,.45),coral=material(0xef929a,.6);
 for(let i=0;i<3;i++){const f=group(fishTank,-.20+i*.20,.88+i*.08,0);fish.push(f);
  ell(f,orangeFish,0,0,0,.080,.046,.025);ell(f,coral,-.076,0,0,.044,.055,.018);ell(f,dark,.049,.012,.022,.01,.01,.008)}
 for(let i=0;i<5;i++)ell(fishTank,coral,-.3+i*.15,.74,0,.032,.08+(i%2)*.045,.045);
 const auroraTrophy=group(roomBack,-.42,.60,-2.23);auroraTrophy.visible=false;
 box(auroraTrophy,dark,0,.055,0,.26,.11,.26);tube(auroraTrophy,gold,0,.14,0,.085,.13);
 const trophyGem=shape(auroraTrophy,new THREE.OctahedronGeometry(1),crystalMat,0,.36,0,.14,.25,.14);
 const trophyTip=shape(auroraTrophy,new THREE.OctahedronGeometry(1),moonBlue,0,.65,0,.075,.10,.075);
 // A small picture and shelf.
 box(roomBack,oak,-2.05,1.93,-3.07,.75,.75,.10);box(roomBack,trim,-2.05,1.93,-3.005,.65,.65,.03);
 ell(roomBack,green,-2.05,1.98,-2.975,.25,.19,.015);ell(roomBack,cushion,-1.94,2.10,-2.958,.075,.075,.015);
 // Compact garden cabin, kept behind the player and off centre. The landscape
 // remains the live weather background; this facade is the entrance.
 const outdoor=group(scene,3.25,0,-3.65);outdoor.scale.setScalar(1.55);
 box(outdoor,oak,0,.78,0,2.15,1.56,1.65);box(outdoor,trim,0,.05,0,2.35,.10,1.83);
 for(let i=1;i<=7;i++)box(outdoor,plank,0,i*.20,.834,2.13,.024,.012);
 for(const s of [-1,1]){const roof=box(outdoor,dark,s*.58,1.77,0,1.37,.13,1.91);roof.rotation.z=-s*.42;}
 const triangle=new THREE.Shape();triangle.moveTo(-1.075,0);triangle.lineTo(1.075,0);triangle.lineTo(0,.48);triangle.closePath();
 shape(outdoor,new THREE.ExtrudeGeometry(triangle,{depth:1.65,bevelEnabled:false}),oak,0,1.56,-.825,1,1,1);
 box(outdoor,trim,-.55,.63,.85,.67,1.26,.08);box(outdoor,teal,-.55,.62,.91,.52,1.15,.06);ell(outdoor,cushion,-.38,.62,.955,.035,.035,.025);
 box(outdoor,trim,.49,.91,.85,.78,.70,.08);box(outdoor,glass,.49,.91,.90,.65,.58,.04);box(outdoor,trim,.49,.91,.94,.04,.61,.04);box(outdoor,trim,.49,.91,.94,.67,.04,.04);
 box(outdoor,plank,-.55,.045,1.02,.86,.09,.32);plant(outdoor,1.25,.75);
 // Side and rear windows make the cabin complete from all viewing angles.
 for(const sign of [-1,1]){
  box(outdoor,trim,sign*1.087,.89,0,.08,.73,.85);box(outdoor,glass,sign*1.135,.89,0,.035,.59,.70);
  box(outdoor,trim,sign*1.16,.89,0,.035,.63,.04);box(outdoor,trim,sign*1.16,.89,0,.035,.04,.72);
 }
 box(outdoor,trim,0,.89,-.845,1.03,.72,.08);box(outdoor,glass,0,.89,-.895,.87,.59,.035);box(outdoor,trim,0,.89,-.92,.04,.61,.035);
 // Small original puppy: expressive face, floppy ears, four limbs and
 // articulated wagging tail. No separate asset downloads or skeletons.
 const pet=group(scene,.85,0,.38);pet.rotation.y=-.20;
 const fur=material(0xbc8758),lightFur=material(0xf3dfbf),earFur=material(0x79533e),noseMat=material(0x28282b,.4),eyeMat=material(0x17181c,.28),white=material(0xffffff),collar=material(0x60a39a),tag=material(0xf2c465,.4);
 const shadow=shape(pet,new THREE.CircleGeometry(.25,32),new THREE.MeshBasicMaterial({color:0x1e2b27,transparent:true,opacity:.18,depthWrite:false}),0,.006,0,1,1,.74);shadow.rotation.x=-Math.PI/2;
 const dog=group(pet),torso=group(dog,0,.265,-.035);
 ell(torso,fur,0,0,0,.136,.145,.229);ell(torso,lightFur,0,-.015,.135,.115,.115,.12);
 const paws=[];
 for(const s of [-1,1])for(const f of [-1,1]){
  const leg=group(dog,s*.095,.20,f*.13-.035);paws.push(leg);
  ell(leg,fur,0,-.068,0,.057,.104,.06);ell(leg,lightFur,0,-.155,.026,.061,.044,.081);
 }
 const neck=group(dog,0,.36,.135);ell(neck,fur,0,-.02,-.012,.104,.109,.098);
 tube(neck,collar,0,-.036,0,.105,.043);ell(neck,tag,0,-.065,.10,.027,.034,.011);
 const head=group(neck,0,.09,.024);ell(head,fur,0,.025,0,.161,.15,.141);
 ell(head,lightFur,0,-.018,.105,.103,.076,.080);ell(head,noseMat,0,.006,.169,.04,.027,.023);
 const mouth=ell(head,noseMat,0,-.045,.16,.041,.012,.014);
 const ears=[];
 for(const s of [-1,1]){
  const e=group(head,s*.135,.055,-.01);ears.push(e);const flop=ell(e,earFur,s*.026,-.070,.003,.062,.123,.050);flop.rotation.z=s*.24;
  ell(head,lightFur,s*.079,.05,.103,.053,.058,.044);
  ell(head,eyeMat,s*.079,.052,.137,.024,.028,.015);ell(head,white,s*.084,.062,.148,.008,.008,.004);
  ell(head,earFur,s*.081,.094,.110,.036,.012,.015);
 }
 const tail=group(torso,0,.05,-.17);const tuft=ell(tail,fur,0,.084,-.056,.049,.116,.048);tuft.rotation.x=-.52;
 ell(tail,lightFur,0,.158,-.096,.045,.055,.048);
 // The cabin sits on a solid dry plot. The water is physically separate.
 const garden=group(scene),grass=material(0x73a477),meadow=material(0x87b180),path=material(0xd4be96),shore=material(0xb4c09a),water=material(0x5798ae,.28),bark=material(0x76604b),leaves=material(0x427758),leafLight=material(0x78a86b),hill=material(0x749584),distant=material(0x8da9ad);
 box(garden,grass,0,-.16,0,72,.32,72);
 const flat=(mat,x,z,rx,rz,y=.008)=>{const o=shape(garden,new THREE.CircleGeometry(1,64),mat,x,y,z,rx,rz,1);o.rotation.x=-Math.PI/2;return o};
 flat(meadow,1.5,-.9,7.0,5.6,.002);
 // The pond is a separate shoreline at the left rear, not under the cabin.
 flat(shore,-6.5,-6.5,3.45,2.60,.010);flat(water,-6.5,-6.5,3.19,2.36,.016);
 for(let i=0;i<8;i++){const a=i*Math.PI/4;ell(garden,shore,-6.5+Math.cos(a)*3.24,.10,-6.5+Math.sin(a)*2.37,.30,.15,.24)}
 // Foundation, gravel path, stepping stones and contact shadows.
 flat(path,3.25,-3.65,2.06,1.64,.015);
 const shadowMat=new THREE.MeshBasicMaterial({color:0x23392c,transparent:true,opacity:.20,depthWrite:false});
 flat(shadowMat,3.25,-3.65,1.89,1.37,.019);
 for(let i=0;i<10;i++){const t=i/9,x=2.42*(1-t)-.22*t,z=-1.93+4.1*t;flat(path,x,z,.42,.28,.021)}
 function tree(x,z,h){
  tube(garden,bark,x,h*.31,z,.14*h,h*.62,.14*h);
  ell(garden,leaves,x,h*.77,z,.35*h,.48*h,.35*h);ell(garden,leafLight,x-.18*h,h*.91,z+.08*h,.25*h,.33*h,.25*h);
  ell(garden,leaves,x+.18*h,h*.76,z-.10*h,.26*h,.31*h,.25*h);flat(shadowMat,x,z,.39*h,.30*h,.013)
 }
 for(const [x,z,h] of [[-4,-2.9,2.8],[6.6,-4.5,3.1],[5.8,3.6,2.6],[-5.1,3.2,3.0],[-9.5,-1,3.5],[9.8,-10,4.1],[-10.2,-9,3.6],[0,-10.5,3.4],[9.5,7,3.4],[-8,8,3.1]])tree(x,z,h);
 // A 360-degree distant horizon with gentle hills. No camera-facing layer.
 for(let i=0;i<18;i++){const a=i*2*Math.PI/18,rr=27+(i%3)*2;ell(garden,i%2?hill:distant,Math.sin(a)*rr,-.6,Math.cos(a)*rr,6+(i%4),4.5+(i%5)*.9,6+(i%3))}
 const blossom=material(0xe9c480);
 for(let i=0;i<22;i++){const a=i*2.399,x=3.25+Math.cos(a)*(2.0+(i%3)*.15),z=-3.65+Math.sin(a)*1.6;if(z>-2.1&&Math.abs(x-2.4)<.78)continue;ell(garden,leaves,x,.10,z,.16,.10,.12);ell(garden,blossom,x,.19,z,.068,.065,.068)}
 // Contact shadow on the floor remains at the pet's ground position.
 function view(camera){
  if(!indoor.visible)return;
  const p=camera.position;rearWall.visible=p.z>=-3.32;frontWall.visible=p.z<=2.62;
  sideWalls[0].visible=p.x>=-3.72;sideWalls[1].visible=p.x<=3.72;
 }
 let elapsed=0,joy=-1;
 const coats={sable:[0xbc8758,0xf3dfbf,0x79533e],cream:[0xe2c69a,0xfff0d5,0xc2a275],charcoal:[0x595d60,0xd6d7d7,0x33383c]};
 function apply(value){
  pet.position.y=value.place==='indoor'?.025:0;indoor.visible=value.place==='indoor';outdoor.visible=!indoor.visible;garden.visible=outdoor.visible;
  const equipped=value.progress?.equipped||[];
  rewardPlant.visible=equipped.includes('crystalPlant');
  moonLamp.visible=equipped.includes('moonLamp');fishTank.visible=equipped.includes('fishTank');auroraTrophy.visible=equipped.includes('auroraTrophy');
  rug.color.set(equipped.includes('neonRug')?0x51437f:equipped.includes('sunsetRug')?0xc97d50:0xc8d7c8);
  line.color.set(equipped.includes('neonRug')?0xc38cff:equipped.includes('sunsetRug')?0xf3ce89:0x9cafad);line.emissive?.set(equipped.includes('neonRug')?0x5f268e:0x000000);
  const colors=coats[value.petCoat]||coats.sable;[fur,lightFur,earFur].forEach((m,i)=>m.color.set(colors[i]));
 }
 function update(dt){
  elapsed+=Math.min(.05,Math.max(0,dt));if(joy>=0){joy+=dt;if(joy>2.5)joy=-1}
  const happy=joy>=0?Math.sin(Math.PI*joy/2.5)**2:0;
  if(fishTank.visible)fish.forEach((f,i)=>{f.position.x=Math.sin(elapsed*(.7+i*.15)+i*2.3)*.30;f.rotation.y=Math.cos(elapsed*(.7+i*.15)+i*2.3)<0?Math.PI:0});
  if(auroraTrophy.visible){trophyGem.rotation.y=elapsed*.45;trophyTip.rotation.y=-elapsed*.65}
  torso.scale.y=1+.025*Math.sin(elapsed*2.4);
  tail.rotation.y=Math.sin(elapsed*(happy>0?12:4.6))*(.30+.52*happy);
  head.rotation.y=.13*Math.sin(elapsed*.85);head.rotation.z=.08*Math.sin(elapsed*1.4)+.12*happy;head.rotation.x=.065*Math.sin(elapsed*1.5)-.10*happy;
  dog.position.y=.10*happy*Math.abs(Math.sin(elapsed*8));
  ears.forEach((e,i)=>e.rotation.z=(i?1:-1)*(.08*Math.sin(elapsed*3)+.18*happy));
  paws.forEach((leg,i)=>leg.rotation.x=.09*happy*Math.sin(elapsed*8+i*Math.PI/2));
  mouth.scale.y=.012+.009*happy;
 }
 return {apply,update,view,objects:{indoor,outdoor,pet,garden,rearWall,frontWall,sideWalls,moonLamp,fishTank,auroraTrophy},interact(){if(joy<0)joy=0;return true}};
}
