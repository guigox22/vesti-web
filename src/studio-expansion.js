// Original new garments. Each piece is a separate modular 3D silhouette;
// attachments share the Studio joints and (for legs) skinning tags.
import {PREMIUM_PRODUCTS} from './premium-products.js?v=29';
const item=(label,color,extra={})=>Object.freeze({label,color,...extra});
export const extraTops=Object.freeze({
 graphictee:item('Camiseta estampada','#26394a'),rugby:item('Camisa rugby','#b8404a'),henley:item('Camiseta henley','#a2a3a0'),utilityvest:item('Colete utilitário','#7c8361'),trackjacket:item('Jaqueta esportiva','#375f91'),croppedjacket:item('Jaqueta cropped','#d7a7bd'),wraptop:item('Blusa transpassada','#976e98'),longcoat:item('Casaco longo','#424859'),
 lux_neon_jacket:item('Jaqueta Neon Pulse','#101e36'),lux_solar_coat:item('Sobretudo Solar Regal','#3a2b20'),lux_prism_hoodie:item('Moletom Prism Dream','#604180'),lux_star_jacket:item('Jaqueta Star Rider','#19253f')
});
export const extraBottoms=Object.freeze({
 rippedjeans:item('Jeans rasgado','#6c91b1'),trackpants:item('Calça esportiva','#343e58'),flare:item('Calça flare','#6e526f'),cycling:item('Short biker','#30343d'),miniskirt:item('Saia curta reta','#ac6976'),techpants:item('Calça techwear','#4b4e53'),
 lux_neon_cargo:item('Cargo Neon Pulse','#182139'),lux_solar_pants:item('Alfaiataria Solar Regal','#3f3028'),lux_prism_skirt:item('Saia Prism Dream','#8f61b3'),lux_star_pants:item('Calça Star Rider','#1d2e50')
});
export const extraFootwear=Object.freeze({
 chunky:item('Tênis chunky','#e8e2d6'),retro:item('Tênis retrô','#6d8f7b'),knitrunner:item('Tênis de malha','#756f9d'),platform:item('Tênis plataforma','#d5a9bc'),chelsea:item('Bota Chelsea','#533d39'),canvaslow:item('Tênis de lona','#50769a'),
 lux_neon_sneakers:item('Tênis Neon Pulse','#1c273c'),lux_solar_boots:item('Botas Solar Regal','#382a26'),lux_prism_platform:item('Plataforma Prism Dream','#a26fca')
});
export const extraAccessories=Object.freeze({
 bucketwide:item('Bucket de aba larga','#c7a67b',{family:'head',hideHair:true}),cowboy:item('Chapéu country','#ad845c',{family:'head',hideHair:true}),headphonespro:item('Headphone acolchoado','#545869',{family:'ears'}),aviator:item('Óculos aviador','#b79c57',{family:'eyes'}),heartglasses:item('Óculos coração','#c95f85',{family:'eyes'}),pendant:item('Colar com pingente','#bdad73',{family:'neck'}),bracelets:item('Pulseiras duplas','#b9a676',{family:'wrist'}),crossbodymini:item('Bolsa transversal compacta','#654c45',{family:'bag'}),capback:item('Boné invertido','#5d6f8d',{family:'head',hideHair:true}),veilclip:item('Presilha de estrela','#e3d0aa',{family:'other'}),lux_star_visor:item('Visor Star Rider','#172943',{family:'eyes'})
});
const premiumStyle=id=>Object.values(PREMIUM_PRODUCTS).find(p=>Object.values(p.pieces).includes(id));
export function animatePremium(root,delta,reduced=false){
 if(!root?.userData.premiumGlows)return;
 root.userData.premiumClock=(root.userData.premiumClock||0)+(reduced?0:Math.max(0,Math.min(.1,delta||0)));
 const t=root.userData.premiumClock;
 for(const {material,phase,base,secondary} of root.userData.premiumGlows){
  material.emissiveIntensity=base*(reduced?.9:.75+.45*(.5+.5*Math.sin(t*2.4+phase)));
  if(secondary)material.emissive.copy(secondary.a).lerp(secondary.b,reduced?.35:.5+.5*Math.sin(t*1.1+phase));
 }
}
export function addStudioExpansion(ctx){
 const {THREE,root,chest,pelvis,head,female,arms,helpers:h,palette:p}=ctx;
 const {M,tint,variant,mesh,ell,loft,seg,tube,box,walkPart}=h;const hip=female?1.13:1;
 const light=M('#e1ded0'),dark=M('#282c39'),stitch=M('#87929a'),metal=M('#b7b1a0','Metal',.29);
 root.userData.premiumGlows=[];
 function glow(id,phase=0,accent=false){
  const spec=premiumStyle(id),color=accent?spec.accent:spec.color;
  const m=new THREE.MeshStandardMaterial({color,emissive:color,emissiveIntensity:1.5,roughness:.32,metalness:.45,name:'PREMIUM | '+id});
  root.userData.premiumGlows.push({material:m,phase,base:accent?1.75:1.35,secondary:id.includes('prism')?{a:new THREE.Color(spec.color),b:new THREE.Color(spec.accent)}:null});return m
 }
 function fabric(slot,id,color){const ma=tint(slot,color,id);if(premiumStyle(id)){ma.metalness=id.includes('solar')?.62:.35;ma.roughness=.42}return ma}
 const ringSurface=(rings,x,y,pad=.01,back=false)=>{
  const a=rings.findIndex(r=>r[0]>=y),r=a<0?rings.at(-1):rings[a],q=a>0?rings[a-1]:r;
  const t=r===q?0:(y-q[0])/(r[0]-q[0]),w=q[1]+(r[1]-q[1])*t,d=q[2]+(r[2]-q[2])*t;
  return [x,y,(back?-1:1)*(d*Math.sqrt(Math.max(.02,1-(x/w)**2))+pad)]
 };
 for(const [id,entry] of Object.entries(extraTops)){
  const premium=premiumStyle(id),g=variant(chest,'top',id),ma=fabric('top',id,entry.color),meta={vesti_category:'top'};
  const cropped=id==='croppedjacket'||id==='wraptop',coat=id==='longcoat'||id==='lux_solar_coat',vest=id==='utilityvest',short=['graphictee','rugby','henley','wraptop'].includes(id),hood=id==='lux_prism_hoodie',bulk=coat?.042:hood?.026:premium?.022:id==='trackjacket'?.018:0;
  const hem=coat?.78:cropped?1.18:.968;
  const rings=[[hem,.18+bulk,.117+bulk*.7],[Math.max(hem+.025,1.04),.181+bulk,.116+bulk*.7],[Math.max(hem+.045,1.15),.170+bulk,.114+bulk*.7],[1.28,.196+bulk,.128+bulk*.7],[1.43,.246+bulk,.137+bulk*.7],[1.53,.254+bulk,.129+bulk*.7],[1.60,.206+bulk,.104+bulk*.5],[1.645,.097,.078]].filter((r,i,a)=>i===0||r[0]>a[i-1][0]).map(([y,w,d])=>[y,w*(female?(y>1.37?.90:y<1.12?1.13:.97):1),d*(female&&y>1.3?1.05:1),0,0,.87]);
  // A visible undershirt covers the abdomen beneath cropped variants.
  if(cropped)loft(g,[[.97,.174*hip,.115],[1.04,.181*hip,.118],[1.18,.173,.122],[1.29,.196,.126]],dark);
  loft(g,rings,ma,meta);
  const detail=premium?glow(id):id==='rugby'?light:stitch,accent=premium?glow(id,2,true):light;
  const line=(points,material=detail,rad=.004,back=false)=>tube(g,points.map(([x,y])=>ringSurface(rings,x,y,.009,back)),rad,material);
  line([[-.083,1.632],[0,1.60],[.083,1.632]],detail,.009);
  if(hood){ell(g,0,1.65,-.07,.147,.125,.10,ma,meta);for(const s of [-1,1])line([[s*.045,1.58],[s*.06,1.48],[s*.055,1.43]],accent,.004)}
  if(!vest)for(const arm of arms){
   const {side:s,ax,upper,fore,shoulder,elbow,wrist}=arm,ug=variant(upper,'top',id),end=short?[s*.278*ax,1.345,.004]:elbow;
   seg(ug,shoulder,end,[[0,.072+bulk*.25,.073],[.2,.098+bulk*.5,.088+bulk*.3],[.65,.088+bulk*.5,.078+bulk*.25],[1,.071+bulk*.35,.066+bulk*.3]],ma,meta);
   if(premium||id==='rugby'||id==='trackjacket')seg(ug,shoulder.map((v,i)=>v+(end[i]-v)*.74),end,[[0,.081+bulk*.4,.075+bulk*.3],[1,.073+bulk*.35,.068+bulk*.3]],detail);
   if(!short){const fg=variant(fore,'top',id);seg(fg,elbow,wrist,[[0,.075+bulk*.3,.071],[.35,.075+bulk*.4,.065],[.80,.049+bulk*.25,.046],[1,.044,.043]],ma,meta);
    const near=wrist.map((v,i)=>v+(elbow[i]-v)*.13);seg(fg,near,wrist,[[0,.049,.048],[1,.046,.045]],premium?accent:dark)}
  }
  if(['graphictee','lux_prism_hoodie','lux_star_jacket'].includes(id)){
   const r=id==='graphictee'?.048:.067;for(const s of [-1,1])line([[s*r,1.46],[0,1.38],[s*r,1.30]],detail,.009);
   if(premium){line([[-.08,1.39],[0,1.48],[.08,1.39],[0,1.30],[-.08,1.39]],accent,.005);line([[-.13,1.44],[0,1.34],[.13,1.44]],detail,.006,true)}
  }else if(id==='rugby'){
   for(const y of [1.14,1.29,1.44]){const w=rings.find(r=>r[0]>=y)[1]*.9;line([[-w,y],[0,y],[w,y]],light,.017)}
   for(const s of [-1,1]){const o=box(g,s*.052,1.587,.102,.068,.048,.016,light);o.rotation.z=s*-.37}
  }else if(id==='henley'){line([[0,1.60],[0,1.44]],dark,.007);for(let i=0;i<3;i++){const q=ringSurface(rings,0,1.56-i*.043,.016);ell(g,...q,.009,.008,.005,light)}}
  else if(id==='wraptop'){line([[-.082,1.63],[.06,1.44],[.15,1.24]],light,.009);line([[.083,1.63],[-.045,1.44],[-.16,1.25]],dark,.008);line([[-.16,1.22],[0,1.22],[.16,1.22]],detail,.006)}
  else{
   line([[0,hem+.025],[0,1.32],[0,1.60]],premium?accent:dark,.005);
   for(const s of [-1,1]){
    line([[s*.07,hem+.075],[s*.15,hem+.17]],detail,.008);
    if(vest||id==='lux_neon_jacket'){const x=s*.10,y=1.38,q=ringSurface(rings,x,y,.007);box(g,...q,.077,.076,.026,ma,meta);line([[x-.034,y+.027],[x+.034,y+.027]],accent,.004)}
    if(coat){line([[s*.06,1.63],[s*.145,1.53],[s*.055,1.33]],detail,.012);for(let i=0;i<3;i++){const q=ringSurface(rings,s*.055,1.10+i*.09,.016);ell(g,...q,.009,.009,.005,accent)}}
    if(premium){line([[s*.15,hem+.028],[s*.17,1.22],[s*.21,1.44]],detail,.006);line([[s*.12,1.51],[s*.15,1.38],[s*.09,1.22]],accent,.004,true)}
   }
  }
 }
 for(const [id,entry] of Object.entries(extraBottoms)){
  const premium=premiumStyle(id),g=variant(pelvis,'bottom',id),ma=fabric('bottom',id,entry.color),meta={vesti_category:'bottom'},detail=premium?glow(id):stitch,accent=premium?glow(id,1.1,true):light;
  const skirt=id==='miniskirt'||id==='lux_prism_skirt',short=id==='cycling',end=skirt?.67:short?.57:.15;
  loft(g,[[.91,.152*hip,.09],[.96,.184*hip,.112],[1.02,.182*hip,.113],[1.047,.166*hip,.105]],ma,meta);
  if(skirt){loft(g,[[end,.205*hip,.147],[end+.03,.204*hip,.145],[.90,.203*hip,.126],[1.04,.166*hip,.108]],ma,meta);loft(g,[[end+.014,.207*hip,.149],[end+.028,.207*hip,.15]],detail);if(premium)for(let i=0;i<8;i++){const a=i*Math.PI/4;const w=.20*hip; tube(g,[[w*Math.sin(a),end+.04,.15*Math.cos(a)],[.19*hip*Math.sin(a),.87,.13*Math.cos(a)],[.173*hip*Math.sin(a),1.02,.114*Math.cos(a)]],.004,accent)}}
  for(const s of [-1,1]){
   const x=s*.1,leg=walkPart(g,s);
   if(short||skirt)loft(leg,[[.15,.043,.042,0,x],[.27,.050,.045,0,x],[.45,.071,.061,0,x],[.58,.071,.064,0,x],[.72,.082,.078,0,x],[.96,.086,.081,0,x]],p.skin);
   if(skirt)continue;
   const flare=id==='flare',wide=['techpants','lux_neon_cargo'].includes(id),tight=short||id==='lux_star_pants';
   const rings=[[end,flare?.115:wide?.090:tight?.081:.069,.069],[end+.045,flare?.112:wide?.091:tight?.085:.075,.076],[.41,.084,.075],[.60,.104,.088],[.76,.115,.10],[.975,.095,.098]].filter((r,i,a)=>r[0]>=end&&(i===0||r[0]>a[i-1][0])).map(([y,w,d])=>[y,w*(female?(y>.67?1.1:.94):1),d,0,x*(female&&y>.67?1.06:1),.87]);
   loft(leg,rings,ma,meta);
   if(premium||id==='trackpants'||id==='techpants'){tube(leg,[[x+s*.062,end+.025,.04],[x+s*.080,Math.max(end+.06,.42),.045],[x+s*.099,.73,.045],[x+s*.075,.94,.06]],premium?.006:.008,detail)}
   if(wide){box(leg,x+s*.083,.66,.042,.060,.115,.072,ma,meta);box(leg,x+s*.083,.719,.065,.067,.027,.038,accent)}
   if(id==='rippedjeans'){for(let i=0;i<4;i++){const o=box(leg,x,.49+i*.023,.078+i*.001,.09-i*.012,.012,.005,p.skin);o.rotation.z=(i%2?1:-1)*.1;for(const d of [-1,1])tube(leg,[[x-d*.04,.49+i*.023,.082],[x-d*.020,.495+i*.023,.085]],.0019,light)}}
   if(premium)tube(leg,[[x-s*.041,end+.04,.059],[x-s*.055,Math.max(.41,end+.08),.075],[x,.64,.092],[x+s*.042,.88,.096]],.004,accent)
  }
  if(premium)loft(g,[[1.015,.185*hip,.119],[1.029,.183*hip,.12]],detail)
 }
 for(const [id,entry] of Object.entries(extraFootwear))for(const s of [-1,1]){
  const premium=premiumStyle(id),g=variant(root,'footwear',id),ma=fabric('footwear',id,entry.color),meta={vesti_category:'footwear'},detail=premium?glow(id,s):light,accent=premium?glow(id,s+2,true):dark,x=s*.103;
  g.userData.walkSide=s;const chunky=id==='chunky',platform=id==='platform'||id==='lux_prism_platform',boot=id==='chelsea'||id==='lux_solar_boots',high=platform?.075:chunky?.067:.046,wide=chunky||platform?.101:.092,d=chunky?.171:.16,ankle=boot?.29:id==='canvaslow'?.15:.18;
  loft(g,[[.005,wide-.009,d-.01,.043,x,.66],[.018,wide,d,.043,x,.66],[high,wide-.002,d-.003,.043,x,.70]],boot?dark:light);
  if(premium||chunky||platform)loft(g,[[.025,wide+.001,d+.001,.043,x,.7],[.037,wide+.001,d+.001,.043,x,.7]],detail);
  loft(g,[[high,.086,.149,.043,x,.74],[high+.035,.09,.147,.04,x,.75],[.126,.079,.112,.02,x,.83],[ankle,.061,.064,-.01,x,.88]].filter((r,i,a)=>i===0||r[0]>a[i-1][0]),ma,meta);
  if(boot){loft(g,[[.12,.068,.069,-.005,x],[ankle-.025,.072,.070,-.005,x],[ankle,.068,.066,-.006,x]],ma,meta);for(const side of [-1,1])box(g,x+side*.066,.215,-.004,.011,.10,.07,premium?detail:dark)}
  else for(let i=0;i<4;i++){const yy=.151-i*.010,zz=.065+i*.020;tube(g,[[x-.035,yy,zz],[x,yy+.005,zz+.005],[x+.035,yy,zz]],.004,accent)}
  if(id==='knitrunner'){for(let i=0;i<5;i++)tube(g,[[x-.065,.093,.04+i*.026],[x,.122-i*.004,.05+i*.025],[x+.065,.093,.04+i*.026]],.0026,light)}
  for(const side of [-1,1])tube(g,[[x+side*.086,high+.01,-.063],[x+side*.090,high+.021,.021],[x+side*.073,.103,.099]],premium?.007:.006,detail);
  if(premium)ell(g,x,.097,.178,.026,.018,.014,accent)
 }
 for(const [id,entry] of Object.entries(extraAccessories)){
  const family=entry.family,par=family==='head'||family==='eyes'||family==='ears'||family==='other'?head:family==='wrist'?arms[0].fore:chest,g=variant(par,'accessory',id),slot='acc_'+id,ma=tint(slot,entry.color,id),meta={vesti_category:slot};
  if(['bucketwide','cowboy','capback'].includes(id)){
   const cowboy=id==='cowboy';ell(g,0,2.115,-.02,cowboy?.167:.189,cowboy?.133:.103,.158,ma,meta);
   if(id==='capback')ell(g,0,2.056,-.162,.154,.018,.122,ma,meta);
   else loft(g,[[2.015,cowboy?.272:.231,cowboy?.236:.192,-.02],[2.038,cowboy?.252:.215,cowboy?.209:.183,-.02],[2.064,.185,.164,-.02]],ma,meta);
   if(id!=='capback')loft(g,[[2.059,.190,.164,-.02],[2.079,.188,.162,-.02]],dark)
  }else if(id==='headphonespro'){
   tube(g,[[-.189,1.91,-.01],[-.17,2.11,-.012],[0,2.263,-.025],[.17,2.11,-.012],[.189,1.91,-.01]],.022,ma,meta);
   for(const s of [-1,1]){ell(g,s*.185,1.91,-.008,.037,.057,.052,dark);ell(g,s*.206,1.91,-.008,.019,.049,.044,ma,meta)}
  }else if(['aviator','heartglasses','lux_star_visor'].includes(id)){
   const premium=premiumStyle(id),edge=premium?glow(id):ma,lens=new THREE.MeshStandardMaterial({color:premium?'#20395a':'#343341',transparent:true,opacity:.66,metalness:.45,roughness:.2});
   for(const s of [-1,1]){
    const x=s*.072;ell(g,x,1.918,.151,.057,.036,.009,lens);
    const points=id==='heartglasses'?Array.from({length:25},(_,i)=>{const a=i*2*Math.PI/24;return [x+.0034*16*Math.sin(a)**3,1.918+.0025*(13*Math.cos(a)-5*Math.cos(2*a)-2*Math.cos(3*a)-Math.cos(4*a)),.16]}):Array.from({length:17},(_,i)=>{const a=i*Math.PI/8;return [x+.058*Math.cos(a),1.919+.038*Math.sin(a),.158]});
    tube(g,points,.005,edge,premium?undefined:meta);tube(g,[[s*.128,1.926,.146],[s*.167,1.926,.065],[s*.182,1.909,-.01]],.005,ma,meta)
   }
   tube(g,[[-.016,1.926,.150],[0,1.937,.165],[.016,1.926,.150]],.005,edge);
   if(premium)for(const s of [-1,1])for(let i=0;i<3;i++)ell(g,s*(.046+i*.022),1.92+.009*Math.sin(i),.166,.006,.006,.004,glow(id,i,true))
  }else if(id==='pendant'){tube(g,[[-.083,1.64,.065],[-.08,1.52,.108],[0,1.43,.144],[.08,1.52,.108],[.083,1.64,.065]],.004,ma,meta);const jewel=mesh(g,new THREE.OctahedronGeometry(.027),ma,0,1.416,.149,meta);jewel.scale.z=.52}
  else if(id==='bracelets'){const a=arms[0];for(let j=0;j<2;j++){const v=.80+j*.10,from=a.elbow.map((e,i)=>e+(a.wrist[i]-e)*v),to=a.elbow.map((e,i)=>e+(a.wrist[i]-e)*(v+.04));seg(g,from,to,[[0,.050,.048],[1,.048,.046]],j?metal:ma,j?undefined:meta)}}
  else if(id==='crossbodymini'){tube(g,[[-.175,1.55,.08],[-.07,1.43,.15],[.13,1.23,.162],[.18,1.14,.07],[.08,1.35,-.15],[-.14,1.55,-.09]],.015,ma,meta);ell(g,.165,1.16,.15,.099,.087,.065,ma,meta);box(g,.166,1.16,.208,.108,.012,.014,metal)}
  else if(id==='veilclip'){const center=[.146,2.048,.093];for(let i=0;i<5;i++){const a=i*2*Math.PI/5,o=ell(g,center[0]+.023*Math.sin(a),center[1]+.023*Math.cos(a),center[2],.010,.023,.009,ma,meta);o.rotation.z=-a}ell(g,...center,.012,.012,.011,light)}
 }
}
