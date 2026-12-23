-- Premium ownership is independent of editable avatar documents and game coins.
-- No payment is initiated here. A future verified Mercado Pago integration
-- must exclusively use a server-side service role; never grant it to clients.
begin;
create table if not exists public.vesti_premium_products (
 id text primary key,
 price_cents integer not null check(price_cents>0),
 currency text not null default 'BRL' check(currency='BRL'),
 pieces jsonb not null check(jsonb_typeof(pieces)='object')
);
insert into public.vesti_premium_products(id,price_cents,pieces) values
 ('neonPulse',1490,'{"top":"lux_neon_jacket","bottom":"lux_neon_cargo","footwear":"lux_neon_sneakers"}'),
 ('solarRegal',1990,'{"top":"lux_solar_coat","bottom":"lux_solar_pants","footwear":"lux_solar_boots"}'),
 ('prismDream',1790,'{"top":"lux_prism_hoodie","bottom":"lux_prism_skirt","footwear":"lux_prism_platform"}'),
 ('starRider',2290,'{"top":"lux_star_jacket","bottom":"lux_star_pants","accessory":"lux_star_visor"}')
on conflict(id) do nothing;
create table if not exists public.vesti_premium_orders (
 id uuid primary key default gen_random_uuid(),
 owner_id uuid not null references auth.users(id) on delete cascade,
 product_id text not null references public.vesti_premium_products(id),
 amount_cents integer not null check(amount_cents>0),
 currency text not null check(currency='BRL'),
 provider_order_id text unique,
 status text not null default 'pending' check(status in ('pending','paid','cancelled','refunded','charged_back')),
 created_at timestamptz not null default now(),
 verified_at timestamptz,
 check(status<>'paid' or (provider_order_id is not null and verified_at is not null))
);
alter table public.vesti_premium_products enable row level security;
alter table public.vesti_premium_orders enable row level security;
revoke all on public.vesti_premium_products,public.vesti_premium_orders from public,anon,authenticated;
grant select on public.vesti_premium_products to service_role;
grant select,insert,update on public.vesti_premium_orders to service_role;
create or replace function public.vesti_premium_inventory(p_owner uuid)
returns jsonb language plpgsql security definer stable set search_path='' as $$
declare uid uuid:=auth.uid(); result jsonb;
begin
 if uid is null or uid is distinct from p_owner then raise exception 'VESTI_ACCOUNT_MISMATCH' using errcode='42501'; end if;
 select coalesce(jsonb_agg(distinct o.product_id),'[]'::jsonb) into result
 from public.vesti_premium_orders o join public.vesti_premium_products p on p.id=o.product_id
 where o.owner_id=uid and o.status='paid' and o.currency=p.currency and o.amount_cents=p.price_cents and o.verified_at is not null;
 return result;
end $$;
revoke all on function public.vesti_premium_inventory(uuid) from public,anon;
grant execute on function public.vesti_premium_inventory(uuid) to authenticated;
-- Prevent browser-modified save data from advertising unowned premium pieces in
-- the multiplayer park. Old clients and ordinary clothing remain compatible.
create or replace function public.vesti_filter_premium_presence()
returns trigger language plpgsql security definer set search_path='' as $$
declare allowed text[]; slot text; piece text; m jsonb; acc jsonb;
begin
 select coalesce(array_agg(distinct v.value),array[]::text[]) into allowed
 from public.vesti_premium_orders o join public.vesti_premium_products p on p.id=o.product_id
 cross join lateral jsonb_each_text(p.pieces) v
 where o.owner_id=new.user_id and o.status='paid' and o.currency=p.currency and o.amount_cents=p.price_cents and o.verified_at is not null;
 m:=new.appearance->'manual';
 if jsonb_typeof(m) is distinct from 'object' then return new; end if;
 foreach slot in array array['hair','top','bottom','footwear','socks'] loop
  piece:=m->>slot;
  if left(piece,4)='lux_' and not(piece=any(allowed)) then m:=m-slot; end if;
 end loop;
 if jsonb_typeof(m->'accessories')='array' then
  select coalesce(jsonb_agg(a.value),'[]'::jsonb) into acc
  from jsonb_array_elements_text(m->'accessories') a(value)
  where left(a.value,4)<>'lux_' or a.value=any(allowed);
  m:=jsonb_set(m,'{accessories}',acc);
 end if;
 new.appearance:=jsonb_set(new.appearance,'{manual}',m);
 return new;
end $$;
revoke all on function public.vesti_filter_premium_presence() from public,anon,authenticated;
drop trigger if exists vesti_filter_premium_presence on public.vesti_park_presence;
create trigger vesti_filter_premium_presence before insert or update on public.vesti_park_presence
for each row execute function public.vesti_filter_premium_presence();
commit;
