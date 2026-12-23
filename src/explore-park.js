import {PARK_OBSTACLES,PARK_BOUNDS} from './explore-motion.js?v=23';
import {newOrbit,orbitPosition} from './orbit-camera.js?v=23';
import {createSceneWeather} from './scene-weather.js?v=24';
import {createMissionScene,drawMissionTargets} from './mission-scene.js?v=26';
// Original compact park: shared geometry and low-poly props for phones.
export function createExplorePark(THREE){
 const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(44,1,.1,80);
 scene.background=new THREE.Color(0xb2d5df);scene.fog=new THREE.Fog(0xb2d5df,20,54);
 const hemi=new THREE.HemisphereLight(0xffffff,0x79956d,2.1),sun=new THREE.DirectionalLight(0xffe8c5,2.15);sun.position.set(-5,10,7);const fill=new THREE.DirectionalLight(0xcfe4ff,.75);fill.position.set(4,3,-3);scene.add(hemi,sun,fill);const atmosphere=createSceneWeather(THREE,scene,{lights:{hemi,key:sun,fill}});
 const mat=(color,roughness=.86)=>new THREE.MeshStandardMaterial({color,roughness});
 const grass=mat(0x78aa72),grass2=mat(0x639e70),sand=mat(0xddc9a2),wood=mat(0xa5784e),bark=mat(0x795b47),leaf=mat(0x447c56),leaf2=mat(0x72a86d),rock=mat(0x859b92),water=mat(0x63adbf,.34),bank=mat(0xd9d3a8),black=mat(0x4d6665);
 const box=new THREE.BoxGeometry(1,1,1),sphere=new THREE.SphereGeometry(1,14,10),cyl=new THREE.CylinderGeometry(1,1,1,16),poly=new THREE.IcosahedronGeometry(1,1),circle=new THREE.CircleGeometry(1,48);
 const mesh=(geo,material,x,y,z,sx,sy,sz,parent=scene)=>{const o=new THREE.Mesh(geo,material);o.position.set(x,y,z);o.scale.set(sx,sy,sz);parent.add(o);return o};
 function flat(material,x,z,radius,y=.004){const o=mesh(circle,material,x,y,z,radius,radius,1);o.rotation.x=-Math.PI/2;return o}
 mesh(box,grass2,0,-.17,0,80,.12,80);
 mesh(box,grass,0,-.09,0,25,.18,25);
 // A visible low border marks the edge of the walkable park.
 for(const s of [-1,1]){mesh(box,bank,0,.065,s*10.7,21.4,.13,.18);mesh(box,bank,s*10.7,.065,0,.18,.13,21.4)}
 // A broad path and central round plaza are distinct navigation landmarks.
 mesh(box,sand,0,.006,0,2.35,.012,23);
 mesh(box,sand,0,.007,0,22,.012,1.75);
 flat(sand,0,0,2.25,.019);
 for(let i=-5;i<=5;i++)for(const s of [-1,1]){
  mesh(box,bank,s*1.32,.029,i*2.0,.27,.038,.64);
  mesh(box,bank,i*2.0,.029,s*1.0,.64,.038,.27);
 }
 // One set of obstacles is shared by the physics and the visual scene.
 for(const o of PARK_OBSTACLES){
  if(o.kind==='tree'){
   mesh(cyl,bark,o.x,1.00,o.z,.23,2.0,.22);
   mesh(poly,leaf,o.x,2.35,o.z,1.0,1.32,.98);
   mesh(poly,leaf2,o.x-.36,2.70,o.z-.14,.72,.82,.74);
   mesh(poly,leaf,o.x+.42,2.26,o.z+.19,.69,.69,.62);
   flat(grass2,o.x,o.z,.64,.015);
  }else if(o.kind==='pond'){
   flat(bank,o.x,o.z,o.r+.18,.021);flat(water,o.x,o.z,o.r,.028);
   // A few static little lily pads keep the water readable without animation.
   for(let i=0;i<4;i++){const a=i*1.7;flat(leaf2,o.x+Math.sin(a)*1.25,o.z+Math.cos(a)*1.25,.21,.034)}
   for(let i=0;i<7;i++){const a=i*6.283/7;mesh(poly,rock,o.x+Math.cos(a)*o.r,.16,o.z+Math.sin(a)*o.r,.28,.18,.25)}
  }else if(o.kind==='bench'){
   mesh(box,wood,o.x,.43,o.z,1.65,.12,.43);
   mesh(box,wood,o.x,.74,o.z-.19,1.65,.34,.10);
   for(const s of [-1,1]){mesh(box,black,o.x+s*.60,.20,o.z,.12,.4,.37);mesh(box,black,o.x+s*.60,.63,o.z-.19,.08,.44,.08)}
  }else{
   for(let i=0;i<3;i++){const a=i*2.1;mesh(poly,rock,o.x+Math.cos(a)*.35,.27,o.z+Math.sin(a)*.35,.48,.37,.42)}
  }
 }
 // Decorative perimeter shrubs (outside walkable bounds) and low flower beds.
 for(let i=0;i<20;i++){const a=i*Math.PI*2/20,x=Math.sin(a)*11.7,z=Math.cos(a)*11.7;mesh(poly,i%2?leaf:leaf2,x,.35,z,.78,.55,.72)}
 const flower=mat(0xf4bd7c);
 for(let i=0;i<14;i++){const a=i*2.399,x=Math.cos(a)*2.55,z=Math.sin(a)*2.55;if(Math.abs(x)>1.5&&Math.abs(z)>1.2){mesh(cyl,leaf,x,.17,z,.025,.34,.025);mesh(sphere,flower,x,.34,z,.10,.075,.10)}}
 const shadow=flat(new THREE.MeshBasicMaterial({color:0x25452d,transparent:true,opacity:.22,depthWrite:false}),0,0,.37,.045);
 shadow.scale.y=.28;
 const target=new THREE.Vector3();
 function follow(state,aspect,delta,jump=false,reduced=false,orbit=newOrbit({pitch:.53})){
  camera.aspect=aspect;camera.updateProjectionMatrix();
  const portrait=aspect<.85?1.17:1,k=jump||reduced?1:1-Math.exp(-10*Math.max(0,delta));
  target.x+=(state.x-target.x)*k;target.y=1.05;target.z+=(state.z-target.z)*k;
  const p=orbitPosition(target,orbit,8.5*portrait);
  camera.position.set(p.x,Math.max(.50,p.y),p.z);camera.lookAt(target);
  shadow.position.x=state.x;shadow.position.z=state.z;
 }
 return {scene,camera,follow,atmosphere,missions:createMissionScene(THREE,scene)};
}
// Same physics in a lightweight top-down map for devices that can't render WebGL.
export function paintExploreMap(canvas,state,orbit=newOrbit(),environment={},mission=null,peers=[],findFriend=null){
 const ctx=canvas.getContext('2d');if(!ctx)return;
 const ratio=Math.min(globalThis.devicePixelRatio||1,1.8),w=Math.max(1,canvas.clientWidth),h=Math.max(1,canvas.clientHeight);
 if(canvas.width!==Math.round(w*ratio)||canvas.height!==Math.round(h*ratio)){canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio)}
 ctx.setTransform(ratio,0,0,ratio,0,0);ctx.fillStyle='#679b74';ctx.fillRect(0,0,w,h);
 const size=Math.max(1,Math.min(w-28,h-(w<760?210:28),640))*Math.min(1.5,Math.max(.75,orbit.zoom))/Math.max(1,Math.abs(Math.sin(orbit.yaw))+Math.abs(Math.cos(orbit.yaw))),unit=size/(PARK_BOUNDS*2+2),cx=w/2,cy=h/2;
 ctx.save();ctx.translate(cx,cy);ctx.rotate(orbit.yaw);ctx.translate(-cx,-cy);
 const x=v=>cx+v*unit,z=v=>cy+v*unit;
 ctx.fillStyle='#8bbc81';ctx.fillRect(cx-size/2,cy-size/2,size,size);
 ctx.fillStyle='#ddd0ae';ctx.fillRect(x(-1.15),cy-size/2,2.3*unit,size);ctx.fillRect(cx-size/2,z(-.85),size,1.7*unit);
 const dot=(px,pz,r,c)=>{ctx.beginPath();ctx.arc(x(px),z(pz),r*unit,0,Math.PI*2);ctx.fillStyle=c;ctx.fill()};
 dot(0,0,2.25,'#ddd0ae');
 for(const o of PARK_OBSTACLES){if(o.kind==='pond'){dot(o.x,o.z,o.r+.16,'#d9cfa0');dot(o.x,o.z,o.r,'#65b7cb')}else if(o.kind==='tree'){dot(o.x,o.z,.82,'#356e52');dot(o.x-.2,o.z-.17,.5,'#599575')}else if(o.kind==='bench'){ctx.fillStyle='#946945';ctx.fillRect(x(o.x-.82),z(o.z-.23),1.64*unit,.46*unit)}else dot(o.x,o.z,o.r*.66,'#8b9992')}
 drawMissionTargets(ctx,mission,x,z,unit);
 for(const p of peers){dot(p.x,p.z,.46,p.code===findFriend?'#ffda75':'#133e46');dot(p.x,p.z,.31,'#a5e6cb')}

 dot(state.x,state.z,.48,'#203d46');dot(state.x,state.z,.31,'#f4d899');
 ctx.beginPath();ctx.moveTo(x(state.x),z(state.z));ctx.lineTo(x(state.x+Math.sin(state.yaw)*.64),z(state.z+Math.cos(state.yaw)*.64));ctx.strokeStyle='#fff5d9';ctx.lineWidth=3;ctx.stroke();ctx.restore();
 const tint=environment.phase==='night'?'rgba(23,40,85,.42)':environment.weather==='storm'?'rgba(50,65,80,.25)':environment.weather==='fog'?'rgba(205,221,223,.28)':environment.phase==='dawn'||environment.phase==='dusk'?'rgba(202,117,70,.19)':environment.weather==='rain'||environment.weather==='cloudy'?'rgba(60,77,91,.14)':null;
 if(tint){ctx.fillStyle=tint;ctx.fillRect(0,0,w,h)}
 for(const p of peers){const dx=p.x*unit,dz=p.z*unit,px=cx+dx*Math.cos(orbit.yaw)-dz*Math.sin(orbit.yaw),pz=cy+dx*Math.sin(orbit.yaw)+dz*Math.cos(orbit.yaw);
  ctx.font='bold 12px system-ui';ctx.textAlign='center';ctx.lineWidth=4;ctx.strokeStyle='#152c34';ctx.strokeText(p.nickname,px,pz-12);ctx.fillStyle=p.code===findFriend?'#ffda75':'#dcfff5';ctx.fillText(p.nickname,px,pz-12)}


}
