import './google-config.js';
import {forecastURL,normalizeForecast,weatherDescription,localDate,nextDates,recommendOutfits} from './recommendations.js?v=09';
import {initializeCloud,loginWithGoogle} from './cloud-auth.js?v=08';
import {openVestiStore,withWardrobeItem,withUpdatedWardrobeItem,withoutWardrobeItem,withCompleteLook,withoutLook,withAvatarSettings,photoFor,isPhoto,StorageConflict} from './storage.js?v=07';
import {optionsForCategory,representationFor,representationLabel,resolveWardrobeOutfit} from './wardrobe-3d.js?v=06';
import {createLookAppearance,verifiedAppearance,appearanceStatus} from './look-snapshot.js?v=07';
import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {KTX2Loader} from 'three/addons/loaders/KTX2Loader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import {clone as cloneSkinned} from 'three/addons/utils/SkeletonUtils.js';
import {variantPalette,variantSlots,defaultCustomization,sanitizeCustomization,setVestiVariants,isHex,colorFromName,itemColor,loadVestiTints,prepareVesti,setVestiColors,setVestiPose,releaseVesti} from './vesti-avatar.js?v=07';

const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
$('#date-label').textContent=new Intl.DateTimeFormat('pt-BR',{weekday:'long',day:'numeric',month:'long'}).format(new Date()).toUpperCase();
const emoji={'Parte de cima':'👕','Parte de baixo':'👖','Calçado':'👟','Acessório':'⌚','Agasalho':'🧥'};
const guestStore=await openVestiStore(),cloud=await initializeCloud(),dataStore=cloud.store||guestStore;
const accountMode=dataStore.kind==='cloud';let cloudStatusError='',sessionLocked=false;
let data=dataStore.state,activeFilter='Todas',wardrobe=data.wardrobe,savedLooks=data.looks,avatarScenes=[],writing=false,writeError='';
function toast(message){const el=$('#toast');el.textContent=message;el.classList.add('show');clearTimeout(toast.timer);toast.timer=setTimeout(()=>el.classList.remove('show'),3500)}
function showStorageStatus(message){
 const banner=$('#storage-status'),details=$('#storage-details');
 banner.hidden=false;$('#storage-message').textContent=message;details.replaceChildren();
 for(const issue of data.recovery){const li=document.createElement('li');li.textContent=issue;details.append(li)}
 details.hidden=!data.recovery.length;
}
if(dataStore.readOnly)showStorageStatus(dataStore.message);
else if(data.recovery.length)showStorageStatus('Alguns dados antigos precisaram de recuperação. Os registros originais foram preservados. Você pode exportar o backup.');
async function persistChange(transform){
 if(writing){writeError='Aguarde a gravação anterior.';toast(writeError);return false}
 writing=true;writeError='';cloudStatusError='';renderAccountStatus();
 try{const candidate=transform(data);data=await dataStore.save(candidate);wardrobe=data.wardrobe;savedLooks=data.looks;return true}
 catch(err){
  writeError=err instanceof StorageConflict?err.message:err?.name==='QuotaExceededError'?'Espaço insuficiente no navegador. Nenhuma alteração foi salva.':dataStore.readOnly?'Armazenamento indisponível. Nenhuma alteração foi salva.':(err?.message||'Não foi possível gravar')+' Nenhuma alteração foi salva.';
  if(accountMode){
   writeError=err instanceof StorageConflict?'A conta mudou em outro dispositivo. Atualize os dados antes de salvar novamente.':dataStore.readOnly?'Dados da conta indisponíveis. Atualize ou entre novamente.':(err?.message||'Não foi possível salvar')+' A gravação na nuvem não foi confirmada.';
   cloudStatusError=writeError;
  }
  if(err instanceof StorageConflict||dataStore.readOnly)showStorageStatus(writeError);
  toast(writeError);return false;
 }finally{writing=false;renderAccountStatus()}
}
$('#export-storage').onclick=()=>{
 // Explicit local export; includes raw migration backup even if a legacy JSON is malformed.
 const legacy={};if(!accountMode)for(const key of ['vestiWardrobe','vestiLooks','vestiAvatarSettings'])try{legacy[key]=localStorage.getItem(key)}catch{legacy[key]=null}
 if(accountMode&&dataStore.readOnly){toast('Os dados da conta não estão disponíveis para exportação.');return}
 const blob=new Blob([JSON.stringify({exportVersion:1,exportedAt:new Date().toISOString(),source:accountMode?'conta':'navegador',state:data,...(!accountMode?{legacy}:{})},null,2)],{type:'application/json'});
 const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='vesti-backup-'+new Date().toISOString().slice(0,10)+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
 toast('Backup exportado. Guarde o arquivo em segurança: ele pode conter suas fotos.');
};
function navigate(page){
 if(!$('#page-'+page))return;
 document.body.classList.toggle('home-active',page==='inicio');
 $$('.page').forEach(p=>p.classList.toggle('active',p.id==='page-'+page));
 $$('.nav').forEach(n=>{
  const active=n.dataset.page===page;n.classList.toggle('active',active);
  if(active)n.setAttribute('aria-current','page');else n.removeAttribute('aria-current');
 });
 $('#account-menu').open=false;
 const titles={inicio:'Bom dia!',provador:'Seu provador virtual',armario:'Meu guarda-roupa',looks:'Looks salvos',agenda:'Agenda inteligente',amigos:'Seus amigos'};
 $('#greeting').textContent=titles[page]||'Vesti';
 window.scrollTo({top:0,behavior:'auto'});
 if(page==='provador'||page==='inicio')requestAnimationFrame(()=>avatarScenes.forEach(s=>s.resize()));
}
$$('[data-page]').forEach(b=>b.addEventListener('click',()=>navigate(b.dataset.page)));
$$('[data-open]').forEach(b=>b.addEventListener('click',()=>navigate(b.dataset.open)));
$('#open-today').onclick=()=>{if(!document.body.classList.contains('home-active'))navigate('inicio');requestAnimationFrame(()=>$('#daily-overview').scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'}))};
const accountMenu=$('#account-menu');
document.addEventListener('pointerdown',e=>{if(accountMenu.open&&!accountMenu.contains(e.target))accountMenu.open=false});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&accountMenu.open){accountMenu.open=false;accountMenu.querySelector('summary').focus()}});
// Three.js avatar stage — only the two Vesti avatars are built in.
function createViewer(containerId,mini=false){
 const el=$('#'+containerId),scene=new THREE.Scene();scene.background=null;
 const camera=new THREE.PerspectiveCamera(32,Math.max(1,el.clientWidth)/Math.max(1,el.clientHeight),.1,100);camera.position.set(0,1.5,5.2);
 let renderer;
 try{renderer=new THREE.WebGLRenderer({antialias:true,alpha:true})}
 catch(err){
  console.warn('WebGL indisponível neste visualizador',err);
  return {renderer:null,root:null,animations:[],resize(){},reset(){},playAnimation(){},setModel(_gltf,name){showStaticPreview(el,name.includes('Feminino')?'vesti_female':'vesti')}};
 }
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.6));renderer.setSize(Math.max(1,el.clientWidth),Math.max(1,el.clientHeight));renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.0;el.appendChild(renderer.domElement);
 const controls=new OrbitControls(camera,renderer.domElement);controls.enableDamping=true;controls.target.set(0,1.2,0);controls.minDistance=2.7;controls.maxDistance=8;controls.maxPolarAngle=Math.PI*.87;
 scene.add(new THREE.HemisphereLight(0xffffff,0x899486,1.25));const key=new THREE.DirectionalLight(0xfff4e8,2.0);key.position.set(3,5,4);scene.add(key);const fill=new THREE.DirectionalLight(0xdce9ff,.65);fill.position.set(-4,2,-3);scene.add(fill);
 let currentModel=null,mixer=null,clock=new THREE.Clock(),homeFit={height:2.35,width:1.42};
 const fitCamera=()=>{
  const aspect=camera.aspect||1,tan=Math.tan(THREE.MathUtils.degToRad(camera.fov/2));
  if(mini){
   // Fit the normalized body by its actual width and height, not a square.
   // Keep room for scale adjustments and the UI outside the canvas.
   const height=homeFit.height*Number($('#height-shape').value)/100;
   const width=homeFit.width*(1+Number($('#body-shape').value)/100);
   const targetY=height*.52;
   const z=Math.max(3.8,height*1.17/(2*tan),width*1.12/(2*tan*aspect));
   controls.maxDistance=Math.max(8,z+1);
   controls.target.set(0,targetY,0);camera.position.set(0,targetY+.08,z);
  }else{
   const z=Math.max(4.9,2.72/(2*tan*Math.min(1,aspect)));controls.maxDistance=Math.max(8,z+1);
   controls.target.set(0,1.2,0);camera.position.set(.15,1.37,z);
  }
  controls.update();
 };
 let lastWidth=0,lastHeight=0;
 const resize=()=>{const w=el.clientWidth,h=el.clientHeight;if(!w||!h||w===lastWidth&&h===lastHeight)return;lastWidth=w;lastHeight=h;camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h);fitCamera()};new ResizeObserver(resize).observe(el);resize();
 let frame;const animate=()=>{frame=requestAnimationFrame(animate);const delta=Math.min(.05,clock.getDelta());if(!el.clientWidth||!el.clientHeight||!el.getClientRects().length)return;controls.update();if(mixer)mixer.update(delta);renderer.render(scene,camera)};animate();
 const api={scene,camera,controls,renderer,root:null,animations:[],resize,reset(){fitCamera()},
 setModel(gltf,name){if(currentModel){releaseVesti(currentModel);scene.remove(currentModel)}currentModel=gltf.scene;mixer=null;api.animations=gltf.animations||[];if(api.animations.length)mixer=new THREE.AnimationMixer(currentModel);clock.start();
 currentModel.updateMatrixWorld(true);const box=new THREE.Box3().setFromObject(currentModel),size=box.getSize(new THREE.Vector3()),center=box.getCenter(new THREE.Vector3()),max=Math.max(size.x,size.y,size.z);if(!Number.isFinite(max)||max<.00001)throw Error('Modelo sem dimensões válidas');api.baseScale=2.35/max;currentModel.scale.setScalar(api.baseScale);currentModel.userData.vestiBaseScale=api.baseScale;currentModel.position.set(-center.x*api.baseScale,-box.min.y*api.baseScale,-center.z*api.baseScale);scene.add(currentModel);api.root=currentModel;if(mini){homeFit={height:size.y*api.baseScale,width:Math.hypot(size.x,size.z)*api.baseScale};fitCamera()}api.playAnimation('idle');$('#model-name').textContent=name;$('#avatar-status').textContent=name;$('#viewer-loading').style.display='none';},
 playAnimation(name){if(!mixer)return;const clip=api.animations.find(a=>a.name.toLowerCase().includes(name.toLowerCase()));if(!clip)return;mixer.stopAllAction();mixer.clipAction(clip).play();},

 };return api
}
function showStaticPreview(el,key){
 let img=el.querySelector('.static-avatar-preview');
 if(!img){img=document.createElement('img');img.className='static-avatar-preview';el.appendChild(img)}
 img.src=new URL('../modelagem/'+(key==='vesti_female'?'vesti_avatar_01_feminino_preview.png':'vesti_avatar_01_preview.png'),import.meta.url).href;
 img.alt='Prévia estática do avatar padrão, sem as personalizações';
}
const mainViewer=createViewer('main-three'),miniViewer=createViewer('mini-three',true);avatarScenes=[mainViewer,miniViewer];
const hasWebGL=Boolean(mainViewer.renderer);
const homeWebGL=hasWebGL&&Boolean(miniViewer.renderer);
$('#home-reset').disabled=!homeWebGL;
$('#home-reset').onclick=()=>miniViewer.reset();
$('#home-viewer-hint').textContent=homeWebGL?'Arraste para girar · zoom para aproximar':'Prévia estática · WebGL indisponível';
const ktx2Loader=hasWebGL?new KTX2Loader().setTranscoderPath("https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/libs/basis/").detectSupport(mainViewer.renderer):null;
const createGLTFLoader=()=>new GLTFLoader().setKTX2Loader(ktx2Loader).setMeshoptDecoder(MeshoptDecoder);
const avatarPresets={
 vesti:{name:'Vesti Avatar 01 · Masculino',file:'vesti_avatar_01.glb'},
 vesti_female:{name:'Vesti Avatar 01 · Feminino',file:'vesti_avatar_01_feminino.glb'}
};
let selectedPreset='vesti',generation=0,loadedPreset=null;
const modelPromises=new Map();
let customizations={vesti:defaultCustomization('vesti'),vesti_female:defaultCustomization('vesti_female')};
const garmentSlots={'Parte de cima':'#try-top','Parte de baixo':'#try-bottom','Calçado':'#try-shoes','Agasalho':'#try-coat'};
const config=()=>customizations[selectedPreset];
function selectionIds(){return [...Object.values(garmentSlots).map(id=>$(id).value),...$$('[data-try-accessory]:checked').map(el=>el.value)].filter(Boolean)}
// Saved pieces have independent session keys. Old IDs can equal a live item
// whose shape, color, name or photo has changed since the look was saved.
let archivedEntries=new Map(),lookContext=null,suggestedDate="";
function currentEntries(){return wardrobe.map(item=>({key:item.id,item,historical:false}))}
function selectedEntries(){
 return selectionIds().flatMap(id=>{
  const archived=archivedEntries.get(id);if(archived)return [archived];
  const item=wardrobe.find(x=>x.id===id);return item?[{key:id,item,photo:photoFor(data,item),historical:false}]:[];
 });
}
function selectedItems(){return selectedEntries().map(entry=>entry.item)}
function renderLookContext(){
 const box=$('#look-context');box.hidden=!lookContext;
 if(!lookContext)return;
 $('#look-context-title').textContent='Experimentando: '+lookContext.name;
 $('#look-context-note').textContent=lookContext.complete?'Você pode ajustar esta combinação sem modificar o look salvo. As peças marcadas como salvas são cópias históricas.':'A versão antiga deste look não contém uma configuração completa compatível. As peças recuperáveis usam os ajustes atuais do personagem.';
 $('#clear-look-history').textContent=archivedEntries.size?'Retirar peças salvas':'Fechar aviso';
}
function renderOutfitStatus(result,items){
 const list=$('#outfit-status');list.replaceChildren();
 const entries=result?.statuses||items.map(item=>({item,state:'unsupported'}));
 for(const {item,state,link} of entries){
  const li=document.createElement('li');
  const message=state==='unsupported'?'avatar importado sem vínculo compatível':state==='unlinked'?'sem equivalente 3D — edite a peça no armário':state==='replaced'?'substituída por outra peça do mesmo tipo':representationLabel(item)+(link.slot==='accessory'||!itemColor(item)?' · cor original do modelo':' · modelo e cor da peça');
  li.textContent=item.name+': '+message;list.append(li);
 }
 list.hidden=!entries.length;
}
function applyCustomization(){
 const items=selectedItems(),c=config();
 if(!c){renderOutfitStatus(null,items);return}
 const result=resolveWardrobeOutfit(c,items,itemColor),effective=result.config;
 for(const slot of variantSlots){
  const choice=$('#vesti-choice-'+slot),input=$('#vesti-color-'+slot),source=$('#vesti-source-'+slot),linked=result.sources[slot];
  choice.value=effective[slot];choice.disabled=Boolean(linked);
  input.value=effective.colors[slot]||variantPalette[slot][effective[slot]];input.disabled=Boolean(linked);
  source.textContent=linked?'Do armário':isHex(effective.colors[slot])?'Personalizada':'Original';
 }
 $$('[data-accessory]').forEach(el=>{el.checked=effective.accessories.includes(el.dataset.accessory);el.disabled=Boolean(result.accessorySources[el.dataset.accessory])});
 if(loadedPreset===selectedPreset)avatarScenes.forEach(v=>{setVestiVariants(v.root,effective);setVestiColors(v.root,effective.colors)});
 renderOutfitStatus(result,items);
}
function syncAvatarControls(){
 const bundled=Boolean(config());
 $('#vesti-clothing-options').hidden=!bundled;
 $('#vesti-choice-hair').options[0].hidden=selectedPreset==='vesti_female';
 $('#vesti-choice-hair').options[0].disabled=selectedPreset==='vesti_female';
 $('#animation-choice').options[1].disabled=!bundled||!hasWebGL;
 $('#animation-choice').disabled=!hasWebGL;
 if(!bundled)$('#animation-choice').value='idle';
 $('#try-note').textContent=bundled?'Peças vinculadas têm prioridade sobre os ajustes manuais. Um agasalho vinculado substitui a parte de cima; ainda não há sobreposição de roupas. A representação é aproximada.'+(!hasWebGL?' A prévia estática não exibe essas mudanças.':''):'O avatar importado não usa as geometrias do armário Vesti. Selecione um dos dois avatares Vesti para experimentar as peças.';
 applyCustomization();
}
function setPreset(key){
 const preset=avatarPresets[key];if(!preset)return;
 const stamp=++generation;selectedPreset=key;$('#avatar-choice').value=key;
 $('#avatar-status').textContent='Carregando personagem...';$('#home-viewer-hint').textContent=homeWebGL?'Carregando modelo 3D...':'Prévia estática · WebGL indisponível';$('#viewer-loading').style.display='flex';$('#viewer-loading b').textContent='Carregando '+preset.name;$('#viewer-loading small').textContent='Aguarde um instante.';$('#viewer-loading .loader').hidden=false;$('#retry-avatar').hidden=true;
 syncAvatarControls();
 if(!hasWebGL){
  loadedPreset=key;
  for(const container of ['#main-three','#mini-three'])showStaticPreview($(container),key);
  $('#viewer-loading').style.display='none';$('#model-name').textContent=preset.name;$('#avatar-status').textContent=preset.name+' · prévia estática';
  $('#viewer-mode').textContent='WEBGL INDISPONÍVEL';$('#viewer-hint').textContent='Prévia do avatar padrão';$('#viewer-footer-hint').textContent='Prévia estática';$('#webgl-note').hidden=false;
  $('#reset-view').disabled=true;$('#model-file').disabled=true;$('#model-file').closest('label').classList.add('is-disabled');
  updateAvatarSettings();return;
 }
 if(!modelPromises.has(key)){
  const url=new URL('./assets/'+preset.file,import.meta.url);url.searchParams.set('v','05');
  const promise=Promise.all([createGLTFLoader().loadAsync(url.href),loadVestiTints()]).then(([model])=>model).catch(err=>{modelPromises.delete(key);throw err});
  modelPromises.set(key,promise);
 }
 modelPromises.get(key).then(gltf=>{
  if(stamp!==generation)return;
  const model=prepareVesti(cloneSkinned(gltf.scene)),miniScene=prepareVesti(cloneSkinned(gltf.scene));
  for(const root of [model,miniScene])setVestiVariants(root,resolveWardrobeOutfit(config(),selectedItems(),itemColor).config);
  mainViewer.setModel({scene:model,animations:gltf.animations},preset.name);
  miniViewer.setModel({scene:miniScene,animations:gltf.animations},preset.name);
  loadedPreset=key;$('#home-viewer-hint').textContent=homeWebGL?'Arraste para girar · zoom para aproximar':'Prévia estática · WebGL indisponível';applyCustomization();updateAvatarSettings();playAvatarAnimation($('#animation-choice').value||'idle');
 }).catch(err=>{
  if(stamp!==generation)return;console.error('Falha ao carregar avatar',err);
  $('#avatar-status').textContent='Falha ao carregar personagem';$('#home-viewer-hint').textContent='Abra o provador para tentar novamente.';$('#viewer-loading .loader').hidden=true;
  $('#viewer-loading b').textContent='Não foi possível carregar o avatar';$('#viewer-loading small').textContent='Verifique sua conexão e tente novamente.';$('#retry-avatar').hidden=false;
 });
}
function playAvatarAnimation(name){
 if(config()&&loadedPreset===selectedPreset){avatarScenes.forEach(v=>setVestiPose(v.root,name==='vesti_pose'));return}
 if(selectedPreset==='importado'){mainViewer.playAnimation(name);miniViewer.playAnimation(name)}
}
function updateAvatarSettings(){
 const shape=Number($('#body-shape').value)/100,height=Number($('#height-shape').value)/100;
 if(loadedPreset===selectedPreset){avatarScenes.forEach(v=>{const r=v.root,base=r?.userData.vestiBaseScale;if(base)r.scale.set(base*(1+shape),base*height,base*(1+shape*.7))});miniViewer.reset()}
 $('#body-output').textContent=shape===0?'Padrão':shape<0?'Mais esguio':'Mais largo';$('#height-output').textContent=Math.round(height*100)+'%';
}
function restoreAvatarSettings(){
 const saved=data.avatarSettings;
 for(const key of Object.keys(avatarPresets))customizations[key]=sanitizeCustomization(key,saved.customizations?.[key]||(key==='vesti'?{colors:saved.outfitColors}:null));
 const key=saved.preset==='feminino'||saved.preset==='vesti_female'?'vesti_female':'vesti';
 if(saved.shape!==undefined)$('#body-shape').value=saved.shape;if(saved.height!==undefined)$('#height-shape').value=saved.height;
 if(saved.animation==='vesti_pose')$('#animation-choice').value=saved.animation;
 setPreset(key);updateAvatarSettings();
}
restoreAvatarSettings();
$('#avatar-choice').addEventListener('change',e=>setPreset(e.target.value));
$('#retry-avatar').onclick=()=>setPreset($('#avatar-choice').value);
for(const slot of variantSlots){
 $('#vesti-choice-'+slot).addEventListener('change',e=>{
  const c=config();if(!c||e.target.disabled)return;c[slot]=e.target.value;
  if(slot==='hair'&&c.hair==='original')delete c.colors.hair;
  applyCustomization();
 });
 $('#vesti-color-'+slot).addEventListener('input',e=>{
  const c=config();if(!c||e.target.disabled)return;c.colors[slot]=e.target.value;
  if(slot==='hair'&&c.hair==='original')c.hair='short';
  applyCustomization();
 });
}
$$('[data-accessory]').forEach(el=>el.addEventListener('change',()=>{
 const c=config();if(!c||el.disabled)return;const choice=el.dataset.accessory;c.accessories=el.checked?[...new Set([...c.accessories,choice])]:c.accessories.filter(x=>x!==choice);applyCustomization();
}));
$('#reset-vesti-colors').onclick=()=>{if(config())config().colors={};applyCustomization();toast('Cores originais restauradas. A seleção do armário continua ativa.')};
Object.values(garmentSlots).forEach(id=>$(id).addEventListener('change',applyCustomization));
['body-shape','height-shape'].forEach(id=>document.getElementById(id).addEventListener('input',updateAvatarSettings));
$('#animation-choice').addEventListener('change',e=>playAvatarAnimation(e.target.value));
$('#model-file').addEventListener('change',e=>{
 const file=e.target.files?.[0];if(!file||!hasWebGL)return;
 if(!file.name.toLowerCase().endsWith('.glb')){toast('Selecione um arquivo GLB com texturas incorporadas.');return}
 const stamp=++generation,url=URL.createObjectURL(file);e.target.value='';
 createGLTFLoader().load(url,gltf=>{
  if(stamp!==generation){URL.revokeObjectURL(url);return}
  const miniScene=cloneSkinned(gltf.scene);mainViewer.setModel(gltf,file.name);miniViewer.setModel({scene:miniScene,animations:gltf.animations},file.name);
  selectedPreset=loadedPreset='importado';syncAvatarControls();updateAvatarSettings();toast('Modelo 3D carregado!');URL.revokeObjectURL(url)
 },undefined,err=>{if(stamp===generation){console.error(err);toast('Não foi possível abrir esse modelo.')}URL.revokeObjectURL(url)});
});
$('#reset-view').onclick=()=>mainViewer.reset();
const resetAvatar=()=>{
 const key=$('#avatar-choice').value;customizations[key]=defaultCustomization(key);
 $('#body-shape').value='0';$('#height-shape').value='100';$('#animation-choice').value='idle';
 if(selectedPreset!==key||loadedPreset!==key)setPreset(key);else{applyCustomization();updateAvatarSettings();playAvatarAnimation('idle')}
};
$('#reset-avatar').onclick=resetAvatar;$('#reset-avatar-top').onclick=resetAvatar;
$('#save-avatar').onclick=async()=>{
 if(selectedPreset==='importado'){toast('O GLB importado ainda não pode ser salvo. Selecione um dos avatares Vesti para salvar a configuração.');return}
 const button=$('#save-avatar');button.disabled=true;
 const settings={build:'0.6.0',customizations,preset:selectedPreset,shape:$('#body-shape').value,height:$('#height-shape').value,animation:$('#animation-choice').value};
 try{if(await persistChange(current=>withAvatarSettings(current,settings)))toast(accountMode?'Configuração dos personagens salva na sua conta.':'Configuração dos personagens salva neste dispositivo.')}finally{button.disabled=false}
};
$('#reference-photos').onchange=e=>{const files=[...e.target.files].slice(0,4);$('#photo-preview').innerHTML='';files.forEach(f=>{const img=document.createElement('img');img.src=URL.createObjectURL(f);img.alt='Foto de referência';$('#photo-preview').append(img)});if(files.length)toast('Fotos carregadas localmente. Ainda não foram enviadas para geração do avatar.')};$('#avatar-provider').onclick=()=>window.open('https://avatarsdk.com/metaperson-creator/','_blank','noopener');

// Wardrobe: only the confirmed database snapshot is rendered.
const dialog=$('#item-dialog'),form=$('#item-form');let formBusy=false,editingId=null,previewColorDirty=false;
function showItemError(message=''){$('#item-error').textContent=message;$('#item-error').hidden=!message}
function updateRepresentationOptions(value=''){
 const category=$('#item-category').value,select=$('#item-representation');
 select.replaceChildren(new Option('Sem equivalente 3D',''),...optionsForCategory(category).map(x=>new Option(x.label,x.variant)));
 select.value=optionsForCategory(category).some(x=>x.variant===value)?value:'';
 $('#item-representation-note').textContent=category==='Acessório'?'Acessórios usam a forma e a cor original do modelo 3D.':category==='Agasalho'?'Nesta versão, o moletom substitui a parte de cima.':'Escolha o modelo mais parecido com a peça. A foto não é convertida em 3D.';
}
function openDialog(item=null){
 form.reset();showItemError();editingId=item?.id||null;previewColorDirty=false;
 $('#item-dialog-title').textContent=item?'Editar peça':'Adicionar ao armário';
 $('#item-submit').textContent=item?'Salvar alterações':'Salvar peça';
 $('#item-photo-note').textContent=item?.photoId?'A foto atual será mantida se você não escolher outra.':'';
 if(item){
  $('#item-name').value=item.name;
  for(const [id,value] of [['#item-category',item.category],['#item-style',item.style],['#item-season',item.season]]){const el=$(id);if(![...el.options].some(x=>x.value===value))el.add(new Option(value,value));el.value=value}
  $('#item-color').value=item.color;$('#item-style').value=item.style;
  $('#item-season').value=item.season;$('#item-preview-color').value=itemColor(item)||'#496b59';
 }
 updateRepresentationOptions(item?.representation?.variant);dialog.showModal();
}
$('#add-item').onclick=$('#first-item').onclick=()=>openDialog();
$('#item-category').onchange=()=>updateRepresentationOptions();
$('#item-preview-color').oninput=()=>{previewColorDirty=true};
$('#close-dialog').onclick=$('#cancel-dialog').onclick=()=>{if(!formBusy)dialog.close()};
dialog.addEventListener('cancel',e=>{if(formBusy)e.preventDefault()});
$('#item-color').addEventListener('input',e=>{const color=colorFromName(e.target.value);if(color){$('#item-preview-color').value=color;previewColorDirty=true}});
function readPhoto(file){
 if(!file)return Promise.resolve(null);
 if(file.size>1.5*1024*1024)return Promise.reject(Error('Use uma foto de até 1,5 MB nesta versão.'));
 return new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>{isPhoto(reader.result)?resolve(reader.result):reject(Error('Escolha uma imagem válida (JPEG, PNG, WebP ou outro formato raster).'))};reader.onerror=()=>reject(Error('Não foi possível ler a foto.'));reader.onabort=()=>reject(Error('Leitura da foto cancelada.'));reader.readAsDataURL(file)});
}
form.addEventListener('submit',async e=>{
 e.preventDefault();if(formBusy)return;formBusy=true;showItemError();
 const submit=form.querySelector('button[type="submit"]'),buttons=[submit,$('#close-dialog'),$('#cancel-dialog')];buttons.forEach(b=>b.disabled=true);
 try{
  const name=$('#item-name').value.trim();if(!name)throw Error('Informe o nome da peça.');
  const id=editingId,old=wardrobe.find(x=>x.id===id),category=$('#item-category').value;
  const item={name,category,color:$('#item-color').value||'Sem cor',previewColor:old&&!previewColorDirty?old.previewColor:$('#item-preview-color').value,style:$('#item-style').value,season:$('#item-season').value,representation:representationFor(category,$('#item-representation').value)};
  const file=$('#item-photo').files[0],photo=file?await readPhoto(file):undefined;
  if(await persistChange(current=>id?withUpdatedWardrobeItem(current,id,item,photo):withWardrobeItem(current,item,photo))){renderWardrobe();dialog.close();form.reset();toast(id?'Peça atualizada!':'Peça adicionada ao seu armário!')}
  else showItemError(writeError);
 }catch(err){showItemError(err.message||'Não foi possível adicionar a peça.')}
 finally{formBusy=false;buttons.forEach(b=>b.disabled=false)}
});
function renderWardrobe(){
 const q=$('#search-items').value.toLowerCase(),shown=wardrobe.filter(x=>(activeFilter==='Todas'||x.category===activeFilter)&&`${x.name} ${x.color} ${x.style}`.toLowerCase().includes(q));
 $('#wardrobe-grid').innerHTML=shown.map(x=>{const photo=photoFor(data,x);return `<article class="clothing-card"><div class="clothing-art">${photo?`<img src="${escapeHtml(photo)}" alt="${escapeHtml(x.name)}">`:emoji[x.category]||'👔'}</div><div class="clothing-info"><button class="delete-item" data-remove="${escapeHtml(x.id)}" aria-label="Excluir">×</button><b>${escapeHtml(x.name)}</b><small>${escapeHtml(x.color)} • ${escapeHtml(x.category)}</small><small class="wardrobe-model">${escapeHtml(representationLabel(x))}</small><div class="clothing-actions"><button class="btn small outline" data-edit="${escapeHtml(x.id)}">Editar</button><button class="btn small primary" data-try="${escapeHtml(x.id)}">Experimentar</button></div></div></article>`}).join('');
 $('#wardrobe-empty').hidden=wardrobe.length!==0;$('#wardrobe-grid').hidden=wardrobe.length===0;
 $$('[data-remove]').forEach(b=>b.onclick=async()=>{b.disabled=true;try{if(await persistChange(current=>withoutWardrobeItem(current,b.dataset.remove))){renderWardrobe();toast('Peça removida')}}finally{b.disabled=false}});
 $$('[data-edit]').forEach(b=>b.onclick=()=>{const item=wardrobe.find(x=>x.id===b.dataset.edit);if(item)openDialog(item)});
 $$('[data-try]').forEach(b=>b.onclick=()=>tryItem(b.dataset.try));
 populateTryOn();renderRecommendations()
}
function escapeHtml(s=''){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function tryItem(id){
 suggestedDate='';
 const item=wardrobe.find(x=>x.id===id);if(!item)return;
 if(Object.hasOwn(garmentSlots,item.category)){
  $(garmentSlots[item.category]).value=id;
  if(item.category==='Parte de cima')$('#try-coat').value='';
 }
 else if(item.category==='Acessório')$$('[data-try-accessory]').find(el=>el.value===id).checked=true;
 else{toast('Defina uma categoria para experimentar esta peça.');return}
 applyCustomization();navigate('provador');
}
function populateTryOn(keys=selectionIds(),apply=true){
 const previous=new Set(keys),entries=[...archivedEntries.values(),...currentEntries()];
 const labelFor=entry=>entry.item.name+' · '+representationLabel(entry.item)+(entry.historical?' (salvo)':'');
 for(const [category,id] of Object.entries(garmentSlots)){
  const el=$(id),items=entries.filter(x=>x.item.category===category);
  el.replaceChildren(new Option('Nenhuma peça selecionada',''),...items.map(x=>new Option(labelFor(x),x.key)));
  el.value=items.find(x=>previous.has(x.key))?.key||'';
 }
 const container=$('#try-accessories');container.replaceChildren();
 const accessories=entries.filter(x=>x.item.category==='Acessório');
 for(const entry of accessories){
  const label=document.createElement('label'),input=document.createElement('input');input.type='checkbox';input.dataset.tryAccessory='';input.value=entry.key;input.checked=previous.has(entry.key);input.onchange=applyCustomization;
  label.append(input,document.createTextNode(labelFor(entry)));container.append(label);
 }
 if(!accessories.length){const p=document.createElement('small');p.textContent='Nenhum acessório cadastrado.';container.append(p)}
 if(apply)applyCustomization();
 renderLookContext();
}
$('#clear-look-history').onclick=()=>{
 const hadHistory=archivedEntries.size>0,selected=selectionIds().filter(key=>!archivedEntries.has(key));
 archivedEntries=new Map();lookContext=null;populateTryOn(selected);
 if(hadHistory)toast('Peças históricas retiradas. Os ajustes do avatar foram mantidos.');
};
$('#search-items').oninput=renderWardrobe;$$('[data-filter]').forEach(b=>b.onclick=()=>{activeFilter=b.dataset.filter;$$('.filter').forEach(x=>x.classList.toggle('active',x===b));renderWardrobe()});
function currentLookSettings(){
 const c=config();
 if(!c)throw Error('Selecione um dos avatares Vesti. Modelos GLB importados ainda não podem ser salvos em looks completos.');
 if(loadedPreset!==selectedPreset)throw Error('Aguarde o carregamento do personagem antes de salvar.');
 return {preset:selectedPreset,shape:Number($('#body-shape').value),height:Number($('#height-shape').value),animation:$('#animation-choice').value,manual:structuredClone(c)};
}
const garmentLabel=(category,variant)=>optionsForCategory(category).find(x=>x.variant===variant)?.label||variant;
function geometrySummary(appearance){
 const c=appearance.effective;
 return [garmentLabel('Parte de cima',c.top),garmentLabel('Parte de baixo',c.bottom),garmentLabel('Calçado',c.footwear)].join(' · ')+(c.accessories.length?' · '+c.accessories.length+' acessório(s)':'');
}
function formatLookDate(date){return typeof date==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(date)?date.split('-').reverse().join('/'):date||''}
function restoreLook(id){
 suggestedDate='';
 const look=savedLooks.find(x=>x.id===id);if(!look)return;
 const appearance=verifiedAppearance(look);
 if(!appearance&&!look.items.length){toast('Este look não possui peças ou uma configuração recuperável.');return}
 const entries=new Map();
 for(const item of look.items){
  if(!Object.hasOwn(garmentSlots,item.category)&&item.category!=='Acessório')continue;
  // Avoid collision with arbitrary IDs migrated from old localStorage records.
  let key;do{key='look:'+crypto.randomUUID()}while(entries.has(key)||wardrobe.some(x=>x.id===key));
  entries.set(key,{key,item:structuredClone(item),photo:photoFor(data,item),historical:true});
 }
 archivedEntries=entries;
 lookContext={name:look.name,complete:Boolean(appearance)};
 const preset=appearance?.preset||(config()?selectedPreset:$('#avatar-choice').value);
 if(appearance){
  customizations[preset]=structuredClone(appearance.manual);
  $('#body-shape').value=appearance.shape;$('#height-shape').value=appearance.height;$('#animation-choice').value=appearance.animation;
 }
 populateTryOn([...entries.keys()],false);
 setPreset(preset);updateAvatarSettings();navigate('provador');
 toast(appearance?'Look recuperado!':appearanceStatus(look)==='legacy'?'Peças do look antigo recuperadas.':'Configuração incompatível; peças recuperadas.');
}
function renderLooks(){
 const grid=$('#saved-grid');
 if(!savedLooks.length){grid.innerHTML='<div class="empty-state"><span>♡</span><b>Nenhum look salvo</b><p>Monte uma combinação ou personalize seu personagem no provador e salve aqui.</p></div>';return}
 grid.innerHTML=savedLooks.map(look=>{
  const appearance=verifiedAppearance(look),status=appearanceStatus(look),date=formatLookDate(look.date);
  const preview=look.items.slice(0,4).map(item=>{
   const photo=photoFor(data,item);return '<div>'+ (photo?'<img loading="lazy" src="'+escapeHtml(photo)+'" alt="'+escapeHtml(item.name)+'">':emoji[item.category]||'👔')+'</div>';
  }).join('');
  const names=look.items.map(item=>item.name).join(' · ');
  const kind=appearance?'Look completo':status==='legacy'?'Somente peças (antigo)':'Configuração incompatível';
  const canRestore=Boolean(appearance)||look.items.some(item=>Object.hasOwn(garmentSlots,item.category)||item.category==='Acessório');
  return `<article class="clothing-card look-card">${preview?`<div class="look-photos">${preview}</div>`:''}<div class="clothing-info"><button class="delete-item" data-look-remove="${escapeHtml(look.id)}" aria-label="Excluir ${escapeHtml(look.name)}">×</button><b class="look-title">${escapeHtml(look.name)}</b><span class="look-kind ${appearance?'':'partial'}">${kind}</span>${date?`<span class="look-date">Planejado para ${escapeHtml(date)}</span>`:''}${appearance?`<span class="look-avatar">${escapeHtml(avatarPresets[appearance.preset].name)} · altura ${appearance.height}%</span><span class="look-geometry">${escapeHtml(geometrySummary(appearance))}</span>`:''}${names?`<span class="look-pieces">${escapeHtml(names)}</span>`:''}<button class="btn primary look-action" data-look-restore="${escapeHtml(look.id)}" ${canRestore?'':'disabled'}>${appearance?'Vestir look':'Experimentar peças'}</button></div></article>`;
 }).join('');
 $$('[data-look-remove]').forEach(b=>b.onclick=async()=>{b.disabled=true;try{if(await persistChange(current=>withoutLook(current,b.dataset.lookRemove))){renderLooks();toast('Look removido')}}finally{b.disabled=false}});
 $$('[data-look-restore]').forEach(b=>b.onclick=()=>restoreLook(b.dataset.lookRestore));
}
const lookDialog=$('#look-dialog'),lookForm=$('#look-form');let pendingLook=null,lookSaving=false;
function showLookError(message=''){$('#look-error').textContent=message;$('#look-error').hidden=!message}
$('#save-combination').onclick=$('#save-look-top').onclick=()=>{
 try{
  const settings=currentLookSettings(),entries=structuredClone(selectedEntries()),appearance=createLookAppearance(settings,entries.map(entry=>entry.item));
  pendingLook={settings,entries};lookForm.reset();showLookError();
  $('#look-name').value='Look '+(suggestedDate?formatLookDate(suggestedDate):new Date().toLocaleDateString('pt-BR'));
  $('#look-date').value=suggestedDate;
  $('#look-save-summary').textContent=avatarPresets[appearance.preset].name+' · '+geometrySummary(appearance)+(entries.length?' · '+entries.length+' peça(s) do armário':' · personalização sem peças cadastradas');
  lookDialog.showModal();
 }catch(err){toast(err.message||'Não foi possível preparar este look.')}
};
$('#look-close').onclick=$('#look-cancel').onclick=()=>{if(!lookSaving)lookDialog.close()};
lookDialog.addEventListener('cancel',e=>{if(lookSaving)e.preventDefault()});
lookDialog.addEventListener('close',()=>{pendingLook=null});
lookForm.addEventListener('submit',async e=>{
 e.preventDefault();if(lookSaving||!pendingLook)return;
 lookSaving=true;showLookError();
 const buttons=[$('#look-submit'),$('#look-close'),$('#look-cancel')];buttons.forEach(b=>b.disabled=true);
 const {settings,entries}=pendingLook,name=$('#look-name').value,date=$('#look-date').value;
 try{
  if(await persistChange(current=>withCompleteLook(current,entries,settings,name,date))){renderLooks();lookDialog.close();navigate('looks');toast('Look completo salvo!')}
  else showLookError(writeError);
 }finally{lookSaving=false;buttons.forEach(b=>b.disabled=false)}
});

// Weather and recommendations. Only the optional geographic coordinates go to
// Open-Meteo; matching is performed locally on the confirmed wardrobe snapshot.
const referenceLocation={latitude:-23.5505,longitude:-46.6333,label:'São Paulo, SP · referência'};
let weatherLocation=referenceLocation,forecast=null,weatherPending=false,weatherRequest=0,weatherController=null;
const daySelect=$('#recommendation-date'),occasionSelect=$('#recommendation-occasion');
function updateForecastDates(){
 const old=daySelect.value,first=forecast?.days[0]?.date||localDate(),dates=nextDates(first);
 daySelect.replaceChildren(...dates.map((date,index)=>new Option((index===0?'Hoje':index===1?'Amanhã':new Intl.DateTimeFormat('pt-BR',{weekday:'short',timeZone:'UTC'}).format(new Date(date+'T12:00:00Z')))+' · '+date.slice(8,10)+'/'+date.slice(5,7),date)));
 if(dates.includes(old))daySelect.value=old;
}
function showForecastSummary(){
 const day=forecast?.days.find(d=>d.date===daySelect.value),current=forecast?.current;
 $('#forecast-range').textContent=day?Math.round(day.min)+'° / '+Math.round(day.max)+'°C':weatherPending?'Consultando previsão…':'Previsão indisponível';
 $('#forecast-condition').textContent=day?weatherDescription(day.code)+' · '+(day.rain===null?'Chance de chuva não informada':Math.round(day.rain)+'% de chance máxima de chuva'):'';
 $('#today-temp').textContent=$('#mini-temp').textContent=current?Math.round(current.temp)+'°':forecast?.days[0]?Math.round(forecast.days[0].max)+'°':'--°';
 const nowDescription=current?weatherDescription(current.code)+(current.feels===null?'':' · sensação '+Math.round(current.feels)+'°'):forecast?.days[0]?'Máxima prevista · '+weatherDescription(forecast.days[0].code):weatherPending?'Buscando previsão…':'Clima indisponível';
 $('#today-weather').textContent=nowDescription;$('#mini-weather').textContent=current?weatherDescription(current.code):forecast?.days[0]?'Máxima prevista':weatherPending?'Consultando clima':'Sem previsão';
 $('#weather-symbol-large').textContent=current?.code===0?'☀':[51,53,55,56,57,61,63,65,66,67,80,81,82,95,96,99].includes(current?.code)?'☂':'☁';
 return day;
}
function tryRecommendation(items,date){
 if(items.some(item=>!wardrobe.some(current=>current.id===item.id))){renderRecommendations();toast('O armário foi alterado; escolha uma sugestão atualizada.');return}
 archivedEntries=new Map();lookContext=null;suggestedDate=date;
 populateTryOn(items.map(item=>item.id),false);
 if(!config())setPreset($('#avatar-choice').value==='vesti_female'?'vesti_female':'vesti');
 else applyCustomization();
 navigate('provador');toast('Sugestão aplicada. Ajuste como quiser e salve o look.');
}
function renderRecommendations(){
 const day=showForecastSummary(),result=recommendOutfits(wardrobe,day,occasionSelect.value),grid=$('#recommendation-grid');
 $('#forecast-tip').textContent=result.climate.text;grid.replaceChildren();
 if(!result.outfits.length){
  const empty=document.createElement('div');empty.className='recommendation-empty';
  const title=document.createElement('b');title.textContent='Monte seu guarda-roupa';
  const description=document.createElement('p');description.textContent='Cadastre partes de cima, partes de baixo e calçados para receber combinações com o que você já tem.';
  empty.append(title,description,makeButton('Cadastrar peças',()=>navigate('armario'),true));grid.append(empty);return;
 }
 for(const [index,outfit] of result.outfits.entries()){
  const card=document.createElement('article');card.className='recommendation-card';
  const title=document.createElement('h3');title.textContent=index===0?'Melhor combinação':index===1?'Outra opção':'Mais uma opção';card.append(title);
  const list=document.createElement('div');list.className='recommendation-items';
  for(const item of outfit.items){
   const row=document.createElement('div');row.className='recommendation-item';
   const art=document.createElement('div');art.className='recommendation-item-art';const photo=photoFor(data,item);
   if(photo){const img=document.createElement('img');img.src=photo;img.alt='';img.loading='lazy';art.append(img)}
   else{const variants={shorts:'🩳',boots:'🥾',hoodie:'🧥',glasses:'🕶️',cap:'🧢',backpack:'🎒',necklace:'📿'};art.textContent=variants[item.representation?.variant]||emoji[item.category]||'👔';art.setAttribute('aria-hidden','true')}
   const info=document.createElement('div');info.className='recommendation-item-info';
   const name=document.createElement('b');name.textContent=item.name;
   const meta=document.createElement('small');meta.textContent=item.category+' · '+item.style+' · '+item.season;info.append(name,meta);row.append(art,info);list.append(row);
  }
  card.append(list);
  const note=document.createElement('p'),messages=[];
  if(outfit.missing.length)messages.push('Ainda falta: '+outfit.missing.join(', ')+'.');
  if(outfit.unlinked)messages.push(outfit.unlinked+' peça(s) sem equivalente 3D.');
  messages.push('Ajustes manuais do avatar continuam disponíveis.');
  note.textContent=messages.join(' ');card.append(note,makeButton('Experimentar no avatar',()=>tryRecommendation(outfit.items,daySelect.value),index===0));grid.append(card);
 }
}
async function loadWeather(location=weatherLocation){
 const id=++weatherRequest;weatherController?.abort();const controller=new AbortController();weatherController=controller;
 weatherLocation=location;weatherPending=true;forecast=null;$('#weather-city').textContent=location.label;$('#weather-updated').textContent='';updateForecastDates();renderRecommendations();
 const timer=setTimeout(()=>controller.abort(),10000);
 try{
  const response=await fetch(forecastURL(location.latitude,location.longitude),{signal:controller.signal});
  if(!response.ok)throw Error('Clima indisponível');
  const next=normalizeForecast(await response.json());if(id!==weatherRequest)return;
  forecast=next;$('#weather-updated').textContent='Consultado às '+new Date().toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'});
 }catch{if(id!==weatherRequest)return;$('#weather-updated').textContent='Tente atualizar a previsão.'}
 finally{clearTimeout(timer);if(id===weatherRequest){weatherPending=false;updateForecastDates();renderRecommendations()}}
}
$('#weather-refresh').onclick=()=>loadWeather();
$('#weather-location').onclick=async()=>{
 const button=$('#weather-location');button.disabled=true;
 try{
  if(!navigator.geolocation)throw Error();
  const position=await new Promise((resolve,reject)=>navigator.geolocation.getCurrentPosition(resolve,reject,{timeout:8000,maximumAge:300000}));
  // Coordinates are sent only after explicit interaction, and rounded to
  // approximately neighborhood scale. They are never stored in the wardrobe.
  const {latitude,longitude}=position.coords;
  await loadWeather({latitude:Math.round(latitude*100)/100,longitude:Math.round(longitude*100)/100,label:'Sua localização aproximada'});
 }catch{toast('Localização indisponível. Mantivemos a região indicada.')}
 finally{button.disabled=false}
};
daySelect.onchange=occasionSelect.onchange=renderRecommendations;
updateForecastDates();
$('#calendar-help').onclick=()=>alert('Integração planejada: criar um projeto no Google Cloud, ativar Google Calendar API, configurar OAuth 2.0 e implementar a troca segura de tokens no backend. Não coloque client_secret no frontend.');$('#invite').onclick=()=>toast('Convites serão ativados após configurar contas e backend social.');
renderWardrobe();renderLooks();loadWeather();

// Cloud account is authenticated by Supabase Auth. When not provisioned,
// Google Identity Services remains a clearly labelled local-profile preview.
const googleAccount=$('#google-account');
function hasGuestData(){
 const s=guestStore.state;return s.wardrobe.length>0||s.looks.length>0||Object.keys(s.avatarSettings).length>0;
}
function renderAccountStatus(){
 const menu=$('#account-menu'),status=$('#account-sync-status');
 let message,short,kind;
 if(accountMode){
  if(dataStore.readOnly||sessionLocked){kind='error';message=cloud.error||dataStore.message||'Sessão indisponível. Atualize para acessar sua conta.';short='Conta indisponível · dados protegidos'}
  else if(writing){kind='cloud';message='Salvando dados na sua conta Google...';short='Salvando na nuvem…'}
  else if(cloudStatusError){kind='error';message=cloudStatusError;short='Gravação não confirmada · consulte a conta'}
  else{kind='cloud';message=dataStore.exists?'Dados vinculados à sua conta Google. Alterações confirmadas na nuvem.':'Conta Google conectada. Comece a cadastrar ou importe os dados locais.';short=dataStore.exists?'Conta Google · sincronizado com a nuvem':'Conta Google · nova conta'}
 }else if(cloud.configured){kind='local';message='Modo local. Entre com Google para acessar seu armário e looks da conta.';short='Modo local · entre com Google para sincronizar'}
 else{kind='local';message='Sincronização ainda não configurada. O login abaixo exibe apenas o perfil; roupas e looks ficam no navegador.';short='Modo local · nuvem não configurada'}
 menu.dataset.sync=kind;
 menu.querySelector('summary').setAttribute('aria-label',short+' — minha conta');
 status.textContent=message;$('#looks-storage-note').textContent=short;$('#wardrobe-storage-note').textContent=short;
 const importButton=$('#cloud-import'),refreshButton=$('#cloud-refresh');
 importButton.hidden=!(accountMode&&cloud.user&&!dataStore.readOnly&&dataStore.exists===false&&hasGuestData());
 refreshButton.hidden=!accountMode;importButton.disabled=writing||sessionLocked;refreshButton.disabled=writing||sessionLocked;
 const signout=googleAccount.querySelector('.user-signout');if(signout)signout.disabled=writing||sessionLocked;
}
function makeButton(label,handler,primary=false){
 const b=document.createElement('button');b.className='btn '+(primary?'primary':'outline');b.type='button';b.textContent=label;b.onclick=handler;return b;
}
function renderProfile(name,email,signOut){
 name=typeof name==='string'?name:'';email=typeof email==='string'?email:'';
 const avatar=document.createElement('span');avatar.className='google-profile-initial';avatar.textContent=(name||email||'G').trim().charAt(0).toUpperCase();
 const info=document.createElement('span');info.className='google-profile-info';
 const b=document.createElement('b');b.textContent=name||'Conta Google';const small=document.createElement('small');small.textContent=email||'';info.append(b,small);
 const out=makeButton('Sair',signOut);out.classList.add('user-signout');googleAccount.replaceChildren(avatar,info,out);
}
function lockAndReload(){
 if(sessionLocked)return;
 sessionLocked=true;dataStore.close();guestStore.close();
 // Remove the account UI before reload, including any open dialog or stale avatar.
 document.body.style.visibility='hidden';window.location.replace(new URL('./',window.location.href).href);
}
async function cloudSignOut(){
 if(writing||sessionLocked)return;
 try{const {error}=await cloud.client.auth.signOut({scope:'local'});if(error)throw error;lockAndReload()}catch{toast('Não foi possível encerrar a sessão Google. Tente novamente.')}
}
function showCloudAccount(){
 if(cloud.user){
  const metadata=cloud.user.user_metadata||{};
  renderProfile(metadata.full_name||metadata.name,cloud.user.email,cloudSignOut);
 }else if(accountMode){
  googleAccount.replaceChildren(makeButton('Tentar novamente',()=>window.location.reload()));
  if(cloud.client)googleAccount.append(makeButton('Encerrar sessão',cloudSignOut));
 }else{
  googleAccount.replaceChildren(makeButton('Entrar com Google',async()=>{
   try{await loginWithGoogle(cloud.client,new URL('./',window.location.href).href)}catch(err){toast(err.message)}
  },true));
 }
 renderAccountStatus();
}
$('#cloud-refresh').onclick=()=>{if(!writing)window.location.reload()};
$('#cloud-import').onclick=async()=>{
 if(!accountMode||!cloud.user||dataStore.readOnly||dataStore.exists!==false||writing||sessionLocked)return;
 const local=guestStore.state;
 if(!hasGuestData())return;
 if(!confirm('Importar '+local.wardrobe.length+' peça(s), '+local.looks.length+' look(s) e os ajustes deste navegador para sua conta Google? As fotos serão enviadas para o banco privado da conta. A cópia local será preservada.'))return;
 if(await persistChange(()=>structuredClone(local))){
  archivedEntries=new Map();lookContext=null;suggestedDate='';populateTryOn([],false);
  $('#body-shape').value='0';$('#height-shape').value='100';$('#animation-choice').value='idle';restoreAvatarSettings();renderWardrobe();renderLooks();
  toast('Dados locais importados para sua conta Google!');renderAccountStatus();
 }
};
function showGoogleSetup(){toast('Configure o projeto Supabase e a autenticação Google para vincular seus dados.')}
function finishGoogleLogin(response){
 try{
  const payload=JSON.parse(decodeURIComponent(escape(atob(response.credential.split('.')[1].replace(/-/g,'+').replace(/_/g,'/')))));
  renderProfile(payload.name,payload.email,()=>{window.google?.accounts?.id?.disableAutoSelect();googleAccount.replaceChildren();showLocalGoogleButton();toast('Perfil local desconectado.')});
  toast('Perfil Google conectado apenas neste navegador. A nuvem ainda não está configurada.');
 }catch{toast('Não foi possível ler o perfil local retornado pelo Google.')}
}
function showLocalGoogleButton(){
 const clientId=window.VESTI_GOOGLE_CLIENT_ID;
 if(!clientId||!window.google?.accounts?.id){googleAccount.replaceChildren(makeButton('Configurar login Google',showGoogleSetup));return}
 window.google.accounts.id.initialize({client_id:clientId,callback:finishGoogleLogin,auto_select:false});
 googleAccount.replaceChildren();window.google.accounts.id.renderButton(googleAccount,{type:'standard',theme:'outline',size:'medium',shape:'pill',text:'signin_with',locale:'pt-BR'});
}
if(cloud.configured){
 showCloudAccount();
 cloud.client?.auth.onAuthStateChange((event,session)=>{
  // On account change, never reuse an in-memory workspace under a new token.
  const signedOut=event==='SIGNED_OUT'&&accountMode,changed=['SIGNED_IN','TOKEN_REFRESHED','INITIAL_SESSION'].includes(event)&&cloud.user&&session?.user?.id!==cloud.user.id,newSession=event==='SIGNED_IN'&&!cloud.user&&!accountMode&&session?.user?.id;
  if(signedOut||changed||newSession)lockAndReload();
 });
}else{
 renderAccountStatus();showLocalGoogleButton();
 if(window.VESTI_GOOGLE_CLIENT_ID){const script=document.createElement('script');script.src='https://accounts.google.com/gsi/client';script.async=true;script.onload=showLocalGoogleButton;document.head.append(script)}
}
