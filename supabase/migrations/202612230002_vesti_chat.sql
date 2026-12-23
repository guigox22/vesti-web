-- Private text chat, restricted to currently accepted friendships.
begin;
create table if not exists public.vesti_chat_messages (
 id bigint generated always as identity primary key,
 sender uuid not null references public.vesti_social_profiles(user_id) on delete cascade,
 recipient uuid not null references public.vesti_social_profiles(user_id) on delete cascade,
 body text not null check(char_length(body) between 1 and 300 and body !~ '[[:cntrl:]]'),
 sent_at timestamptz not null default clock_timestamp(),
 check(sender<>recipient)
);
create index if not exists vesti_chat_pair_time on public.vesti_chat_messages(sender,recipient,id desc);
create index if not exists vesti_chat_sender_time on public.vesti_chat_messages(sender,sent_at desc);
alter table public.vesti_chat_messages enable row level security;
revoke all on public.vesti_chat_messages from public,anon,authenticated;
create or replace function public.vesti_chat_list(p_owner uuid,p_code text) returns jsonb
language plpgsql security definer set search_path='' as $$
declare uid uuid:=auth.uid(); peer uuid; history jsonb;
begin
 if uid is null or uid is distinct from p_owner then raise exception 'VESTI_ACCOUNT_MISMATCH' using errcode='42501';end if;
 select user_id into peer from public.vesti_social_profiles where code=upper(trim(p_code));
 if peer is null or not exists(select 1 from public.vesti_friend_links where a=least(uid,peer) and b=greatest(uid,peer) and state='accepted') then raise exception 'VESTI_CHAT_UNAVAILABLE';end if;
 select coalesce(jsonb_agg(jsonb_build_object('id',v.id::text,'mine',v.sender=uid,'body',v.body,'at',v.sent_at) order by v.id),'[]'::jsonb) into history
 from (select id,sender,body,sent_at from public.vesti_chat_messages where (sender=uid and recipient=peer) or (sender=peer and recipient=uid) order by id desc limit 50) v;
 return history;
end $$;
create or replace function public.vesti_chat_send(p_owner uuid,p_code text,p_body text) returns jsonb
language plpgsql security definer set search_path='' as $$
declare uid uuid:=auth.uid();peer uuid;msg text:=trim(p_body);ts timestamptz:=clock_timestamp();
begin
 if uid is null or uid is distinct from p_owner then raise exception 'VESTI_ACCOUNT_MISMATCH' using errcode='42501';end if;
 if msg is null or char_length(msg) not between 1 and 300 or msg ~ '[[:cntrl:]]' then raise exception 'VESTI_INVALID_MESSAGE';end if;
 select user_id into peer from public.vesti_social_profiles where code=upper(trim(p_code));
 if peer is null or uid=peer then raise exception 'VESTI_CHAT_UNAVAILABLE';end if;
 perform pg_advisory_xact_lock(hashtextextended(least(uid,peer)::text,721));
 perform pg_advisory_xact_lock(hashtextextended(greatest(uid,peer)::text,721));
 if not exists(select 1 from public.vesti_friend_links where a=least(uid,peer) and b=greatest(uid,peer) and state='accepted') then raise exception 'VESTI_CHAT_UNAVAILABLE';end if;
 if exists(select 1 from public.vesti_chat_messages where sender=uid and sent_at>ts-interval '1 second')
 or (select count(*) from public.vesti_chat_messages where sender=uid and sent_at>ts-interval '1 minute')>=30 then raise exception 'VESTI_CHAT_SLOW';end if;
 insert into public.vesti_chat_messages(sender,recipient,body,sent_at) values(uid,peer,msg,ts);
 return public.vesti_chat_list(uid,p_code);
end $$;
revoke all on function public.vesti_chat_list(uuid,text),public.vesti_chat_send(uuid,text,text) from public,anon,authenticated;
grant execute on function public.vesti_chat_list(uuid,text),public.vesti_chat_send(uuid,text,text) to authenticated;
commit;
