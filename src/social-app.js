import {studioCatalog,toggleAccessory,hideHairFor} from './studio-catalog.js?v=16';
import {defaultCustomization,sanitizeCustomization} from './avatar-config.js?v=16';
import {studioOptions,sanitizeStudio,studioSkinColors} from './studio-config.js?v=15';
import {faceSliderGroups,eyeColors,sanitizeFace} from './face-customization.js?v=15';
import {openVestiStore,withAvatarSettings,withCompleteLook,withoutLook} from './storage.js?v=20';
import {verifiedAppearance} from './look-snapshot.js?v=16';
import {initializeCloud,loginWithGoogle} from './cloud-auth.js?v=20';
import {environmentFor,sceneLighting,phaseLabel,weatherLabel} from './environment.js?v=11';
import {forecastURL,normalizeForecast} from './recommendations.js?v=15';
import {STUDIO_MODELS,neutralBody,loadAvatarWorkspace,serializeAvatarWorkspace,hasSavedStudio,hasLocalStudio,importLocalStudio,createAvatarAutosave} from './avatar-account.js?v=20';
import {normalizeWorld,PET_COATS} from './world-state.js?v=20';
import {GOOGLE_CLIENT_ID,GUEST_SESSION_KEY,entryMode,displayGoogleProfile} from './entry-session.js?v=18';

const $=id=>document.getElementById(id), app=$('app'),stage=$('stage'), panel=$('panel'),content=$('panel-content');
const models=STUDIO_MODELS;
const guest=await openVestiStore(),cloud=await initializeCloud(),store=cloud.store||guest;
let entered=false,googleProfile=null,googleLoad=null;
const guestChoice=()=>{try{return sessionStorage.getItem(GUEST_SESSION_KEY)==='yes'}catch{return false}};
function rememberGuest(value){try{if(value)sessionStorage.setItem(GUEST_SESSION_KEY,'yes');else sessionStorage.removeItem(GUEST_SESSION_KEY)}catch{}}
let {preset,customizations,bodyByPreset,world}=loadAvatarWorkspace(store.state);
let page='home',tab='appearance',focused=false,paused=false,busy=false,leaving=false,sessionLocked=false,viewer=null,weather=null,environment=environmentFor(null);
let writeTail=Promise.resolve(),writes=0;
const config=()=>customizations[preset],body=()=>bodyByPreset[preset];
const settings=()=>serializeAvatarWorkspace(store.state,{preset,customizations,bodyByPreset,world});
// Serialize avatar autosaves, style edits and first-account imports into one
// write stream. Each transaction starts from the last confirmed store state.
function queueWrite(transform){
 if(!entered||sessionLocked||store.readOnly)return Promise.reject(Error(store.message||'Sessão indisponível.'));
 writes++;
 const work=writeTail.then(()=>{if(sessionLocked||store.readOnly)throw Error('Sessão encerrada ou indisponível.');return store.save(transform(store.state))});
 writeTail=work.catch(()=>{});return work.finally(()=>{writes--})
}
const autosave=createAvatarAutosave({read:settings,write:value=>queueWrite(s=>withAvatarSettings(s,value)),onStatus:updateSaveUI});
function updateSaveUI(){
 const status=$('avatar-save-status'),state=store.readOnly?'error':autosave.status;
 if(state==='closed')return;
 const label=state==='pending'?'Alterações pendentes…':state==='saving'?'Salvando personagem…':state==='error'?'Não foi possível salvar · tente novamente':state==='blocked'?'Dados alterados em outro dispositivo · recarregue':hasSavedStudio(store.state)?(cloud.user?'Salvo na sua conta Google':'Salvo neste dispositivo'):'Ainda não salvo';
 status.textContent=store.readOnly?'Salvamento indisponível':label;status.dataset.state=state;
 if(autosave.error)status.title=autosave.error.message;else status.removeAttribute('title');
 const save=$('save-character');if(save){save.textContent=state==='saving'?'Salvando…':state==='error'?'Tentar salvar':state==='blocked'?'Recarregar para sincronizar':'Salvar personagem'+(autosave.dirty?' •':'');save.disabled=store.readOnly||state==='saving'||leaving;save.onclick=state==='blocked'?reloadAccount:saveCharacter}
 for(const id of ['account-save-status','studio-save-status']){const indicator=$(id);if(indicator){indicator.textContent=status.textContent;indicator.dataset.state=state}}
}
const appearance=()=>({preset,...body(),manual:sanitizeCustomization(preset,config())});
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
function toast(message){$('toast').textContent=message;$('toast').classList.add('show');clearTimeout(toast.timer);toast.timer=setTimeout(()=>$('toast').classList.remove('show'),4400)}
function node(tag,cls,txt){const e=document.createElement(tag);if(cls)e.className=cls;if(txt!==undefined)e.textContent=txt;return e}
function button(label,action,cls='',active){const b=node('button',cls,label);b.type='button';b.onclick=action;if(active!==undefined){b.classList.toggle('selected',active);b.setAttribute('aria-pressed',String(active))}return b}
function heading(parent,label,description){const div=node('div','empty');div.append(node('h3','',label));if(description)div.append(node('p','',description));parent.append(div);return div}
function setDirty(){autosave.mark();apply()}
function apply(){viewer?.apply(config(),body());$('avatar-title').textContent='Vesti Studio · '+models[preset]}
function changeModel(id){if(preset===id)return;preset=id;autosave.mark();focused=false;$('face-focus').textContent='Ver rosto';viewer?.select(id);apply();renderPanel()}
function navigate(next){
 if(!entered)return;
 if(!['home','studio','styles','friends','account','pet'].includes(next))next='home';page=next;app.dataset.page=page;panel.hidden=page==='home';
 for(const b of document.querySelectorAll('.scene-nav button')){if(b.dataset.page===next)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')}
 $('pet-open').setAttribute('aria-pressed',String(page==='pet'));
 if(page!=='home'){const labels={studio:'Personalizar',styles:'Meus estilos',friends:'Amigos',account:'Minha conta',pet:'Meu pet'};$('panel-title').textContent=labels[page];renderPanel()}
 requestAnimationFrame(()=>viewer?.resize());
}
for(const b of document.querySelectorAll('.scene-nav button'))b.onclick=()=>navigate(b.dataset.page);
$('open-studio').onclick=()=>navigate('studio');$('close-panel').onclick=()=>navigate('home');document.querySelector('.brand').onclick=e=>{e.preventDefault();navigate('home')};
$('face-focus').onclick=()=>{focused=!focused;viewer?.focus(focused);$('face-focus').textContent=focused?'Ver corpo':'Ver rosto';$('face-focus').setAttribute('aria-pressed',String(focused))};
$('reset-view').onclick=()=>{focused=false;$('face-focus').textContent='Ver rosto';viewer?.focus(false)};
function applyWorld(){
 stage.dataset.place=world.place;
 $('house-label').textContent=world.place==='indoor'?'Sair de casa':'Entrar em casa';
 $('house-toggle').setAttribute('aria-pressed',String(world.place==='indoor'));
 viewer?.world?.(world);viewer?.lighting(environment);
}
function changeWorld(patch){world=normalizeWorld({...world,...patch});autosave.mark();applyWorld()}
$('house-toggle').onclick=()=>{
 if(!entered||!viewer?.world)return;
 if(focused){focused=false;$('face-focus').textContent='Ver rosto';$('face-focus').setAttribute('aria-pressed','false');viewer.focus(false)}
 changeWorld({place:world.place==='indoor'?'outdoor':'indoor'});
 stage.classList.remove('place-changing');void stage.offsetWidth;stage.classList.add('place-changing');
};
$('pet-open').onclick=()=>{if(focused){focused=false;$('face-focus').textContent='Ver rosto';$('face-focus').setAttribute('aria-pressed','false');viewer?.focus(false)}navigate(page==='pet'?'home':'pet')};
$('wave').onclick=()=>{if(focused){focused=false;$('face-focus').textContent='Ver rosto';$('face-focus').setAttribute('aria-pressed','false');viewer?.focus(false)}if(!viewer?.wave?.())toast('Aguarde o gesto atual terminar.')};
function motionState(){stage.dataset.paused=String(paused||reduced.matches);$('motion').textContent=reduced.matches?'Movimento reduzido':paused?'Retomar':'Pausar';$('motion').disabled=reduced.matches;$('motion').setAttribute('aria-pressed',String(paused||reduced.matches));$('wave').disabled=paused||reduced.matches||!viewer?.wave;const petAction=$('pet-interact');if(petAction)petAction.disabled=paused||reduced.matches||!viewer?.interact}
$('motion').onclick=()=>{paused=!paused;motionState()};reduced.addEventListener('change',motionState);motionState();
function colorControl(slot,defaultColor,container){const field=node('label','','Cor');const input=node('input');input.type='color';input.value=config().colors[slot]||defaultColor||'#b9c9ca';input.setAttribute('aria-label','Cor de '+slot);input.oninput=()=>{config().colors[slot]=input.value;setDirty()};field.append(input);container.append(field)}
function optionsSection(parent,slot,label,hair=false){
 const group=node('section','section'),head=node('div','section-head');head.append(node('h3','',label));const current=config()[slot]||(slot==='socks'?'none':'');
 colorControl(slot,studioCatalog[slot][current]?.color,head);group.append(head);
 const grid=node('div',hair?'hair-grid':'option-grid');
 for(const [i,[id,item]] of Object.entries(studioCatalog[slot]).entries()){
  const b=button(hair?'':item.label,()=>{if(slot==='socks'&&id==='none')delete config().socks;else config()[slot]=id;delete config().colors[slot];setDirty();renderPanel(true)},hair?'hair-card':'choice',current===id);
  if(hair){const pic=node('span','hair-img');pic.style.backgroundPosition=(i%4*100/3)+'% '+Math.floor(i/4)*100/3+'%';b.append(pic,node('span','',item.label));}
  else{const swatch=node('span','swatch');swatch.style.backgroundColor=item.color||'#888';b.prepend(swatch)}
  grid.append(b)
 }
 group.append(grid);parent.append(group)
}
function selectField(parent,label,options,value,handler){const field=node('label','field',label),select=node('select');for(const [id,label] of Object.entries(options)){const o=node('option','',label);o.value=id;select.append(o)}select.value=value;select.onchange=()=>{handler(select.value);setDirty()};field.append(select);parent.append(field)}
function sliderField(parent,label,value,min,max,handler){const field=node('label','field'),name=node('span','',label+' · '+value),range=node('input');range.type='range';range.min=min;range.max=max;range.value=value;range.oninput=()=>{name.textContent=label+' · '+range.value;handler(range.value);setDirty()};field.append(name,range);parent.append(field)}
function renderAppearance(parent){
 optionsSection(parent,'hair','Cabelo',true);
 if(hideHairFor(config().accessories))parent.append(node('p','note','O acessório escolhido cobre o cabelo. Retire-o para ver o penteado.'));
 const studio=sanitizeStudio(config().studio),face=sanitizeFace(config().face);
 const identity=node('details');identity.append(node('summary','','Pele e detalhes do rosto'));
 for(const [key,field] of Object.entries(studioOptions))selectField(identity,field.label,field.options,studio[key],value=>{config().studio={...sanitizeStudio(config().studio),[key]:value}});
 selectField(identity,'Cor dos olhos',{...eyeColors,original:'Azul acinzentado padrão'},face.eyeColor,value=>{config().face={...sanitizeFace(config().face),eyeColor:value}});parent.append(identity);
 for(const group of faceSliderGroups){const d=node('details');d.append(node('summary','',group.label));for(const [key,label] of group.fields)sliderField(d,label,face[key],-100,100,value=>{config().face={...sanitizeFace(config().face),[key]:Number(value)}});parent.append(d)}
 const proportion=node('details');proportion.append(node('summary','','Proporções e pose'));sliderField(proportion,'Altura',body().height,90,110,value=>{body().height=value});sliderField(proportion,'Largura',body().shape,-8,8,value=>{body().shape=value});selectField(proportion,'Pose',{idle:'Natural',vesti_pose:'Pose Vesti'},body().animation,value=>{body().animation=value;viewer?.pose(value)});parent.append(proportion);
 parent.append(button('Redefinir apenas este personagem',()=>{if(!confirm('Redefinir a aparência deste personagem?'))return;customizations[preset]=defaultCustomization(preset);bodyByPreset[preset]=neutralBody();viewer?.pose('idle');setDirty();renderPanel(true)},'account-button'))
}
const families={head:'Chapéus e bonés',eyes:'Óculos',neck:'Colares e lenços',wrist:'Relógios e pulseiras',bag:'Bolsas e mochilas',ears:'Acessórios de orelha',waist:'Cintos',face:'Acessórios de rosto',other:'Outros acessórios'};
function renderAccessories(parent){
 const groups=new Map();for(const [id,item] of Object.entries(studioCatalog.accessory)){const key=item.family||'other';if(!groups.has(key))groups.set(key,[]);groups.get(key).push([id,item])}
 for(const [family,items] of groups){const section=node('section','section');section.append(node('h3','',families[family]||family));const grid=node('div','option-grid');
  for(const [id,item] of items){const active=config().accessories.includes(id),b=button(item.label,()=>{config().accessories=toggleAccessory(config().accessories,id);setDirty();renderPanel(true)},'choice',active);const swatch=node('span','swatch');swatch.style.backgroundColor=item.color; b.prepend(swatch);grid.append(b)}
  section.append(grid);
  for(const [id,item] of items.filter(([id])=>config().accessories.includes(id))){const row=node('div','section-head');row.style.marginTop='9px';row.append(node('span','note',item.label));colorControl('acc_'+id,item.color,row);section.append(row)}
  parent.append(section)
 }
}
function renderStudio(){
 const modelSwitch=node('div','model-switch');for(const [id,label] of Object.entries(models))modelSwitch.append(button(label,()=>changeModel(id),'',preset===id));content.append(modelSwitch);
 const tabs=node('div','tabs');for(const [id,label] of Object.entries({appearance:'Aparência',clothes:'Roupas',shoes:'Calçados',accessories:'Acessórios'}))tabs.append(button(label,()=>{tab=id;renderPanel()},'',tab===id));content.append(tabs);
 if(tab==='appearance')renderAppearance(content);else if(tab==='clothes'){optionsSection(content,'top','Parte de cima');optionsSection(content,'bottom','Parte de baixo')}else if(tab==='shoes'){optionsSection(content,'footwear','Calçados');optionsSection(content,'socks','Meias')}else renderAccessories(content);
 const actions=node('div','actions'),save=button('Salvar personagem',saveCharacter,'primary');save.id='save-character';actions.append(save,button('Salvar estilo',()=>{$('style-name').value='';$('style-dialog').showModal()}));content.append(actions);const indicator=node('p','note');indicator.id='studio-save-status';indicator.setAttribute('role','status');indicator.setAttribute('aria-live','polite');content.append(indicator);updateSaveUI();
 if(store.readOnly)content.append(node('p','note',store.message))
}
async function persist(fn,success){if(!entered||sessionLocked||busy||leaving||store.readOnly){toast(store.message||'Aguarde ou recarregue antes de salvar.');return false}busy=true;try{await queueWrite(fn);toast(success);return true}catch(e){toast(e.message||'Não foi possível confirmar o salvamento.');return false}finally{busy=false;updateSaveUI()}}
async function saveCharacter(){
 if(!entered||sessionLocked||leaving||store.readOnly)return;
 if(!autosave.dirty&&!hasSavedStudio(store.state))autosave.mark();
 if(await autosave.settle())toast(cloud.user?'Personagem salvo na sua conta Google.':'Personagem salvo neste dispositivo.');
 else toast(autosave.error?.message||'Não foi possível salvar. Tente novamente.')
}
$('cancel-style').onclick=()=>$('style-dialog').close();
$('style-form').onsubmit=async e=>{e.preventDefault();const name=$('style-name').value.trim(),look=structuredClone(appearance());if(await persist(s=>withCompleteLook(s,[],look,name),'Estilo salvo!')){$('style-dialog').close();navigate('styles')}};
function renderStyles(){
 const looks=store.state.looks.flatMap(l=>{const a=verifiedAppearance(l);return a&&Object.hasOwn(models,a.preset)&&l.items.length===0?[{l,a}]:[]});
 if(!looks.length){const empty=heading(content,'Crie seu primeiro estilo','Salve combinações completas de roupas, acessórios, rosto e proporções para usar novamente.');empty.append(button('Criar estilo',()=>navigate('studio'),'primary account-button'));return}
 for(const {l,a} of looks){const card=node('article','style-card');card.append(node('h3','',l.name),node('p','note',models[a.preset]+' · '+(studioCatalog.top[a.manual.top]?.label||'')+' · '+(studioCatalog.bottom[a.manual.bottom]?.label||'')));
 const actions=node('div','actions');actions.append(button('Usar estilo',()=>{preset=a.preset;customizations[preset]=sanitizeCustomization(preset,a.manual);bodyByPreset[preset]={shape:String(a.shape),height:String(a.height),animation:a.animation};autosave.mark();viewer?.select(preset);apply();navigate('studio')},'primary'),button('Excluir',async()=>{if(confirm('Excluir este estilo salvo?')&&await persist(s=>withoutLook(s,l.id),'Estilo excluído.'))renderPanel()}));card.append(actions);content.append(card)}
}
function renderFriends(){heading(content,'Seu mundo social','A próxima etapa do Vesti será conectar pessoas e seus personagens. Amigos, visitas, presentes e chat ainda não estão disponíveis.')}
function exportBackup(){if(store.readOnly&&cloud.configured){toast('Dados da conta indisponíveis.');return}const blob=new Blob([JSON.stringify({exportVersion:1,source:cloud.user?'conta':'navegador',exportedAt:new Date().toISOString(),state:store.state},null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=node('a');a.href=url;a.download='vesti-backup.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1500)}
function renderAccount(){
 const info=cloud.user?(cloud.user.user_metadata?.full_name||cloud.user.email||'Conta Google'):googleProfile?.name||'Seu dispositivo';
 heading(content,info,cloud.user?'Personagens e estilos vinculados à conta Google.':googleProfile?'Perfil Google nesta sessão. Personagens e estilos são salvos localmente neste navegador.':cloud.configured?'Você está como visitante. Entre com Google para acessar seus personagens na nuvem.':'Você está como visitante. O salvamento local funciona normalmente; a sincronização na nuvem ainda precisa ser configurada.');
 if(cloud.error)content.append(node('p','note',cloud.error));
 const characters=node('section','section account-characters');
 characters.append(node('h3','','Meus personagens'));
 const modelSwitch=node('div','model-switch');
 for(const [id,label] of Object.entries(models))modelSwitch.append(button(label,()=>{changeModel(id);navigate('studio')},'',preset===id));
 characters.append(modelSwitch);const saveStatus=node('p','note');saveStatus.id='account-save-status';characters.append(saveStatus);content.append(characters);updateSaveUI();
 if(cloud.user){
  content.append(button('Atualizar dados da conta',reloadAccount,'account-button'));
  content.append(button('Sair da conta Google',()=>returnToLogin(true),'account-button'));
 }
 else{
  if(!googleProfile)content.append(button('Entrar com Google',()=>returnToLogin(false),'primary account-button'));
  content.append(button(googleProfile?'Desconectar perfil e sair':'Sair e voltar ao login',()=>returnToLogin(false),'account-button'));
 }
 if(store.readOnly)content.append(node('p','note',store.message));
 content.append(button('Exportar backup',exportBackup,'account-button'));
}
function entryStatus(message='',error=false){$('entry-status').textContent=message;$('entry-status').dataset.error=String(error)}
function loadGoogleIdentity(){
 if(window.google?.accounts?.id)return Promise.resolve(window.google.accounts.id);
 if(googleLoad)return googleLoad;
 googleLoad=new Promise((resolve,reject)=>{const script=node('script');script.src='https://accounts.google.com/gsi/client';script.async=true;script.onload=()=>window.google?.accounts?.id?resolve(window.google.accounts.id):reject(Error('Login Google indisponível.'));script.onerror=()=>reject(Error('Login Google indisponível.'));document.head.append(script)}).catch(error=>{googleLoad=null;throw error});
 return googleLoad;
}
async function showEntry(){
 const mode=entryMode(cloud,guestChoice());
 if(mode==='cloud'||mode==='guest'){enterApp(mode);return}
 if(mode==='blocked'){
  entryStatus(cloud.error||cloud.store?.message||'Não foi possível validar a sessão. Tente novamente.',true);
  $('entry-retry').hidden=false;$('entry-retry').onclick=()=>location.reload();
  if(cloud.client){$('entry-signout').hidden=false;$('entry-signout').onclick=async()=>{try{const {error}=await cloud.client.auth.signOut({scope:'local'});if(error)throw error;lockAndReload()}catch{entryStatus('Não foi possível encerrar a sessão. Tente novamente.',true)}}}
  return;
 }
 const google=$('entry-google');
 $('entry-guest').hidden=false;$('entry-divider').hidden=false;$('entry-guest').onclick=()=>enterApp('guest');
 if(cloud.configured){
  $('entry-note').textContent='Entre com sua conta Google para acessar seus personagens em diferentes dispositivos.';
  const signIn=button('Entrar com Google',async()=>{signIn.disabled=true;entryStatus('Conectando com Google…');try{await loginWithGoogle(cloud.client,location.origin+location.pathname)}catch(e){entryStatus(e.message||'Não foi possível iniciar o login.',true);signIn.disabled=false}});
  google.replaceChildren(signIn);entryStatus();
 }else{
  $('entry-note').textContent='Nesta versão, o Google identifica seu perfil nesta sessão. Seus personagens e estilos ainda ficam neste dispositivo.';
  entryStatus('Carregando login Google…');
  try{const identity=await loadGoogleIdentity();if(entered)return;
   identity.initialize({client_id:GOOGLE_CLIENT_ID,callback:({credential})=>{if(entered||sessionLocked)return;try{googleProfile=displayGoogleProfile(credential);enterApp('profile')}catch{entryStatus('Não foi possível ler o perfil Google. Tente novamente ou continue como visitante.',true)}},auto_select:false});
   google.replaceChildren();identity.renderButton(google,{type:'standard',theme:'filled_black',size:'large',shape:'rectangular',text:'signin_with',locale:'pt-BR',width:Math.min(390,Math.max(200,Math.floor(google.parentElement.getBoundingClientRect().width)))});
   entryStatus();
  }catch{if(!entered){entryStatus('O login Google está indisponível. Você pode acessar como visitante ou tentar novamente.',true);$('entry-retry').hidden=false;$('entry-retry').onclick=()=>location.reload()}}
 }
}
function enterApp(kind){
 if(entered||sessionLocked)return;
 if(kind==='cloud'&&entryMode(cloud)!=='cloud')return;
 if(kind!=='cloud'&&entryMode(cloud)!=='login')return;
 if(kind==='profile'&&!googleProfile)return;
 entered=true;rememberGuest(kind==='guest');
 $('entry').hidden=true;app.inert=false;app.hidden=false;app.focus({preventScroll:true});
 apply();applyWorld();updateSaveUI();if(kind==='cloud'&&!store.readOnly){if(store.exists===false&&hasLocalStudio(guest.state))showAccountImport();else if(!hasSavedStudio(store.state)){autosave.mark();void autosave.flush()}}weatherUpdate();refreshWeather();setInterval(weatherUpdate,60000);setInterval(refreshWeather,15*60000);initializeViewer();
}
function showAccountImport(){
 const dialog=$('account-import-dialog'),useLocal=$('import-local-character'),startNew=$('new-account-character'),status=$('account-import-status');
 dialog.addEventListener('cancel',e=>e.preventDefault());
 useLocal.onclick=async()=>{
  useLocal.disabled=startNew.disabled=true;status.textContent='Importando personagens…';
  try{
   await queueWrite(s=>importLocalStudio(s,guest.state));
   ({preset,customizations,bodyByPreset,world}=loadAvatarWorkspace(store.state));
   viewer?.select(preset);apply();applyWorld();updateSaveUI();dialog.close();toast('Personagens e estilos importados para a conta Google.');
  }catch(error){status.textContent=error.message||'Não foi possível importar.';useLocal.disabled=startNew.disabled=false}
 };
 startNew.onclick=()=>{dialog.close();autosave.mark();void autosave.flush()};
 dialog.showModal();
}
async function reloadAccount(){
 if(leaving||sessionLocked)return;
 leaving=true;app.inert=true;updateSaveUI();
 try{if(!await autosave.settle()&&!confirm('As alterações não foram salvas. Atualizar mesmo assim?'))return;await writeTail;location.reload()}
 finally{leaving=false;if(!sessionLocked)app.inert=false;updateSaveUI()}
}
async function returnToLogin(signOutCloud=false){
 if(sessionLocked||leaving)return;
 leaving=true;app.inert=true;updateSaveUI();
 try{
  if(!await autosave.settle()&&!confirm('Não foi possível salvar as alterações. Sair mesmo assim?'))return;
  await writeTail;
  if(signOutCloud){const {error}=await cloud.client.auth.signOut({scope:'local'});if(error)throw error}
  window.google?.accounts?.id?.disableAutoSelect();lockAndReload();
 }catch{toast('Não foi possível sair. Tente novamente.')}finally{leaving=false;if(!sessionLocked)app.inert=false;updateSaveUI()}
}
function renderPet(){
 const intro=heading(content,world.petName,'Seu companheiro acompanha você dentro e fora de casa.');
 const field=node('label','field','Nome do pet'),name=node('input');name.type='text';name.maxLength=24;name.value=world.petName;name.autocomplete='off';
 name.onchange=()=>{changeWorld({petName:name.value});name.value=world.petName;intro.querySelector('h3').textContent=world.petName};
 field.append(name);content.append(field);
 const section=node('section','section');section.append(node('h3','','Pelagem'));
 const choices=node('div','option-grid');for(const [id,label] of Object.entries(PET_COATS)){const b=button(label,()=>{changeWorld({petCoat:id});renderPanel(true)},'choice',world.petCoat===id);const swatch=node('span','swatch');swatch.style.backgroundColor={sable:'#bc8758',cream:'#e2c69a',charcoal:'#595d60'}[id];b.prepend(swatch);choices.append(b)}
 section.append(choices);content.append(section);
 const action=button('Fazer carinho',()=>{if(viewer?.interact?.())toast(world.petName+' ficou feliz!')},'primary account-button');action.id='pet-interact';action.disabled=paused||reduced.matches||!viewer?.interact;content.append(action);
 content.append(node('p','note','O nome e a pelagem ficam salvos com o seu personagem.'));
}
function renderPanel(keepScroll=false){const top=keepScroll?content.scrollTop:0;content.replaceChildren();if(page==='studio')renderStudio();else if(page==='styles')renderStyles();else if(page==='friends')renderFriends();else if(page==='account')renderAccount();else if(page==='pet')renderPet();content.scrollTop=top}

for(let i=0;i<54;i++){const dot=node('div','drop');dot.style.setProperty('--x',(i*83%103)+'%');dot.style.setProperty('--dur',(.7+(i%8)*.12)+'s');dot.style.setProperty('--delay',(-i*.17)+'s');$('weather-fx').append(dot)}
function weatherUpdate(){environment=environmentFor(weather);stage.dataset.phase=environment.phase;stage.dataset.weather=environment.weather;$('weather').textContent=weather?.current?Math.round(weather.current.temp)+'° · São Paulo · '+weatherLabel[environment.weather]:'⌁ '+phaseLabel[environment.phase]+' · clima indisponível';viewer?.lighting(environment)}
async function refreshWeather(){try{const resp=await fetch(forecastURL(-23.55,-46.63),{signal:AbortSignal.timeout(9000)});if(!resp.ok)throw Error();weather=normalizeForecast(await resp.json())}catch{weather=null}weatherUpdate()}
$('weather').onclick=refreshWeather;

async function initializeViewer(){
 const canvas=$('viewer');let root=null,renderer,scene,camera,controls,lighting,rootPreset,idle,face,worldScene;
 try{
  const [THREE,{OrbitControls},model,variant,{createIdleMotion},{createVestiWorld}]=await Promise.all([import('three'),import('three/addons/controls/OrbitControls.js'),import('./stylized-avatar.js?v=16'),import('./vesti-avatar.js?v=16'),import('./idle-motion.js?v=20'),import('./vesti-world.js?v=20')]);
  renderer=new THREE.WebGLRenderer({alpha:true,antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio,1.6));renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;
  canvas.replaceChildren(renderer.domElement);scene=new THREE.Scene();camera=new THREE.PerspectiveCamera(32,1,.1,50);controls=new OrbitControls(camera,renderer.domElement);controls.enableDamping=true;controls.enablePan=false;controls.minDistance=.7;controls.maxDistance=10;controls.maxPolarAngle=Math.PI*.87;
  const hemi=new THREE.HemisphereLight(0xffffff,0x899486,1.4),key=new THREE.DirectionalLight(0xfff5db,2.3),fill=new THREE.DirectionalLight(0xcfe4ff,.75);key.position.set(3,5,4);fill.position.set(-4,2,-3);scene.add(hemi,key,fill);
  const shadow=new THREE.Mesh(new THREE.CircleGeometry(.40,48),new THREE.MeshBasicMaterial({color:0x15221d,transparent:true,opacity:.22,depthWrite:false}));shadow.rotation.x=-Math.PI/2;shadow.position.y=.003;scene.add(shadow);worldScene=createVestiWorld(THREE,scene);
  let lastWidth=0,lastHeight=0;
  function fit(){const height=2.36*Number(body().height)/100,aspect=camera.aspect,tan=Math.tan(THREE.MathUtils.degToRad(camera.fov/2)),target=focused?1.95*Number(body().height)/100:height*.49,z=focused?Math.max(.92,.48/(2*tan*Math.min(aspect,1))):Math.max(height*1.10/(2*tan),1.50/(2*tan*aspect));worldScene.setFocused(focused);controls.minDistance=focused?.55:1.7;controls.target.set(0,target,0);camera.position.set(0,target+(focused?0:.06),z);controls.update()}
  function resize(){const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h||w===lastWidth&&h===lastHeight)return;lastWidth=w;lastHeight=h;camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h);fit()}
  function select(id){if(rootPreset===id&&root)return;if(root){scene.remove(root);variant.releaseVesti(root);model.releaseStylizedAvatar(root)}root=model.createStylizedAvatar(id);variant.prepareVesti(root);rootPreset=id;scene.add(root);idle=createIdleMotion(root,{greetings:true});face=model.createStylizedFaceMotion(root);fit()}
  let lastPose;
  function doApply(c,b){if(!root)return;variant.setVestiVariants(root,c);variant.setVestiColors(root,c.colors);model.applyStylizedAppearance(root,c);root.scale.set(1+Number(b.shape)/100,Number(b.height)/100,1+Number(b.shape)/100);if(lastPose!==b.animation){lastPose=b.animation;idle?.reset();variant.setVestiPose(root,b.animation==='vesti_pose')}}
  lighting=env=>{const l=world.place==='indoor'?{sky:0xfff7e9,ground:0xb2a795,hemisphere:1.65,keyColor:0xffecd4,key:2.15,fillColor:0xe0edff,fill:.85}:sceneLighting(env);hemi.color.set(l.sky);hemi.groundColor.set(l.ground);hemi.intensity=l.hemisphere;key.color.set(l.keyColor);key.intensity=l.key;fill.color.set(l.fillColor);fill.intensity=l.fill};
  viewer={select:id=>{lastPose=null;select(id)},apply:doApply,resize,focus:fit,lighting,world:value=>{worldScene.apply(value);shadow.position.y=value.place==='indoor'?.029:.003},wave:()=>!paused&&!reduced.matches&&idle?.greet(),interact:()=>!paused&&!reduced.matches&&worldScene.interact(),pose:a=>{lastPose=null;doApply(config(),{...body(),animation:a})}};
  select(preset);apply();applyWorld();motionState();resize();new ResizeObserver(resize).observe(canvas);
  let last=performance.now();renderer.setAnimationLoop(time=>{const dt=Math.min(.05,Math.max(0,(time-last)/1000));last=time;if(document.hidden||!canvas.clientWidth)return;controls.update();if(!paused&&!reduced.matches){const natural=body().animation==='idle',greeting=idle?.greeting;if(natural||greeting){idle?.update(dt,{automatic:natural});if(!natural&&greeting&&!idle.greeting){idle.reset();variant.setVestiPose(root,true)}}face?.update(dt);worldScene.update(dt)}worldScene.setCamera(camera);renderer.render(scene,camera)});
  renderer.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();toast('O 3D foi interrompido. Recarregue o Vesti para recuperar a prévia.');renderer.setAnimationLoop(null)});
 }catch(error){
  console.warn('Vesti Studio 3D indisponível:',error);renderer?.dispose();const img=node('img');img.alt='Prévia estática do personagem padrão';canvas.replaceChildren(img);
  const select=id=>{img.src='modelagem/'+(id==='vesti_studio_female'?'vesti_studio_feminino_preview.webp':'vesti_studio_preview.webp')};viewer={select,apply(){},resize(){},focus(){},lighting(){}};select(preset);motionState();$('viewer-hint').textContent='Prévia estática · alterações salvas, mas o 3D está indisponível';for(const id of ['face-focus','reset-view','motion','wave','house-toggle'])$(id).disabled=true
 }
}
function lockAndReload(){if(sessionLocked)return;sessionLocked=true;autosave.close();rememberGuest(false);store.close();if(store!==guest)guest.close();document.body.style.visibility='hidden';location.replace(new URL('./',location.href).href)}
if(cloud.configured)cloud.client?.auth.onAuthStateChange((event,session)=>{
 const changed=['SIGNED_IN','TOKEN_REFRESHED','INITIAL_SESSION'].includes(event)&&cloud.user&&session?.user?.id!==cloud.user.id;
 const signedOut=event==='SIGNED_OUT'&&Boolean(cloud.store),signedIn=event==='SIGNED_IN'&&!cloud.user&&!cloud.store&&session?.user?.id;
 if(changed||signedOut||signedIn)lockAndReload()
});
showEntry();
document.addEventListener('visibilitychange',()=>{if(document.hidden&&entered&&!sessionLocked&&autosave.dirty)void autosave.flush()});
window.addEventListener('beforeunload',e=>{if(!sessionLocked&&(autosave.dirty||writes)){e.preventDefault();e.returnValue=''}});
