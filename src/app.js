import './google-config.js';
import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {KTX2Loader} from 'three/addons/loaders/KTX2Loader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import {clone as cloneSkinned} from 'three/addons/utils/SkeletonUtils.js';
import {basePalette,isHex,colorFromName,itemColor,loadVestiTints,prepareVesti,setVestiColors,setVestiPose,releaseVesti} from './vesti-avatar.js';

const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const emoji={'Parte de cima':'👕','Parte de baixo':'👖','Calçado':'👟','Acessório':'⌚','Agasalho':'🧥'};
let activeFilter='Todas', wardrobe=loadWardrobe(), savedLooks=JSON.parse(localStorage.getItem('vestiLooks')||'[]'), avatarModelUrl=null, avatarScenes=[];
function loadWardrobe(){try{return JSON.parse(localStorage.getItem('vestiWardrobe')||'[]')}catch{return []}}
function persistWardrobe(){try{localStorage.setItem('vestiWardrobe',JSON.stringify(wardrobe))}catch{toast('Armazenamento local cheio. Remova fotos grandes e tente novamente.')}}
function toast(message){const el=$('#toast');el.textContent=message;el.classList.add('show');setTimeout(()=>el.classList.remove('show'),2400)}
function navigate(page){$$('.page').forEach(p=>p.classList.toggle('active',p.id==='page-'+page));$$('.nav').forEach(n=>n.classList.toggle('active',n.dataset.page===page));const titles={inicio:'Bom dia!',provador:'Seu provador virtual',armario:'Meu guarda-roupa',looks:'Looks salvos',agenda:'Agenda inteligente',amigos:'Seus amigos'};$('#greeting').textContent=titles[page]||'Vesti';if(page==='provador'||page==='inicio')setTimeout(()=>avatarScenes.forEach(s=>s.resize()),50);window.scrollTo({top:0,behavior:'smooth'})}
$$('[data-page]').forEach(b=>b.addEventListener('click',()=>navigate(b.dataset.page)));$$('[data-open]').forEach(b=>b.addEventListener('click',()=>navigate(b.dataset.open)));

// Three.js avatar stage: a neutral procedural mannequin is the safe fallback until a personal GLB is imported.
function makeMannequin(scene){const root=new THREE.Group();scene.add(root);const skin=new THREE.MeshStandardMaterial({color:'#b97855',roughness:.82}), shirt=new THREE.MeshStandardMaterial({color:'#496b59',roughness:.8}), pants=new THREE.MeshStandardMaterial({color:'#34465a',roughness:.85}), shoe=new THREE.MeshStandardMaterial({color:'#292e2b',roughness:.9}), hair=new THREE.MeshStandardMaterial({color:'#302720',roughness:.95});
const sphere=(x,y,z,sx,sy,sz,mat)=>{const m=new THREE.Mesh(new THREE.SphereGeometry(1,32,24),mat);m.position.set(x,y,z);m.scale.set(sx,sy,sz);m.castShadow=true;root.add(m);return m};
const limb=(a,b,r1,r2,mat)=>{const d=new THREE.Vector3().subVectors(b,a);const m=new THREE.Mesh(new THREE.CylinderGeometry(r2,r1,d.length(),20),mat);m.position.copy(a).add(b).multiplyScalar(.5);m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());m.castShadow=true;root.add(m);return m};
const head=sphere(0,2.18,0,.25,.31,.23,skin);const hairCap=sphere(0,2.39,-.015,.255,.13,.24,hair);const hairBack=sphere(0,2.16,-.12,.22,.28,.12,hair);const beard=sphere(0,2.02,.16,.18,.11,.09,hair);beard.visible=false;sphere(0,1.79,0,.105,.15,.11,skin);
const chest=sphere(0,1.36,0,.39,.48,.22,shirt);const waist=sphere(0,1.02,0,.32,.16,.19,shirt);
limb(new THREE.Vector3(-.39,1.57,0),new THREE.Vector3(-.52,.88,.02),.105,.075,skin);limb(new THREE.Vector3(.39,1.57,0),new THREE.Vector3(.52,.88,.02),.105,.075,skin);
sphere(-.52,.82,.02,.075,.1,.075,skin);sphere(.52,.82,.02,.075,.1,.075,skin);
limb(new THREE.Vector3(-.17,.93,0),new THREE.Vector3(-.19,.17,0),.17,.12,pants);limb(new THREE.Vector3(.17,.93,0),new THREE.Vector3(.19,.17,0),.17,.12,pants);
sphere(-.19,.1,.09,.14,.09,.25,shoe);sphere(.19,.1,.09,.14,.09,.25,shoe);
root.userData={isProcedural:true,skin,shirt,pants,shoe,head,hairCap,hairBack,beard,chest,waist,body:root};return root}

function createViewer(containerId,mini=false){
 const el=$('#'+containerId),scene=new THREE.Scene();scene.background=null;
 const camera=new THREE.PerspectiveCamera(32,Math.max(1,el.clientWidth)/Math.max(1,el.clientHeight),.1,100);camera.position.set(0,1.5,5.2);
 const renderer=new THREE.WebGLRenderer({antialias:true,alpha:true});renderer.setPixelRatio(Math.min(devicePixelRatio,1.6));renderer.setSize(Math.max(1,el.clientWidth),Math.max(1,el.clientHeight));renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.0;el.appendChild(renderer.domElement);
 const controls=new OrbitControls(camera,renderer.domElement);controls.enableDamping=true;controls.target.set(0,1.2,0);controls.minDistance=2.7;controls.maxDistance=8;controls.maxPolarAngle=Math.PI*.87;
 scene.add(new THREE.HemisphereLight(0xffffff,0x899486,1.25));const key=new THREE.DirectionalLight(0xfff4e8,2.0);key.position.set(3,5,4);scene.add(key);const fill=new THREE.DirectionalLight(0xdce9ff,.65);fill.position.set(-4,2,-3);scene.add(fill);
 let mannequin=makeMannequin(scene),currentModel=null,mixer=null,clock=new THREE.Clock();
 const fitCamera=()=>{const aspect=camera.aspect||1,z=Math.max(4.9,2.72/(2*Math.tan(THREE.MathUtils.degToRad(camera.fov/2))*Math.min(1,aspect)));controls.target.set(0,1.2,0);camera.position.set(.15,1.37,z);controls.update()};
 let lastWidth=0,lastHeight=0;
 const resize=()=>{const w=el.clientWidth,h=el.clientHeight;if(!w||!h||w===lastWidth&&h===lastHeight)return;lastWidth=w;lastHeight=h;camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h);fitCamera()};new ResizeObserver(resize).observe(el);resize();
 let frame;const animate=()=>{frame=requestAnimationFrame(animate);const delta=Math.min(.05,clock.getDelta());if(!el.clientWidth||!el.clientHeight||!el.getClientRects().length)return;controls.update();if(mixer)mixer.update(delta);renderer.render(scene,camera)};animate();
 const api={scene,camera,controls,renderer,root:mannequin,animations:[],resize,reset(){fitCamera()},
 setModel(gltf,name){if(currentModel){releaseVesti(currentModel);scene.remove(currentModel)}scene.remove(mannequin);currentModel=gltf.scene;mixer=null;api.animations=gltf.animations||[];if(api.animations.length)mixer=new THREE.AnimationMixer(currentModel);clock.start();
 currentModel.updateMatrixWorld(true);const box=new THREE.Box3().setFromObject(currentModel),size=box.getSize(new THREE.Vector3()),center=box.getCenter(new THREE.Vector3()),max=Math.max(size.x,size.y,size.z);if(!Number.isFinite(max)||max<.00001)throw Error('Modelo sem dimensões válidas');api.baseScale=2.35/max;currentModel.scale.setScalar(api.baseScale);currentModel.userData.vestiBaseScale=api.baseScale;currentModel.position.set(-center.x*api.baseScale,-box.min.y*api.baseScale,-center.z*api.baseScale);scene.add(currentModel);api.root=currentModel;api.playAnimation('idle');$('#model-name').textContent=name;$('#avatar-status').textContent=name;$('#viewer-loading').style.display='none';},
 playAnimation(name){if(!mixer)return;const clip=api.animations.find(a=>a.name.toLowerCase().includes(name.toLowerCase()));if(!clip)return;mixer.stopAllAction();mixer.clipAction(clip).play();},
 useMannequin(){mixer=null;if(currentModel){releaseVesti(currentModel);scene.remove(currentModel);currentModel=null}scene.remove(mannequin);mannequin=makeMannequin(scene);api.root=mannequin;api.animations=[];$('#model-name').textContent='Manequim customizável';$('#avatar-status').textContent='Manequim customizável';}
 };return api
}
const mainViewer=createViewer('main-three'),miniViewer=createViewer('mini-three',true);avatarScenes=[mainViewer,miniViewer];
const ktx2Loader=new KTX2Loader().setTranscoderPath("https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/libs/basis/").detectSupport(mainViewer.renderer);
const createGLTFLoader=()=>new GLTFLoader().setKTX2Loader(ktx2Loader).setMeshoptDecoder(MeshoptDecoder);
const avatarPresets={vesti:{name:'Vesti Avatar 01',file:'vesti_avatar_01.glb'},masculino:{name:'Casual Walker',file:'casual-walker-lod1.glb'},feminino:{name:'Hiker',file:'hiker-lod1.glb'}};
let selectedPreset='vesti',generation=0,vestiPromise=null,manualOutfitColors={};
const garmentSlots={top:'#try-top',bottom:'#try-bottom',footwear:'#try-shoes'};
function selectedGarment(category){const id=$(garmentSlots[category]).value;return wardrobe.find(item=>item.id===id)}
function applyOutfitColors(){
 const colors={};
 for(const category of Object.keys(basePalette)){
  const wardrobeColor=itemColor(selectedGarment(category)),manual=manualOutfitColors[category];
  colors[category]=wardrobeColor||(isHex(manual)?manual:null);
  const input=$('#vesti-color-'+category),source=$('#vesti-source-'+category);
  input.value=colors[category]||basePalette[category];input.disabled=Boolean(wardrobeColor);
  source.textContent=wardrobeColor?'Do armário':isHex(manual)?'Personalizada':'Original';
 }
 if(selectedPreset==='vesti')avatarScenes.forEach(v=>setVestiColors(v.root,colors));
}
function setPreset(key){
 const stamp=++generation;selectedPreset=key;
 if(key==='manual'){mainViewer.useMannequin();miniViewer.useMannequin();$('#viewer-loading').style.display='none';syncManualControls();updateAvatarSettings();return}
 const preset=avatarPresets[key];if(!preset)return;
 $('#avatar-status').textContent='Carregando personagem...';$('#viewer-loading').style.display='flex';$('#viewer-loading b').textContent='Carregando '+preset.name;$('#viewer-loading small').textContent='Aguarde um instante.';
 const url=new URL('./assets/'+preset.file,import.meta.url);
 const pending=key==='vesti'?(vestiPromise||=(Promise.all([createGLTFLoader().loadAsync(url.href),loadVestiTints()]).then(([model])=>model).catch(err=>{vestiPromise=null;throw err}))):createGLTFLoader().loadAsync(url.href);
 pending.then(gltf=>{
  if(stamp!==generation)return;
  const model=key==='vesti'?prepareVesti(cloneSkinned(gltf.scene)):gltf.scene;
  const miniScene=key==='vesti'?prepareVesti(cloneSkinned(gltf.scene)):cloneSkinned(gltf.scene);
  mainViewer.setModel({scene:model,animations:gltf.animations},preset.name);
  miniViewer.setModel({scene:miniScene,animations:gltf.animations},preset.name);
  syncManualControls();updateAvatarSettings();applyOutfitColors();playAvatarAnimation($('#animation-choice').value||'idle');
 }).catch(err=>{if(stamp!==generation)return;console.error('Falha ao carregar avatar',err);$('#viewer-loading').style.display='none';$('#avatar-status').textContent='Não foi possível carregar esse personagem.';$('#avatar-choice').value='manual';setPreset('manual');toast('Não foi possível carregar '+preset.name+'. Usando o manequim.')});
}
function playAvatarAnimation(name){
 if(selectedPreset==='vesti'){avatarScenes.forEach(v=>setVestiPose(v.root,name==='vesti_pose'));return}
 mainViewer.playAnimation(name);miniViewer.playAnimation(name)
}
function syncManualControls(){
 const manual=selectedPreset==='manual',vesti=selectedPreset==='vesti';
 $('#manual-avatar-options').classList.toggle('is-disabled',!manual);$('#manual-avatar-note').textContent=manual?'Ajuste cabelo, barba e tom de pele do manequim.':vesti?'O avatar Vesti tem rosto e cabelo texturizados, sem ajustes faciais individuais.':'Cabelo e barba variam conforme o modelo escolhido; ajustes detalhados ficam disponíveis no manequim manual.';
 $('#hair-style').disabled=!manual;$('#beard-style').disabled=!manual;$$('#skin-swatches .swatch').forEach(b=>b.disabled=!manual);
 $('#vesti-clothing-options').hidden=!vesti;
 const choice=$('#animation-choice');for(const opt of choice.options){
  if(opt.value==='idle')opt.disabled=false;
  else if(opt.value==='vesti_pose'){opt.hidden=!vesti;opt.disabled=!vesti}
  else{opt.hidden=vesti;opt.disabled=vesti}
 }
 if(choice.selectedOptions[0]?.disabled)choice.value='idle';
 $('#try-note').textContent=vesti?'As cores escolhidas no armário são aplicadas à camiseta, ao jeans e às botas 3D. O formato e o caimento continuam os mesmos; as fotos não viram novas malhas automaticamente.':'As peças selecionadas são ligadas ao catálogo. Para vestir uma peça 3D diferente, é necessário um modelo de roupa compatível com o rig.';
 applyOutfitColors();
}
function updateAvatarSettings(){
 const shape=Number($('#body-shape').value)/100,height=Number($('#height-shape').value)/100;
 [mainViewer,miniViewer].forEach(v=>{const r=v.root;if(!r)return;if(r.userData?.isProcedural){r.scale.set(1+shape,height,1+shape*.7);const hair=$('#hair-style').value,beard=$('#beard-style').value;r.userData.hairBack.visible=hair!=='short';r.userData.hairBack.scale.set(.22,hair==='long'?.48:hair==='ponytail'?.3:.28,.12);r.userData.hairCap.scale.set(.255,hair==='wavy'?.18:.13,.24);r.userData.beard.visible=beard!=='none';r.userData.beard.scale.set(.18,beard==='full'?.15:.07,.09);r.userData.chest.scale.x=.39*(1+shape)}else{const base=r.userData.vestiBaseScale||r.scale.x;r.scale.set(base*(1+shape),base*height,base*(1+shape*.7))}});
 $('#body-output').textContent=shape===0?'Padrão':shape<0?'Mais esguio':'Mais largo';$('#height-output').textContent=Math.round(height*100)+'%';
}
function restoreAvatarSettings(){
 let saved={};try{saved=JSON.parse(localStorage.getItem('vestiAvatarSettings')||'{}')}catch{}
 // Existing default male preset upgrades automatically; keep intentional female/manual preferences.
 let preset=saved.preset;if(saved.build!=='0.4'&&preset==='masculino')preset='vesti';
 $('#avatar-choice').value=Object.hasOwn(avatarPresets,preset)||preset==='manual'?preset:'vesti';
 if(saved.shape!==undefined)$('#body-shape').value=saved.shape;if(saved.height!==undefined)$('#height-shape').value=saved.height;
 if(saved.hair)$('#hair-style').value=saved.hair;if(saved.beard)$('#beard-style').value=saved.beard;
 if(saved.animation)$('#animation-choice').value=saved.animation;
 manualOutfitColors=Object.fromEntries(Object.entries(saved.outfitColors||{}).filter(([k,v])=>Object.hasOwn(basePalette,k)&&isHex(v)));
 selectedPreset=$('#avatar-choice').value;syncManualControls();updateAvatarSettings();setPreset(selectedPreset)
}
restoreAvatarSettings();
$('#avatar-choice').addEventListener('change',e=>setPreset(e.target.value));
for(const category of Object.keys(basePalette))$('#vesti-color-'+category).addEventListener('input',e=>{manualOutfitColors[category]=e.target.value;applyOutfitColors()});
$('#reset-vesti-colors').onclick=()=>{manualOutfitColors={};applyOutfitColors();toast('Cores originais restauradas. A seleção do armário continua ativa.')};
Object.values(garmentSlots).forEach(id=>$(id).addEventListener('change',applyOutfitColors));
['body-shape','height-shape'].forEach(id=>document.getElementById(id).addEventListener('input',updateAvatarSettings));
['hair-style','beard-style'].forEach(id=>document.getElementById(id).addEventListener('change',updateAvatarSettings));
$('#animation-choice').addEventListener('change',e=>playAvatarAnimation(e.target.value));
$('#skin-swatches').onclick=e=>{const b=e.target.closest('.swatch');if(!b||selectedPreset!=='manual')return;$$('.swatch').forEach(x=>x.classList.toggle('selected',x===b));[mainViewer,miniViewer].forEach(v=>{if(v.root?.userData?.skin)v.root.userData.skin.color.set(b.dataset.color)})};
$('#model-file').addEventListener('change',e=>{const file=e.target.files?.[0];if(!file)return;if(!file.name.toLowerCase().endsWith('.glb')&&!file.name.toLowerCase().endsWith('.gltf')){toast('Selecione um arquivo GLB ou glTF.');return}const stamp=++generation,url=URL.createObjectURL(file);createGLTFLoader().load(url,gltf=>{if(stamp!==generation){URL.revokeObjectURL(url);return}const miniScene=cloneSkinned(gltf.scene);mainViewer.setModel(gltf,file.name);miniViewer.setModel({scene:miniScene,animations:gltf.animations},file.name);selectedPreset='importado';syncManualControls();updateAvatarSettings();playAvatarAnimation($('#animation-choice').value||'idle');toast('Modelo 3D carregado!');URL.revokeObjectURL(url)},undefined,err=>{console.error(err);toast('Não foi possível abrir esse modelo.');URL.revokeObjectURL(url)})});
$('#reset-view').onclick=()=>mainViewer.reset();
const resetAvatar=()=>{manualOutfitColors={};selectedPreset=$('#avatar-choice').value;$('#body-shape').value='0';$('#height-shape').value='100';$('#hair-style').value='short';$('#beard-style').value='none';$('#animation-choice').value='idle';updateAvatarSettings();if(selectedPreset==='manual'){setPreset('manual')}else if(avatarPresets[selectedPreset]){setPreset(selectedPreset)}};$('#reset-avatar').onclick=resetAvatar;$('#reset-avatar-top').onclick=resetAvatar;
$('#save-avatar').onclick=()=>{const settings={build:'0.4',outfitColors:manualOutfitColors,preset:$('#avatar-choice').value,shape:$('#body-shape').value,height:$('#height-shape').value,hair:$('#hair-style').value,beard:$('#beard-style').value,animation:$('#animation-choice').value};localStorage.setItem('vestiAvatarSettings',JSON.stringify(settings));toast('Configuração do personagem salva neste dispositivo.')};
$('#reference-photos').onchange=e=>{const files=[...e.target.files].slice(0,4);$('#photo-preview').innerHTML='';files.forEach(f=>{const img=document.createElement('img');img.src=URL.createObjectURL(f);img.alt='Foto de referência';$('#photo-preview').append(img)});if(files.length)toast('Fotos carregadas localmente. Ainda não foram enviadas para geração do avatar.')};$('#avatar-provider').onclick=()=>window.open('https://avatarsdk.com/metaperson-creator/','_blank','noopener');

// Wardrobe data and forms
const dialog=$('#item-dialog');function openDialog(){dialog.showModal()}$('#add-item').onclick=$('#first-item').onclick=openDialog;$('#close-dialog').onclick=$('#cancel-dialog').onclick=()=>dialog.close();
$('#item-color').addEventListener('input',e=>{const color=colorFromName(e.target.value);if(color)$('#item-preview-color').value=color});
$('#item-form').addEventListener('submit',e=>{e.preventDefault();const file=$('#item-photo').files[0];const item={id:crypto.randomUUID(),name:$('#item-name').value,category:$('#item-category').value,color:$('#item-color').value||'Sem cor',previewColor:$('#item-preview-color').value,style:$('#item-style').value,season:$('#item-season').value,photo:null};const save=()=>{wardrobe.unshift(item);persistWardrobe();renderWardrobe();dialog.close();e.target.reset();toast('Peça adicionada ao seu armário!')};if(file){if(file.size>1.5*1024*1024){toast('Use uma foto de até 1,5 MB nesta versão.');return}const reader=new FileReader();reader.onload=()=>{item.photo=reader.result;save()};reader.readAsDataURL(file)}else save()});
function renderWardrobe(){const q=$('#search-items').value.toLowerCase();const shown=wardrobe.filter(x=>(activeFilter==='Todas'||x.category===activeFilter)&&`${x.name} ${x.color} ${x.style}`.toLowerCase().includes(q));$('#wardrobe-grid').innerHTML=shown.map(x=>`<article class="clothing-card"><div class="clothing-art">${x.photo?`<img src="${x.photo}" alt="${escapeHtml(x.name)}">`:emoji[x.category]||'👔'}</div><div class="clothing-info"><button class="delete-item" data-remove="${x.id}" aria-label="Excluir">×</button><b>${escapeHtml(x.name)}</b><small>${escapeHtml(x.color)} • ${escapeHtml(x.category)}</small></div></article>`).join('');$('#wardrobe-empty').hidden=wardrobe.length!==0;$('#wardrobe-grid').hidden=wardrobe.length===0;$$('[data-remove]').forEach(b=>b.onclick=()=>{wardrobe=wardrobe.filter(x=>x.id!==b.dataset.remove);persistWardrobe();renderWardrobe();toast('Peça removida')});populateTryOn()}
function escapeHtml(s=''){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function populateTryOn(){const map={'Parte de cima':'#try-top','Parte de baixo':'#try-bottom','Calçado':'#try-shoes'};Object.entries(map).forEach(([cat,id])=>{const el=$(id),v=el.value;el.innerHTML='<option value="">Selecione uma peça</option>'+wardrobe.filter(x=>x.category===cat).map(x=>`<option value="${x.id}">${escapeHtml(x.name)}</option>`).join('');el.value=v});applyOutfitColors()}
$('#search-items').oninput=renderWardrobe;$$('[data-filter]').forEach(b=>b.onclick=()=>{activeFilter=b.dataset.filter;$$('.filter').forEach(x=>x.classList.toggle('active',x===b));renderWardrobe()});
function renderLooks(){const grid=$('#saved-grid');if(!savedLooks.length){grid.innerHTML='<div class="empty-state"><span>♡</span><b>Nenhum look salvo</b><p>Monte uma combinação no provador e salve aqui.</p></div>';return}grid.innerHTML=savedLooks.map((look,i)=>`<article class="clothing-card"><div class="clothing-art">${look.items.map(x=>emoji[x.category]||'✨').join(' ')}</div><div class="clothing-info"><button class="delete-item" data-look-remove="${i}">×</button><b>${escapeHtml(look.name)}</b><small>${escapeHtml(look.items.map(x=>x.name).join(' • '))}</small></div></article>`).join('');$$('[data-look-remove]').forEach(b=>b.onclick=()=>{savedLooks.splice(+b.dataset.lookRemove,1);localStorage.setItem('vestiLooks',JSON.stringify(savedLooks));renderLooks()})}
$('#save-combination').onclick=()=>{const ids=['#try-top','#try-bottom','#try-shoes'].map(id=>$(id).value).filter(Boolean);if(!ids.length){toast('Escolha ao menos uma peça para montar o look.');return}const selected=ids.map(id=>wardrobe.find(x=>x.id===id)).filter(Boolean);savedLooks.unshift({name:'Look '+new Date().toLocaleDateString('pt-BR'),items:selected});localStorage.setItem('vestiLooks',JSON.stringify(savedLooks));renderLooks();navigate('looks');toast('Look salvo!')};

// Weather: Open-Meteo live forecast, browser geolocation optional, São Paulo fallback.
async function weather(){try{let lat=-23.5505,lon=-46.6333;try{const p=await new Promise((ok,no)=>navigator.geolocation.getCurrentPosition(ok,no,{timeout:2500}));lat=p.coords.latitude;lon=p.coords.longitude;$('#weather-city').textContent='Sua localização'}catch{}const r=await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,apparent_temperature,precipitation,weather_code&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto`);if(!r.ok)throw Error('weather');const d=await r.json(),c=d.current,code=c.weather_code;let desc=code>=95?'Tempestade':code>=80?'Pancadas de chuva':code>=61?'Chuva':code>=51?'Garoa':code>=3?'Nublado':c.apparent_temperature>=29?'Quente e aberto':c.apparent_temperature<=17?'Fresco':'Parcialmente ensolarado';const temp=Math.round(c.temperature_2m)+'°';$('#today-temp').textContent=temp;$('#mini-temp').textContent=temp;$('#today-weather').textContent=desc+' • sensação '+Math.round(c.apparent_temperature)+'°';$('#mini-weather').textContent=desc;$('#date-label').textContent=new Intl.DateTimeFormat('pt-BR',{weekday:'long',day:'numeric',month:'long'}).format(new Date()).toUpperCase()}catch{$('#today-weather').textContent='Clima indisponível';$('#mini-weather').textContent='Sem conexão'}}
$('#calendar-help').onclick=()=>alert('Integração planejada: criar um projeto no Google Cloud, ativar Google Calendar API, configurar OAuth 2.0 e implementar a troca segura de tokens no backend. Não coloque client_secret no frontend.');$('#invite').onclick=()=>toast('Convites serão ativados após configurar contas e backend social.');
renderWardrobe();renderLooks();weather();

// Google Identity Services: login de perfil sem armazenar ou publicar o ID token.
const googleAccount = document.querySelector('#google-account');
function showGoogleSetup(){toast('Configure o OAuth Client ID em src/google-config.js e cadastre o domínio do site no Google Cloud Console.');}
function finishGoogleLogin(response){
  try{
    const payload=JSON.parse(decodeURIComponent(escape(atob(response.credential.split('.')[1].replace(/-/g,'+').replace(/_/g,'/')))));
    const avatar=document.createElement('img');avatar.className='google-profile-photo';avatar.src=payload.picture||'';avatar.alt='';
    const info=document.createElement('span');info.className='google-profile-info';
    const name=document.createElement('b');name.textContent=payload.name||'Conta Google';
    const email=document.createElement('small');email.textContent=payload.email||'';
    info.append(name,email);const out=document.createElement('button');out.className='btn outline';out.type='button';out.textContent='Sair';out.onclick=()=>{google.accounts.id.disableAutoSelect();googleAccount.replaceChildren();showGoogleButton();document.querySelectorAll('.user-avatar').forEach(x=>x.textContent='G');toast('Sessão Google encerrada neste navegador.')};
    googleAccount.replaceChildren(avatar,info,out);
    document.querySelectorAll('.user-avatar').forEach(x=>{x.textContent=(payload.name||'G').trim().charAt(0).toUpperCase()});
    toast('Conta Google conectada neste navegador.');
  }catch{toast('Não foi possível ler o perfil retornado pelo Google.');}
}
function showGoogleButton(){
  const clientId=window.VESTI_GOOGLE_CLIENT_ID;
  if(!clientId){googleAccount.replaceChildren();const b=document.createElement('button');b.className='btn outline';b.type='button';b.textContent='Entrar com Google';b.onclick=showGoogleSetup;googleAccount.append(b);return;}
  if(!window.google?.accounts?.id)return;
  window.google.accounts.id.initialize({client_id:clientId,callback:finishGoogleLogin,auto_select:false});
  googleAccount.replaceChildren();window.google.accounts.id.renderButton(googleAccount,{type:'standard',theme:'outline',size:'medium',shape:'pill',text:'signin_with',locale:'pt-BR'});
}
window.initVestiGoogle=showGoogleButton;
showGoogleButton();
