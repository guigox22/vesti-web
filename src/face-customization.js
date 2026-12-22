// User-facing face parameters are normalized integer positions, not physical
// measurements or biometric predictions. Ranges are calibrated to the two
// bundled scans, keeping each deformation local and continuous across UV seams.
export const faceSliderGroups=Object.freeze([
 {id:'forma',label:'Formato do rosto',fields:[
  ['cheekWidth','Largura do rosto','Mais fino','Mais largo'],
  ['jawWidth','Largura da mandíbula','Estreita','Larga'],
  ['chinHeight','Comprimento do queixo','Curto','Longo'],
  ['cheekVolume','Volume das maçãs do rosto','Menor','Maior']]},
 {id:'olhos',label:'Olhos',fields:[
  ['eyeWidth','Largura dos olhos','Estreitos','Largos'],
  ['eyeSpacing','Distância entre os olhos','Próximos','Afastados'],
  ['eyeHeight','Altura da abertura','Estreita','Aberta']]},
 {id:'nariz',label:'Nariz',fields:[
  ['noseWidth','Largura do nariz','Fino','Largo'],
  ['noseLength','Comprimento do nariz','Curto','Longo'],
  ['noseProjection','Projeção do nariz','Suave','Marcada']]},
 {id:'boca',label:'Boca e lábios',fields:[
  ['mouthWidth','Largura da boca','Estreita','Larga'],
  ['lipVolume','Volume dos lábios','Finos','Volumosos'],
  ['mouthHeight','Posição da boca','Mais baixa','Mais alta']]},
 {id:'sobrancelhas',label:'Sobrancelhas',fields:[
  ['browHeight','Altura das sobrancelhas','Baixas','Altas'],
  ['browShape','Curvatura das sobrancelhas','Reta','Arqueada'],
  ['browThickness','Espessura das sobrancelhas','Fina','Grossa']]}
]);
export const faceSliderKeys=Object.freeze(faceSliderGroups.flatMap(group=>group.fields.map(([key])=>key)));
export const eyeColors=Object.freeze({original:'Castanho padrão',castanho:'Castanho',avela:'Avelã',verde:'Verde',azul:'Azul',cinza:'Cinza'});
export const defaultFace=()=>({...Object.fromEntries(faceSliderKeys.map(key=>[key,0])),eyeColor:'original'});
const numeric=value=>typeof value==='number'&&Number.isFinite(value)?Math.max(-100,Math.min(100,Math.round(value))):0;
export function sanitizeFace(value){
 const face=defaultFace();
 for(const key of faceSliderKeys)face[key]=numeric(value?.[key]);
 if(Object.hasOwn(eyeColors,value?.eyeColor))face.eyeColor=value.eyeColor;
 return face;
}
// A look claiming exact restoration must not silently clamp corrupt values.
// Absent fields from earlier versions are interpreted as the neutral value.
export function canonicalFace(value){
 if(value===undefined)return defaultFace();
 if(value===null||typeof value!=='object'||Array.isArray(value))return null;
 for(const [key,v] of Object.entries(value)){
  if(key==='eyeColor'){if(!Object.hasOwn(eyeColors,v))return null}
  else if(!faceSliderKeys.includes(key)||!Number.isInteger(v)||v< -100||v>100)return null;
 }
 return sanitizeFace(value);
}
export function compactFace(value){
 const result=sanitizeFace(value);
 return faceSliderKeys.some(k=>result[k]!==0)||result.eyeColor!=='original'?result:undefined;
}
const smooth=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)};
const fall=(d,core,outer)=>1-smooth((Math.abs(d)-core)/(outer-core));
const cap=(v,min,max)=>Math.min(max,Math.max(min,v));
export function faceCustomDelta(p,key,x,y,z){
 const sx=p.scaleX,sy=p.scaleY,side=x<0?-1:1,ax=Math.abs(x)/sx;
 const ey=(y-p.eyeY)/sy,by=(y-p.browY)/sy,my=(y-p.mouthY)/sy;
 const ex=(Math.abs(x)-p.eyeX)/sx,bx=(Math.abs(x)-p.browX)/sx,mx=(Math.abs(x)-p.mouthX)/sx;
 const ny=(y-p.eyeY+.030*sy)/sy;
 // Keep scalp, side/back of neck and accessory/hair base undisturbed.
 const f=smooth((z-p.front+.006)/.022);
 if(!f)return [0,0,0];
 let dx=0,dy=0,dz=0,a;
 switch(key){
  case 'cheekWidth':
   a=fall(ax-.057,.009,.022)*fall(ey+.037,.012,.041);dx=side*.0032*a;break;
  case 'jawWidth':
   a=fall(ax-.047,.012,.033)*fall(my+.024,.014,.038);dx=side*.0033*a;break;
  case 'chinHeight':
   a=fall(ax,.011,.044)*fall(my+.032,.010,.025);dy=-.0026*a;break;
  case 'cheekVolume':
   a=fall(ax-.049,.009,.024)*fall(ey+.036,.008,.027);dz=.0024*a;break;
  case 'noseWidth':
   a=fall(ax,.017,.032)*fall(ny,.014,.030);dx=cap(x/sx/.017,-1,1)*.0021*a;break;
  case 'noseLength':
   a=fall(ax,.009,.024)*fall(ny,.009,.025);dy=-.0023*a;break;
  case 'noseProjection':
   a=fall(ax,.006,.022)*fall(ny,.011,.030);dz=.0031*a;break;
  case 'eyeWidth':
   a=fall(ex,.013,.023)*fall(ey,.005,.013);dx=side*cap(ex/.013,-1,1)*.00125*a;break;
  case 'eyeSpacing':
   a=fall(ex,.013,.025)*fall(ey,.007,.016);dx=side*.00165*a;break;
  case 'eyeHeight':
   // Keep the visual slit invertible during a full blink. Real lid aperture
   // is also adjusted by the separate detail geometry where supported.
   a=fall(ex,.012,.023)*fall(ey,.004,.012);dy=cap(ey/.004,-1,1)*.00020*a;break;
  case 'mouthWidth':
   a=fall(ax,.030,.045)*fall(my,.006,.021);dx=cap(x/sx/.029,-1,1)*.0029*a;break;
  case 'lipVolume':
   a=fall(ax,.026,.040)*fall(my,.004,.014);dy=cap(my/.005,-1,1)*.0009*a;dz=.00125*a;break;
  case 'mouthHeight':
   a=fall(ax,.023,.042)*fall(my,.006,.022);dy=.0019*a;break;
  case 'browHeight':
   a=fall(bx,.014,.030)*fall(by,.004,.014);dy=.0020*a;break;
  case 'browShape':
   a=fall(bx,.013,.028)*fall(by,.003,.013);dy=(1-2*Math.min(1,Math.abs(bx)/.016))*.00115*a;break;
  case 'browThickness':
   a=fall(bx,.014,.029)*fall(by,.003,.011);dy=cap(by/.003,-1,1)*.00065*a;break;
 }
 return [dx*sx*f,dy*sy*f,dz*f];
}
// Same sum used to place independent eyes/mouth against the cosmetically
// deformed head. Coordinates remain in the unscaled GLB rest frame.
export function facePoint(profile,face,x,y,z){
 const out=[x,y,z];
 for(const key of faceSliderKeys){
  const weight=numeric(face?.[key])/100;if(!weight)continue;
  const d=faceCustomDelta(profile,key,x,y,z);
  for(let i=0;i<3;i++)out[i]+=d[i]*weight;
 }
 return out;
}
export function applyFaceCustomization(root,face){
 const meshes=root?.userData?.vesti?.face?.meshes;if(!meshes?.length)return false;
 const safe=sanitizeFace(face);
 for(const mesh of meshes)for(const key of faceSliderKeys){
  const index=mesh.morphTargetDictionary?.['custom_'+key];
  if(index!==undefined)mesh.morphTargetInfluences[index]=safe[key]/100;
 }
 root.userData.vesti.face.customization=safe;
 return true;
}
