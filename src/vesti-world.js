import {createEstateVisuals} from './estate-visuals.js?v=36';
import {normalizeLand,garageStage,HOME_POND,pondSize,HOME_TREES,EXTRA_TREES,GARAGE,FIELD_FENCES} from './home-land.js?v=36';
import {hasDog,normalizeWorld} from './world-state.js?v=36';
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
 const cabinWall=material(0x946d4e),cabinRoof=material(0x364c50),cabinTrim=material(0xf5eee3);
 box(outdoor,cabinWall,0,.78,0,2.15,1.56,1.65);box(outdoor,cabinTrim,0,.05,0,2.35,.10,1.83);
 for(let i=1;i<=7;i++)box(outdoor,plank,0,i*.20,.834,2.13,.024,.012);
 for(const s of [-1,1]){const roof=box(outdoor,cabinRoof,s*.58,1.77,0,1.37,.13,1.91);roof.rotation.z=-s*.42;}
 const triangle=new THREE.Shape();triangle.moveTo(-1.075,0);triangle.lineTo(1.075,0);triangle.lineTo(0,.48);triangle.closePath();
 shape(outdoor,new THREE.ExtrudeGeometry(triangle,{depth:1.65,bevelEnabled:false}),cabinWall,0,1.56,-.825,1,1,1);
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
 const bodyFur=ell(torso,fur,0,0,0,.136,.145,.229);ell(torso,lightFur,0,-.015,.135,.115,.115,.12);
 const paws=[];
 for(const s of [-1,1])for(const f of [-1,1]){
  const leg=group(dog,s*.095,.20,f*.13-.035);paws.push(leg);
  ell(leg,fur,0,-.068,0,.057,.104,.06);ell(leg,lightFur,0,-.155,.026,.061,.044,.081);
 }
 const neck=group(dog,0,.36,.135);ell(neck,fur,0,-.02,-.012,.104,.109,.098);
 tube(neck,collar,0,-.036,0,.105,.043);ell(neck,tag,0,-.065,.10,.027,.034,.011);
 const head=group(neck,0,.09,.024);const skull=ell(head,fur,0,.025,0,.161,.15,.141);
 const muzzle=ell(head,lightFur,0,-.018,.105,.103,.076,.080),nose=ell(head,noseMat,0,.006,.169,.04,.027,.023);
 const mouth=ell(head,noseMat,0,-.045,.16,.041,.012,.014);
 const ears=[],flops=[],points=[],fluff=[],spots=[];
 for(const s of [-1,1]){
  const e=group(head,s*.135,.055,-.01);ears.push(e);const flop=ell(e,earFur,s*.026,-.070,.003,.062,.123,.050);flop.rotation.z=s*.24;flops.push(flop);
  const pointed=shape(e,new THREE.CylinderGeometry(0,1,1,12),earFur,s*.007,.093,-.004,.065,.192,.065);points.push(pointed);
  const inner=shape(e,new THREE.CylinderGeometry(0,1,1,12),lightFur,s*.007,.093,.025,.043,.119,.026);points.push(inner);
  ell(head,lightFur,s*.079,.05,.103,.053,.058,.044);
  ell(head,eyeMat,s*.079,.052,.137,.024,.028,.015);ell(head,white,s*.084,.062,.148,.008,.008,.004);
  ell(head,earFur,s*.081,.094,.110,.036,.012,.015);
 }
 // Distinct coats, head shapes, ears, snouts, paws and body proportions.
 // Fluffy breeds have brow and ear-side fur deliberately behind the eyes.
 for(let i=0;i<12;i++){const side=i%2?1:-1,top=i<6;
  const x=top?(i-2.5)*.043:side*.138,y=top?.146+Math.sin(i*.6)*.014:-.045+Math.floor((i-6)/2)*.072,z=top?-.015: -.036;
  fluff.push(ell(head,i%3?fur:lightFur,x,y,z,.055,.063,.056))
 }
 for(let i=0;i<12;i++){const a=i*2.399,z=-.17+i/11*.34,r=Math.sqrt(1-(z/.229)**2);
  const spot=ell(torso,earFur,Math.cos(a)*.136*r,Math.sin(a)*.145*r,z,.008,.032,.042);spot.rotation.z=a;spots.push(spot)
 }
 const tail=group(torso,0,.05,-.17);const tuft=ell(tail,fur,0,.084,-.056,.049,.116,.048);tuft.rotation.x=-.52;
 ell(tail,lightFur,0,.158,-.096,.045,.055,.048);
 // The cabin sits on a solid dry plot. The water is physically separate.
 const garden=group(scene),grass=material(0x73a477),meadow=material(0x87b180),path=material(0xd4be96),shore=material(0xb4c09a),water=material(0x5798ae,.28),bark=material(0x76604b),leaves=material(0x427758),leafLight=material(0x78a86b),hill=material(0x749584),distant=material(0x8da9ad);
 box(garden,grass,0,-.16,0,72,.32,72);
 const flat=(mat,x,z,rx,rz,y=.008)=>{const o=shape(garden,new THREE.CircleGeometry(1,64),mat,x,y,z,rx,rz,1);o.rotation.x=-Math.PI/2;return o};
 flat(meadow,1.5,-.9,7.0,5.6,.002);
 // The pond is a separate shoreline at the left rear, not under the cabin.
 const pondBank=flat(shore,HOME_POND.x,HOME_POND.z,3.45,2.60,.010),pondWater=flat(water,HOME_POND.x,HOME_POND.z,3.19,2.36,.016),pondStones=[];
 for(let i=0;i<8;i++){const a=i*Math.PI/4;pondStones.push(ell(garden,shore,HOME_POND.x+Math.cos(a)*3.24,.10,HOME_POND.z+Math.sin(a)*2.37,.30,.15,.24))}
 const pondExtras=[group(garden),group(garden),group(garden)],rock=material(0x8d9990),reed=material(0x59874d),lily=material(0xc879a1);
 for(let i=0;i<12;i++){const a=i*Math.PI/6;ell(pondExtras[0],rock,HOME_POND.x+Math.cos(a)*3.67,.13,HOME_POND.z+Math.sin(a)*2.68,.25,.16,.19)}
 // The decorative pier ends on the shore; water remains non-walkable.
 for(let i=0;i<8;i++)box(pondExtras[1],oak,-3.44+i*.15,.11,-6.5,.135,.15,.95);
 for(const x of [-3.5,-2.45])for(const z of [-6.95,-6.05])tube(pondExtras[1],oak,x,.20,z,.045,.40);
 for(let i=0;i<13;i++){const a=i*2.39,x=HOME_POND.x+Math.cos(a)*3.3,z=HOME_POND.z+Math.sin(a)*2.3;const pad=ell(pondExtras[2],reed,x,.05,z,.22,.025,.16);pad.rotation.y=a;ell(pondExtras[2],lily,x,.09,z,.076,.045,.076)}
 for(let i=0;i<10;i++){const a=i*.52,x=HOME_POND.x+Math.cos(a)*4.13,z=HOME_POND.z+Math.sin(a)*2.98;for(let j=0;j<3;j++)tube(pondExtras[2],reed,x+j*.055,.26+j*.03,z,.025,.50+j*.07)}
 // Foundation, gravel path, stepping stones and contact shadows.
 flat(path,3.25,-3.65,2.06,1.64,.015);
 const shadowMat=new THREE.MeshBasicMaterial({color:0x23392c,transparent:true,opacity:.20,depthWrite:false});
 flat(shadowMat,3.25,-3.65,1.89,1.37,.019);
 for(let i=0;i<10;i++){const t=i/9,x=2.42*(1-t)-.22*t,z=-1.93+4.1*t;flat(path,x,z,.42,.28,.021)}
 function tree(x,z,h){
  const g=group(garden,x,0,z);tube(g,bark,0,h*.31,0,.14*h,h*.62,.14*h);
  ell(g,leaves,0,h*.77,0,.35*h,.48*h,.35*h);ell(g,leafLight,-.18*h,h*.91,.08*h,.25*h,.33*h,.25*h);
  ell(g,leaves,.18*h,h*.76,-.10*h,.26*h,.31*h,.25*h);const shade=shape(g,new THREE.CircleGeometry(1,32),shadowMat,0,.013,0,.39*h,.30*h,1);shade.rotation.x=-Math.PI/2;return g
 }
 const trees=HOME_TREES.map(([x,z,h])=>tree(x,z,h)),mainTree=trees[0],newTrees=EXTRA_TREES.map(([x,z,h])=>tree(x,z,h));
 const treeFlowers=group(mainTree),treeFruit=group(mainTree),flower=material(0xf1abe0),apple=material(0xdc694a);
 for(let i=0;i<15;i++){const a=i*2.4,y=1.85+(i%4)*.23,x=Math.cos(a)*.76,z=Math.sin(a)*.71;ell(treeFlowers,flower,x,y,z,.12,.10,.12)}
 for(let i=0;i<12;i++){const a=i*2.4;ell(treeFruit,apple,Math.cos(a)*.78,1.87+(i%3)*.25,Math.sin(a)*.73,.095,.095,.095)}
 // A 360-degree distant horizon with gentle hills. No camera-facing layer.
 for(let i=0;i<18;i++){const a=i*2*Math.PI/18,rr=27+(i%3)*2;ell(garden,i%2?hill:distant,Math.sin(a)*rr,-.6,Math.cos(a)*rr,6+(i%4),4.5+(i%5)*.9,6+(i%3))}
 const blossom=material(0xe9c480);
 for(let i=0;i<22;i++){const a=i*2.399,x=3.25+Math.cos(a)*(2.0+(i%3)*.15),z=-3.65+Math.sin(a)*1.6;if(z>-2.1&&Math.abs(x-2.4)<.78)continue;ell(garden,leaves,x,.10,z,.16,.10,.12);ell(garden,blossom,x,.19,z,.068,.065,.068)}
 // Actual visible construction stages, kept in world coordinates.
 const houseStages=[group(outdoor),group(outdoor),group(outdoor)],fenceStages=[group(garden),group(garden),group(garden)],garageStages=[group(garden),group(garden)];
 const lampGlow=material(0xffd47d,.35);lampGlow.emissive?.set(0x8c4b14);
 const porch=houseStages[0];box(porch,plank,0,.065,1.15,2.20,.13,.75);
 for(const k of [-1,1]){box(porch,oak,k*.97,.73,1.37,.10,1.35,.10);box(porch,trim,k*.96,1.35,1.37,.14,.13,.14);box(porch,dark,k*.96,1.43,1.37,.23,.09,.23);ell(porch,lampGlow,k*.96,1.30,1.37,.09,.12,.09);plant(porch,k*.75,1.4)}
 box(porch,cabinRoof,0,1.45,1.15,2.25,.12,.75);
 const chalet=houseStages[1];for(const k of [-1,1]){box(chalet,trim,k*1.03,.82,.856,.11,1.54,.12);box(chalet,trim,k*1.08,.36,0,.10,.13,1.75)}
 box(chalet,trim,.49,.51,.97,.88,.12,.17);box(chalet,oak,.49,.42,1.02,.88,.16,.22);for(let i=0;i<5;i++){ell(chalet,green,.18+i*.15,.53,1.02,.12,.09,.10);ell(chalet,flower,.18+i*.15,.62,1.03,.065,.05,.06)}
 const manor=houseStages[2];box(manor,trim,0,.11,1.28,2.32,.12,.92);box(manor,trim,0,1.56,.86,2.17,.10,.15);box(manor,trim,0,.18,.86,2.14,.11,.14);
 for(const k of [-1,1]){box(manor,trim,k*.98,.47,1.64,.10,.67,.10);box(manor,trim,k*.98,.81,1.35,.10,.10,.55)}
 box(manor,cabinWall,.72,1.99,-.37,.22,.64,.25);box(manor,trim,.72,2.31,-.37,.31,.08,.34);
 const fenceWood=material(0xac8052),fenceWhite=material(0xe9ddc6);
 for(const f of FIELD_FENCES){
  const alongX=f.w>f.d,length=alongX?f.w:f.d,posts=Math.max(2,Math.ceil(length/.65)+1);
  for(const stage of [0,1]){
   const g=fenceStages[stage],mat=stage?fenceWhite:fenceWood;
   for(let i=0;i<posts;i++){const t=(i/(posts-1)-.5)*length;box(g,mat,f.x+(alongX?t:0),.49,f.z+(alongX?0:t),.12,.98,.12)}
   for(const y of [.34,.73])box(g,mat,f.x,y,f.z,alongX?length:.08,.085,alongX?.08:length);
  }
 }
 for(let i=0;i<9;i++){const x=9.0+i*.33,z=8.05;ell(fenceStages[1],green,x,.15,z,.20,.18,.15);ell(fenceStages[1],i%2?flower:blossom,x,.31,z,.095,.08,.09)}
 for(const x of [4.3,4.94]){box(fenceStages[2],fenceWhite,x,1.07,5.95,.105,2.14,.105);for(let i=0;i<5;i++)ell(fenceStages[2],green,x+.09*Math.sin(i),.4+.35*i,5.95,.18,.19,.16)}
 box(fenceStages[2],fenceWhite,4.62,2.13,5.95,.84,.12,.13);
 const gx=GARAGE.x,gz=GARAGE.z,gw=GARAGE.w,gd=GARAGE.d,g1=garageStages[0],g2=garageStages[1];
 box(g1,material(0x9da6a0),gx,.035,gz,gw,.07,gd);box(g1,path,gx,.012,gz+gd/2+.42,gw,.024,.85);
 for(const sx of [-1,1])for(const sz of [-1,1])box(g1,oak,gx+sx*(gw/2-.13),1.15,gz+sz*(gd/2-.13),.18,2.30,.18);
 box(g1,cabinRoof,gx,2.37,gz,gw+.24,.17,gd+.24);
 for(const sx of [-1,1])box(g2,cabinWall,gx+sx*(gw/2-.13),1.1,gz,.17,2.13,gd);
 box(g2,cabinWall,gx,1.10,gz-gd/2+.13,gw,2.13,.17);box(g2,trim,gx,2.1,gz+gd/2-.05,gw,.22,.15);
 for(const sx of [-1,1])ell(g2,lampGlow,gx+sx*.98,1.95,gz+gd/2,.10,.10,.07);
 const petComfort=group(scene,1.55,0,.38),petLuxury=group(scene,1.48,0,.98);
 ell(petComfort,oak,0,.09,0,.32,.09,.24);ell(petComfort,teal,0,.15,0,.28,.065,.20);
 tube(petComfort,metalForPet(),-.44,.055,.04,.10,.11);tube(petComfort,glass,-.44,.114,.04,.081,.009);
 function metalForPet(){return material(0xd1a86f,.42)}
 ell(petLuxury,blossom,0,.10,0,.09,.09,.09);ell(petLuxury,flower,.14,.08,.04,.07,.07,.07);
 // Contact shadow on the floor remains at the pet's ground position.
 function view(camera){
  if(!indoor.visible)return;
  const p=camera.position;rearWall.visible=p.z>=-3.32;frontWall.visible=p.z<=2.62;
  sideWalls[0].visible=p.x>=-3.72;sideWalls[1].visible=p.x<=3.72;
 }
 const estate=createEstateVisuals(THREE,{garden,indoor,rearWall,mainTree,pet,head,torso,group,shape,box,ell,tube,material});
 // The original ornamental tree variations are fixed scenery assets now.
 for(const [index,variant] of [[4,4],[5,6],[6,7],[7,8],[8,9],[9,10]]){const detail=group(trees[index]);detail.scale.setScalar(HOME_TREES[index][2]/2.8);estate.decorateTree(detail,variant)}
 let elapsed=0,joy=-1,breed='mixed';
 const coats={sable:[0xbc8758,0xf3dfbf,0x79533e],cream:[0xe2c69a,0xfff0d5,0xc2a275],charcoal:[0x595d60,0xd6d7d7,0x33383c]};
 function apply(value){
  value=normalizeWorld(value);pet.position.y=value.place==='indoor'?.025:0;indoor.visible=value.place==='indoor';garden.visible=!indoor.visible;
  const land=normalizeLand(value.land),g=garageStage(land);outdoor.visible=!indoor.visible&&land.house<4;pet.visible=hasDog(value);
  estate.apply(land,value.place);
  collar.color.set(0x60a39a);
  // Habitat furniture is independent of unlocking or choosing a dog.
  petComfort.visible=land.pet>=2;petLuxury.visible=land.pet>=3;
  houseStages.forEach((g,i)=>g.visible=land.house<4&&land.house>i);
  cabinWall.color.set(land.house>=3?0xb89e7d:land.house>=2?0xba825b:0x946d4e);
  cabinRoof.color.set(land.house>=3?0x38555b:land.house>=2?0x31575e:0x364c50);cabinTrim.color.set(land.house>=2?0xfff4d9:0xf5eee3);
  mainTree.scale.setScalar(1);treeFlowers.visible=true;treeFruit.visible=true;newTrees.forEach(t=>t.visible=false);
  const size=pondSize(land);pondBank.scale.set(size.rx+.26,size.rz+.24,1);pondWater.scale.set(size.rx,size.rz,1);
  pondStones.forEach((o,i)=>{const a=i*Math.PI/4;o.position.x=HOME_POND.x+Math.cos(a)*(size.rx+.05);o.position.z=HOME_POND.z+Math.sin(a)*(size.rz+.01)});
  pondExtras.forEach((g,i)=>g.visible=land.pond>i);fenceStages[0].visible=land.field===1;fenceStages[1].visible=land.field>=2;fenceStages[2].visible=land.field>=3;
  garageStages.forEach((root,i)=>root.visible=g<3&&g>i);
  const equipped=value.progress?.equipped||[];
  rewardPlant.visible=equipped.includes('crystalPlant');
  moonLamp.visible=equipped.includes('moonLamp');fishTank.visible=equipped.includes('fishTank');auroraTrophy.visible=equipped.includes('auroraTrophy');
  rug.color.set(equipped.includes('neonRug')?0x51437f:equipped.includes('sunsetRug')?0xc97d50:0xc8d7c8);
  line.color.set(equipped.includes('neonRug')?0xc38cff:equipped.includes('sunsetRug')?0xf3ce89:0x9cafad);line.emissive?.set(equipped.includes('neonRug')?0x5f268e:0x000000);
  breed=value.petBreed;
  const spec={
   mixed:[1,1,1,1,1,0,0,null],shihTzu:[.90,.83,1.12,.56,.95,0,1,[0xd6b38e,0xffebcf,0xb1957c]],
   beagle:[1.10,1.12,.94,1.26,1.18,0,0,[0xb67c42,0xffeddb,0x563927]],
   pug:[.86,.88,1.16,.53,.65,0,0,[0xcda878,0x49382e,0x543e35]],
   corgi:[1.12,.77,1.02,1.02,1.08,1,0,[0xd79c51,0xffedd9,0xc5955f]],
   husky:[1.25,1.22,.96,1.21,1.12,1,0,[0x626d79,0xf2f5f7,0x4c5661]],
   golden:[1.25,1.15,.94,1.22,1.32,0,0,[0xc9994e,0xe9cd88,0xb78038]],
   dalmatian:[1.15,1.30,.89,1.26,.90,0,0,[0xf5f3e9,0xffffff,0x26262b]],
   shepherd:[1.26,1.30,.91,1.38,.98,1,0,[0xb18145,0x594132,0x514132]],
   poodle:[.92,1.22,1.05,.91,.83,0,2,[0xede0cb,0xfff1df,0xcbb8a0]],
   samoyed:[1.25,1.13,1.12,1.06,1.34,1,2,[0xf5f5ee,0xffffff,0xd6d8d2]]
  }[breed]||[1,1,1,1,1,0,0,null];
  const [length,height,headWidth,snout,earSize,point,coat,breedColors]=spec;
  pet.scale.setScalar(breed==='shihTzu'?.91:1);
  dog.scale.set(1,height,length);head.scale.set(headWidth,headWidth,headWidth);muzzle.scale.set(.103,.076,.080*snout);muzzle.position.z=.105+(snout-1)*.035;
  nose.position.z=.169+(snout-1)*.08;mouth.position.z=.16+(snout-1)*.08;
  bodyFur.scale.set(.136*(breed==='pug'?1.19:1),.145,.229);
  ears.forEach(e=>e.scale.setScalar(earSize));flops.forEach(e=>e.visible=!point);points.forEach(e=>e.visible=Boolean(point));
  fluff.forEach((o,i)=>{o.visible=coat===2||coat===1&&i%2===0;o.scale.setScalar(coat===2?.066:.056)});spots.forEach(o=>o.visible=breed==='dalmatian');
  tail.scale.setScalar(breed==='pug'?.56:breed==='corgi'?.58:breed==='samoyed'?1.48:1);
  const colors=breedColors||coats[value.petCoat]||coats.sable;[fur,lightFur,earFur].forEach((m,i)=>m.color.set(colors[i]));
 }
 function update(dt){
  elapsed+=Math.min(.05,Math.max(0,dt));if(joy>=0){joy+=dt;if(joy>2.5)joy=-1}
  const happy=joy>=0?Math.sin(Math.PI*joy/2.5)**2:0;
  estate.update(elapsed);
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
 return {apply,update,view,objects:{indoor,outdoor,pet,garden,rearWall,frontWall,sideWalls,moonLamp,fishTank,auroraTrophy,houseStages,mainTree,newTrees,pondWater,pondExtras,fenceStages,garageStages,petComfort,petLuxury,dog,flops,points,fluff,spots,estate:estate.modules},interact(){if(!pet.visible)return false;if(joy<0)joy=0;return true}};
}
