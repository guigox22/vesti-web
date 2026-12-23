// OAuth through Supabase, not an unsigned profile JWT from Google Identity.
import {cloudConfig} from './cloud-config.js?v=19';
import {openCloudStore,supabaseGateway,unavailableCloudStore} from './cloud-store.js?v=33';

export function isCloudConfigured(config=cloudConfig){
 try{
  const url=new URL(config.url);
  return url.protocol==='https:'&&url.hostname.endsWith('.supabase.co')&&url.pathname==='/'&&
   !url.username&&!url.password&&!url.search&&!url.hash&&!url.port&&
   typeof config.publishableKey==='string'&&/^sb_publishable_[A-Za-z0-9_-]+$/.test(config.publishableKey);
 }catch{return false}
}
export async function initializeCloud({config=cloudConfig,loadSdk=()=>import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.121.0/+esm')}={}){
 if(!isCloudConfigured(config))return {configured:false,client:null,user:null,store:null,error:''};
 let client;
 try{
  const {createClient}=await loadSdk();
  client=createClient(config.url,config.publishableKey,{auth:{flowType:'pkce',persistSession:true,autoRefreshToken:true,detectSessionInUrl:true,storageKey:'vesti-supabase-auth-v1'}});
  const {data,error}=await client.auth.getSession();
  if(error)throw error;
  if(!data?.session)return {configured:true,client,user:null,store:null,error:''};
  // getSession alone reads browser storage. getUser asks the Auth server to
  // validate the token; no locally decoded payload is trusted.
  const verified=await client.auth.getUser();
  if(verified.error||!verified.data?.user?.id)throw Error('Invalid session');
  const user=verified.data.user,googleLinked=user.app_metadata?.provider==='google'||user.app_metadata?.providers?.includes('google')||user.identities?.some(identity=>identity.provider==='google');
  if(!googleLinked)throw Error('Conta sem identidade Google verificada');
  const store=await openCloudStore(supabaseGateway(client,user.id));
  return {configured:true,client,user,store,error:store.message};
 }catch{
  return {configured:true,client:client??null,user:null,store:unavailableCloudStore('Não foi possível validar a sessão Google. Atualize ou encerre a sessão para voltar ao modo local.'),error:'Não foi possível validar a sessão Google.'};
 }
}
export async function loginWithGoogle(client,redirectTo){
 if(!client)throw Error('Serviço de login indisponível.');
 const {error}=await client.auth.signInWithOAuth({provider:'google',options:{redirectTo,queryParams:{prompt:'select_account'}}});
 if(error)throw Error('Não foi possível iniciar o login Google.');
}
