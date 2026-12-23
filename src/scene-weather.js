// Shared weather for both outdoor worlds. Everything here is rendered in the
// same perspective and depth buffer as the avatar, the landscape and the pet.
import {sceneLighting} from './environment.js?v=11';

const INDOOR_LIGHTS={sky:0xfff7e9,ground:0xb2a795,hemisphere:1.65,keyColor:0xffecd4,key:2.15,fillColor:0xe0edff,fill:.85};
const SKIES={
 day:{top:0x77bade,horizon:0xc5e0e7,cloud:0xf4f9fa},
 dawn:{top:0x829bc9,horizon:0xf4c5a9,cloud:0xf5d7c9},
 dusk:{top:0x776baf,horizon:0xf3af86,cloud:0xf3c2ae},
 night:{top:0x12243d,horizon:0x465974,cloud:0x53617a}
};
export function atmosphereProfile(env={},inside=false){
 const phase=Object.hasOwn(SKIES,env.phase)?env.phase:'day',weather=env.weather||'unknown';
 if(inside)return {inside:true,top:0xb9b5a6,horizon:0xb9b5a6,cloud:0xffffff,cloudCount:0,precipitation:'none',density:0,lights:{...INDOOR_LIGHTS},fog:null,celestial:null};
 const night=phase==='night',storm=weather==='storm',overcast=['cloudy','rain','storm','fog','snow'].includes(weather);
 let {top,horizon,cloud}=SKIES[phase];
 if(overcast){top=night?0x243246:storm?0x576778:0x8fa5b3;horizon=night?0x455466:storm?0x8799a4:0xc4d2d6;cloud=night?0x4e5b70:storm?0x778795:0xcbd5dc}
 if(weather==='fog'){top=night?0x485568:0xb8ccd2;horizon=night?0x657284:0xd2dfe1}
 const precipitation=storm||weather==='rain'?'rain':weather==='snow'?'snow':'none';
 return {inside:false,phase,weather,top,horizon,cloud,cloudCount:overcast?12:weather==='partly'?6:weather==='clear'?1:3,
  precipitation,density:storm?3000:weather==='rain'?1950:weather==='snow'?1100:0,
  speed:storm?10:weather==='rain'?6.8:1.25,wind:storm?2.6:weather==='rain'?.85:.4,trail:storm?.64:.43,
  fog:{near:weather==='fog'?4:storm?10:weather==='rain'?14:20,far:weather==='fog'?24:storm?40:weather==='rain'?51:64},
  celestial:overcast?null:night?'moon':'sun',lights:sceneLighting({phase,weather})};
}
// The cabin occupies real space; precipitation stops at its roof, not inside.
export function cabinRainFloor(x,z){
 return x>1.42&&x<5.08&&z>-5.15&&z<-2.15?3.16:0;
}
const MAX=3000,HALF=13;
const wrap=(v,center)=>center-HALF+((v-center+HALF)%(2*HALF)+2*HALF)%(2*HALF);
export function createSceneWeather(THREE,scene,{lights={},groundHeight=()=>0,random=Math.random}={}){
 const root=new THREE.Group();root.name='Vesti · clima 3D';scene.add(root);
 // A gradient dome follows camera position only; clouds and celestial direction
 // stay tied to world orientation. Its radius is well beyond the avatar.
 const sky=new THREE.Group();root.add(sky);
 const domeGeometry=new THREE.SphereGeometry(55,32,16),domeColors=new Float32Array(domeGeometry.attributes.position.count*3);
 domeGeometry.setAttribute('color',new THREE.BufferAttribute(domeColors,3));
 const dome=new THREE.Mesh(domeGeometry,new THREE.MeshBasicMaterial({side:THREE.BackSide,vertexColors:true,depthWrite:false,fog:false,toneMapped:false}));
 dome.renderOrder=-100;dome.frustumCulled=false;sky.add(dome);
 const cloudMaterial=new THREE.MeshBasicMaterial({color:0xffffff,depthWrite:false,fog:false,toneMapped:false});
 const cloudGeo=new THREE.SphereGeometry(1,10,7),clouds=[];
 for(let i=0;i<12;i++){
  const a=i*2.399963,group=new THREE.Group(),r=33+(i%3)*3;
  group.position.set(Math.sin(a)*r,9+(i%4)*2.7,Math.cos(a)*r);
  group.rotation.y=a;
  for(let j=0;j<3;j++){const cloud=new THREE.Mesh(cloudGeo,cloudMaterial);cloud.position.set((j-1)*2.3,(j===1?.65:0),0);cloud.scale.set(3.6+(i%3)*.4,1.05+(j===1?.46:0),2.0);cloud.renderOrder=-99;group.add(cloud)}
  clouds.push(group);sky.add(group);
 }
 const celestialMaterial=new THREE.MeshBasicMaterial({color:0xffe6b3,depthWrite:false,fog:false,toneMapped:false});
 const celestial=new THREE.Mesh(new THREE.SphereGeometry(1.25,20,12),celestialMaterial);celestial.renderOrder=-98;sky.add(celestial);
 // The same fixed particle pool is reused; no per-frame objects or allocations.
 const state=new Float32Array(MAX*4),rainPositions=new Float32Array(MAX*6),snowPositions=new Float32Array(MAX*3);
 const rainGeo=new THREE.BufferGeometry(),rainAttr=new THREE.BufferAttribute(rainPositions,3).setUsage(THREE.DynamicDrawUsage);rainGeo.setAttribute('position',rainAttr);rainGeo.setDrawRange(0,0);
 const rainMat=new THREE.LineBasicMaterial({color:0xe9f7ff,transparent:true,opacity:.72,depthWrite:false,fog:true});
 const rain=new THREE.LineSegments(rainGeo,rainMat);rain.name='Chuva no mundo';rain.frustumCulled=false;root.add(rain);
 // A small circular alpha texture, independent of the DOM/browser.
 const texData=new Uint8Array(16*16*4);
 for(let y=0;y<16;y++)for(let x=0;x<16;x++){const i=(y*16+x)*4,d=Math.hypot((x-7.5)/7.5,(y-7.5)/7.5);texData[i]=texData[i+1]=texData[i+2]=255;texData[i+3]=Math.round(Math.max(0,1-d)*255)}
 const flake=new THREE.DataTexture(texData,16,16);flake.needsUpdate=true;
 const snowGeo=new THREE.BufferGeometry(),snowAttr=new THREE.BufferAttribute(snowPositions,3).setUsage(THREE.DynamicDrawUsage);snowGeo.setAttribute('position',snowAttr);snowGeo.setDrawRange(0,0);
 const snow=new THREE.Points(snowGeo,new THREE.PointsMaterial({color:0xf5fbff,map:flake,size:.16,sizeAttenuation:true,transparent:true,opacity:.9,alphaTest:.025,depthWrite:false,fog:true}));snow.name='Neve no mundo';snow.frustumCulled=false;root.add(snow);
 let profile=atmosphereProfile(),seeded=false,previousHeight=0,lastCX=NaN,lastCZ=NaN,elapsed=0;
 const colorA=new THREE.Color(),colorB=new THREE.Color(),c=new THREE.Color();
 function set(env,inside=false){
  const next=atmosphereProfile(env,inside);
  if(profile.precipitation!==next.precipitation||profile.density!==next.density)seeded=false;
  profile=next;root.visible=!inside;
  rain.visible=!inside&&profile.precipitation==='rain';snow.visible=!inside&&profile.precipitation==='snow';
  rainGeo.setDrawRange(0,rain.visible?profile.density*2:0);snowGeo.setDrawRange(0,snow.visible?profile.density:0);
  scene.background=new THREE.Color(profile.horizon);
  scene.fog=profile.fog?new THREE.Fog(profile.horizon,profile.fog.near,profile.fog.far):null;
  const l=profile.lights,{hemi,key,fill}=lights;
  if(hemi){hemi.color.set(l.sky);hemi.groundColor.set(l.ground);hemi.intensity=l.hemisphere}
  if(key){key.color.set(l.keyColor);key.intensity=l.key}
  if(fill){fill.color.set(l.fillColor);fill.intensity=l.fill}
  colorA.set(profile.horizon);colorB.set(profile.top);
  const a=domeGeometry.attributes.position;
  for(let i=0;i<a.count;i++){const mix=Math.pow(Math.max(0,a.getY(i)/55),.55);c.lerpColors(colorA,colorB,mix);c.toArray(domeColors,i*3)}
  domeGeometry.attributes.color.needsUpdate=true;
  cloudMaterial.color.set(profile.cloud);clouds.forEach((obj,i)=>{obj.visible=i<profile.cloudCount});
  celestial.visible=Boolean(profile.celestial);
  celestialMaterial.color.set(profile.celestial==='moon'?0xe8f1fc:0xffe4a0);
  celestial.position.set(profile.phase==='dawn'?-30:profile.phase==='dusk'?30:-14,profile.phase==='dawn'||profile.phase==='dusk'?6:24,-29);
  rainMat.opacity=profile.weather==='storm'?.8:.7;
 }
 function update(dt,camera){
  if(profile.inside)return;
  const {x:cx,y:cy,z:cz}=camera.position;sky.position.set(cx,cy,cz);
  if(profile.precipitation==='none')return;
  const step=Number.isFinite(dt)?Math.max(0,Math.min(.06,dt)):0,top=Math.max(14,cy+5),n=profile.density;
  elapsed+=step;
  const reset=!seeded||Math.abs(top-previousHeight)>6;
  if(!reset&&step===0&&cx===lastCX&&cz===lastCZ)return;
  for(let i=0;i<n;i++){
   const k=i*4,f=state[k+3];let x=state[k],y=state[k+1],z=state[k+2];
   if(reset){x=cx+(random()*2-1)*HALF;z=cz+(random()*2-1)*HALF;y=random()*top;state[k+3]=.7+random()*.6}
   const speedFactor=reset?state[k+3]:f;
   x=wrap(x+profile.wind*step+(profile.precipitation==='snow'?Math.sin(elapsed+i)*step*.24:0),cx);z=wrap(z+step*.12,cz);
   y-=profile.speed*speedFactor*step;
   const floor=groundHeight(x,z)+.03;
   if(y<floor)y=reset?floor+random()*Math.max(0,top-floor):top+random()*2;
   state[k]=x;state[k+1]=y;state[k+2]=z;
   if(profile.precipitation==='rain'){const j=i*6,len=profile.trail*speedFactor;rainPositions[j]=x;rainPositions[j+1]=y;rainPositions[j+2]=z;rainPositions[j+3]=x-profile.wind*len/(profile.speed*speedFactor);rainPositions[j+4]=y+len;rainPositions[j+5]=z-.02}
   else{const j=i*3;snowPositions[j]=x;snowPositions[j+1]=y;snowPositions[j+2]=z}
  }
  seeded=true;previousHeight=top;lastCX=cx;lastCZ=cz;
  if(rain.visible)rainAttr.needsUpdate=true;else snowAttr.needsUpdate=true;
 }
 set({phase:'day',weather:'clear'});
 return {set,update,root,sky,rain,snow,profile:()=>profile,dispose(){scene.remove(root);for(const g of [rainGeo,snowGeo,domeGeometry,cloudGeo,celestial.geometry])g.dispose();for(const m of [rainMat,snow.material,dome.material,cloudMaterial,celestialMaterial])m.dispose();flake.dispose()}};
}
