import {sanitizeCustomization} from './avatar-config.js?v=29';
import {SHOP} from './progression.js?v=30';
import {canStand} from './explore-motion.js?v=30';
export const CODE=/^[0-9A-F]{16}$/;
export const codeFor=value=>String(value??'').trim().replaceAll('-','').toUpperCase();
const clamp=(n,min,max,fallback)=>Number.isFinite(Number(n))&&n!==null?Math.min(max,Math.max(min,Number(n))):fallback;
const alias=v=>typeof v==='string'?v.replace(/[\x00-\x1f\x7f]/g,'').trim().slice(0,24):'';
export function publicAppearance(value){
 const preset=value?.preset==='vesti_studio_female'?'vesti_studio_female':'vesti_studio';
 let manual;try{manual=sanitizeCustomization(preset,value?.manual)}catch{manual=sanitizeCustomization(preset,null)}
 return {preset,manual,shape:clamp(value?.shape,-8,8,0),height:clamp(value?.height,90,110,100),
  effect:typeof value?.effect==='string'&&Object.hasOwn(SHOP,value.effect)&&SHOP[value.effect].slot==='aura'?value.effect:null,pin:value?.pin===true};
}
export function normalizeSocial(data){
 const profile=CODE.test(data?.profile?.code)&&alias(data.profile.nickname)?{code:data.profile.code,nickname:alias(data.profile.nickname)}:null;
 const links=(Array.isArray(data?.links)?data.links:[]).filter(l=>l&&CODE.test(l.code)&&alias(l.nickname)&&['accepted','received','sent','blocked'].includes(l.state)&&l.code!==profile?.code).slice(0,40)
  .map(l=>({code:l.code,nickname:alias(l.nickname),state:l.state,inPark:l.state==='accepted'&&l.inPark===true}));
 return {profile,links};
}
export function normalizePeers(data){
 const seen=new Set();
 return (Array.isArray(data)?data:[]).filter(p=>{
  if(!p||!CODE.test(p.code)||!alias(p.nickname)||seen.has(p.code)||typeof p.x!=='number'||typeof p.z!=='number'||!canStand(p.x,p.z)||!Number.isFinite(p.yaw))return false;seen.add(p.code);return true
 }).slice(0,12).map(p=>({code:p.code,nickname:alias(p.nickname),x:p.x,z:p.z,yaw:clamp(p.yaw,-Math.PI,Math.PI,0),moving:p.moving===true,
  wave:Number.isFinite(Number(p.wave))&&p.wave!==null?Number(p.wave):null,appearance:publicAppearance(p.appearance)}));
}
export function normalizeChat(data){
 return (Array.isArray(data)?data:[]).filter(m=>m&&typeof m.id==='string'&&/^\d+$/.test(m.id)&&typeof m.body==='string'&&m.body.length<=300&&!/[\x00-\x1f\x7f]/.test(m.body)&&Number.isFinite(Date.parse(m.at))).slice(-50)
 .map(m=>({id:m.id,mine:m.mine===true,body:m.body,at:m.at}));
}
const messages={VESTI_CHAT_UNAVAILABLE:'Esta conversa não está mais disponível.',VESTI_INVALID_MESSAGE:'Digite uma mensagem de até 300 caracteres.',VESTI_CHAT_SLOW:'Aguarde um instante antes de enviar outra mensagem.',VESTI_INVALID_CODE:'Código inválido ou indisponível.',VESTI_INVALID_NICKNAME:'Escolha um apelido de 2 a 24 caracteres.',VESTI_PROFILE_REQUIRED:'Crie seu perfil social primeiro.',VESTI_REQUEST_UNAVAILABLE:'Pedido indisponível.',VESTI_INCOMING_REQUEST:'Você já recebeu um pedido desta pessoa. Aceite na lista.',VESTI_FRIEND_LIMIT:'Limite de conexões atingido (40).',VESTI_PARK_SESSION_REPLACED:'O parque foi aberto em outro dispositivo. Volte e entre novamente.'};
export function socialError(e){if(e?.code==='PGRST202'||e?.code==='42883')return 'O servidor social ainda não foi ativado. As outras funções continuam disponíveis.';return Object.entries(messages).find(([key])=>String(e?.message).includes(key))?.[1]||'Conexão social indisponível. Tente novamente.'}
export function createSocialGateway(client,owner){
 const call=async(name,args)=>{const {data,error}=await client.rpc(name,{p_owner:owner,...args});if(error)throw error;return data};
 return {list:async()=>normalizeSocial(await call('vesti_social_list',{})),
 change:async(action,value)=>normalizeSocial(await call('vesti_social_change',{p_action:action,p_value:value})),
 tick:async(session,join,pose,look,wave)=>normalizePeers(await call('vesti_park_tick',{p_session:session,p_join:join,p_x:pose.x,p_z:pose.z,p_yaw:Math.atan2(Math.sin(pose.yaw),Math.cos(pose.yaw)),p_moving:pose.moving===true,p_wave:wave===true,p_appearance:publicAppearance(look)})),
 chat:async code=>normalizeChat(await call('vesti_chat_list',{p_code:code})),sendChat:async(code,body)=>normalizeChat(await call('vesti_chat_send',{p_code:code,p_body:body})),
 leave:session=>call('vesti_park_leave',{p_session:session})};
}
// Single-flight network loop. Never queue movement; send the newest pose.
// On leave, wait for in-flight join before deleting the session-specific row.
export function createParkConnection({gateway,pose,look,onPeers=()=>{},onStatus=()=>{},schedule=setTimeout,cancel=clearTimeout,uuid=()=>crypto.randomUUID(),interval=750}){
 let current=null,cleanup=Promise.resolve(),generation=0;
 function stop(){
  generation++;const s=current;if(!s)return cleanup;current=null;s.stopped=true;if(s.timer!==null)cancel(s.timer);
  onPeers([]);onStatus('offline');
  cleanup=Promise.resolve(s.pending).catch(()=>{}).then(()=>gateway.leave(s.id)).catch(()=>{});return cleanup;
 }
 async function start(){
  const retiring=stop(),token=generation;await retiring;if(token!==generation)return;
  const s={id:uuid(),joined:false,wave:false,timer:null,pending:null,stopped:false};current=s;onStatus('connecting');
  const tick=()=>{
   if(current!==s||s.stopped)return;
   const wave=s.wave;s.wave=false;
   s.pending=Promise.resolve().then(()=>gateway.tick(s.id,!s.joined,pose(),look(),wave)).then(peers=>{
    if(current!==s)return;s.joined=true;onPeers(peers);onStatus('online');s.timer=schedule(tick,interval);
   }).catch(e=>{
    if(current!==s)return;onPeers([]);onStatus('error',socialError(e));
    if(String(e?.message).includes('VESTI_PARK_SESSION_REPLACED')||e?.code==='PGRST202'||e?.code==='42883'){s.stopped=true;return}
    s.timer=schedule(tick,2500);
   });
  };
  tick();return s.pending;
 }
 return {start,stop,wave(){if(current&&!current.stopped)current.wave=true},get active(){return Boolean(current&&!current.stopped)}};
}
