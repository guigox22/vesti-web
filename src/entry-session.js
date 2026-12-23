// The browser-only Google profile is presentation, never proof of identity.
// Only initializeCloud's server-verified user may open a cloud workspace.
export const GOOGLE_CLIENT_ID='258757702973-m4m6iq6odrcjh70ou04qbsnmpksqlvsb.apps.googleusercontent.com';
export const GUEST_SESSION_KEY='vesti-entry-guest-v1';
export function entryMode(cloud,guestChoice=false){
 if(cloud?.configured&&cloud.user?.id&&cloud.store&&!cloud.store.readOnly)return 'cloud';
 if(cloud?.store||cloud?.error)return 'blocked';
 return guestChoice?'guest':'login';
}
export function displayGoogleProfile(credential,now=Date.now()){
 if(typeof credential!=='string'||credential.length>16000)throw Error('Perfil Google inválido.');
 const parts=credential.split('.');
 if(parts.length!==3||!parts[1])throw Error('Perfil Google inválido.');
 // Claim checks reduce accidental misuse; this is not signature validation.
 const encoded=parts[1].replace(/-/g,'+').replace(/_/g,'/');
 const payload=JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(encoded.padEnd(Math.ceil(encoded.length/4)*4,'=')),c=>c.charCodeAt(0))));
 if(!['https://accounts.google.com','accounts.google.com'].includes(payload.iss)||payload.aud!==GOOGLE_CLIENT_ID||!Number.isFinite(payload.exp)||payload.exp*1000<=now||typeof payload.sub!=='string'||!payload.sub)throw Error('Perfil Google inválido ou expirado.');
 const name=typeof payload.name==='string'&&payload.name.trim()?payload.name.trim():typeof payload.email==='string'&&payload.email.trim()?payload.email.trim():'Perfil Google';
 return {name:name.slice(0,120)};
}
