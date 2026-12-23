import test from 'node:test';import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {PGlite} from '@electric-sql/pglite';
import {PREMIUM_PRODUCTS,restrictPremium,dressPremium,normalizePremiumInventory} from '../src/premium-products.js';
import {studioCatalog,toggleAccessory} from '../src/studio-catalog.js';
import {defaultCustomization,sanitizeCustomization} from '../src/avatar-config.js';
import {animatePremium,extraTops,extraBottoms,extraFootwear,extraAccessories} from '../src/studio-expansion.js';
test('premium preview is immutable; account unlock is specific to product',()=>{
 for(const [id,p] of Object.entries(PREMIUM_PRODUCTS)){
  const base=defaultCustomization('vesti_studio'),preview=dressPremium(base,id,toggleAccessory);assert.deepEqual(base,defaultCustomization('vesti_studio'));
  for(const [slot,piece] of Object.entries(p.pieces))assert.ok(studioCatalog[slot][piece]);
  assert.deepEqual(restrictPremium(preview),base);assert.deepEqual(restrictPremium(preview,new Set([id])),preview);
  assert.deepEqual([...normalizePremiumInventory([id,'unknown',id])],[id]);
  assert.deepEqual(sanitizeCustomization('vesti_studio',preview),preview);
 }
});
let THREE;try{THREE=await import('three')}catch{}
test('both Studio models: expanded variants render finite geometry, animate and rig', {skip:!THREE},async()=>{
 const {createStylizedAvatar,applyStylizedAppearance,releaseStylizedAvatar}=await import('../src/stylized-avatar.js');
 const {prepareVesti,setVestiVariants,setVestiColors}=await import('../src/vesti-avatar.js');
 const {createStudioWalkRig}=await import('../src/studio-walk-rig.js');
 for(const preset of ['vesti_studio','vesti_studio_female']){
  const root=createStylizedAvatar(preset);prepareVesti(root);const variants=root.userData.vesti.variants;
  for(const [slot,entries] of Object.entries({hair:studioCatalog.hair,top:extraTops,bottom:extraBottoms,footwear:extraFootwear,accessory:extraAccessories})){
   for(const id of Object.keys(entries)){
    const list=variants.filter(v=>v.slot===slot&&v.choice===id);assert.ok(list.length,slot+':'+id);
    const c={...defaultCustomization(preset),...(slot==='accessory'?{accessories:[id]}:{[slot]:id})};setVestiVariants(root,c);setVestiColors(root,c.colors);
    assert.ok(list.every(v=>v.object.visible));
    for(const v of list)v.object.traverse(o=>{if(o.isMesh){const a=o.geometry.attributes.position.array;assert.ok(a.every(Number.isFinite),id)}});
   }
  }
  for(const id of ['stubble','full','pointed','boxed','mutton','handlebar','vandyke']){
   applyStylizedAppearance(root,{studio:{beard:id,beardTone:'gray'}});assert.ok(root.userData.studioFace.extraBeards[id].visible);
   assert.equal(Object.values(root.userData.studioFace.extraBeards).filter(o=>o.visible).length,1)
  }
  const c=dressPremium(defaultCustomization(preset),'neonPulse',toggleAccessory);setVestiVariants(root,c);
  const rig=createStudioWalkRig(THREE,root);assert.ok(rig.count>10);rig.dispose();
  const m=root.userData.premiumGlows[0].material;animatePremium(root,.1);const intensity=m.emissiveIntensity;animatePremium(root,.1);assert.notEqual(m.emissiveIntensity,intensity);
  animatePremium(root,.1,true);const paused=m.emissiveIntensity;animatePremium(root,.1,true);assert.equal(m.emissiveIntensity,paused);releaseStylizedAvatar(root)
 }
});
test('premium SQL: authenticated cannot mint purchases or impersonate users; presence filters items',async()=>{
 const db=new PGlite(),A='aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',B='bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb';
 try{
  await db.exec(`create role anon;create role authenticated;create role service_role;create schema auth;create table auth.users(id uuid primary key);insert into auth.users values ('${A}'),('${B}');
  create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;grant usage on schema auth to authenticated,anon;grant execute on function auth.uid() to authenticated,anon;
  create table public.vesti_park_presence(user_id uuid primary key,appearance jsonb not null);`);
  const migration=readFileSync(new URL('../supabase/migrations/202612230003_vesti_premium.sql',import.meta.url),'utf8');await db.exec(migration);await db.exec(migration);
  const as=async id=>db.exec(`reset role;set request.jwt.claim.sub='${id}';set role authenticated`);
  const inventory=async id=>(await db.query('select public.vesti_premium_inventory($1) as x',[id])).rows[0].x;
  await as(A);assert.deepEqual(await inventory(A),[]);await assert.rejects(inventory(B),/VESTI_ACCOUNT_MISMATCH/);await assert.rejects(db.query('select * from public.vesti_premium_orders'),/permission denied/);
  await assert.rejects(db.query("insert into public.vesti_premium_orders(owner_id,product_id,amount_cents,currency) values ($1,'neonPulse',1490,'BRL')",[A]),/permission denied/);
  await db.exec('reset role');const appearance={manual:{top:'lux_neon_jacket',bottom:'jeans',accessories:['cap','lux_star_visor']}};
  await db.query('insert into public.vesti_park_presence values ($1,$2::jsonb)',[A,JSON.stringify(appearance)]);let row=(await db.query('select appearance from public.vesti_park_presence')).rows[0].appearance;assert.equal(row.manual.top,undefined);assert.deepEqual(row.manual.accessories,['cap']);
  await db.query("insert into public.vesti_premium_orders(owner_id,product_id,amount_cents,currency,provider_order_id,status,verified_at) values ($1,'neonPulse',1490,'BRL','test-order','paid',now())",[A]);
  await as(A);assert.deepEqual(await inventory(A),['neonPulse']);await as(B);assert.deepEqual(await inventory(B),[]);
  await db.exec('reset role');await db.query('update public.vesti_park_presence set appearance=$1::jsonb',[JSON.stringify(appearance)]);row=(await db.query('select appearance from public.vesti_park_presence')).rows[0].appearance;assert.equal(row.manual.top,'lux_neon_jacket');assert.deepEqual(row.manual.accessories,['cap']);
  await db.exec("update public.vesti_premium_orders set status='refunded'");await as(A);assert.deepEqual(await inventory(A),[])
 }finally{await db.close()}
});
