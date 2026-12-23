import test from 'node:test';
import assert from 'node:assert/strict';
import {entryMode,displayGoogleProfile,GOOGLE_CLIENT_ID} from '../src/entry-session.js';

const local={configured:false,user:null,store:null,error:''};
const loggedOut={configured:true,user:null,store:null,error:''};
test('fresh visitors and logged-out users start at the login screen; explicit visitor choice opens local mode',()=>{
 assert.equal(entryMode(local),'login');
 assert.equal(entryMode(loggedOut),'login');
 assert.equal(entryMode(local,true),'guest');
 assert.equal(entryMode(loggedOut,true),'guest');
});
test('a validated cloud workspace restores immediately, independent of the prior guest choice',()=>{
 const verified={configured:true,user:{id:'verified-account-id'},store:{},error:''};
 assert.equal(entryMode(verified),'cloud');
 assert.equal(entryMode(verified,true),'cloud');
 // A profile or display name is not a verified cloud account.
 assert.equal(entryMode({...local,user:{name:'Test'}}),'login');
});
test('invalid sessions are blocked and may not expose visitor or cloud state',()=>{
 const blocked={configured:true,user:null,store:{readOnly:true},error:'Session error'};
 assert.equal(entryMode(blocked),'blocked');
 assert.equal(entryMode(blocked,true),'blocked');
 assert.equal(entryMode({...blocked,store:null},true),'blocked');
 assert.equal(entryMode({...blocked,user:{id:'verified-id'}},true),'blocked');
});
const now=Date.UTC(2026,11,22);
const claims={iss:'https://accounts.google.com',aud:GOOGLE_CLIENT_ID,sub:'example',name:'Teste',exp:now/1000+60};
const token=payload=>'header.'+Buffer.from(JSON.stringify(payload)).toString('base64url')+'.signature';
test('local Google payload provides display name only; no identity, token, email or account data is returned',()=>{
 assert.deepEqual(displayGoogleProfile(token({...claims,email:'test@example.test',some_other:'hidden'}),now),{name:'Teste'});
 assert.deepEqual(displayGoogleProfile(token({...claims,name:'',email:'test@example.test'}),now),{name:'test@example.test'});
});
test('rejects malformed, foreign, expired, or missing-subject Google profile payloads',()=>{
 for(const value of [null,'invalid',token({...claims,iss:'https://fake.example'}),token({...claims,aud:'other-app'}),token({...claims,exp:now/1000}),token({...claims,sub:''})]){
  assert.throws(()=>displayGoogleProfile(value,now));
 }
});
