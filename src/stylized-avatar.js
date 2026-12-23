// Vesti Studio — original, procedural stylized avatar. No game assets are used.
// All geometry and materials are assembled locally; the wardrobe uses the same
// tagged variants as the original Vesti characters.
import * as THREE from 'three';
import {addStudioTops} from './studio-tops.js?v=16';
import {addStudioLower} from './studio-lower.js?v=22';
import {addStudioAccessories} from './studio-accessories.js?v=16';
import {addStudioExpansion} from './studio-expansion.js?v=28';
import {studioPalette} from './avatar-config.js?v=28';
import {sanitizeFace} from './face-customization.js?v=15';
import {sanitizeStudio,studioSkinColors,studioLipColors,studioBrowColors,studioEyeColors} from './studio-config.js?v=28';
const M=(color,name='',roughness=.75)=>new THREE.MeshStandardMaterial({color,roughness,metalness:0,name});
const tag=(category,choice)=>({vesti_category:category,vesti_variant_slot:category,vesti_variant:choice});
const tint=(slot,color,name='')=>M(color,'TINT_'+slot.toUpperCase()+' | '+name);
const origin=o=>o.userData.origin||[0,0,0];
function addAt(parent,obj,x=0,y=0,z=0){const p=origin(parent);obj.position.set(x-p[0],y-p[1],z-p[2]);parent.add(obj);return obj}
function joint(parent,name,x,y,z){const b=new THREE.Bone();b.name=name;b.userData.origin=[x,y,z];return addAt(parent,b,x,y,z)}
function feature(parent,name,x,y,z){const g=new THREE.Group();g.name=name;g.userData.origin=[x,y,z];addAt(parent,g,x,y,z);return g}
// Each lower garment's leg is explicitly tagged for the optional exploration rig.
function walkPart(parent,side){const g=new THREE.Group();g.name=side<0?'walkLegL':'walkLegR';g.userData.walkSide=side;g.userData.origin=origin(parent);parent.add(g);return g}
function variant(parent,slot,choice){const g=new THREE.Group();g.name=slot+'_'+choice;Object.assign(g.userData,tag(slot,choice));g.userData.origin=origin(parent);parent.add(g);return g}
function mesh(parent,geo,ma,x,y,z,meta){const o=new THREE.Mesh(geo,ma);if(meta)Object.assign(o.userData,meta);return addAt(parent,o,x,y,z)}
const sphere=new THREE.SphereGeometry(1,28,18),curlSphere=new THREE.SphereGeometry(1,16,12);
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
  const puff=['buzz','fade','undercut','mohawk'].includes(style)?.94:1.0;
  v.push(rx*puff*Math.sin(phi)*s,crownY+.146*Math.cos(phi),-.025+rz*puff*Math.sin(phi)*c);
 }
 for(let j=0;j<rows;j++)for(let i=0;i<n;i++){const a=j*n+i,b=j*n+(i+1)%n;idx.push(a,a+n,b,b,a+n,b+n)}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(v,3));g.setIndex(idx);g.computeVertexNormals();mesh(parent,g,ma,0,0,0,meta);
}
function sweptLock(parent,a,b,c,width,height,ma,meta){
 const points=[a,b,c],curve=new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p)));
 const vertices=[],indices=[],nr=12,ns=12;
 for(let i=0;i<=nr;i++){
  const t=i/nr,pos=curve.getPoint(t),tangent=curve.getTangent(t).normalize(),normal=(Math.abs(tangent.z)>.97?new THREE.Vector3(0,1,0):new THREE.Vector3(0,0,1)).cross(tangent).normalize(),bin=tangent.clone().cross(normal).normalize();
  const k=(.22+.78*Math.sin(Math.PI*t)**.55)*(1-.86*t**5);
  for(let j=0;j<ns;j++){const a=2*Math.PI*j/ns;const p=pos.clone().addScaledVector(normal,Math.cos(a)*width*k).addScaledVector(bin,Math.sin(a)*height*k);vertices.push(...p.toArray())}
 }
 for(let i=0;i<nr;i++)for(let j=0;j<ns;j++){const a=i*ns+j,b=i*ns+(j+1)%ns;indices.push(a,b,a+ns,b,b+ns,a+ns)}
 for(let j=1;j<ns-1;j++){indices.push(0,j+1,j);const a=nr*ns;indices.push(a,a+j,a+j+1)}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));g.setIndex(indices);g.computeVertexNormals();return mesh(parent,g,ma,0,0,0,meta);
}
export function createStylizedAvatar(preset='vesti_studio'){
 const female=preset==='vesti_studio_female';
 // Mutable palette is per avatar/viewer, never shared with the other character.
 const skin=M('#c98b63'),skinLight=M('#d69c77'),skinShadow=M('#985e46'),innerEar=M('#ae7056'),iris=M('#385666','',.38),browMat=M('#4a322a'),lipMat=M('#77443b'),lipLight=M('#b47660'),beardMat=M('#30251f'),freckleMat=M('#8f5e44');
 const root=new THREE.Group();root.name=female?'Vesti Studio | Feminino':'Vesti Studio | Masculino';root.userData.stylized=true;root.userData.origin=[0,0,0];
 const pelvis=joint(root,'pelvis',0,1.015,0),spine=joint(pelvis,'spine',0,1.18,0),chest=joint(spine,'chest',0,1.43,0),neck=joint(chest,'neck',0,1.67,0),head=joint(neck,'head',0,1.78,0);
 // Head: cheekbones, tapered jaw, crown and subtle planar shaping (stylized).
 const headRings=[[1.716,.052,.052,.027],[1.735,.097,.079,.019],[1.762,.135,.102,.008],[1.80,.153,.116,.004],[1.85,.164,.126,0],[1.90,.173,.133,-.009],[1.95,.169,.130,-.014],[2.01,.164,.127,-.018],[2.06,.151,.116,-.021],[2.105,.115,.087,-.021],[2.13,.058,.044,-.021],[2.138,.006,.006,-.021]];
 const headMesh=loft(head,headRings.map(([y,x,z,c])=>[y,x*(female?(y<1.84?.90:.97):1),z,c]),skin,null,48);
 loft(neck,[[1.555,.092,.079,-.011],[1.63,.081,.077,-.012],[1.69,.065,.067,-.009],[1.77,.062,.061,-.006]].map(([y,x,z,c])=>[y,x*(female?.88:1),z,c]),skin);
 const ears=[];
 // Ears with inset bowl and separate piercings.
 for(const side of [-1,1]){
  const eX=side*(female?.162:.169),ear=feature(head,'ear'+side,eX,1.875,-.005);ears.push(ear);
  let e=ell(ear,eX,1.875,-.005,.035,.056,.028,skin);e.rotation.z=side*-.12;
  ell(ear,eX+side*.014,1.875,.016,.014,.032,.010,innerEar);
  ell(ear,eX+side*.002,1.852,.016,.016,.018,.011,skin);
 }
 const eyes=[],eyePivots=[],brows=[];
 for(const side of [-1,1]){
  const x=side*(female?.070:.071),y=1.915;
  const pivot=feature(head,'eyePivot'+side,x,y,.107);eyePivots.push(pivot);
  const eye=feature(pivot,'studioEye'+side,x,y,.107);eyes.push(eye);
  let rim=ell(eye,x,y,.113,.049,.021*(female?1.12:1),.014,skinShadow);rim.rotation.y=side*.19;rim.rotation.z=side*.09;
  let scl=ell(eye,x,y,.124,.045,.015*(female?1.20:1),.009,white);scl.rotation.y=side*.16;scl.rotation.z=side*.09;
  ell(eye,x,y+.001,.132,.014*(female?1.10:1),.014*(female?1.10:1),.006,iris);
  ell(eye,x,y+.001,.138,.0067,.007,.0028,pupil);
  ell(eye,x-.004,y+.006,.140,.003,.003,.0015,glint);
  if(female)tube(eye,[[side*.031,y+.010,.132],[side*.067,y+.019,.136],[side*.105,y+.013,.122],[side*.117,y+.016,.110]],.0033,black);
  const brow=feature(head,'brow'+side,x,1.955,.116);brows.push(brow);
  tube(brow,[[side*.026,1.950,.122],[side*.060,1.955,.125],[side*.094,1.960+(female?.003:0),.115],[side*.123,1.951,.091]],female?.0052:.0065,browMat);
 }
 // Independent nose, mouth, lips and brows, with a neutral copy of their
 // geometry and transforms so changes never accumulate.
 const nose=feature(head,'nose',0,1.89,.119);
 loft(nose,[[1.842,.018,.013,.119],[1.855,.032,.020,.135],[1.87,.029,.028,.143],[1.895,.021,.024,.130],[1.925,.017,.013,.119],[1.946,.013,.007,.115]].map(([y,x,z,c])=>[y,x*(female?.86:1),z*(female?.89:1),c]),skinLight,null,28);
 for(const side of [-1,1])ell(nose,side*(female?.018:.021),1.851,.144,.0075,.0035,.003,skinShadow);
 const mouth=feature(head,'mouth',0,1.796,.124);
 tube(mouth,[[-.046,1.806,.111],[-.027,1.797,.121],[0,1.796,.128],[.027,1.797,.121],[.046,1.806,.111]],female?.0051:.0043,lipMat);
 tube(mouth,[[-.025,1.789,.119],[0,1.784,.124],[.025,1.789,.119]],female?.0048:.0034,lipLight);
 const cosmetic=feature(head,'cosmetics',0,1.796,.124);
 const mustache=feature(cosmetic,'mustache',0,1.826,.132),goatee=feature(cosmetic,'goatee',0,1.755,.104),shortBeard=feature(cosmetic,'shortBeard',0,1.780,.10);
 for(const side of [-1,1])tube(mustache,[[side*.003,1.828,.135],[side*.023,1.827,.136],[side*.046,1.815,.114]],.0062,beardMat);
 const patchVertices=[0,1.755,.113,0,1.735,.099,.019,1.743,.102,.027,1.761,.110,.021,1.777,.112,-.021,1.777,.112,-.027,1.761,.110,-.019,1.743,.102];
 const patch=new THREE.BufferGeometry();patch.setAttribute('position',new THREE.Float32BufferAttribute(patchVertices,3));patch.setIndex([0,1,2,0,2,3,0,3,4,0,4,5,0,5,6,0,6,7,0,7,1]);patch.computeVertexNormals();mesh(goatee,patch,beardMat,0,0,0);
 for(const side of [-1,1]){tube(shortBeard,[[side*.144,1.839,.052],[side*.132,1.794,.069],[side*.098,1.756,.074],[side*.046,1.735,.081],[0,1.730,.080]],.014,beardMat);tube(shortBeard,[[side*.002,1.828,.135],[side*.024,1.826,.136],[side*.044,1.815,.115]],.0062,beardMat)}
 const extraBeards=Object.fromEntries(['stubble','full','pointed','boxed','mutton','handlebar','vandyke'].map(id=>[id,feature(cosmetic,id,0,1.796,.124)]));
 for(const [id,g] of Object.entries(extraBeards)){
  if(id==='stubble'){
   for(let j=0;j<5;j++)for(let i=0;i<13;i++){const x=(i-6)*.018,y=1.736+j*.022+(Math.abs(x)*.25);if(y>1.78&&Math.abs(x)<.05)continue;const z=.004+.115*Math.sqrt(Math.max(.04,1-(x/.155)**2))-.022*(1-j/5);ell(g,x,y,z,.0033,.0035,.003,beardMat)}
  }else if(id==='handlebar'||id==='vandyke'){
   for(const side of [-1,1])tube(g,[[side*.004,1.828,.138],[side*.029,1.825,.139],[side*.053,1.823,.116],[side*.067,1.837,.105]],.0065,beardMat);
   if(id==='vandyke')ell(g,0,1.748,.108,.034,.036,.022,beardMat);
  }else{
   const wide=id==='full'||id==='boxed',tip=id==='pointed'?1.674:id==='full'?1.685:1.72;
   for(const side of [-1,1]){
    const jaw=[[side*.153,1.861,.043],[side*.143,1.810,.065],[side*.111,1.765,.083],[side*.06,tip+.025,.093]];
    tube(g,id==='mutton'?jaw.slice(0,3):[...jaw,[0,tip+.018,.095]],wide?.027:.020,beardMat);
    if(id!=='mutton')tube(g,[[side*.004,1.827,.138],[side*.028,1.825,.139],[side*.051,1.812,.112]],.007,beardMat);
   }
   if(id!=='mutton')ell(g,0,tip+.028,.092,id==='pointed'?.034:.069,id==='pointed'?.060:.038,.032,beardMat);
  }
 }
 const freckles=[[],[]],piercings={stud:[],hoop:[]};
 for(const side of [-1,1]){
  for(let i=0;i<8;i++){const xx=.038+i*.013,yy=1.876+.008*Math.sin(i*2.4);const front=.130*Math.sqrt(Math.max(0,1-(xx/(female?.164:.169))**2))-.004;
   freckles[i<4?0:1].push(ell(head,side*xx,yy,front+.003,.0024+(i%3)*.0004,.0022,.0017,freckleMat))}
  const eX=side*(female?.162:.169),ear=ears[side<0?0:1];
  piercings.stud.push(ell(ear,eX+side*.012,1.838,.016,.008,.008,.007,metal));
  const hoop=mesh(ear,new THREE.TorusGeometry(.018,.0032,8,24),metal,eX+side*.015,1.823,.014);piercings.hoop.push(hoop);
 }
 // Original hair plus optional interchangeable styles.
 for(const style of Object.keys(hairColors)){
  const h=variant(head,'hair',style),ma=tint('hair',hairColors[style],style),meta={vesti_category:'hair'};
  if(style==='bald')continue;
  hairCap(h,ma,style,meta);
  const lock=(a,b,c,w,d)=>sweptLock(h,a,b,c,w,d,ma,meta);
  if(['fade','undercut','slickback','mohawk'].includes(style)){
   const count=style==='mohawk'?5:7;
   for(let i=0;i<count;i++){
    const t=i/(count-1),x=style==='mohawk'?Math.sin(i)*.012:(t-.5)*.27,z=.112-t*.21;
    if(style==='mohawk')lock([x,2.08,z],[x,2.295-.055*t,z-.026],[x,2.17,z-.06],.038,.034);
    else if(style==='fade')ell(h,x,2.15+.034*Math.sin(t*Math.PI),-.017,.037,.041,.112,ma,meta);
    else lock([x,2.055,.119],[x+.025,2.205+(style==='undercut'?.028:0),.015],[x,2.09,-.15],.036,.032)
   }
  }
  if(style==='coils')for(let j=0;j<5;j++)for(let k=0;k<15;k++){const a=k*Math.PI*2/15+j*.32,phi=.24+j*.29,o=mesh(h,curlSphere,ma,.187*Math.sin(phi)*Math.sin(a),2.06+.149*Math.cos(phi),-.025+.145*Math.sin(phi)*Math.cos(a),meta);o.scale.setScalar(.026+.004*Math.sin(k*3+j))}
  if(style==='locs')for(let k=0;k<13;k++){const a=.75+k*4.8/12,x=.174*Math.sin(a),z=-.025-.15*Math.cos(a),y=1.60+.12*Math.abs(Math.sin(a));tube(h,[[x*.68,2.15,z*.7],[x,2.00,z],[x*1.12,1.80,z-.025],[x*.86,y,z-.015]],.024,ma,meta)}
  if(style==='spacebuns')for(const side of [-1,1]){ell(h,side*.143,2.205,-.078,.091,.088,.091,ma,meta);for(let j=0;j<5;j++)ell(h,side*.143+.044*Math.sin(j*1.26),2.205+.045*Math.cos(j*1.26),-.124,.039,.039,.04,ma,meta)}
  if(style==='highpony'){ell(h,0,2.175,-.147,.067,.063,.065,ma,meta);lock([0,2.19,-.16],[.04,2.10,-.255],[.045,1.61,-.21],.087,.069)}
  if(style==='curtain'||style==='shoulderwaves')for(const side of [-1,1])for(let j=0;j<5;j++){const x=side*(.015+j*.031),z=.08-j*.032;lock([x,2.18,z],[side*(.12+j*.012),2.09,z+.035],[side*(.149+j*.007),style==='curtain'?1.96-j*.014:1.52+j*.027,z-.015],.039,.041)}
  if(['original','short','quiff','wavy','long','pony'].includes(style)){
   const lift=style==='quiff'?.060:style==='wavy'?.036:.011;
   for(let i=0;i<4;i++){const a=-.141+i*.055;lock([a,2.078+i*.015,.098],[a+.045,2.194+lift-i*.005,.005],[a+.12,2.129,-.108],.049,.031)}
   for(const side of [-1,1])lock([side*.157,2.08,.04],[side*.174,2.021,.02],[side*.163,1.954,-.015],.028,.026);
  }
  if(style==='long'||style==='pony'){
   for(let i=0;i<5;i++){const x=(i-2)*.048;lock([x,2.10,-.10],[x,1.96,-.174],[x*.8,1.65,-.13],.048,.043)}
   if(style==='pony')lock([0,2.04,-.15],[0,1.9,-.25],[.04,1.69,-.20],.08,.067)
  }
  if(style==='sidepart'||style==='pixie'){
   for(let i=0;i<5;i++){const z=.107-i*.043;lock([-.15,2.076,z],[-.025,2.193+(style==='pixie'?.016:0),z-.018],[.15,2.08,z-.035],.041,.036)}
   if(style==='pixie')for(let i=0;i<3;i++)lock([-.06+i*.06,2.18,.048],[.025+i*.052,2.115,.146],[.095+i*.025,2.026,.117],.037,.025);
  }
  if(['bob','longwave','fringe','braids','bun'].includes(style)){
   // Smooth center/side part, with two distinct swept front panels.
   for(const side of [-1,1]){
    lock([side*.014,2.185,.044],[side*.110,2.137,.103],[side*.174,2.019,.083],.052,.027);
    lock([side*.046,2.187,-.022],[side*.145,2.116,.012],[side*.182,1.955,-.025],.043,.035);
   }
  }
  if(style==='bob'||style==='longwave'||style==='fringe'){
   const end=style==='bob'?1.72:style==='fringe'?1.66:1.42;
   for(const side of [-1,1])for(let i=0;i<4;i++){
    const z=.04-i*.045,x=side*(.17-i*.026);
    lock([x,2.083,z-.016],[side*(.19-i*.019),1.83,z-.045],[side*(.145+i*.012),end+.012*i,z-.03],.045,.043);
   }
   for(let i=0;i<5;i++){const x=(i-2)*.055;lock([x,2.11,-.10],[x,1.87,-.177],[x+.018*Math.sin(i),end-.035,-.13],.051,.045)}
   if(style==='fringe')for(let i=0;i<6;i++){const x=(i-2.5)*.045;lock([x,2.161,.075],[x+.018,2.085,.143],[x+.015,1.987+.012*Math.abs(i-2.5),.111],.035,.029)}
  }
  if(style==='curly'||style==='afro'){
   const big=style==='afro',rx=big?.213:.182,ry=big?.171:.127;
   for(let j=0;j<5;j++)for(let i=0;i<11;i++){const a=i*2*Math.PI/11+j*.46,phi=.29+j*.31;
    const x=rx*Math.sin(phi)*Math.sin(a),y=2.062+ry*Math.cos(phi),z=-.025+rx*.78*Math.sin(phi)*Math.cos(a);
    const r=(big?.059:.044)*(1+.12*Math.sin(i*7+j*3));const curl=mesh(h,curlSphere,ma,x,y,z,meta);curl.scale.set(r,r*.9,r)}
  }
  if(style==='bun'){ell(h,0,2.185,-.144,.090,.089,.080,ma,meta);for(let i=0;i<7;i++){const a=i*2*Math.PI/7;ell(h,.062*Math.sin(a),2.188+.054*Math.cos(a),-.171,.039,.045,.032,ma,meta)}}
  if(style==='braids')for(const side of [-1,1]){
   lock([side*.12,2.04,-.08],[side*.192,1.83,-.08],[side*.153,1.39,.035],.035,.036);
   for(let i=0;i<10;i++){const y=1.87-i*.046,z=-.082+i*.012,x=side*(.181-.003*i);const m=ell(h,x+(i%2?.009:-.009),y,z,.035,.038,.036,ma,meta);m.rotation.z=side*(i%2?.58:-.58)}
   ell(h,side*.154,1.427,.030,.032,.013,.034,trim);ell(h,side*.154,1.393,.038,.025,.034,.027,ma,meta)
  }
 }
 // Torso and modular tops.
 for(const style of ['tee','polo','hoodie']){
  const g=variant(chest,'top',style),color=studioPalette.top[style],ma=tint('top',color,style),meta={vesti_category:'top'};
  const widen=style==='hoodie'?.023:0;
  loft(g,[[.973,.173+widen,.116+widen,0,0,.76],[1.045,.181+widen,.114+widen,0,0,.8],[1.15,.168+widen,.112+widen,0,0,.85],[1.27,.194+widen,.127+widen,0],[1.43,.246+widen,.135+widen,0],[1.53,.253+widen,.127+widen,-.005],[1.60,.206+widen,.098+widen,-.008],[1.645,.097,.078,-.009]].map(([y,x,z,c,cx,p])=>{if(!female)return [y,x,z,c,cx,p];const waist=y>1.08&&y<1.30?.93:1,shoulder=y>1.37?.89:1,hip=y<1.08?1.18:1;return [y<.98?y-.027:y,x*waist*shoulder*hip,z*(y<1.08?1.06:y>1.3&&y<1.55?1.05:.97),c,cx,p]}),ma,meta);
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
 const arms=[];
 for(const s of [-1,1]){
  const ax=female?.90:1,shoulder=[s*.224*ax,1.515,0],elbow=[s*.302*ax,1.237,.008],wrist=[s*.335*ax,1.015,.035];
  const upper=joint(chest,'upper_arm'+(s<0?'L':'R'),...shoulder),fore=joint(upper,'forearm'+(s<0?'L':'R'),...elbow),hand=joint(fore,'hand'+(s<0?'L':'R'),...wrist);
  arms.push({side:s,ax,upper,fore,hand,shoulder,elbow,wrist});
  seg(upper,shoulder,elbow,[[0,.064,.062],[.16,.080,.071],[.42,.075,.065],[.73,.060,.054],[1,.052,.050]],skin);
  ell(upper,...elbow,.051,.056,.048,skin);
  seg(fore,elbow,wrist,[[0,.052,.049],[.23,.062,.055],[.52,.051,.047],[.86,.036,.038],[1,.033,.034]],skin);
  ell(fore,...wrist,.033,.034,.033,skin);
  const palm=ell(hand,s*.34*ax,.959,.039,.046,.076,.037,skin);palm.rotation.z=s*.10;
  ell(hand,s*.307*ax,.971,.057,.020,.042,.022,skin);
  for(let i=0;i<4;i++)ell(hand,s*(.317+i*.017)*ax,.926-(i===1||i===2?.012:0),.043,.011,.033,.016,skin);
  for(const style of ['tee','polo','hoodie']){
   const g=variant(upper,'top',style),meta={vesti_category:'top'},color=studioPalette.top[style],ma=tint('top',color,style+' sleeve');
   const end=style==='hoodie'?elbow:[s*.273*ax,1.368,.004];
   seg(g,shoulder,end,[[0,.070,.072],[.20,.096,.085],[.61,.089,.078],[.94,.077,.07],[1,.075,.069]],ma,meta);
   if(style==='hoodie'){
    const sleeve=variant(fore,'top','hoodie');
    seg(sleeve,elbow,wrist,[[0,.073,.069],[.25,.075,.066],[.70,.054,.051],[.92,.046,.045],[1,.047,.046]],ma,meta);
    seg(sleeve,[s*.331*ax,1.062,.030],wrist,[[0,.049,.048],[1,.045,.044]],tint('top',color,'cuff'),meta);
   }
  }
  if(s<0){const g=variant(fore,'accessory','watch');seg(g,[s*.333*ax,1.04,.032],[s*.335*ax,1.015,.035],[[0,.041,.042],[1,.041,.042]],rubber);ell(g,s*.349*ax,1.033,.073,.025,.028,.012,metal);ell(g,s*.349*ax,1.033,.082,.019,.022,.004,black)}
 }
 // Pants, shorts, full-length and footwear modules.
 for(const style of ['jeans','chino','shorts']){
  const g=variant(pelvis,'bottom',style),color=studioPalette.bottom[style],ma=tint('bottom',color,style),meta={vesti_category:'bottom'};
  loft(g,[[.916,.151,.085,0,0,.81],[.959,.181,.108,-.001,0,.78],[1.02,.181,.111,0,0,.82],[1.047,.165,.105,0,0,.82]].map(([y,x,z,c,cx,p])=>[y,x*(female?1.13:1),z,c,cx,p]),ma,meta);
  for(const s of [-1,1]){
   const leg=walkPart(g,s),x=s*.10,end=style==='shorts'?.57:.155;
   loft(leg,[[end,.075,.067,.004,x],[end+.027,.076,.067,.004,x],[.41,.081,.071,.004,x],[.58,.098,.085,.003,x],[.74,.112,.093,0,x],[.874,.111,.10,0,x],[.975,.094,.098,0,x]].filter(([y])=>y>=end).sort((a,b)=>a[0]-b[0]).map(([y,w,d,z,c])=>[y,w*(female?(y>.67?1.10:.94):1),d,z,c*(female?(y>.67?1.06:1):1)]),ma,meta);
   if(style==='shorts')loft(leg,[[.16,.043,.042,0,x],[.27,.05,.045,0,x],[.45,.071,.061,0,x],[.62,.076,.070,0,x]],skin);
   if(style==='jeans'){tube(leg,[[s*.176,.72,.031],[s*.168,.55,.047],[s*.158,.3,.035],[s*.155,.20,.027]],.0023,stitch);tube(leg,[[s*.166,.961,.066],[s*.137,.932,.091],[s*.103,.924,.105]],.0025,stitch)}
  }
 }
 for(const style of ['boots','casual','runner'])for(const s of [-1,1]){
  const g=variant(root,'footwear',style),x=s*.103,meta={vesti_category:'footwear'};
  g.userData.walkSide=s;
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
 const ctx={THREE,root,chest,pelvis,head,female,arms,helpers:{M,tint,variant,mesh,ell,loft,seg,tube,box,feature,walkPart},palette:{skin,sole,rubber,trim,dark,stitch,metal,black}};
 addStudioTops(ctx);addStudioLower(ctx);addStudioAccessories(ctx);addStudioExpansion(ctx);
 // The previously available models also support independent accessory colors.
 for(const id of ['glasses','cap','necklace','watch','backpack'])root.traverse(o=>{if(o.userData.vesti_variant_slot==='accessory'&&o.userData.vesti_variant===id){const primary=o.children[0]?.material;if(primary)o.traverse(m=>{if(m.isMesh&&m.material===primary){m.material=tint('acc_'+id,'#'+primary.color.getHexString(),id);m.userData.vesti_category='acc_'+id}})}});
 const rest=new Map([...eyePivots,...brows,...ears,nose,mouth,cosmetic].map(o=>[o,{position:o.position.clone(),scale:o.scale.clone()}]));
 root.userData.stylizedEyes=eyes;
 root.userData.studioFace={female,headMesh,headBase:headMesh.geometry.attributes.position.array.slice(),rest,eyePivots,brows,ears,nose,mouth,cosmetic,mustache,goatee,shortBeard,extraBeards,freckles,freckleRest:freckles.flat().map(o=>({o,p:o.position.clone()})),browBase:brows.map(b=>b.children[0].geometry.attributes.position.array.slice()),piercings,skin,skinLight,skinShadow,innerEar,iris,browMat,lipMat,lipLight,beardMat,freckleMat};
 applyStylizedAppearance(root,{});
 return root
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
 root.traverse(o=>{if(o.isMesh){if(o.geometry!==sphere&&o.geometry!==curlSphere)geos.add(o.geometry);materials.add(o.material)}});
 for(const g of geos)g.dispose();
 const shared=new Set([sole,rubber,trim,dark,stitch,metal,black,white,pupil,glint]);
 for(const m of materials)if(!shared.has(m))m.dispose()
}

// Facial proportions, materials and adornments are independent of facial
// animation and undoable. Geometry is rebuilt from rest data every time.
export function applyStylizedAppearance(root,config={}){
 const f=root?.userData?.studioFace;if(!f)return false;
 const a=sanitizeFace(config.face),options=sanitizeStudio(config.studio),v=k=>a[k]/100;
 const smooth=(y,min,max)=>{const t=Math.max(0,Math.min(1,(y-min)/(max-min)));return t*t*(3-2*t)};
 const arr=f.headMesh.geometry.attributes.position.array,base=f.headBase;
 const deform=(x,y,z)=>{
  const cheeks=Math.max(0,1-Math.abs(y-1.865)/.095),jaw=Math.max(0,1-Math.abs(y-1.758)/.085),chin=1-smooth(y,1.72,1.82);
  const front=smooth(z,.01,.095);
  return [x*(1+.105*v('cheekWidth')*cheeks+.15*v('jawWidth')*jaw),y-.027*v('chinHeight')*chin,z+.012*v('cheekVolume')*cheeks*front*Math.min(1,Math.abs(x)/.085)]
 };
 for(let i=0;i<arr.length;i+=3){const p=deform(base[i],base[i+1],base[i+2]);arr[i]=p[0];arr[i+1]=p[1];arr[i+2]=p[2]}
 f.headMesh.geometry.attributes.position.needsUpdate=true;f.headMesh.geometry.computeVertexNormals();f.headMesh.geometry.computeBoundingSphere();
 for(const [o,r] of f.rest){o.position.copy(r.position);o.scale.copy(r.scale)}
 for(const [i,o] of f.eyePivots.entries()){
  const sign=i===0?-1:1;o.position.x+=sign*(.012*v('eyeSpacing')+.003*v('cheekWidth'));o.scale.x*=1+.15*v('eyeWidth');o.scale.y*=1+.24*v('eyeHeight');
 }
 for(const [i,o] of f.brows.entries()){
  const sign=i===0?-1:1;o.position.x+=sign*(.010*v('eyeSpacing')+.003*v('cheekWidth'));o.position.y+=.014*v('browHeight');o.scale.y*=1+.22*v('browThickness');o.scale.z*=1+.32*v('browThickness');
  const geo=o.children[0].geometry,positions=geo.attributes.position.array,rest=f.browBase[i];
  for(let j=0;j<positions.length;j+=3){const arch=Math.max(0,1-Math.abs(Math.abs(rest[j])-.075)/.048);positions[j]=rest[j];positions[j+1]=rest[j+1]+.008*v('browShape')*arch;positions[j+2]=rest[j+2]}
  geo.attributes.position.needsUpdate=true;geo.computeVertexNormals();geo.computeBoundingSphere();
 }
 f.nose.scale.set(1+.23*v('noseWidth'),1+.22*v('noseLength'),1+.32*v('noseProjection'));
 f.nose.position.z+=.006*v('noseProjection');
 f.mouth.scale.set(1+.23*v('mouthWidth'),1+.38*v('lipVolume'),1+.08*v('lipVolume'));
 f.mouth.position.y+=.016*v('mouthHeight');f.mouth.position.z+=.005*v('lipVolume');
 f.cosmetic.position.y+=.010*v('mouthHeight');f.goatee.position.y=(1.755-1.796)-.020*v('chinHeight');
 // Match ear position to the outer cheek silhouette.
 for(const [i,o] of f.ears.entries())o.position.x+=(i===0?-1:1)*.014*v('cheekWidth');
 const tone=studioSkinColors[options.skin],hair=config.colors?.hair||studioPalette.hair[config.hair]||'#30251f';
 f.skin.color.set(tone);
 if(options.skin==='original'){f.skinLight.color.set('#d69c77');f.skinShadow.color.set('#985e46');f.innerEar.color.set('#ae7056');f.freckleMat.color.set('#8f5e44')}
 else{f.skinLight.color.set(tone).lerp(new THREE.Color('#f2c6a5'),.10);f.skinShadow.color.set(tone).multiplyScalar(.68);f.innerEar.color.set(tone).lerp(new THREE.Color('#b76a62'),.22);f.freckleMat.color.set(tone).multiplyScalar(.56)}
 f.iris.color.set(studioEyeColors[a.eyeColor]);f.browMat.color.set(options.brow==='hair'?hair:studioBrowColors[options.brow]);f.beardMat.color.set(options.beardTone==='hair'?hair:studioBrowColors[options.beardTone]);
 f.lipMat.color.set(studioLipColors[options.lips]);f.lipLight.color.set(options.lips==='original'?'#b47660':studioLipColors[options.lips]).lerp(new THREE.Color('#e0b49c'),options.lips==='original'?0:.25);
 f.mustache.visible=options.beard==='mustache'||options.beard==='goatee';f.goatee.visible=options.beard==='goatee';f.shortBeard.visible=options.beard==='short';for(const [id,g] of Object.entries(f.extraBeards))g.visible=options.beard===id;
 for(const {o,p} of f.freckleRest){const world=[p.x,p.y+1.78,p.z],d=deform(...world);o.position.set(d[0],d[1]-1.78,d[2])}
 for(const o of f.freckles[0])o.visible=options.freckles!=='none';for(const o of f.freckles[1])o.visible=options.freckles==='full';
 for(const [k,items] of Object.entries(f.piercings))for(const item of items)item.visible=options.earrings===k;
 return true;
}
