// Vesti Studio — original, procedural stylized avatar. No game assets are used.
// All geometry and materials are assembled locally; the wardrobe uses the same
// tagged variants as the original Vesti characters.
import * as THREE from 'three';
import {studioPalette} from './avatar-config.js?v=14';
const M=(color,name='',roughness=.75)=>new THREE.MeshStandardMaterial({color,roughness,metalness:0,name});
const tag=(category,choice)=>({vesti_category:category,vesti_variant_slot:category,vesti_variant:choice});
const tint=(slot,color,name='')=>M(color,'TINT_'+slot.toUpperCase()+' | '+name);
const origin=o=>o.userData.origin||[0,0,0];
function addAt(parent,obj,x=0,y=0,z=0){const p=origin(parent);obj.position.set(x-p[0],y-p[1],z-p[2]);parent.add(obj);return obj}
function joint(parent,name,x,y,z){const b=new THREE.Bone();b.name=name;b.userData.origin=[x,y,z];return addAt(parent,b,x,y,z)}
function variant(parent,slot,choice){const g=new THREE.Group();g.name=slot+'_'+choice;Object.assign(g.userData,tag(slot,choice));g.userData.origin=origin(parent);parent.add(g);return g}
function mesh(parent,geo,ma,x,y,z,meta){const o=new THREE.Mesh(geo,ma);if(meta)Object.assign(o.userData,meta);return addAt(parent,o,x,y,z)}
const sphere=new THREE.SphereGeometry(1,28,18);
function ell(parent,x,y,z,rx,ry,rz,ma,meta){const o=mesh(parent,sphere,ma,x,y,z,meta);o.scale.set(rx,ry,rz);return o}
function ringsGeo(rings,n=32){
 // horizontal rounded cross-sections: y, half-width, half-depth, center-z,
 // optional center-x and squareness. Small end rings produce rounded caps.
 const v=[],indices=[];
 for(const [y,rx,rz,z=0,x=0,p=1] of rings)for(let i=0;i<n;i++){
  const a=i*2*Math.PI/n,s=Math.sin(a),c=Math.cos(a);
  v.push(x+rx*Math.sign(s)*Math.pow(Math.abs(s),p),y,z+rz*Math.sign(c)*Math.pow(Math.abs(c),p))
 }
 for(let j=0;j<rings.length-1;j++)for(let i=0;i<n;i++){
  const a=j*n+i,b=j*n+(i+1)%n,c=b+n,d=a+n;indices.push(a,b,d,b,c,d)
 }
 for(let i=1;i<n-1;i++){indices.push(0,i+1,i);const a=(rings.length-1)*n;indices.push(a,a+i,a+i+1)}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(v,3));g.setIndex(indices);g.computeVertexNormals();return g
}
function loft(parent,rings,material,meta,n){return mesh(parent,ringsGeo(rings,n),material,0,0,0,meta)}
function seg(parent,a,b,profile,material,meta,n=24){
 const av=new THREE.Vector3(...a),bv=new THREE.Vector3(...b),d=bv.clone().sub(av),L=d.length();
 const g=ringsGeo(profile.map(([t,w,h])=>[t*L,w,h]),n);
 const o=mesh(parent,g,material,...a,meta);o.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());return o
}
function tube(parent,points,r,material,meta){
 const curve=new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p)));
 return mesh(parent,new THREE.TubeGeometry(curve,Math.max(12,points.length*5),r,8,false),material,0,0,0,meta)
}
function box(parent,x,y,z,w,h,d,material,meta){return mesh(parent,new THREE.BoxGeometry(w,h,d),material,x,y,z,meta)}
const skin=M('#c98b63'),skinLight=M('#d69c77'),skinShadow=M('#985e46'),innerEar=M('#ae7056');
const sole=M('#e7e3da'),rubber=M('#2b323b'),trim=M('#cbd3d7'),dark=M('#263343'),stitch=M('#8399a8'),metal=M('#9ca9ba','',.35);
const black=M('#202635'),white=M('#f9f2df','',.52),iris=M('#385666','',.38),pupil=M('#202b33','',.4),glint=M('#ffffff','',.2);
const hairColors=studioPalette.hair;
function hairCap(parent,ma,style,meta){
 // Bulky crown with an intentional, asymmetric raised forehead hairline.
 const v=[],idx=[],n=44,rows=12;
 const crownY=2.058,rx=.194,rz=.151;
 for(let j=0;j<=rows;j++)for(let i=0;i<n;i++){
  const a=2*Math.PI*i/n,c=Math.cos(a),s=Math.sin(a);
  const edge=1.55+.67*(1-Math.max(0,c))-.13*Math.sin(2*a)*Math.max(0,c);
  const phi=.035+(edge-.035)*j/rows;
  const puff=style==='buzz'?.94:1.0;
  v.push(rx*puff*Math.sin(phi)*s,crownY+.146*Math.cos(phi),-.025+rz*puff*Math.sin(phi)*c);
 }
 for(let j=0;j<rows;j++)for(let i=0;i<n;i++){const a=j*n+i,b=j*n+(i+1)%n;idx.push(a,a+n,b,b,a+n,b+n)}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(v,3));g.setIndex(idx);g.computeVertexNormals();mesh(parent,g,ma,0,0,0,meta);
}
function sweptLock(parent,a,b,c,width,height,ma,meta){
 const points=[a,b,c],curve=new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p)));
 const vertices=[],indices=[],nr=12,ns=12;
 for(let i=0;i<=nr;i++){
  const t=i/nr,pos=curve.getPoint(t),tangent=curve.getTangent(t).normalize(),normal=new THREE.Vector3(0,0,1).cross(tangent).normalize(),bin=tangent.clone().cross(normal).normalize();
  const k=(.22+.78*Math.sin(Math.PI*t)**.55)*(1-.86*t**5);
  for(let j=0;j<ns;j++){const a=2*Math.PI*j/ns;const p=pos.clone().addScaledVector(normal,Math.cos(a)*width*k).addScaledVector(bin,Math.sin(a)*height*k);vertices.push(...p.toArray())}
 }
 for(let i=0;i<nr;i++)for(let j=0;j<ns;j++){const a=i*ns+j,b=i*ns+(j+1)%ns;indices.push(a,b,a+ns,b,b+ns,a+ns)}
 for(let j=1;j<ns-1;j++){indices.push(0,j+1,j);const a=nr*ns;indices.push(a,a+j,a+j+1)}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));g.setIndex(indices);g.computeVertexNormals();return mesh(parent,g,ma,0,0,0,meta);
}
export function createStylizedAvatar(){
 const root=new THREE.Group();root.name='Vesti Studio | Avatar original';root.userData.stylized=true;root.userData.origin=[0,0,0];
 const pelvis=joint(root,'pelvis',0,1.015,0),spine=joint(pelvis,'spine',0,1.18,0),chest=joint(spine,'chest',0,1.43,0),neck=joint(chest,'neck',0,1.67,0),head=joint(neck,'head',0,1.78,0);
 // Head: cheekbones, tapered jaw, crown and subtle planar shaping (stylized).
 loft(head,[[1.716,.052,.052,.027],[1.735,.097,.079,.019],[1.762,.135,.102,.008],[1.80,.153,.116,.004],[1.85,.164,.126,0],[1.90,.173,.133,-.009],[1.95,.169,.130,-.014],[2.01,.164,.127,-.018],[2.06,.151,.116,-.021],[2.105,.115,.087,-.021],[2.13,.058,.044,-.021],[2.138,.006,.006,-.021]],skin,null,48);
 loft(neck,[[1.555,.092,.079,-.011],[1.63,.081,.077,-.012],[1.69,.065,.067,-.009],[1.77,.062,.061,-.006]],skin);
 // Ears with inset bowl.
 for(const side of [-1,1]){
  let e=ell(head,side*.169,1.875,-.005,.035,.056,.028,skin);e.rotation.z=side*-.12;
  ell(head,side*.183,1.875,.016,.014,.032,.010,innerEar);
  ell(head,side*.171,1.852,.016,.016,.018,.011,skin)
 }
 // Eyes sit in the facial surface, with sculpted eyelid outline and iris.
 const eyes=[];
 for(const s of [-1,1]){
  const x=s*.071,y=1.915;
  const eye=joint(head,'studioEye'+s,x,y,.107);eyes.push(eye);
  let rim=ell(eye,x,y,.113,.049,.021,.014,skinShadow);rim.rotation.y=s*.19;rim.rotation.z=s*.09;
  let scl=ell(eye,x,y,.124,.045,.015,.009,white);scl.rotation.y=s*.16;scl.rotation.z=s*.09;
  ell(eye,x,y+.001,.132,.014,.014,.006,iris);
  ell(eye,x,y+.001,.138,.0067,.007,.0028,pupil);
  ell(eye,x-.004,y+.006,.140,.003,.003,.0015,glint);
  tube(head,[[s*.026,1.950,.122],[s*.060,1.955,.125],[s*.094,1.960,.115],[s*.123,1.951,.091]],.0065,M('#4a322a'));
 }
 // Nose and mouth. The profile is sculpted, not a painted photograph.
 loft(head,[[1.842,.018,.013,.119],[1.855,.032,.020,.135],[1.87,.029,.028,.143],[1.895,.021,.024,.130],[1.925,.017,.013,.119],[1.946,.013,.007,.115]],skinLight,null,28);
 for(const s of [-1,1])ell(head,s*.021,1.851,.144,.008,.0035,.003,skinShadow);
 tube(head,[[-.046,1.806,.111],[-.027,1.797,.121],[0,1.796,.128],[.027,1.797,.121],[.046,1.806,.111]],.0043,M('#77443b'));
 tube(head,[[-.025,1.789,.119],[0,1.784,.124],[.025,1.789,.119]],.0034,M('#b47660'));
 // Original hair plus optional interchangeable styles.
 for(const style of Object.keys(hairColors)){
  const h=variant(head,'hair',style),ma=tint('hair',hairColors[style],style),meta={vesti_category:'hair'};
  hairCap(h,ma,style,meta);
  if(style!=='buzz'){
   const lift=style==='quiff'?.060:style==='wavy'?.036:.011;
   for(let i=0;i<4;i++){const a=-.141+i*.055;sweptLock(h,[a,2.078+i*.015,.098],[a+.045,2.194+lift-i*.005,.005],[a+.12,2.129,-.108],.049,.031,ma,meta)}
   for(const s of [-1,1]){sweptLock(h,[s*.157,2.08,.04],[s*.174,2.021,.02],[s*.163,1.954,-.015],.028,.026,ma,meta)}
  }
  if(style==='long'||style==='pony'){
   for(let i=0;i<5;i++){const x=(i-2)*.048;sweptLock(h,[x,2.10,-.10],[x,1.96,-.174],[x*.8,1.65,-.13],.048,.043,ma,meta)}
   if(style==='pony')sweptLock(h,[0,2.04,-.15],[0,1.9,-.25],[.04,1.69,-.20],.08,.067,ma,meta)
  }
 }
 // Torso and modular tops.
 for(const style of ['tee','polo','hoodie']){
  const g=variant(chest,'top',style),color=studioPalette.top[style],ma=tint('top',color,style),meta={vesti_category:'top'};
  const widen=style==='hoodie'?.023:0;
  loft(g,[[.973,.173+widen,.116+widen,0,0,.76],[1.045,.181+widen,.114+widen,0,0,.8],[1.15,.168+widen,.112+widen,0,0,.85],[1.27,.194+widen,.127+widen,0],[1.43,.246+widen,.135+widen,0],[1.53,.253+widen,.127+widen,-.005],[1.60,.206+widen,.098+widen,-.008],[1.645,.097,.078,-.009]],ma,meta);
  const collar=tint('top',color,'collar');tube(g,[[-.088,1.644,.009],[-.075,1.619,.062],[0,1.599,.106],[.075,1.619,.062],[.088,1.644,.009]],.011,collar,meta);
  if(style==='polo'){
   for(const s of [-1,1]){const c=box(g,s*.050,1.596,.102,.073,.052,.012,ma,meta);c.rotation.z=s*-.42}
   for(let i=0;i<3;i++)ell(g,0,1.554-.023*i,.139,.008,.008,.004,trim);
  }
  if(style==='hoodie'){
   ell(g,0,1.638,-.065,.132,.111,.097,ma,meta);
   for(const s of [-1,1])tube(g,[[s*.045,1.61,.100],[s*.050,1.545,.145],[s*.055,1.48,.145]],.006,trim);
   const pocket=loft(g,[[1.12,.105,.012,.117],[1.136,.125,.021,.115],[1.20,.113,.018,.119],[1.224,.082,.009,.124]],ma,meta);
   tube(g,[[-.11,1.15,.133],[-.07,1.208,.138],[.07,1.208,.138],[.11,1.15,.133]],.004,trim)
  }
  if(style==='tee'){// small original embroidered Vesti mark
   tube(g,[[.106,1.493,.125],[.120,1.467,.132],[.134,1.493,.122]],.0035,M('#697d80'))
  }
 }
 // Arms: upper arm, forearm and hand bones, attached variants move naturally.
 for(const s of [-1,1]){
  const shoulder=[s*.224,1.515,0],elbow=[s*.302,1.237,.008],wrist=[s*.335,1.015,.035];
  const upper=joint(chest,'upper_arm'+(s<0?'L':'R'),...shoulder),fore=joint(upper,'forearm'+(s<0?'L':'R'),...elbow),hand=joint(fore,'hand'+(s<0?'L':'R'),...wrist);
  seg(upper,shoulder,elbow,[[0,.064,.062],[.16,.080,.071],[.42,.075,.065],[.73,.060,.054],[1,.052,.050]],skin);
  ell(upper,...elbow,.051,.056,.048,skin);
  seg(fore,elbow,wrist,[[0,.052,.049],[.23,.062,.055],[.52,.051,.047],[.86,.036,.038],[1,.033,.034]],skin);
  ell(fore,...wrist,.033,.034,.033,skin);
  const palm=ell(hand,s*.34,.959,.039,.046,.076,.037,skin);palm.rotation.z=s*.10;
  ell(hand,s*.307,.971,.057,.020,.042,.022,skin);
  for(let i=0;i<4;i++)ell(hand,s*(.317+i*.017),.926-(i===1||i===2?.012:0),.043,.011,.033,.016,skin);
  for(const style of ['tee','polo','hoodie']){
   const g=variant(upper,'top',style),meta={vesti_category:'top'},color=studioPalette.top[style],ma=tint('top',color,style+' sleeve');
   const end=style==='hoodie'?elbow:[s*.273,1.368,.004];
   seg(g,shoulder,end,[[0,.070,.072],[.20,.096,.085],[.61,.089,.078],[.94,.077,.07],[1,.075,.069]],ma,meta);
   if(style==='hoodie'){
    const sleeve=variant(fore,'top','hoodie');
    seg(sleeve,elbow,wrist,[[0,.073,.069],[.25,.075,.066],[.70,.054,.051],[.92,.046,.045],[1,.047,.046]],ma,meta);
    seg(sleeve,[s*.331,1.062,.030],wrist,[[0,.049,.048],[1,.045,.044]],tint('top',color,'cuff'),meta);
   }
  }
  if(s<0){const g=variant(fore,'accessory','watch');seg(g,[s*.333,1.04,.032],[s*.335,1.015,.035],[[0,.041,.042],[1,.041,.042]],rubber);ell(g,s*.349,1.033,.073,.025,.028,.012,metal);ell(g,s*.349,1.033,.082,.019,.022,.004,black)}
 }
 // Pants, shorts, full-length and footwear modules.
 for(const style of ['jeans','chino','shorts']){
  const g=variant(pelvis,'bottom',style),color=studioPalette.bottom[style],ma=tint('bottom',color,style),meta={vesti_category:'bottom'};
  loft(g,[[.916,.151,.085,0,0,.81],[.959,.181,.108,-.001,0,.78],[1.02,.181,.111,0,0,.82],[1.047,.165,.105,0,0,.82]],ma,meta);
  for(const s of [-1,1]){
   const x=s*.10,end=style==='shorts'?.57:.155;
   loft(g,[[end,.075,.067,.004,x],[end+.027,.076,.067,.004,x],[.41,.081,.071,.004,x],[.58,.098,.085,.003,x],[.74,.112,.093,0,x],[.874,.111,.10,0,x],[.975,.094,.098,0,x]].filter(([y])=>y>=end).sort((a,b)=>a[0]-b[0]),ma,meta);
   if(style==='shorts')loft(g,[[.16,.043,.042,0,x],[.27,.05,.045,0,x],[.45,.071,.061,0,x],[.62,.076,.070,0,x]],skin);
   if(style==='jeans'){tube(g,[[s*.176,.72,.031],[s*.168,.55,.047],[s*.158,.3,.035],[s*.155,.20,.027]],.0023,stitch);tube(g,[[s*.166,.961,.066],[s*.137,.932,.091],[s*.103,.924,.105]],.0025,stitch)}
  }
 }
 for(const style of ['boots','casual','runner'])for(const s of [-1,1]){
  const g=variant(root,'footwear',style),x=s*.103,meta={vesti_category:'footwear'};
  const color=studioPalette.footwear[style],ma=tint('footwear',color,style);
  loft(g,[[.005,.083,.147,.043,x,.7],[.018,.095,.160,.043,x,.68],[.052,.095,.159,.043,x,.68],[.063,.088,.151,.044,x,.72]],style==='boots'?rubber:sole);
  loft(g,[[.055,.086,.15,.043,x,.71],[.086,.088,.152,.044,x,.75],[.111,.083,.135,.035,x,.8],[.143,.070,.094,.006,x],[.177,.060,.066,-.008,x],[style==='boots'?.225:.181,.058,.061,-.009,x]],ma,meta);
  if(style==='boots')loft(g,[[.12,.068,.068,-.006,x],[.22,.073,.069,-.004,x],[.28,.071,.067,-.004,x]],ma,meta);
  for(let i=0;i<4;i++){const y=.143-i*.008,z=.071+i*.019;tube(g,[[x-.033,y,z],[x,y+.004,z+.006],[x+.033,y,z]],.0045,style==='boots'?trim:rubber)}
  if(style==='runner')tube(g,[[x+s*.082,.077,-.038],[x+s*.088,.085,.024],[x+s*.079,.077,.102]],.008,trim);
  box(g,x,.024,.192,.050,.014,.008,rubber);
 }
 // Optional accessories follow head/chest/arm movement.
 const glasses=variant(head,'accessory','glasses');
 for(const s of [-1,1]){
  const x=s*.073;const pts=Array.from({length:13},(_,i)=>{const a=i*2*Math.PI/12;return [x+.060*Math.cos(a),1.918+.036*Math.sin(a),.154-.018*Math.abs(Math.cos(a))]});tube(glasses,pts,.0055,black);
  tube(glasses,[[s*.128,1.923,.138],[s*.165,1.925,.071],[s*.183,1.905,-.005]],.005,black)
 }
 tube(glasses,[[-.016,1.922,.149],[0,1.931,.158],[.016,1.922,.149]],.005,black);
 const cap=variant(head,'accessory','cap');ell(cap,0,2.11,-.019,.190,.105,.160,black);ell(cap,0,2.060,.121,.166,.022,.139,black);
 const necklace=variant(chest,'accessory','necklace');tube(necklace,[[-.083,1.641,.057],[-.074,1.58,.093],[0,1.505,.137],[.074,1.58,.093],[.083,1.641,.057]],.0035,metal);ell(necklace,0,1.493,.14,.011,.018,.005,metal);
 const bag=variant(chest,'accessory','backpack');ell(bag,0,1.365,-.183,.171,.232,.112,dark);ell(bag,0,1.29,-.265,.126,.107,.048,black);
 for(const s of [-1,1])tube(bag,[[s*.145,1.545,-.123],[s*.173,1.517,.061],[s*.167,1.39,.121],[s*.145,1.24,.114]],.016,dark);
 root.userData.stylizedEyes=eyes;return root
}
export function createStylizedFaceMotion(root){
 if(!root?.userData.stylized||!Array.isArray(root.userData.stylizedEyes))return null;
 let elapsed=0;const eyes=root.userData.stylizedEyes;
 const apply=()=>{const t=elapsed%13.7;const blink=Math.max(...[2.3,6.9,11.5].map(s=>Math.max(0,1-Math.abs(t-s)/.115)));for(const eye of eyes)eye.scale.y=1-.93*blink};
 return {reset(){elapsed=0;apply()},setDemo(){},update(delta){if(Number.isFinite(delta)&&delta>0){elapsed+=Math.min(.1,delta);apply()}}}
}
// Dispose the generated mesh buffers on switching presets. The sphere and
// constant palette are shared, so leave those reusable resources intact.
export function releaseStylizedAvatar(root){
 if(!root?.userData.stylized||!Array.isArray(root.userData.stylizedEyes))return;
 const geos=new Set(),materials=new Set();
 root.traverse(o=>{if(o.isMesh){if(o.geometry!==sphere)geos.add(o.geometry);materials.add(o.material)}});
 for(const g of geos)g.dispose();
 const shared=new Set([skin,skinLight,skinShadow,innerEar,sole,rubber,trim,dark,stitch,metal,black,white,iris,pupil,glint]);
 for(const m of materials)if(!shared.has(m))m.dispose()
}
