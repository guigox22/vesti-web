// Higher land milestones, original stylized architecture. The unlocked design is
// generated on demand; unchanged stages do not rebuild on each account sync.
import {houseSize,garageSize,garageStage,HOME_POND,pondSize,jetSkiPosition,greenPlot,fieldPlot} from './home-land.js?v=35';

export function createEstateVisuals(THREE,{garden,indoor,rearWall,mainTree,pet,head,torso,group,shape,box,ell,tube,material}){
 const stone=material(0xe2d3b8,.72),white=material(0xf5edda,.65),sand=material(0xc0a984,.8),wood=material(0x9a6445,.74),woodDark=material(0x694b36),slate=material(0x314b5b,.53),charcoal=material(0x233943,.52),bronze=material(0xb78a4b,.42),gold=material(0xe3ba65,.35),glass=material(0x6aaebe,.28),glassDark=material(0x38667b,.26),reflection=material(0xb4dce7,.35),cream=material(0xffedca),soil=material(0x725443),leaf=material(0x36835e),sage=material(0x79a96a),rose=material(0xe68ca7),violet=material(0xaa8ad5),blue=material(0x85c7d9),red=material(0xcc6468),water=material(0x4db8cf,.24);
 const glow=material(0xffda8e,.26),ice=material(0x9ee8f4,.24),magic=material(0xd6b1ff,.25);
 const honey=material(0xc7a961),celestial=material(0x4f94be,.5);gold.metalness=.48;bronze.metalness=.30;glass.metalness=.14;glow.emissive?.set(0xc27b24);ice.emissive?.set(0x257a9a);magic.emissive?.set(0x7541a8);
 const gemGeo=new THREE.OctahedronGeometry(1),coneGeo=new THREE.CylinderGeometry(0,1,1,24);
 const gem=(p,m,x,y,z,sx,sy,sz)=>shape(p,gemGeo,m,x,y,z,sx,sy,sz);
 const cone=(p,m,x,y,z,r,h)=>shape(p,coneGeo,m,x,y,z,r,h,r);
 const beam=(p,m,x,y,z,w,h,d,rot=0)=>{const o=box(p,m,x,y,z,w,h,d);o.rotation.z=rot;return o};
 const animated=(g)=>{if(g.userData)g.userData.estateAnimated=true;return g};
 const modules={},dynamics={};
 function batchStatic(root){
  if(!THREE.InstancedMesh||!THREE.Matrix4||!root.updateMatrixWorld)return;
  root.updateMatrixWorld(true);const inverse=root.matrixWorld.clone().invert(),byGeometry=new Map();
  function collect(o){
   if(o.userData?.estateAnimated)return;
   if(o.isMesh&&!o.material.transparent&&!Array.isArray(o.material)){
    if(!byGeometry.has(o.geometry))byGeometry.set(o.geometry,new Map());const byMat=byGeometry.get(o.geometry);
    if(!byMat.has(o.material))byMat.set(o.material,[]);byMat.get(o.material).push(o)
   }
   for(const child of o.children)collect(child)
  }
  collect(root);
  for(const [geo,byMat] of byGeometry)for(const [mat,objects] of byMat){
   if(objects.length<4)continue;
   const batch=new THREE.InstancedMesh(geo,mat,objects.length);batch.name='Estate detail instances';
   objects.forEach((o,i)=>{batch.setMatrixAt(i,new THREE.Matrix4().multiplyMatrices(inverse,o.matrixWorld));o.parent.remove(o)});
   batch.instanceMatrix.needsUpdate=true;batch.computeBoundingSphere?.();root.add(batch)
  }
 }
 function fresh(key,stage,parent,build){
  let module=modules[key];if(module?.stage===stage)return;
  if(module){module.root.visible=false;module.root.traverse?.(o=>{if(o.isInstancedMesh)o.dispose?.()});if(module.root.parent?.remove)module.root.parent.remove(module.root)}
  if(!stage){delete modules[key];delete dynamics[key];return}
  // Cache only one built version per area; remove the previous group to keep
  // scene traversal bounded even after every upgrade or account switch.
  const root=group(parent);root.name=key+' · nível '+stage*10;
  const update=build(root,stage);batchStatic(root);modules[key]={stage,root};dynamics[key]=typeof update==='function'?update:null;
 }
 function column(p,x,z,height,mat=white,r=.12,y=0){
  tube(p,mat,x,y+height/2,z,r,height);box(p,mat,x,y+.065,z,r*2.9,.13,r*2.9);box(p,mat,x,y+height-.07,z,r*2.8,.14,r*2.8)
 }
 function lantern(p,x,y,z,scale=1){
  box(p,charcoal,x,y+.115*scale,z,.24*scale,.07*scale,.24*scale);
  box(p,glow,x,y,z,.15*scale,.22*scale,.15*scale);
  box(p,charcoal,x,y-.13*scale,z,.23*scale,.045*scale,.23*scale)
 }
 function planter(p,x,z,r=.25,flower=rose){
  tube(p,sand,x,.17,z,r,.34);tube(p,soil,x,.345,z,r*.92,.025);ell(p,leaf,x,.58,z,r*.92,.30,r*.83);
  for(let i=0;i<5;i++){const a=i*2.399;ell(p,flower,x+Math.cos(a)*r*.63,.81+(i%2)*.03,z+Math.sin(a)*r*.63,.067,.055,.067)}
 }
 function hedge(p,x,z,w,d=.30,h=.38){box(p,soil,x,.045,z,w+.10,.09,d+.10);for(let i=0;i<Math.max(2,Math.ceil(w/.22));i++){const n=Math.max(2,Math.ceil(w/.22));ell(p,leaf,x-w/2+(i+.5)*w/n,h*.60,z,.19,h*.62,d*.68)}}
 function frontWindow(p,x,y,z,w,h,frame=white,panes=glass){
  box(p,frame,x,y,z,w+.10,h+.10,.10);box(p,panes,x,y,z+.062,w,h,.045);
  box(p,frame,x,y,z+.093,.045,h+.035,.045);box(p,frame,x,y,z+.093,w+.035,.045,.045);
  beam(p,reflection,x-w*.26,y+h*.13,z+.091,.025,h*.56,.016,-.30);
  box(p,frame,x,y-h/2-.065,z+.08,w+.20,.09,.22)
 }
 function sideWindow(p,x,y,z,w,h,sign,frame=white){
  const g=group(p,x,y,z);g.rotation.y=sign*Math.PI/2;frontWindow(g,0,0,0,w,h,frame,glass)
 }
 function facadeDoor(p,x,y,z,w,h,frame=white,door=woodDark){
  box(p,frame,x,y,z,w+.18,h+.14,.12);box(p,door,x,y,z+.075,w,h,.065);
  box(p,bronze,x+w*.33,y-.02,z+.13,.045,.12,.045)
 }
 function railing(p,w,y,z,mat=bronze){
  box(p,mat,0,y+.25,z,w,.05,.045);box(p,mat,0,y-.015,z,w,.042,.045);
  const n=Math.ceil(w/.24);for(let i=0;i<=n;i++)box(p,mat,-w/2+w*i/n,y+.12,z,.035,.28,.035)
 }
 function gable(p,w,d,y,m=slate){
  const run=w/2+.13,rise=.63,angle=Math.atan2(rise,run),len=Math.hypot(run,rise);
  for(const s of [-1,1]){beam(p,m,s*run/2,y+rise/2,0,len+.10,.14,d+.24,-s*angle);beam(p,white,s*run/2,y+rise/2,d/2+.16,len+.12,.085,.10,-s*angle)}
  // Layered triangular gable closes the two ends beneath the pitched roof.
  for(const z of [-d/2,d/2])for(let i=0;i<7;i++){const t=(i+.5)/7;box(p,stone,0,y+t*rise,z,w*(1-t),rise/7+.018,.19)}
 }
 function buildHouse(root,n){
  const p=group(root,3.25,0,-3.65),{w,d}=houseSize(n),front=d/2,back=-front;
  box(p,sand,0,.07,.05,w+.14,.14,d+.15);
  if(n<=6){
   const h=3.25+(n-4)*.16,top=1.79,fac=n===4?wood:stone;
   box(p,fac,0,h/2,0,w,h,d);
   box(p,white,0,.22,0,w+.12,.23,d+.12);box(p,white,0,top,0,w+.14,.12,d+.14);box(p,white,0,h,0,w+.16,.15,d+.16);
   for(const sign of [-1,1]){
    for(const y of [1.04,2.57]){
     frontWindow(p,sign*w*.30,y,front+.01,.70,.84);
     sideWindow(p,sign*(w/2+.01),y,-.55,.92,.80,sign);
     sideWindow(p,sign*(w/2+.01),y,.62,.66,.80,sign)
    }
    box(p,white,sign*(w/2-.09),h/2,front+.055,.15,h,.10)
   }
   facadeDoor(p,0,.84,front,.85,1.45);
   frontWindow(p,0,2.58,front,.82,1.05);
   gable(p,w,d,h,n===4?slate:charcoal);
   box(p,woodDark,.80,h+.30,-.64,.30,.77,.41);box(p,white,.80,h+.70,-.64,.39,.10,.50);
   box(p,sand,0,.11,front+.21,2.1,.22,.43);box(p,white,0,1.88,front+.15,2.20,.15,.52);
   railing(p,2.12,2.10,front+.42);
   for(const side of [-1,1])lantern(p,side*.64,1.39,front+.19);
   if(n>=5){
    for(const x of [-1.14,1.14])column(p,x,front+.20,1.77,white,.095,.16);
    for(const x of [-1.08,1.08]){box(p,slate,x,h+.24,front-.02,.66,.46,.36);frontWindow(p,x,h+.24,front+.19,.38,.32);beam(p,charcoal,x,h+.52,front-.03,.84,.08,.52)}
    for(const side of [-1,1]){box(p,wood,side*w*.3,.54,front+.13,.84,.15,.25);for(let i=0;i<5;i++)ell(p,rose,side*w*.3-.32+i*.16,.68,front+.17,.09,.07,.07)}
   }
   if(n>=6){
    // The conservatory occupies the right bay without increasing walk collisions.
    box(p,glassDark,w*.30,.86,front+.105,1.05,1.46,.19);
    for(const dx of [-.48,0,.48])box(p,bronze,w*.30+dx,.87,front+.23,.055,1.48,.06);
    for(const dy of [.18,.86,1.57])box(p,bronze,w*.30,dy,front+.23,1.11,.045,.06);
    box(p,white,w*.30,1.64,front+.19,1.21,.12,.41);
    for(const s of [-1,1])planter(p,s*(w/2-.3),front+.27,.20)
   }
  }else{
   // Modern architecture inspired by the approved contemporary villa. Each
   // milestone adds floor-to-ceiling glazing, progressively larger volumes and terraces.
   const floors=n>=9?3:2,heights=n===10?[1.72,1.72,1.58]:n===9?[1.65,1.53,1.28]:n===8?[1.72,1.82]:[1.65,1.78];
   let base=.14;
   for(let f=0;f<floors;f++){
    const h=heights[f],fw=w*(f===0?1:f===1?.88:.72),fd=d*(f===0?1:f===1?.80:.70);
    const x=f===0?0:f===1?-.18:.20,z=f===0?0:f===1?-.16:-.24,mid=base+h/2;
    box(p,white,x,mid,z,fw,h,fd);
    // Wraparound glazing across front, both sides and rear, dark frames.
    for(const side of [-1,1]){
     const zz=z+side*(fd/2+.025);
     const num=f===0&&side===1?2:1;
     if(num===2){
      for(const k of [-1,1]){const xx=x+k*fw*.275,bw=fw*.39;box(p,glassDark,xx,mid,zz,bw,h*.88,.065);
       for(let i=0;i<4;i++)box(p,charcoal,xx+bw*(i/3-.5),mid,zz+side*.045,.038,h*.90,.052)}
     }else{
      box(p,n>=9?glass:glassDark,x,mid,zz,fw*.93,h*.90,.075);
      for(let i=0;i<7;i++)box(p,charcoal,x+fw*.92*(i/6-.5),mid,zz+side*.047,.035,h*.92,.055);
     }
     const xx=x+side*(fw/2+.025);box(p,glass,xx,mid,z,.077,h*.86,fd*.91);
     for(let i=0;i<5;i++)box(p,charcoal,xx+side*.045,mid,z+fd*.9*(i/4-.5),.055,h*.89,.045);
     box(p,reflection,xx+side*.06,mid+h*.30,z,.035,.03,fd*.76);
    }
    if(f===0){facadeDoor(p,x,base+.72,z+fd/2+.075,.82,1.37,charcoal,wood);for(let i=0;i<6;i++)box(p,wood,x+fw/2-.49+i*.068,mid,z+fd/2+.09,.033,h*.83,.07)}
    base+=h;box(p,charcoal,x,base,z,fw+.20,.16,fd+.22);
    box(p,ice,x,base-.085,z+fd/2+.12,fw*.9,.034,.045);
    if(f<floors-1&&n>=8){box(p,glass,x,base+.22,z+fd/2+.045,fw*.91,.37,.043);box(p,charcoal,x,base+.41,z+fd/2+.045,fw*.92,.05,.06)}
    base+=.11;
   }
   box(p,stone,0,.07,front+.19,w*.87,.14,.39);
   if(n>=8){for(const x of [-1.66,1.66])planter(p,x,front+.20,.23,cream)}
   if(n>=8){ // Rooftop terrace with floating pergola and transparent rails.
    for(const x of [-w*.29,w*.29])for(const z of [-d*.26,d*.20])box(p,charcoal,x,base+.28,z,.075,.55,.075);
    for(let i=0;i<8;i++)box(p,n===10?wood:charcoal,-w*.30+i*w*.60/7,base+.56,-.10,.060,.065,d*.58);
    if(n===10){
     box(p,glass,0,base+.62,-.10,w*.65,.065,d*.64);
     for(let i=0;i<5;i++)box(p,charcoal,-w*.32+i*w*.16,base+.67,-.10,.044,.045,d*.65);
     box(p,ice,0,base+.54,d*.19,w*.63,.035,.06);
     for(const x of [-w*.22,w*.22]){box(p,glass,x,base+.20,d*.29,w*.39,.38,.05);box(p,charcoal,x,base+.40,d*.29,w*.39,.042,.063);const pot=group(p,x,base,d*.16);pot.scale.setScalar(.48);planter(pot,0,0,.18,cream)}
    }
   }
  }
  if(n>=5){const g=garageSize(garageStage({house:n})),right=3.25+w/2,garageLeft=g.x-g.w/2,gap=Math.max(.12,garageLeft-right);
   box(p,n>=7?charcoal:white,w/2+gap/2,2.20,.40,gap+.28,.14,2.24);
   box(p,n>=7?glass:stone,w/2+gap/2,1.14,-.52,gap+.06,2.04,.13);
  }
  // A real change to the back as well as the front.
  const mh=n<7?2.48:n<9?2.65:2.68, rear=n<7?back:n<9?.07-d*.78/2:-d*.86/2;
  if(n<7)for(const s of [-1,1]){const rw=.75;const r=group(p,s*w*.20,mh,rear-.015);r.rotation.y=Math.PI;frontWindow(r,0,0,0,rw,.70,white,glassDark)}
 }
 function buildInterior(root,n){
  // The floor plan stays walkable; architectural details are placed high on walls instead.
  const panels=group(root),accent=n>=9?gold:n>=7?charcoal:n>=5?wood:stone;
  for(let i=0;i<7;i++){const x=-3.15+i*1.05;box(panels,accent,x,.44,-3.185,.84,.56,.055);box(panels,white,x,.76,-3.14,.91,.055,.075)}
  box(root,accent,0,2.94,-3.12,7.35,.13,.13);
  if(n>=5){for(const x of [-3.30,3.30]){column(root,x,-3.06,2.82,white,.075,.02);lantern(root,x,2.35,-2.94,.80)}}
  if(n>=6){for(const x of [-2.12,2.15]){box(root,accent,x,2.63,-3.11,.90,.12,.09);gem(root,n>=9?glow:blue,x,2.38,-3.01,.18,.23,.06)}}
  if(n>=7){box(root,charcoal,0,2.84,-3.01,3.42,.12,.10);box(root,ice,0,2.77,-2.95,3.30,.038,.035)}
  if(n>=8){box(root,accent,0,2.98,-.12,2.0,.085,.40);for(const x of [-.67,0,.67]){tube(root,bronze,x,2.68,-.12,.025,.56);ell(root,glow,x,2.40,-.12,.16,.14,.16)}}
  if(n>=9){for(const x of [-.73,.73])box(root,gold,x,2.30,-3.00,.05,.67,.04);box(root,gold,0,2.63,-3,.1+1.46,.045,.04)}
  if(n===10){for(let i=0;i<7;i++)gem(root,glow,-.90+i*.30,2.49+Math.abs(i-3)*.055,-.12,.075,.15,.075)}
 }
 function buildTree(root,n){
  const crown=n===4?rose:n===5?cream:n===6?honey:n===7?violet:n===8?blue:n===9?gold:celestial;
  const accent=n>=9?glow:n>=7?magic:n===4?cream:rose;
  // A sculpted crown layer, fruit/blossoms, roots and ornaments follow the original tree.
  for(let i=0;i<7;i++){const a=i*2.399,rad=i===0?0:.53,y=2.46+(i%3)*.24;ell(root,crown,Math.cos(a)*rad,y,Math.sin(a)*rad,.59,.63,.58)}
  for(let i=0;i<15;i++){const a=i*2.399,y=1.95+(i%5)*.23;ell(root,accent,Math.cos(a)*.81,y,Math.sin(a)*.77,.085,.095,.085)}
  for(let i=0;i<10;i++){const a=i*2.399,r=.67+(i%3)*.13;ell(root,n>=8?ice:accent,Math.cos(a)*r,.032,Math.sin(a)*r,.095,.022,.06)}
  if(n>=5){
   for(let i=0;i<6;i++){const a=i*Math.PI/3,x=Math.cos(a)*.73,z=Math.sin(a)*.68;tube(root,bronze,x,1.76,z,.013,.35);lantern(root,x,1.53,z,.50)}
  }
  if(n>=6){
   for(let i=0;i<5;i++){const a=i*2.399;const r=ell(root,woodDark,Math.cos(a)*.30,.085,Math.sin(a)*.30,.43,.10,.125);r.rotation.y=-a}
   // Decorative swing hangs above ground beside the trunk, not a gameplay obstacle.
   for(const z of [-.23,.23])tube(root,woodDark,.76,1.12,z,.015,1.24);
   box(root,wood,.76,.48,0,.40,.07,.58)
  }
  if(n>=7){
   for(let i=0;i<5;i++){const a=i*2.399,x=Math.cos(a)*.56,z=Math.sin(a)*.56;tube(root,cream,x,.09,z,.045,.18);ell(root,magic,x,.20,z,.12,.075,.11)}
  }
  if(n>=8)for(let i=0;i<7;i++){const a=i*2.399;gem(root,i%2?ice:magic,Math.cos(a)*.9,1.77+(i%3)*.15,Math.sin(a)*.78,.085,.18,.085)}
  if(n>=9){for(let i=0;i<6;i++){const a=i*Math.PI/3;const o=ell(root,gold,Math.cos(a)*.39,.40,Math.sin(a)*.39,.13,.42,.13);o.rotation.z=Math.sin(a)*.30}}
  if(n===10){
   const stars=animated(group(root));for(let i=0;i<7;i++){const a=i*Math.PI*2/7;gem(stars,i%2?ice:glow,Math.cos(a)*1.10,2.50+(i%2)*.27,Math.sin(a)*1.10,.082,.15,.082)}
   return t=>{stars.rotation.y=t*.16}
  }
 }
 function buildPond(root,n){
  const x=HOME_POND.x,z=HOME_POND.z,sz=pondSize({pond:n}),p=group(root,x,0,z),swimmers=[],jets=[];
  const jetPos=jetSkiPosition({pond:n}),ski=group(root,jetPos.x,.10,jetPos.z);ski.name='Jet ski decorativo';ski.rotation.y=-.68;
  ell(ski,white,0,.06,0,.24,.095,.58);ell(ski,red,0,.135,-.05,.205,.092,.50);
  ell(ski,charcoal,0,.22,-.14,.14,.075,.27);ell(ski,red,0,.22,.28,.16,.14,.20);
  box(ski,charcoal,0,.36,.27,.065,.24,.06);box(ski,charcoal,0,.48,.27,.37,.048,.058);
  ell(ski,glassDark,0,.29,.36,.105,.07,.08);ell(ski,ice,0,.22,.48,.06,.035,.045);
  const koiColors=[cream,red,gold,white];for(let i=0;i<6+(n>=8?3:0);i++){
   const f=animated(group(p));ell(f,koiColors[i%4],0,0,0,.12,.035,.27);ell(f,koiColors[(i+1)%4],0,.018,.045,.09,.027,.087);ell(f,koiColors[i%4],0,.008,-.24,.14,.024,.085);swimmers.push(f)
  }
  for(let i=0;i<22;i++){const a=i*Math.PI*2/22,xx=Math.cos(a)*(sz.rx+.14),zz=Math.sin(a)*(sz.rz+.10);const stoneBlock=ell(p,n>=9?sand:stone,xx,.065,zz,.20,.11,.17);stoneBlock.rotation.y=a}
  if(n>=5){
   const falls=group(p,-.72,0,-sz.rz+.40);
   for(let i=0;i<5;i++)ell(falls,i%2?stone:slate,-.75+i*.36,.22+(i%3)*.22,0,.40,.42+(i%3)*.13,.38);
   box(falls,ice,0,.49,.22,.52,.76,.07);box(falls,water,.08,.20,.33,.68,.035,.50);for(let i=0;i<5;i++)ell(falls,reflection,-.27+i*.14,.75-(i%2)*.15,.27,.055,.16,.04)
  }
  if(n>=6){
   const height=n>=9?1.22:.80,r=n>=9?.78:.48; tube(p,stone,0,.13,0,r,.24);tube(p,glass,0,.26,0,r*.89,.035);tube(p,white,0,height*.56,0,r*.28,height*.7);
   tube(p,n>=9?gold:stone,0,height,0,r*.70,.13);tube(p,water,0,height+.075,0,r*.57,.035);ell(p,n===10?magic:glow,0,height+.26,0,.11,.18,.11);
   for(let i=0;i<(n>=8?12:6);i++){const g=animated(group(p));ell(g,ice,0,0,0,.045,.13,.045);jets.push(g)}
  }
  if(n>=7){
   const island=group(p,-sz.rx*.44,0,sz.rz*.46);tube(island,sand,0,.10,0,.58,.18);tube(island,stone,0,.19,0,.47,.10);
   for(let i=0;i<4;i++){const a=Math.PI/2*i+Math.PI/4;column(island,Math.cos(a)*.30,Math.sin(a)*.30,.77,white,.047,.24)}
   cone(island,n>=9?bronze:slate,0,1.20,0,.62,.48);gem(island,glow,0,1.49,0,.06,.10,.06)
  }
  if(n>=8){
   for(let i=0;i<10;i++){const a=i*2.399;gem(p,i%2?ice:magic,Math.cos(a)*(sz.rx-.19),.21+(i%3)*.07,Math.sin(a)*(sz.rz-.16),.11,.20,.11)}
   for(const z of [-.48,.48])for(const x of [sz.rx-.57,sz.rx-.03])lantern(p,x,.38,z,.7)
  }
  if(n>=9){
   for(let i=0;i<9;i++){const a=Math.PI*.12+i*Math.PI*.095;const xx=Math.cos(a)*(sz.rx-.12),zz=-Math.sin(a)*(sz.rz-.15);column(p,xx,zz,.63,white,.065,.04);ell(p,glow,xx,.76,zz,.085,.09,.085)}
  }
  if(n===10){for(const sx of [-1,1]){tube(p,stone,sx*1.42,.17,-.42,.38,.24);ell(p,magic,sx*1.42,.48,-.42,.16,.22,.16);for(let i=0;i<5;i++)gem(p,ice,sx*1.42+Math.cos(i*2.399)*.27,.36,-.42+Math.sin(i*2.399)*.27,.055,.14,.055)}}
  return t=>{
   swimmers.forEach((f,i)=>{const a=t*(.21+i%3*.045)+i*2.399,rx=sz.rx*(.51+i%3*.12),rz=sz.rz*(.57+i%2*.13);f.position.set(Math.cos(a)*rx,.047,Math.sin(a)*rz);f.rotation.y=Math.atan2(-Math.sin(a)*rx,Math.cos(a)*rz)});
   jets.forEach((o,i)=>{const a=i*Math.PI*2/jets.length,f=(t*.72+i*.14)%1,h=n>=9?1.37:.95,r=(n>=9?.98:.70)*f;o.position.set(Math.cos(a)*r,h+.46*Math.sin(f*Math.PI)-.81*f,Math.sin(a)*r);o.rotation.z=Math.sin(a)*.40})
  }
 }
 function buildField(root,n){
  // Cumulative landscape elements. The pavilion is replaced, never stacked.
  for(let i=0;i<9;i++){const t=i/8;const o=box(root,stone,10.7-t*.24,.032,5.55+t*1.1,.44,.035,.35);o.rotation.y=-.35}
  const b=group(root,10.4,0,2.4);box(b,wood,0,.35,0,1.28,.12,.52);box(b,wood,0,.58,-.23,1.28,.35,.09);for(const s of [-1,1])box(b,bronze,s*.49,.18,0,.10,.35,.43);
  for(let i=0;i<6;i++){const x=9.8+i*.29;ell(root,leaf,x,.15,5.44,.17,.18,.14);ell(root,i%2?rose:cream,x,.31,5.44,.079,.065,.07)}
  if(n>=5){
   const g=group(root,9.8,0,7.2),w=n>=10?2.10:n>=7?1.95:1.72,d=n>=10?1.80:1.52;
   box(g,stone,0,.095,0,w,.19,d);
   for(const sx of [-1,1])for(const sz of [-1,1])column(g,sx*w*.42,sz*d*.40,n>=7?1.73:1.48,n>=9?white:wood,.072,.12);
   if(n>=7){
    box(g,n>=9?gold:slate,0,1.92,0,w+.15,.15,d+.15);
    if(n===10){ell(g,glass,0,2.14,0,.92,.48,.77);gem(g,glow,0,2.76,0,.105,.16,.105);for(let i=0;i<8;i++){const a=i*Math.PI/4;gem(g,ice,Math.cos(a)*.84,1.91,Math.sin(a)*.68,.075,.18,.075)}}
    else{cone(g,n>=9?bronze:slate,0,2.23,0,w*.63,.64);gem(g,glow,0,2.62,0,.06,.10,.06)}
   }else{for(let i=0;i<6;i++)box(g,wood,-w*.47+i*w*.188,1.68,0,.09,.11,d+.12)}
   box(g,wood,0,.39,-.43,w*.69,.11,.33);
   for(const s of [-1,1])lantern(g,s*w*.42,1.46,d*.39,.60)
  }
  if(n>=6){
   const g=group(root,5.7,0,7.3);
   box(g,stone,0,.06,0,1.30,.12,1.50);
   for(const sx of [-1,1]){box(g,glass,sx*.61,.66,0,.045,1.20,1.43);box(g,woodDark,sx*.61,.66,0,.055,1.23,.06)}
   box(g,glass,0,.66,-.72,1.23,1.20,.04);
   for(const sx of [-1,1]){beam(g,glass,sx*.33,1.39,0,.76,.065,1.52,-sx*.52);for(const z of [-.71,.71])beam(g,bronze,sx*.33,1.41,z,.78,.05,.05,-sx*.52)}
   for(const x of [-.58,.58])for(const z of [-.70,.70])box(g,bronze,x,.70,z,.045,1.38,.045);
   for(let i=0;i<3;i++)planter(g,0,-.48+i*.40,.13,i===1?rose:cream)
  }
  if(n>=7){for(const [x,z] of [[6.4,5.73],[8.6,5.72],[9.65,4.8]]){tube(root,bronze,x,.40,z,.03,.80);lantern(root,x,.86,z,.73)}}
  if(n>=8){
   const g=group(root,11.0,0,4.8);box(g,stone,0,.16,0,.66,.32,.66);box(g,white,0,.35,0,.54,.10,.54);
   gem(g,n>=10?glow:gold,0,.74,0,.24,.35,.24);gem(g,n>=10?ice:stone,0,1.11,0,.10,.12,.10);
   for(let i=0;i<3;i++)hedge(root,10.4,3.7+i*.68,.54,.20,.30)
  }
  if(n>=9){
   const g=group(root,5.0,0,2.65);tube(g,sand,0,.13,0,.68,.24);tube(g,glass,0,.255,0,.59,.035);tube(g,white,0,.40,0,.14,.28);tube(g,gold,0,.56,0,.34,.09);ell(g,ice,0,.71,0,.095,.19,.095);
   for(let i=0;i<7;i++){const a=i*Math.PI*2/7;ell(g,ice,Math.cos(a)*.34,.40,Math.sin(a)*.34,.025,.10,.025)}
   for(const x of [4.3,4.94]){box(root,sand,x,1.03,5.95,.16,2.05,.16);gem(root,glow,x,2.22,5.95,.10,.14,.10)}
  }
 }
 function buildGarage(root,n){
  const {x,z,w,d}=garageSize(n),p=group(root,x,0,z),h=n>=9?2.60:n>=6?2.34:2.10,front=d/2;
  const mat=n>=9?charcoal:n>=6?charcoal:stone,frame=n>=9?charcoal:n>=6?charcoal:white;
  box(p,n>=8?stone:sand,0,.05,0,w,.10,d);box(p,stone,0,.021,front+.36,w,.042,.72);
  for(const s of [-1,1]){
   box(p,mat,s*(w/2-.095),h/2,0,.18,h,d);
   if(n>=6){box(p,glass,s*(w/2-.098),h*.58,0,.195,h*.67,d*.76);for(let i=0;i<4;i++)box(p,frame,s*(w/2-.095),h*.58,-d*.37+i*d*.246,.21,h*.70,.055)}
   box(p,frame,s*(w/2-.095),h/2,front-.06,.19,h,.20)
  }
  box(p,mat,0,h/2,-front+.095,w,h,.18);box(p,mat,0,h+.05,0,w+.16,.16,d+.16);
  box(p,frame,0,h-.08,front+.04,w+.10,.26,.14);
  for(const s of [-1,1]){lantern(p,s*(w/2-.24),h-.40,front+.037,.80);box(p,white,s*.69,.108,.17,.036,.015,d*.66)}
  // The shutter is deliberately open; its slatted housing is overhead.
  for(let i=0;i<4;i++)box(p,n>=8?bronze:slate,0,h-.42+i*.075,front-.19,w-.39,.045,.085);
  if(n>=4){box(p,charcoal,-w*.28,.48,-front+.26,.40,.86,.32);for(let i=0;i<3;i++)box(p,bronze,-w*.28,.26+i*.22,-front+.43,.29,.03,.035)}
  if(n>=5){box(p,frame,w*.27,.72,-front+.28,.52,.12,.37);box(p,wood,w*.27,.84,-front+.28,.58,.09,.41);box(p,stone,w*.27,.94,-front+.29,.26,.13,.21)}
  if(n>=6){for(const s of [-1,1]){box(p,glassDark,s*.67,h+.17,-.30,1.15,.065,1.55);for(let i=0;i<6;i++)box(p,reflection,s*.67,h+.211,-.93+i*.25,1.09,.014,.018)}}
  if(n>=7){box(p,ice,0,h-.24,front+.12,w*.78,.045,.07);box(p,ice,0,.107,-front+.40,w*.74,.018,.04)}
  if(n>=8){box(p,charcoal,0,h+.32,.02,w+.26,.15,d+.28);box(p,bronze,0,h+.26,front+.14,w+.05,.04,.06)}
  if(n>=9){for(const s of [-1,1])column(p,s*(w/2-.13),front+.05,h,white,.09,.10);box(p,gold,0,h+.15,front+.13,w+.18,.07,.075)}
  if(n===10){for(const side of [-1,1]){const px=side*(w/2-.08);box(p,ice,px,h*.52,front+.16,.05,h*.90,.07);gem(p,glow,px,h+.49,front+.07,.14,.25,.14)}box(p,magic,0,h+.42,front+.15,w*.71,.065,.07)}
 }
 function buildPetHome(root,n){
  const g=group(root,-1.50,0,1.50),w=n>=9?1.07:n>=4?.90:n>=2?.82:.72,h=n>=9?.97:n>=4?.76:n>=2?.70:.62,d=n>=4?.87:.81;
  box(g,sand,0,.06,0,w+.14,.12,d+.16);box(g,n>=9?white:n>=4?wood:woodDark,0,h*.45,-d*.36,w,h*.82,.15);
  for(const s of [-1,1])box(g,n>=9?white:wood,s*w*.44,h*.45,0,w*.12,h*.82,d);
  for(const s of [-1,1])beam(g,n>=9?gold:slate,s*w*.25,h*.91,0,w*.61,.085,d+.14,-s*.44);
  box(g,n>=9?gold:cream,0,.12,.28,w*.67,.07,.42);ell(g,n>=7?violet:rose,0,.16,.28,w*.30,.065,.18);
  if(n>=3)for(const x of [-w*.43,w*.43])lantern(g,x,h*.62,.40,.42);
  if(n>=5){for(const x of [-w*.45,w*.45]){tube(g,stone,x,.12,.48,.11,.24);ell(g,leaf,x,.25,.48,.095,.11,.09);ell(g,rose,x,.34,.48,.052,.044,.052)}}
  if(n>=7){gem(g,n>=9?glow:magic,0,h*1.12,.05,.10,.15,.10)}
  if(n>=9){for(const x of [-w*.45,w*.45]){tube(g,white,x,.52,.42,.055,.95);cone(g,gold,x,1.05,.42,.15,.30)}}
  if(n===10){for(let i=0;i<5;i++)gem(g,i%2?magic:ice,-.34+i*.17,1.05+(i===2?.20:0),-.25,.058,.13,.058)}
 }
 function buildPetWear(root,n){
  // Mounted on the pet's animated groups; accessories move with the animal.
  if(n>=4&&n<6){const band=ell(root,n===4?red:rose,0,-.040,.110,.092,.055,.035);band.rotation.z=n===5?.25:0;gem(root,n===5?gold:cream,0,-.07,.145,.035,.041,.02)}
  if(n>=6){ell(root,n>=9?gold:n===8?blue:violet,0,-.04,.121,.085,.067,.040);gem(root,n>=9?glow:magic,0,-.05,.164,.035,.045,.024)}
  if(n>=8){const crown=group(root,0,.159,.005);tube(crown,gold,0,.02,0,.11,.043);for(let i=0;i<5;i++){const a=i*Math.PI*2/5;gem(crown,n===10?ice:glow,Math.cos(a)*.089,.062,Math.sin(a)*.089,.028,.045,.028)}}
  if(n===10){const halo=animated(group(root,0,.27,0));for(let i=0;i<14;i++){const a=i*2*Math.PI/14;ell(halo,glow,Math.cos(a)*.16,0,Math.sin(a)*.16,.029,.021,.029)}return t=>{halo.rotation.y=t*.9;halo.position.y=.27+Math.sin(t*2)*.013}}
 }
 function buildPetBody(root,n){
  if(n>=6){ell(root,n>=9?gold:n===8?blue:violet,0,0,-.02,.142,.149,.18);box(root,glow,0,.125,.03,.08,.032,.19)}
  if(n>=7){const cape=ell(root,n>=9?bronze:violet,0,.09,-.17,.13,.04,.17);cape.rotation.x=-.31}
  if(n>=8){
   const wings=animated(group(root));for(const s of [-1,1]){const g=group(wings,s*.105,.055,-.075);g.rotation.z=s*-.42;for(let i=0;i<3;i++)ell(g,n===10?ice:n===9?glow:blue,s*(.09+i*.035),.05+i*.035,-.02-i*.038,.065,.11,.035)}
   return t=>{wings.rotation.y=Math.sin(t*2.3)*.12;wings.rotation.x=Math.sin(t*2.3)*.10}
  }
 }
 function buildPlot(root,n,kind){
  const {x,z,rx,rz}=kind==='green'?greenPlot(n-1):fieldPlot(n-1);
  const g=group(root,x,0,z);const mat=material(kind==='green'?0x91b67e:0xa1bc83,.9);
  const disk=shape(g,new THREE.CircleGeometry(1,64),mat,0,.024,0,rx,rz,1);disk.rotation.x=-Math.PI/2;
  const count=8+Math.floor((n-1)*1.5);
  for(let i=0;i<count;i++){const a=i*2*Math.PI/count,px=Math.cos(a)*rx*.96,pz=Math.sin(a)*rz*.96;
   if(i%3===0||n>=8){ell(g,sage,px,.12,pz,.18,.14,.18);if(n>=3)ell(g,i%2?rose:cream,px,.26,pz,.075,.055,.075)}
   else {const o=box(g,sand,px,.033,pz,.27,.055,.16);o.rotation.y=-a}
   if(n>=5&&i%4===0){tube(g,bronze,px,.25,pz,.024,.48);lantern(g,px,.51,pz,.45)}
  }
 }
 function apply(land,place){
  const outside=place!=='indoor';
  fresh('house',land.house>=4?land.house:0,garden,buildHouse);
  fresh('interior',land.house>=4?land.house:0,rearWall,buildInterior);
  fresh('tree',0,mainTree,buildTree);
  fresh('greenPlot',land.tree+1,garden,(r,n)=>buildPlot(r,n,'green'));
  fresh('fieldPlot',land.field+1,garden,(r,n)=>buildPlot(r,n,'field'));
  fresh('pond',land.pond>=4?land.pond:0,garden,buildPond);
  fresh('field',land.field>=4?land.field:0,garden,buildField);
  const g=garageStage(land);fresh('garage',g>=3?g:0,garden,buildGarage);
  fresh('petHome',land.pet,garden,buildPetHome);
  fresh('petWear',0,head,buildPetWear);
  fresh('petBody',0,torso,buildPetBody);
  for(const [key,value] of Object.entries(modules))value.root.visible=key==='interior'?!outside:key==='petWear'||key==='petBody'?true:outside;
 }
 function update(t){for(const [key,animate] of Object.entries(dynamics))if(animate&&modules[key]?.root.visible)animate(t)}
 return {apply,update,modules,decorateTree(root,variant){buildTree(root,variant);batchStatic(root)}}
}
