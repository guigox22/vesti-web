import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {PGlite} from '@electric-sql/pglite';

const A='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',B='bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const uri='data:image/png;base64,AAAB',photoId='photo-a';
const metadata=(id=null)=>({schemaVersion:1,wardrobe:id?[{id:'polo',photoId:id}]:[],looks:[],avatarSettings:{},recovery:[],photoIds:id?[id]:[]});
test('Postgres migration enforces authenticated ownership, immutable photos and transactional revision checks',async()=>{
 const db=new PGlite();
 try{
  await db.exec(`create role anon; create role authenticated; create schema auth; create table auth.users(id uuid primary key); insert into auth.users values ('${A}'),('${B}');
  create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
  grant usage on schema auth to authenticated,anon; grant execute on function auth.uid() to authenticated,anon;`);
  const sql=readFileSync(new URL('../supabase/migrations/202612220001_vesti_private_cloud.sql',import.meta.url),'utf8');
  await db.exec(sql);await db.exec(sql); // idempotent setup
  const asUser=async(id)=>{await db.exec(`reset role; set request.jwt.claim.sub='${id||''}'; set role ${id?'authenticated':'anon'};`)};
  const stage=(owner,id,photo)=>db.query('select public.vesti_stage_photo($1,$2,$3)',[owner,id,photo]);
  const commit=(owner,expected,doc)=>db.query('select public.vesti_commit_document($1,$2,$3::jsonb) as rev',[owner,expected,JSON.stringify(doc)]);
  await asUser(null);
  await assert.rejects(db.query('select * from public.vesti_documents'),/permission denied/i);
  await assert.rejects(commit(A,-1,metadata()),/permission denied/i);
  await asUser(A);await stage(A,photoId,uri);
  await stage(A,photoId,uri);await assert.rejects(stage(A,photoId,'data:image/png;base64,AAAC'),/VESTI_PHOTO_COLLISION/);
  await assert.rejects(stage(B,photoId,uri),/VESTI_ACCOUNT_MISMATCH/);
  await assert.rejects(stage(A,'svg','data:image/svg+xml;base64,AAAB'),/VESTI_INVALID_PHOTO/);
  await assert.rejects(commit(A,-1,metadata('missing')),/VESTI_MISSING_PHOTO/);
  assert.equal((await db.query('select * from public.vesti_documents')).rows.length,0);
  let r=await commit(A,-1,metadata(photoId));assert.equal(Number(r.rows[0].rev),1);
  await assert.rejects(commit(A,-1,metadata(photoId)),/VESTI_CONFLICT/);
  await assert.rejects(db.query("update public.vesti_documents set revision=100"),/permission denied/i);
  await assert.rejects(commit(A,1,{...metadata(photoId),photoIds:[]}),/VESTI_INVALID_MANIFEST/);
  await asUser(B);
  assert.equal((await db.query('select * from public.vesti_documents')).rows.length,0);
  assert.equal((await db.query('select * from public.vesti_photos')).rows.length,0);
  await assert.rejects(commit(A,1,metadata()),/VESTI_ACCOUNT_MISMATCH/);
  await assert.rejects(commit(B,-1,metadata(photoId)),/VESTI_MISSING_PHOTO/);
  await stage(B,photoId,'data:image/png;base64,AAAC');
  assert.equal(Number((await commit(B,-1,metadata(photoId))).rows[0].rev),1);
  await asUser(A);
  // A look may reference a photo after the wardrobe item is removed.
  const historical={...metadata(),looks:[{items:[{id:'polo',photoId}]}],photoIds:[photoId]};
  assert.equal(Number((await commit(A,1,historical)).rows[0].rev),2);
  assert.equal((await db.query('select * from public.vesti_photos')).rows[0].data_uri,uri);
  await assert.rejects(commit(A,1,metadata()),/VESTI_CONFLICT/);
  assert.equal(Number((await commit(A,2,metadata())).rows[0].rev),3);
  assert.equal((await db.query('select * from public.vesti_photos')).rows.length,0);
  await asUser(B);assert.equal((await db.query('select * from public.vesti_photos')).rows[0].data_uri,'data:image/png;base64,AAAC');
  // Resource quotas are per-account and never prevent referencing an existing photo.
  await db.exec('reset role');
  await db.query("insert into public.vesti_photos(user_id,photo_id,data_uri) select $1,'quota-'||n,$2 from generate_series(1,250) n",[A,uri]);
  await asUser(A);await assert.rejects(stage(A,'new-over-quota',uri),/VESTI_ACCOUNT_QUOTA/);
  await stage(A,'quota-1',uri);
  await asUser(B);await stage(B,'another-photo',uri);
 }finally{await db.close()}
});
