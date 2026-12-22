// Google Identity Services token model: browser-only read-only Calendar access.
// Tokens, email and event data are session memory only, never persisted.
export const CALENDAR_SCOPE='https://www.googleapis.com/auth/calendar.events.owned.readonly';
export const GOOGLE_SCOPES='openid email '+CALENDAR_SCOPE;
export const validDate=value=>typeof value==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(value)&&Number.isFinite(Date.parse(value))&&new Date(value).toISOString().slice(0,10)===value;
export const eventKeyValid=value=>typeof value==='string'&&/^[a-f0-9]{64}$/.test(value);
export function dateInZone(date,zone){
 const parts=new Intl.DateTimeFormat('en-CA',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(date);
 const get=type=>parts.find(p=>p.type===type)?.value;
 return get('year')+'-'+get('month')+'-'+get('day');
}
export function calendarRange(now=new Date()){
 const end=new Date(now);end.setDate(end.getDate()+30);
 return {timeMin:now.toISOString(),timeMax:end.toISOString()};
}
export function calendarEventsURL(range,pageToken=''){
 const params=new URLSearchParams({...range,singleEvents:'true',orderBy:'startTime',showDeleted:'false',maxResults:'100',fields:'timeZone,nextPageToken,items(id,summary,start,end,status)'});
 if(pageToken)params.set('pageToken',pageToken);
 return 'https://www.googleapis.com/calendar/v3/calendars/primary/events?'+params;
}
function getZone(zone){try{new Intl.DateTimeFormat('en',{timeZone:zone}).format();return zone}catch{return undefined}}
export async function normalizeEvent(item,subject,zone){
 if(!item||typeof item.id!=='string'||!item.id||item.status==='cancelled')return null;
 let date,start,allDay=false,time='',end;
 if(validDate(item.start?.date)){
  date=item.start.date;allDay=true;start=Date.parse(date+'T00:00:00Z');end=Date.parse(item.end?.date+'T00:00:00Z');
 }else{
  start=Date.parse(item.start?.dateTime);end=Date.parse(item.end?.dateTime);
  if(!Number.isFinite(start))return null;
  const tz=getZone(zone);
  date=dateInZone(new Date(start),tz);
  time=new Intl.DateTimeFormat('pt-BR',{timeZone:tz,hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(new Date(start));
 }
 if(!validDate(date))return null;
 // Store only an opaque account-scoped fingerprint when the user schedules a look.
 const hash=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify([subject,'primary',item.id])));
 const key=Array.from(new Uint8Array(hash),b=>b.toString(16).padStart(2,'0')).join('');
 return {key,date,start,end:Number.isFinite(end)?end:null,allDay,time,title:(typeof item.summary==='string'&&item.summary.trim()?item.summary.trim():'Compromisso sem título').slice(0,500)};
}
export class CalendarError extends Error{
 constructor(code,message){super(message);this.code=code}
}
function apiError(status,payload){
 const googleCode=payload?.error?.status,reason=payload?.error?.errors?.[0]?.reason,details=payload?.error?.details;
 if(status===401)return new CalendarError('expired','A autorização Google expirou. Conecte a agenda novamente.');
 if(status===403&&(reason==='accessNotConfigured'||reason==='serviceDisabled'||details?.some?.(d=>d.reason==='SERVICE_DISABLED')))return new CalendarError('configuration','Google Calendar API desativada no projeto Vesti. Ative a API no Google Cloud Console.');
 if(status===403&&(reason==='rateLimitExceeded'||reason==='userRateLimitExceeded')||status===429)return new CalendarError('retry','Limite de consultas do Google atingido. Tente mais tarde.');
 if(status===403||googleCode==='PERMISSION_DENIED')return new CalendarError('permission','Google não autorizou a leitura da agenda. Confira a permissão e as configurações do aplicativo.');
 return new CalendarError('retry','Não foi possível consultar o Google Calendar. Tente atualizar.');
}
async function getJSON(fetcher,url,token,signal){
 const response=await fetcher(url,{method:'GET',headers:{Authorization:'Bearer '+token},signal,cache:'no-store',credentials:'omit',redirect:'error',referrerPolicy:'no-referrer'});
 let payload;try{payload=await response.json()}catch{if(response.ok)throw new CalendarError('retry','O Google retornou uma resposta inválida.')}
 if(!response.ok)throw apiError(response.status,payload);
 return payload;
}
export async function fetchCalendar({token,fetcher=fetch,signal,expectedEmail='',now=new Date()}){
 const identity=await getJSON(fetcher,'https://openidconnect.googleapis.com/v1/userinfo',token,signal);
 if(typeof identity?.sub!=='string'||!identity.sub||typeof identity.email!=='string'||identity.email_verified!==true)throw new CalendarError('permission','Não foi possível verificar a conta Google da agenda.');
 if(expectedEmail&&identity.email.toLowerCase()!==expectedEmail.toLowerCase())throw new CalendarError('account','Escolha a mesma conta Google que está conectada ao Vesti.');
 const range=calendarRange(now),days=[],seen=new Set();let pageToken='',zone,limited=false;
 for(let page=0;page<10;page++){
  const result=await getJSON(fetcher,calendarEventsURL(range,pageToken),token,signal);
  if(!Array.isArray(result?.items)&&result?.items!==undefined)throw new CalendarError('retry','Resposta da agenda inválida.');
  zone=getZone(result?.timeZone)||zone;
  for(const raw of result?.items||[]){
   const event=await normalizeEvent(raw,identity.sub,zone);
   if(event&&!seen.has(event.key)){seen.add(event.key);days.push(event)}
  }
  if(!result?.nextPageToken)break;
  if(typeof result.nextPageToken!=='string'||result.nextPageToken===pageToken)throw new CalendarError('retry','Não foi possível concluir a consulta da agenda.');
  pageToken=result.nextPageToken;if(page===9)limited=true;
 }
 days.sort((a,b)=>a.date.localeCompare(b.date)||(a.allDay!==b.allDay?(a.allDay?-1:1):a.start-b.start)||a.key.localeCompare(b.key));
 return {events:days,email:identity.email,limited};
}
function oauthMessage(error){
 const code=error?.error||error?.type;
 if(code==='popup_closed'||code==='access_denied')return 'Conexão cancelada ou permissão não concedida.';
 if(code==='popup_failed_to_open')return 'Permita a abertura da janela do Google e tente novamente.';
 if(['invalid_client','unauthorized_client','invalid_scope','origin_mismatch','redirect_uri_mismatch','org_internal'].includes(code))return 'O Google recusou a configuração OAuth. Confira o Client ID, a origem autorizada e os escopos.';
 return 'Não foi possível autorizar o Google Calendar. Tente novamente.';
}
export function createCalendarSession({clientId,oauth=()=>globalThis.google?.accounts?.oauth2,fetcher=fetch,onChange=()=>{},expectedEmail=()=>''}={}){
 let token='',expires=0,version=0,controller=null,timer=null,state={status:'idle',events:[],email:'',message:'',limited:false};
 const publish=next=>{state={...state,...next};onChange(state)};
 function clear(){version++;controller?.abort();controller=null;clearTimeout(timer);timer=null;token='';expires=0}
 function disconnect(message='Agenda desconectada neste navegador.'){clear();publish({status:'idle',events:[],email:'',message,limited:false})}
 function fail(message){clear();publish({status:'error',events:[],email:'',message,limited:false})}
 async function refresh(){
  if(!token||Date.now()>=expires){disconnect('Reconecte sua agenda para consultar os eventos.');return}
  const stamp=++version;controller?.abort();const request=new AbortController();controller=request;const signal=request.signal;
  publish({status:'loading',events:[],email:'',message:'Consultando seus compromissos…',limited:false});
  const timeout=setTimeout(()=>request.abort(),15000);
  try{
   const result=await fetchCalendar({token,fetcher,signal,expectedEmail:expectedEmail()});
   if(stamp!==version)return;
   publish({status:'connected',...result,message:result.limited?'Consulta limitada aos primeiros 1.000 eventos.':'Agenda principal conectada.'});
  }catch(err){
   if(stamp!==version)return;
   if(['expired','permission','account','configuration'].includes(err?.code))fail(err.message);
   else publish({status:'error',events:[],email:'',message:err instanceof CalendarError?err.message:'Não foi possível consultar a agenda. Verifique a conexão e atualize.',limited:false});
  }finally{clearTimeout(timeout)}
 }
 function connect(){
  const sdk=oauth();
  if(!clientId||!sdk?.initTokenClient){fail('O serviço de autorização Google não carregou. Recarregue a página e tente novamente.');return}
  clear();const stamp=version;publish({status:'authorizing',events:[],email:'',message:'Autorize a leitura da agenda na janela do Google.',limited:false});
  try{
   const client=sdk.initTokenClient({client_id:clientId,scope:GOOGLE_SCOPES,include_granted_scopes:false,
    error_callback:error=>{if(stamp===version)fail(oauthMessage(error))},
    callback:response=>{
     if(stamp!==version)return;
     if(response?.error){fail(oauthMessage(response));return}
     const scopes=typeof response?.scope==='string'?response.scope.split(/\s+/):[];
     let granted=false;try{granted=typeof sdk.hasGrantedAllScopes==='function'?sdk.hasGrantedAllScopes(response,CALENDAR_SCOPE):scopes.includes(CALENDAR_SCOPE)}catch{}
     const seconds=Number(response?.expires_in);
     if(!granted||typeof response?.access_token!=='string'||!response.access_token||!Number.isFinite(seconds)||seconds<=0){fail('Permissão de leitura da agenda não concedida.');return}
     token=response.access_token;expires=Date.now()+Math.min(seconds,3600)*1000;
     timer=setTimeout(()=>disconnect('Autorização Google expirou. Conecte novamente.'),Math.max(0,expires-Date.now()));
     void refresh();
    }});
   client.requestAccessToken({prompt:'select_account'});
  }catch{fail('Não foi possível abrir a autorização do Google. Tente novamente.')}
 }
 return {get state(){return state},get canRefresh(){return !!token&&Date.now()<expires},connect,refresh,disconnect};
}
