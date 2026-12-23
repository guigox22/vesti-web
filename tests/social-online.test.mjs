import test from 'node:test';
import assert from 'node:assert/strict';
import {PGlite} from '@electric-sql/pglite';
import {readFileSync} from 'node:fs';
import {createSocialGateway,createParkConnection,normalizePeers,publicAppearance,codeFor} from '../src/social-online.js';
const A='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',B='bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',C='cccccccc-cccc-4ccc-8ccc-cccccccccccc',S='dddddddd-dddd-4ddd-8ddd-dddddddddddd',T='eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee';
const look=publicAppearance({preset:'vesti_studio_female',manual:{top:'puffer',colors:{top:'#101010'}},height:104,effect:'cosmicWings'});
test('two accounts: explicit friendship, park sync, privacy, block and session ownership',async()=>{
 const db=new PGlite();
 try{
  await db.exec(`create role anon;create role authenticated;create schema auth;create table auth.users(id uuid primary key);insert into auth.users values ('${A}'),('${B}'),('${C}');
   create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
   grant usage on schema auth to anon,authenticated; grant execute on function auth.uid() to anon,authenticated;`);
  const sql=readFileSync(new URL('../supabase/migrations/202612230001_vesti_social.sql',import.meta.url),'utf8');
  await db.exec(sql);await db.exec(sql);
  const chatSQL=readFileSync(new URL('../supabase/migrations/202612230002_vesti_chat.sql',import.meta.url),'utf8');await db.exec(chatSQL);await db.exec(chatSQL);
  const as=async id=>db.exec(`reset role;set request.jwt.claim.sub='${id||''}';set role ${id?'authenticated':'anon'};`);
  const change=async(owner,action,value)=>(await db.query('select public.vesti_social_change($1,$2,$3) as result',[owner,action,value])).rows[0].result;
  const list=async(owner)=>(await db.query('select public.vesti_social_list($1) as result',[owner])).rows[0].result;
  const tick=async(owner,session,join,x=0,z=2.6,wave=false)=>(await db.query('select public.vesti_park_tick($1,$2,$3,$4,$5,0,true,$6,$7::jsonb) as result',[owner,session,join,x,z,wave,JSON.stringify(look)])).rows[0].result;
  const chat=async(owner,code)=>(await db.query('select public.vesti_chat_list($1,$2) as result',[owner,code])).rows[0].result;
  const send=async(owner,code,message)=>(await db.query('select public.vesti_chat_send($1,$2,$3) as result',[owner,code,message])).rows[0].result;
  const leave=(owner,session)=>db.query('select public.vesti_park_leave($1,$2)',[owner,session]);
  await as(null);await assert.rejects(list(A),/permission denied/i);
  await as(A);assert.equal((await list(A)).profile,null);await assert.rejects(change(B,'profile','Fake'),/VESTI_ACCOUNT_MISMATCH/);
  const a=(await change(A,'profile','Gui')).profile;
  await as(B);const b=(await change(B,'profile','Yannes')).profile;
  await as(C);const c=(await change(C,'profile','Estranho')).profile;await tick(C,T,true);assert.equal((await list(C)).links.length,0);
  await as(A);await assert.rejects(db.query('select * from public.vesti_park_presence'),/permission denied/i);
  assert.equal((await change(A,'send',b.code)).links[0].state,'sent');
  await assert.rejects(change(A,'accept',b.code),/VESTI_REQUEST_UNAVAILABLE/);await assert.rejects(send(A,b.code,'ola'),/VESTI_CHAT_UNAVAILABLE/);
  assert.deepEqual(await tick(A,S,true),[]);
  await as(B);assert.equal((await list(B)).links[0].state,'received');
  await assert.rejects(change(B,'send',a.code),/VESTI_INCOMING_REQUEST/);
  assert.equal((await change(B,'accept',a.code)).links[0].state,'accepted');
  const first=await send(B,a.code,'Oi Gui!');assert.equal(first[0].mine,true);assert.equal(first[0].body,'Oi Gui!');
  await assert.rejects(send(B,a.code,'spam'),/VESTI_CHAT_SLOW/);await assert.rejects(send(B,a.code,'x'.repeat(301)),/VESTI_INVALID_MESSAGE/);
  await as(A);assert.equal((await chat(A,b.code))[0].mine,false);assert.equal((await send(A,b.code,'Oi Yannes!')).length,2);await assert.rejects(db.query('select * from public.vesti_chat_messages'),/permission denied/i);
  await as(C);await assert.rejects(chat(C,a.code),/VESTI_CHAT_UNAVAILABLE/);await as(B);
  let peers=await tick(B,T,true,1,2);assert.equal(peers.length,1);assert.equal(peers[0].code,a.code);assert.equal(peers[0].appearance.preset,look.preset);
  assert.ok(!('user_id' in peers[0])&&!('email' in peers[0]));
  await as(A);peers=await tick(A,S,false);assert.equal(peers[0].x,1);assert.equal(peers[0].code,b.code);
  await assert.rejects(tick(B,T,false),/VESTI_ACCOUNT_MISMATCH/);
  await assert.rejects(tick(A,S,false,99),/VESTI_INVALID_PRESENCE/);
  await tick(A,T,true,2,2);await leave(A,S);await assert.rejects(tick(A,S,false),/VESTI_PARK_SESSION_REPLACED/);
  await as(B);assert.equal((await tick(B,T,false))[0].x,2);
  await db.exec("reset role;update public.vesti_park_presence set seen_at=now()-interval '1 second'");await as(A);await tick(A,T,false,3,2,true);
  await as(B);peers=await tick(B,T,false);assert.equal(peers[0].x,3);assert.ok(Number(peers[0].wave)>0);
  await db.exec("reset role;update public.vesti_park_presence set seen_at=now()-interval '30 seconds' where user_id='"+A+"'");await as(B);assert.deepEqual(await tick(B,T,false),[]);assert.equal((await list(B)).links[0].inPark,false);
  await as(A);await tick(A,T,true);await change(A,'block',b.code);
  await as(B);await assert.rejects(chat(B,a.code),/VESTI_CHAT_UNAVAILABLE/);await assert.rejects(send(B,a.code,'blocked'),/VESTI_CHAT_UNAVAILABLE/);assert.equal((await list(B)).links.length,0);assert.deepEqual(await tick(B,T,false),[]);await assert.rejects(change(B,'send',a.code),/VESTI_REQUEST_UNAVAILABLE/);
  await change(B,'unblock',a.code);await assert.rejects(change(B,'send',a.code),/VESTI_REQUEST_UNAVAILABLE/);
  await as(A);await change(A,'unblock',b.code);assert.equal((await list(A)).links.length,0);
  await as(C);assert.deepEqual(await tick(C,T,false),[]);assert.notEqual(c.code,a.code);
 }finally{await db.close()}
});
test('gateway sends only sanitized appearance and expected authenticated owner',async()=>{
 let call;const client={rpc:async(name,args)=>{call={name,args};return {data:[]}}};
 const g=createSocialGateway(client,A);
 await g.tick(S,true,{x:0,z:2.6,yaw:9,moving:true},{preset:'unknown',email:'private@example.net',manual:{email:'private@example.net',top:'puffer'},shape:400},true);
 assert.equal(call.name,'vesti_park_tick');assert.equal(call.args.p_owner,A);assert.equal(call.args.p_appearance.shape,8);assert.equal(call.args.p_appearance.manual.top,'puffer');assert.ok(!JSON.stringify(call.args).includes('private@example.net'));
 assert.ok(call.args.p_yaw<=Math.PI);assert.equal(codeFor('abcd-1234-abcd-1234'),'ABCD1234ABCD1234');
 assert.deepEqual(normalizePeers([{code:'ABCD1234ABCD1234',nickname:'x',x:999,z:0,yaw:0}]),[]);
});
test('network loop sends newest pose, avoids overlapping requests, and clears stale session on exit',async()=>{
 const calls=[],timers=[],observed=[];let release;
 const g={tick:(...args)=>{calls.push(args);return new Promise(r=>release=r)},leave:async id=>calls.push(['leave',id])};
 let pose={x:0};const c=createParkConnection({gateway:g,pose:()=>pose,look:()=>look,onPeers:p=>observed.push(p),uuid:()=>S,schedule:fn=>(timers.push(fn),fn),cancel:()=>{}});
 const start=c.start();await new Promise(r=>setImmediate(r));assert.equal(calls.length,1);assert.equal(calls[0][1],true);
 release([{nickname:'B'}]);await start;assert.equal(timers.length,1);
 pose={x:2};c.wave();timers[0]();await new Promise(r=>setImmediate(r));assert.equal(calls[1][2].x,2);assert.equal(calls[1][4],true);
 const stop=c.stop();release([{nickname:'late'}]);await stop;assert.deepEqual(observed.at(-1),[]);assert.deepEqual(calls.at(-1),['leave',S]);
});
test('remote avatar uses real Studio geometry, outfits, animated motion and disposal',async()=>{
 const THREE=await import('three'),model=await import('../src/stylized-avatar.js'),variant=await import('../src/vesti-avatar.js'),{createSocialAvatars}=await import('../src/social-avatars.js');
 const scene=new THREE.Scene(),remote=createSocialAvatars(THREE,scene,model,variant,{tag:()=>({sprite:new THREE.Group(),dispose(){}})});
 const p={code:'ABCD1234ABCD1234',nickname:'Amigo',x:0,z:2.6,yaw:0,moving:false,wave:null,appearance:look};remote.sync([p]);assert.equal(remote.size,1);const root=scene.children[0];assert.ok(root.getObjectByName('walkBase'));assert.ok(root.getObjectByName('upper_armR'));assert.ok(root.getObjectByName('chest'));
 remote.sync([{...p,x:2,moving:true,wave:200}]);remote.update(.1);assert.ok(root.position.x>0&&root.position.x<2);assert.ok(root.getObjectByName('upper_armR').rotation.x<-1);remote.clear();assert.equal(scene.children.length,0);assert.equal(remote.size,0)
});
