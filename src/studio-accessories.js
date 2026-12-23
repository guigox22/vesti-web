// Vesti Studio: original, unbranded accessory collection.
// Each object owns its tint; details have fixed complementary materials.
export const studioAccessories=Object.freeze({
 glasses:{label:'Óculos clássicos',color:'#202635',family:'eyes'},
 watch:{label:'Relógio clássico',color:'#2b323b',family:'wrist'},
 necklace:{label:'Colar com pingente',color:'#9ca9ba',family:'neck'},
 cap:{label:'Boné clássico',color:'#202635',family:'head',hideHair:true},
 backpack:{label:'Mochila clássica',color:'#263343',family:'bag'},
 snapback:{label:'Boné de aba reta',color:'#b04a36',family:'head',hideHair:true},
 beanie:{label:'Gorro de malha',color:'#56706e',family:'head',hideHair:true},
 bucket:{label:'Chapéu bucket',color:'#c6ad86',family:'head',hideHair:true},
 fedora:{label:'Chapéu de feltro',color:'#806450',family:'head',hideHair:true},
 beret:{label:'Boina',color:'#8e344b',family:'head',hideHair:true},
 visor:{label:'Viseira esportiva',color:'#758bae',family:'head'},
 headphones:{label:'Fones de ouvido',color:'#334756',family:'head'},
 sunglasses:{label:'Óculos aviador',color:'#b68d5f',family:'eyes'},
 roundglasses:{label:'Óculos redondos',color:'#8b6550',family:'eyes'},
 sportglasses:{label:'Óculos esportivos',color:'#406d92',family:'eyes'},
 chain:{label:'Corrente de elos',color:'#d0aa64',family:'neck'},
 scarf:{label:'Cachecol',color:'#995250',family:'neck'},
 tie:{label:'Gravata',color:'#4a688c',family:'neck'},
 bowtie:{label:'Gravata-borboleta',color:'#a85e64',family:'neck'},
 bracelet:{label:'Pulseira de contas',color:'#448a82',family:'wrist'},
 smartwatch:{label:'Relógio inteligente',color:'#677c89',family:'wrist'},
 crossbody:{label:'Bolsa transversal',color:'#a07552',family:'bag'},
 tote:{label:'Bolsa shopper',color:'#786eaa',family:'bag'},
 waistbag:{label:'Pochete',color:'#49968a',family:'bag'},
});
export function addStudioAccessories(ctx){
 const {THREE,head,chest,pelvis,arms,female,helpers:{M,tint,variant,mesh,ell,loft,seg,tube,box,feature},palette:{black,dark,trim,metal,rubber,stitch}}=ctx;
 const warm=M('#b9a58a','Chapa',.4),light=M('#d4d8d4','Detalhe',.5),felt=M('#332c31','Fita',.88),glass=M('#273b48','Lentes',.22),lens=M('#9cb3bc','Reflexo',.25);
 const create=(parent,id)=>{
  const g=variant(parent,'accessory',id);
  return {g,ma:tint('acc_'+id,studioAccessories[id].color,studioAccessories[id].label),meta:{vesti_category:'acc_'+id}};
 };
 const loop=(parent,x,y,z,rx,rz,r,mat,meta,n=32)=>tube(parent,Array.from({length:n+1},(_,i)=>{const a=2*Math.PI*i/n;return [x+rx*Math.sin(a),y,z+rz*Math.cos(a)]}),r,mat,meta);
 // Hats are individually shaped crowns, bands and brims with no images/textures.
 {
  const {g,ma,meta}=create(head,'snapback');
  loft(g,[[2.032,.189,.153,-.018],[2.069,.205,.168,-.022],[2.142,.197,.164,-.023],[2.185,.157,.132,-.028],[2.207,.058,.052,-.030],[2.209,.006,.006,-.030]],ma,meta);
  const brim=ell(g,0,2.045,.171,.201,.016,.151,ma,meta);brim.rotation.x=.08;
  ell(g,0,2.039,.205,.189,.007,.111,black);
  for(const a of [0,Math.PI/2,Math.PI,3*Math.PI/2])tube(g,[[.193*Math.sin(a),2.067,-.022+.161*Math.cos(a)],[.174*Math.sin(a),2.158,-.023+.146*Math.cos(a)],[.054*Math.sin(a),2.205,-.030+.047*Math.cos(a)]],.0018,stitch);
  ell(g,0,2.212,-.03,.016,.008,.016,ma,meta);
  box(g,0,2.045,-.178,.072,.022,.013,black);
  for(let i=-2;i<=2;i++)ell(g,.014*i,2.047,-.186,.0025,.0025,.002,light);
 }
 {
  const {g,ma,meta}=create(head,'beanie');
  loft(g,[[1.997,.184,.151,-.020],[2.015,.205,.165,-.022],[2.084,.205,.164,-.025],[2.155,.185,.159,-.025],[2.218,.143,.123,-.028],[2.247,.078,.066,-.03],[2.254,.004,.004,-.03]],ma,meta);
  loft(g,[[1.998,.190,.156,-.022],[2.008,.211,.171,-.022],[2.056,.213,.173,-.022],[2.069,.203,.164,-.022]],ma,meta);
  const rib=M('#444d52','Nervuras',1);
  for(let i=0;i<24;i++){const a=i*2*Math.PI/24;tube(g,[[.202*Math.sin(a),2.009,-.022+.163*Math.cos(a)],[.213*Math.sin(a),2.033,-.022+.174*Math.cos(a)],[.205*Math.sin(a),2.059,-.022+.166*Math.cos(a)]],.0022,rib);}
  ell(g,0,2.258,-.030,.040,.032,.035,ma,meta);
  box(g,.09,2.033,.133,.036,.025,.007,warm);
 }
 {
  const {g,ma,meta}=create(head,'bucket');
  loft(g,[[2.039,.187,.159,-.022],[2.064,.204,.177,-.025],[2.164,.180,.153,-.024],[2.183,.166,.142,-.024],[2.187,.002,.002,-.024]],ma,meta);
  loft(g,[[2.012,.265,.226,-.023],[2.021,.272,.231,-.023],[2.059,.207,.180,-.025],[2.068,.198,.169,-.025]],ma,meta);
  for(const [y,r,d] of [[2.024,.263,.223],[2.036,.243,.208],[2.048,.223,.192]])loop(g,0,y,-.023,r,d,.0017,warm);
  loop(g,0,2.077,-.025,.200,.173,.0038,black);
  for(const s of [-1,1])ell(g,s*.199,2.113,-.02,.003,.006,.006,warm);
 }
 {
  const {g,ma,meta}=create(head,'fedora');
  loft(g,[[2.035,.195,.161,-.025],[2.089,.194,.160,-.025],[2.161,.180,.147,-.027],[2.195,.149,.124,-.027],[2.204,.100,.081,-.03],[2.200,.009,.007,-.03]],ma,meta);
  loft(g,[[2.028,.257,.224,-.024],[2.040,.272,.235,-.024],[2.051,.254,.221,-.024],[2.059,.187,.158,-.024]],ma,meta);
  loft(g,[[2.057,.196,.164,-.025],[2.089,.198,.165,-.025]],felt);
  box(g,.139,2.073,.102,.050,.022,.015,black).rotation.y=.63;
  box(g,.148,2.079,.103,.018,.024,.007,warm).rotation.y=.63;
  loop(g,0,2.041,-.024,.269,.233,.0027,ma,meta);
 }
 {
  const {g,ma,meta}=create(head,'beret');
  loft(g,[[2.027,.185,.153,-.022],[2.066,.197,.167,-.023]],black);
  const crown=ell(g,-.036,2.135,-.025,.242,.109,.181,ma,meta);
  crown.rotation.z=-.18;
  seg(g,[-.069,2.231,-.023],[-.086,2.258,-.015],[[0,.012,.012],[.85,.010,.010],[1,.005,.005]],ma,meta);
  tube(g,[[.16,2.084,.088],[.112,2.184,.081],[-.057,2.237,.009]],.0025,felt);
 }
 {
  const {g,ma,meta}=create(head,'visor');
  loft(g,[[2.018,.197,.167,-.022],[2.029,.207,.177,-.022],[2.069,.208,.177,-.022],[2.080,.203,.171,-.022]],ma,meta);
  ell(g,0,2.027,.169,.192,.015,.145,ma,meta).rotation.x=.08;
  loop(g,0,2.075,-.022,.205,.175,.0026,light);
  box(g,0,2.053,-.185,.067,.023,.011,black);
  // A small open crown keeps the forehead band visually distinct.
 }
 {
  const {g,ma,meta}=create(head,'headphones');
  tube(g,[[-.213,1.906,-.018],[-.222,2.026,-.021],[-.169,2.189,-.026],[0,2.281,-.026],[.169,2.189,-.026],[.222,2.026,-.021],[.213,1.906,-.018]],.021,ma,meta);
  tube(g,[[-.191,2.113,-.022],[-.12,2.21,-.025],[0,2.252,-.025],[.12,2.21,-.025],[.191,2.113,-.022]],.014,black);
  for(const s of [-1,1]){
   ell(g,s*.205,1.888,-.017,.049,.075,.059,black);
   ell(g,s*.234,1.888,-.017,.030,.062,.050,ma,meta);
   ell(g,s*.256,1.888,-.017,.010,.042,.033,metal);
   box(g,s*.215,1.961,-.018,.029,.070,.029,ma,meta);
  }
 }
 // The eye silhouettes use separate frames and lenses, with hinges and temples.
 function frames(id,shape,withLens){
  const {g,ma,meta}=create(head,id);
  for(const s of [-1,1]){
   const x=s*.072;
   const pts=Array.from({length:29},(_,i)=>{const a=i*2*Math.PI/28,c=Math.cos(a),v=Math.sin(a);
    const oval=shape==='round',sport=shape==='sport';
    const dx=(oval?.052:sport?.064:.059)*Math.sign(c)*Math.pow(Math.abs(c),sport?.55:1);
    const dy=(oval?.049:sport?.032:.044)*Math.sign(v)*Math.pow(Math.abs(v),sport?.58:1)*(shape==='aviator'&&v<0?1.08:1);
    return [x+dx,1.921+dy,.161-.016*Math.abs(c)]
   });
   tube(g,pts,shape==='sport'?.0075:.006,ma,meta);
   if(withLens){
    // Curved lens shares the outline of the chosen frame (including its corners).
    const v=[x,1.921,.167],ix=[];
    for(let i=0;i<28;i++)v.push(...pts[i]);
    for(let i=0;i<28;i++)ix.push(0,1+i,1+(i+1)%28);
    const geo=new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.Float32BufferAttribute(v,3));
    geo.setIndex(ix);geo.computeVertexNormals();
    mesh(g,geo,glass,0,0,0);
    const h=shape==='sport'?.018:.028;
    tube(g,[[x-.032,1.921+h-.009,.164],[x-.013,1.921+h,.170],[x+.009,1.921+h+.002,.169]],.0018,lens);
   }
   tube(g,[[s*.132,1.937,.143],[s*.176,1.935,.071],[s*.189,1.910,-.017]],shape==='sport'?.008:.0055,ma,meta);
   ell(g,s*.133,1.935,.145,.006,.006,.004,metal);
  }
  tube(g,[[-.017,1.931,.153],[0,1.94,.162],[.017,1.931,.153]],.005,ma,meta);
  return {g,ma,meta};
 }
 const {g:aviator,ma:avia,meta:avmeta}=frames('sunglasses','aviator',true);
 tube(aviator,[[-.015,1.961,.152],[0,1.965,.158],[.015,1.961,.152]],.004,avia,avmeta);
 frames('roundglasses','round',false);
 frames('sportglasses','sport',true);
 // Neckwear follows the upper torso and clearances are designed around layered tops.
 {
  const {g,ma,meta}=create(chest,'chain');
  const curve=new THREE.CatmullRomCurve3([[-.094,1.665,.010],[-.103,1.603,.113],[-.068,1.505,.173],[0,1.478,.188],[.068,1.505,.173],[.103,1.603,.113],[.094,1.665,.010]].map(a=>new THREE.Vector3(...a)));
  const linkGeo=new THREE.TorusGeometry(.008,.0025,6,10);
  for(let i=0;i<40;i++){
   const t=i/39,p=curve.getPoint(t),link=mesh(g,linkGeo,ma,p.x,p.y,p.z,meta);link.scale.set(1,1.35,1);
   link.rotation.z=Math.atan2(-curve.getTangent(t).x,curve.getTangent(t).y);
   link.rotation.y=i%2?Math.PI*.33:-Math.PI*.10;
  }
 }
 {
  const {g,ma,meta}=create(chest,'scarf');
  loft(g,[[1.593,.096,.113,.009],[1.615,.114,.120,.015],[1.652,.115,.111,.009],[1.685,.099,.093,-.006],[1.698,.092,.089,-.009]],ma,meta);
  for(const s of [-1,1]){
   let x=s*.049;
   const y=s===1?1.313:1.404;
   loft(g,[[y,.037,.012,.171,x,.66],[y+.025,.042,.017,.176,x,.78],[1.53,.043,.024,.169,x*.75],[1.622,.035,.030,.121,x*.88]],ma,meta);
   for(let i=-2;i<=2;i++)tube(g,[[x+.014*i,y+.006,.177],[x+.014*i,y-.017,.182]],.0027,ma,meta);
   for(let i=0;i<4;i++)tube(g,[[x-.030,y+.032+i*.016,.183],[x,y+.035+i*.016,.195],[x+.030,y+.032+i*.016,.183]],.002,black);
  }
 }
 {
  const {g,ma,meta}=create(chest,'tie');
  tube(g,[[-.087,1.654,.058],[-.058,1.628,.114],[0,1.579,.166],[.058,1.628,.114],[.087,1.654,.058]],.011,ma,meta);
  loft(g,[[1.547,.012,.009,.185],[1.577,.028,.016,.165],[1.604,.020,.012,.148]],ma,meta);
  loft(g,[[1.223,.003,.005,.196],[1.257,.040,.010,.189,0,.6],[1.410,.030,.014,.185,0,.72],[1.548,.017,.012,.181]],ma,meta);
  box(g,0,1.404,.20,.056,.009,.009,metal);
 }
 {
  const {g,ma,meta}=create(chest,'bowtie');
  tube(g,[[-.087,1.654,.055],[-.056,1.626,.101],[0,1.609,.142],[.056,1.626,.101],[.087,1.654,.055]],.009,ma,meta);
  for(const s of [-1,1]){
   loft(g,[[1.58,.034,.013,.146,s*.05,.62],[1.612,.045,.021,.153,s*.052,.63],[1.639,.037,.012,.146,s*.054,.64]],ma,meta);
   tube(g,[[s*.008,1.609,.170],[s*.067,1.604,.175]],.0025,felt);
  }
  box(g,0,1.609,.174,.033,.041,.026,ma,meta);
 }
 // Wrist designs use the wrist bone and adapt to the narrower Studio body.
 const left=arms.find(a=>a.side<0||a.side==='left'||a.side==='L')||arms[0];
 if(left){
  const {fore,wrist}=left,s=Math.sign(wrist[0])||-1,x=wrist[0],y=wrist[1]+.025,z=wrist[2];
  {
   const {g,ma,meta}=create(fore,'bracelet');
   loop(g,x,y,z,.047,.046,.0045,black);
   for(let i=0;i<15;i++){const a=i*2*Math.PI/15;ell(g,x+.047*Math.sin(a),y,z+.046*Math.cos(a),.011,.011,.011,i%5===0?metal:ma,i%5===0?undefined:meta)}
  }
  {
   const {g,ma,meta}=create(fore,'smartwatch');
   seg(g,[x-s*.003,y+.019,z-.005],[x,y-.019,z],[[0,.048,.048],[1,.048,.048]],ma,meta);
   box(g,x,y,z+.048,.065,.071,.026,metal);
   box(g,x,y,z+.064,.055,.061,.009,glass);
   for(const d of [-.011,.007])box(g,x,y+d,z+.069,.032,.004,.002,lens);
   box(g,x,y-.022,z+.069,.016,.004,.002,M('#78c8ad'));
   box(g,x+s*.036,y,z+.052,.009,.013,.012,black);
  }
 }
 // Bags: soft-shell body, a front pocket, straps and small fasteners.
 {
  const {g,ma,meta}=create(chest,'crossbody');
  const x=female?.158:.171;
  tube(g,[[-.195,1.596,-.080],[-.200,1.586,.060],[-.124,1.490,.145],[.030,1.347,.183],[x,1.215,.170]],.019,ma,meta);
  tube(g,[[-.194,1.596,-.080],[-.075,1.466,-.150],[.105,1.301,-.123],[x,1.215,.081]],.019,ma,meta);
  loft(g,[[1.105,.092,.043,.181,x,.65],[1.136,.114,.063,.177,x,.65],[1.244,.113,.060,.166,x,.65],[1.267,.087,.037,.165,x,.65]],ma,meta);
  loft(g,[[1.162,.104,.017,.232,x,.65],[1.224,.107,.026,.226,x,.65],[1.261,.088,.019,.204,x,.65]],dark);
  box(g,x,1.179,.256,.036,.026,.008,metal);
  box(g,x,1.179,.261,.018,.012,.003,black);
 }
 {
  const {g,ma,meta}=create(chest,'tote');
  const x=female?-.238:-.245;
  const z=.163;
  for(const dz of [-.03,.034])tube(g,[[x-.06,1.24,z+dz],[x-.086,1.431,z+dz-.038],[x-.034,1.565,z+dz-.086],[x+.043,1.495,z+dz-.040],[x+.064,1.24,z+dz]],.011,ma,meta);
  loft(g,[[1.003,.101,.048,z,x,.65],[1.034,.120,.064,z,x,.65],[1.218,.126,.061,z,x,.65],[1.256,.119,.058,z,x,.65]],ma,meta);
  loop(g,x,1.246,z,.118,.060,.003,dark);
  tube(g,[[x-.103,1.058,z+.054],[x,1.055,z+.064],[x+.105,1.058,z+.054]],.003,stitch);
  box(g,x,1.168,z+.065,.045,.040,.006,warm);
  box(g,x,1.168,z+.069,.019,.014,.003,dark);
 }
 {
  const {g,ma,meta}=create(pelvis,'waistbag');
  const width=female?.190:.177;
  const z=.005;
  loft(g,[[1.023,width+.025,.132,z,0,.82],[1.065,width+.025,.132,z,0,.82]],black);
  loft(g,[[.969,.085,.050,.166,.039,.66],[.986,.120,.067,.162,.039,.7],[1.064,.119,.067,.160,.039,.68],[1.089,.079,.041,.155,.039,.66]],ma,meta);
  tube(g,[[-.071,1.053,.213],[.035,1.072,.228],[.145,1.054,.215]],.004,dark);
  box(g,.10,1.059,.228,.022,.008,.007,metal).rotation.z=-.16;
  box(g,.10,1.043,.231,.009,.021,.006,metal).rotation.z=-.16;
  box(g,-.14,1.045,.104,.036,.038,.018,warm);
 }
}
