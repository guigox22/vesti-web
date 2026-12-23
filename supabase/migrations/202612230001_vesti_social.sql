-- Social beta: private friend graph, opt-in park presence. Existing account data
-- and OAuth configuration are untouched. All operations derive identity from auth.uid().
begin;
create table if not exists public.vesti_social_profiles (
 user_id uuid primary key references auth.users(id) on delete cascade,
 code text not null unique default upper(substr(replace(gen_random_uuid()::text,'-',''),1,16)),
 nickname text not null check (char_length(nickname) between 2 and 24 and nickname !~ '[[:cntrl:]]')
);
create table if not exists public.vesti_friend_links (
 a uuid not null references public.vesti_social_profiles(user_id) on delete cascade,
 b uuid not null references public.vesti_social_profiles(user_id) on delete cascade,
 actor uuid not null check (actor in (a,b)),
 state text not null check (state in ('pending','accepted','blocked')),
 created_at timestamptz not null default now(),
 primary key(a,b), check (a<b)
);
create index if not exists vesti_friend_links_b on public.vesti_friend_links(b);
create table if not exists public.vesti_park_presence (
 user_id uuid primary key references public.vesti_social_profiles(user_id) on delete cascade,
 session_id uuid not null,
 x double precision not null check (x between -10.2 and 10.2),
 z double precision not null check (z between -10.2 and 10.2),
 yaw double precision not null check (yaw between -3.142 and 3.142),
 moving boolean not null,
 appearance jsonb not null check(jsonb_typeof(appearance)='object' and octet_length(appearance::text)<=4096),
 wave_at timestamptz,
 seen_at timestamptz not null default now()
);
alter table public.vesti_social_profiles enable row level security;
alter table public.vesti_friend_links enable row level security;
alter table public.vesti_park_presence enable row level security;
revoke all on public.vesti_social_profiles,public.vesti_friend_links,public.vesti_park_presence from public,anon,authenticated;

create or replace function public.vesti_social_list(p_owner uuid) returns jsonb
language plpgsql security definer set search_path='' as $$
declare uid uuid:=auth.uid(); profile jsonb; links jsonb;
begin
 if uid is null or uid is distinct from p_owner then raise exception 'VESTI_ACCOUNT_MISMATCH' using errcode='42501'; end if;
 select jsonb_build_object('code',p.code,'nickname',p.nickname) into profile from public.vesti_social_profiles p where p.user_id=uid;
 select coalesce(jsonb_agg(jsonb_build_object('code',p.code,'nickname',p.nickname,
  'state',case when l.state='pending' then case when l.actor=uid then 'sent' else 'received' end else l.state end,
  'inPark',coalesce(l.state='accepted' and s.seen_at>now()-interval '12 seconds',false)) order by p.nickname,p.code),'[]'::jsonb)
 into links from public.vesti_friend_links l
 join public.vesti_social_profiles p on p.user_id=case when l.a=uid then l.b else l.a end
 left join public.vesti_park_presence s on s.user_id=p.user_id
 where uid in(l.a,l.b) and (l.state<>'blocked' or l.actor=uid);
 return jsonb_build_object('profile',profile,'links',links);
end $$;

create or replace function public.vesti_social_change(p_owner uuid,p_action text,p_value text) returns jsonb
language plpgsql security definer set search_path='' as $$
declare uid uuid:=auth.uid(); peer uuid; lo uuid; hi uuid; link public.vesti_friend_links%rowtype; val text:=trim(p_value);
begin
 if uid is null or uid is distinct from p_owner then raise exception 'VESTI_ACCOUNT_MISMATCH' using errcode='42501'; end if;
 if p_action='profile' then
  if val is null or char_length(val) not between 2 and 24 or val ~ '[[:cntrl:]]' then raise exception 'VESTI_INVALID_NICKNAME'; end if;
  insert into public.vesti_social_profiles(user_id,nickname) values(uid,val)
   on conflict(user_id) do update set nickname=excluded.nickname;
  return public.vesti_social_list(uid);
 end if;
 if not exists(select 1 from public.vesti_social_profiles where user_id=uid) then raise exception 'VESTI_PROFILE_REQUIRED'; end if;
 if p_action not in ('send','accept','remove','block','unblock') or p_action is null then raise exception 'VESTI_INVALID_ACTION'; end if;
 if val is null or upper(val) !~ '^[0-9A-F]{16}$' then raise exception 'VESTI_INVALID_CODE'; end if;
 select user_id into peer from public.vesti_social_profiles where code=upper(val);
 if peer is null or peer=uid then raise exception 'VESTI_INVALID_CODE'; end if;
 lo:=least(uid,peer);hi:=greatest(uid,peer);
 -- Serialize the two endpoints in stable order, also ensuring account quotas.
 perform pg_advisory_xact_lock(hashtextextended(lo::text,721));
 perform pg_advisory_xact_lock(hashtextextended(hi::text,721));
 select * into link from public.vesti_friend_links where a=lo and b=hi;
 if p_action='send' then
  if link.state='blocked' then raise exception 'VESTI_REQUEST_UNAVAILABLE'; end if;
  if link.state is null then
   if (select count(*) from public.vesti_friend_links where uid in(a,b))>=40
     or (select count(*) from public.vesti_friend_links where peer in(a,b))>=40 then raise exception 'VESTI_FRIEND_LIMIT'; end if;
   insert into public.vesti_friend_links(a,b,actor,state) values(lo,hi,uid,'pending');
  elsif link.state='pending' and link.actor=peer then
   -- Sending back is not an implicit acceptance: require explicit accept.
   raise exception 'VESTI_INCOMING_REQUEST';
  end if;
 elsif p_action='accept' then
  if link.state is distinct from 'pending' or link.actor=uid then raise exception 'VESTI_REQUEST_UNAVAILABLE'; end if;
  update public.vesti_friend_links set state='accepted' where a=lo and b=hi;
 elsif p_action='remove' then
  delete from public.vesti_friend_links where a=lo and b=hi and state<>'blocked';
 elsif p_action='block' then
  -- Only block accounts with a relationship (including an incoming request).
  if link.state is null or link.state='blocked' then raise exception 'VESTI_REQUEST_UNAVAILABLE'; end if;
  update public.vesti_friend_links set state='blocked',actor=uid where a=lo and b=hi;
 elsif p_action='unblock' then
  delete from public.vesti_friend_links where a=lo and b=hi and state='blocked' and actor=uid;
 end if;
 return public.vesti_social_list(uid);
end $$;

create or replace function public.vesti_park_tick(p_owner uuid,p_session uuid,p_join boolean,p_x double precision,p_z double precision,p_yaw double precision,p_moving boolean,p_wave boolean,p_appearance jsonb)
returns jsonb language plpgsql security definer set search_path='' as $$
declare uid uuid:=auth.uid(); peers jsonb; ts timestamptz:=clock_timestamp(); safe_appearance jsonb;
begin
 if uid is null or uid is distinct from p_owner then raise exception 'VESTI_ACCOUNT_MISMATCH' using errcode='42501'; end if;
 if not exists(select 1 from public.vesti_social_profiles where user_id=uid) then raise exception 'VESTI_PROFILE_REQUIRED'; end if;
 if p_session is null or p_join is null or p_moving is null or p_wave is null
  or p_x is null or p_x not between -10.2 and 10.2 or p_z is null or p_z not between -10.2 and 10.2
  or p_yaw is null or p_yaw not between -3.142 and 3.142 or p_appearance is null
  or jsonb_typeof(p_appearance) is distinct from 'object' or octet_length(p_appearance::text)>4096
  or coalesce(p_appearance->>'preset','') not in ('vesti_studio','vesti_studio_female')
  or jsonb_typeof(p_appearance->'manual') is distinct from 'object' then raise exception 'VESTI_INVALID_PRESENCE'; end if;
 -- Only a bounded appearance snapshot is shared, never a private document.
 safe_appearance:=jsonb_build_object('preset',p_appearance->'preset','manual',p_appearance->'manual',
  'shape',p_appearance->'shape','height',p_appearance->'height','effect',p_appearance->'effect','pin',p_appearance->'pin');
 if p_join then
  insert into public.vesti_park_presence(user_id,session_id,x,z,yaw,moving,appearance,wave_at,seen_at)
   values(uid,p_session,p_x,p_z,p_yaw,p_moving,safe_appearance,null,ts)
   on conflict(user_id) do update set session_id=excluded.session_id,x=excluded.x,z=excluded.z,yaw=excluded.yaw,
    moving=excluded.moving,appearance=excluded.appearance,wave_at=null,seen_at=excluded.seen_at;
 else
  if not exists(select 1 from public.vesti_park_presence where user_id=uid and session_id=p_session) then
   raise exception 'VESTI_PARK_SESSION_REPLACED';
  end if;
  update public.vesti_park_presence set x=p_x,z=p_z,yaw=p_yaw,moving=p_moving,seen_at=ts,
   wave_at=case when p_wave and (wave_at is null or wave_at<ts-interval '2 seconds') then ts else wave_at end
   where user_id=uid and session_id=p_session and seen_at<=ts-interval '350 milliseconds';
 end if;
 select coalesce(jsonb_agg(to_jsonb(v)),'[]'::jsonb) into peers from (
  select p.code,p.nickname,s.x,s.z,s.yaw,s.moving,s.appearance,
   case when s.wave_at>ts-interval '2 seconds' then extract(epoch from s.wave_at)*1000 else null end as wave
   from public.vesti_friend_links l
   join public.vesti_park_presence s on s.user_id=case when l.a=uid then l.b else l.a end
   join public.vesti_social_profiles p on p.user_id=s.user_id
   where uid in(l.a,l.b) and l.state='accepted' and s.seen_at>ts-interval '12 seconds'
   order by (s.x-p_x)^2+(s.z-p_z)^2,p.code limit 12
 ) v;
 return peers;
end $$;

create or replace function public.vesti_park_leave(p_owner uuid,p_session uuid) returns void
language plpgsql security definer set search_path='' as $$
begin
 if auth.uid() is null or auth.uid() is distinct from p_owner then raise exception 'VESTI_ACCOUNT_MISMATCH' using errcode='42501'; end if;
 delete from public.vesti_park_presence where user_id=p_owner and session_id=p_session;
end $$;
revoke all on function public.vesti_social_list(uuid),public.vesti_social_change(uuid,text,text),
 public.vesti_park_tick(uuid,uuid,boolean,double precision,double precision,double precision,boolean,boolean,jsonb),
 public.vesti_park_leave(uuid,uuid) from public,anon,authenticated;
grant execute on function public.vesti_social_list(uuid),public.vesti_social_change(uuid,text,text),
 public.vesti_park_tick(uuid,uuid,boolean,double precision,double precision,double precision,boolean,boolean,jsonb),
 public.vesti_park_leave(uuid,uuid) to authenticated;
commit;
