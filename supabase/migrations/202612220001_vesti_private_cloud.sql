-- Vesti cloud v1. Apply in the project's SQL Editor or via Supabase migrations.
-- No user-provided email or Google token identifies a row. auth.uid() is the
-- authenticated subject supplied by Supabase; every request also checks the
-- expected session owner so a client switching accounts cannot misroute drafts.
begin;
create table if not exists public.vesti_documents (
  user_id uuid primary key references auth.users(id) on delete cascade,
  revision bigint not null check (revision > 0),
  document jsonb not null check (jsonb_typeof(document) = 'object'),
  updated_at timestamptz not null default now()
);
create table if not exists public.vesti_photos (
  user_id uuid not null references auth.users(id) on delete cascade,
  photo_id text not null check (char_length(photo_id) between 1 and 128),
  data_uri text not null check (char_length(data_uri) <= 2200000),
  staged_at timestamptz not null default now(),
  primary key (user_id, photo_id)
);
alter table public.vesti_documents enable row level security;
alter table public.vesti_photos enable row level security;
revoke all on public.vesti_documents, public.vesti_photos from public, anon, authenticated;
grant select on public.vesti_documents, public.vesti_photos to authenticated;
drop policy if exists vesti_document_owner_read on public.vesti_documents;
create policy vesti_document_owner_read on public.vesti_documents for select to authenticated
  using ((select auth.uid()) = user_id);
drop policy if exists vesti_photo_owner_read on public.vesti_photos;
create policy vesti_photo_owner_read on public.vesti_photos for select to authenticated
  using ((select auth.uid()) = user_id);

-- Stage one immutable photograph at a time. This avoids sending all image
-- bytes on every save, and avoids large migration requests. Stages are private;
-- orphan stages older than a day are cleaned by later successful commits.
create or replace function public.vesti_stage_photo(p_owner uuid, p_photo_id text, p_data_uri text)
returns void language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := auth.uid(); v_count bigint; v_bytes bigint;
begin
  if v_uid is null or v_uid is distinct from p_owner then
    raise exception 'VESTI_ACCOUNT_MISMATCH' using errcode = '42501';
  end if;
  if p_photo_id is null or char_length(p_photo_id) not between 1 and 128
    or p_data_uri is null or char_length(p_data_uri) > 2200000
    or p_data_uri !~* '^data:image/(jpeg|jpg|png|webp|gif|avif|bmp|heic|heif);base64,[A-Za-z0-9+/]+={0,2}$' then
    raise exception 'VESTI_INVALID_PHOTO' using errcode = '22023';
  end if;
  -- Bound storage and serialize uploads/commits for each account. Orphans from
  -- interrupted uploads are never exposed to other users.
  perform pg_advisory_xact_lock(hashtextextended(v_uid::text,0));
  delete from public.vesti_photos p where p.user_id=v_uid and p.staged_at < now()-interval '1 day'
    and not exists(select 1 from public.vesti_documents d where d.user_id=v_uid and (d.document->'photoIds') ? p.photo_id);
  -- An existing immutable photo can be referenced again without consuming quota.
  if not exists(select 1 from public.vesti_photos where user_id=v_uid and photo_id=p_photo_id) then
    select count(*),coalesce(sum(octet_length(data_uri)),0) into v_count,v_bytes from public.vesti_photos where user_id=v_uid;
    if v_count >= 250 or v_bytes+octet_length(p_data_uri)>104857600 then
      raise exception 'VESTI_ACCOUNT_QUOTA' using errcode='22023';
    end if;
  end if;
  insert into public.vesti_photos(user_id, photo_id, data_uri)
    values (v_uid, p_photo_id, p_data_uri)
    on conflict (user_id, photo_id) do update set staged_at = now()
    where public.vesti_photos.data_uri = excluded.data_uri;
  if not found then raise exception 'VESTI_PHOTO_COLLISION' using errcode = '23505'; end if;
end;
$$;

-- Compare-and-swap; no grants for direct INSERT/UPDATE/DELETE to clients.
-- p_expected = -1 means "create only if this account has no document".
create or replace function public.vesti_commit_document(p_owner uuid, p_expected bigint, p_document jsonb)
returns bigint language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_revision bigint;
  v_new_revision bigint;
  v_old_document jsonb;
  v_ids text[];
  v_refs text[];
  v_old_ids text[];
begin
  if v_uid is null or v_uid is distinct from p_owner then
    raise exception 'VESTI_ACCOUNT_MISMATCH' using errcode = '42501';
  end if;
  if p_expected is null or p_expected < -1 or p_document is null
    or jsonb_typeof(p_document) is distinct from 'object'
    or octet_length(p_document::text) > 2097152
    or p_document->'schemaVersion' is distinct from '1'::jsonb
    or jsonb_typeof(p_document->'wardrobe') is distinct from 'array'
    or jsonb_typeof(p_document->'looks') is distinct from 'array'
    or jsonb_typeof(p_document->'avatarSettings') is distinct from 'object'
    or jsonb_typeof(p_document->'recovery') is distinct from 'array'
    or jsonb_typeof(p_document->'photoIds') is distinct from 'array'
    or p_document ? 'photos' or p_document ? 'revision' then
    raise exception 'VESTI_INVALID_DOCUMENT' using errcode = '22023';
  end if;
  if exists(select 1 from jsonb_array_elements(p_document->'photoIds') x
    where jsonb_typeof(x) <> 'string' or char_length(x #>> '{}') not between 1 and 128) then
    raise exception 'VESTI_INVALID_MANIFEST' using errcode = '22023';
  end if;
  if exists(select 1 from jsonb_array_elements(p_document->'looks') x
    where jsonb_typeof(x->'items') is distinct from 'array') then
    raise exception 'VESTI_INVALID_LOOK' using errcode = '22023';
  end if;
  select coalesce(array_agg(id order by id), array[]::text[]) into v_ids
    from jsonb_array_elements_text(p_document->'photoIds') ids(id);
  select coalesce(array_agg(distinct id order by id), array[]::text[]) into v_refs from (
    select x->>'photoId' as id from jsonb_array_elements(p_document->'wardrobe') x
    union all
    select item->>'photoId' as id from jsonb_array_elements(p_document->'looks') l
      cross join lateral jsonb_array_elements(l->'items') item
  ) refs where id is not null;
  if v_ids is distinct from v_refs then raise exception 'VESTI_INVALID_MANIFEST' using errcode = '22023'; end if;

  perform pg_advisory_xact_lock(hashtextextended(v_uid::text,0));
  select revision, document into v_revision, v_old_document from public.vesti_documents
    where user_id = v_uid for update;
  if (v_revision is null and p_expected <> -1) or (v_revision is not null and v_revision <> p_expected) then
    raise exception 'VESTI_CONFLICT' using errcode = '40001';
  end if;
  if exists(select 1 from unnest(v_ids) ids(id)
    where not exists(select 1 from public.vesti_photos p where p.user_id = v_uid and p.photo_id = ids.id)) then
    raise exception 'VESTI_MISSING_PHOTO' using errcode = '22023';
  end if;
  if v_revision is null then
    insert into public.vesti_documents(user_id,revision,document) values(v_uid,1,p_document)
      on conflict (user_id) do nothing returning revision into v_new_revision;
    if v_new_revision is null then raise exception 'VESTI_CONFLICT' using errcode = '40001'; end if;
  else
    update public.vesti_documents set document=p_document,revision=v_revision+1,updated_at=now()
      where user_id=v_uid returning revision into v_new_revision;
  end if;
  select coalesce(array_agg(id),array[]::text[]) into v_old_ids
    from jsonb_array_elements_text(coalesce(v_old_document->'photoIds','[]'::jsonb)) ids(id);
  delete from public.vesti_photos where user_id=v_uid and not (photo_id=any(v_ids))
    and (photo_id=any(v_old_ids) or staged_at < now() - interval '1 day');
  return v_new_revision;
end;
$$;
revoke all on function public.vesti_stage_photo(uuid,text,text) from public, anon, authenticated;
revoke all on function public.vesti_commit_document(uuid,bigint,jsonb) from public, anon, authenticated;
grant execute on function public.vesti_stage_photo(uuid,text,text) to authenticated;
grant execute on function public.vesti_commit_document(uuid,bigint,jsonb) to authenticated;
commit;
