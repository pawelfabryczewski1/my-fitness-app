-- Your data in your account: workouts, history, journeys, calendar, challenges, settings and photos,
-- so that every browser you sign in to shows the same (DECISIONS.md D164).
--
--   * One row per record. The app keeps its own copy and works offline; this is what the copies meet in.
--   * Nobody but the owner can read or change it: no table rights at all, only the functions below, and
--     they take the user from the sign-in token. Administrators have no way in either.
--   * Every change gets the next number (`rev`) of that person, handed out under a lock, so "everything after
--     number N" never misses one. A change names the number it was based on; if the record moved on in the
--     meantime it is refused, and the app fetches, merges and sends again. Nothing is overwritten unseen.
--   * Limits keep one account from filling the free database: 1 MB a record, 6 MB a photo, 80 MB in all.
--
-- Safe to run on every deploy.

create table if not exists public.user_sync (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  rev bigint not null default 0,
  bytes bigint not null default 0
);

create table if not exists public.user_records (
  user_id uuid not null references public.profiles(id) on delete cascade,
  store text not null check (store ~ '^[a-zA-Z]{1,40}$'),
  id text not null check (length(id) between 1 and 200),
  -- null = deleted; the row stays so that other browsers hear about it.
  data jsonb,
  rev bigint not null,
  bytes int not null default 0,
  updated_at timestamptz not null default now(),
  primary key (user_id, store, id)
);
create unique index if not exists user_records_rev on public.user_records (user_id, rev);

alter table public.user_sync enable row level security;
alter table public.user_records enable row level security;
revoke all on public.user_sync, public.user_records from public, anon, authenticated;

/** Records changed after p_after, oldest change first, about 2 MB at a time. Photos come without their contents. */
create or replace function public.sync_pull(p_after bigint default 0) returns jsonb
language plpgsql stable security definer set search_path = public, pg_temp as $$
declare rows jsonb; last bigint; head bigint;
begin
  if not is_active_user() then raise exception 'Not signed in.' using errcode = '42501'; end if;
  with part as (
    select r.store, r.id, r.rev, r.data - 'b64' as data,
           sum(case when r.store = 'media' then 300 else r.bytes + 100 end) over (order by r.rev) as total,
           row_number() over (order by r.rev) as n
    from (select * from user_records where user_id = auth.uid() and rev > p_after order by rev limit 2000) r
  )
  select coalesce(jsonb_agg(jsonb_build_object('s', store, 'i', id, 'r', rev, 'd', data) order by rev), '[]'), max(rev)
    into rows, last from part where n = 1 or total <= 2000000;
  select max(rev) into head from user_records where user_id = auth.uid();
  return jsonb_build_object('rows', rows, 'last', coalesce(last, p_after), 'head', coalesce(head, 0));
end $$;

/** One photo with its contents. */
create or replace function public.sync_file(p_id text) returns jsonb
language plpgsql stable security definer set search_path = public, pg_temp as $$
begin
  if not is_active_user() then raise exception 'Not signed in.' using errcode = '42501'; end if;
  return (select data from user_records where user_id = auth.uid() and store = 'media' and id = p_id);
end $$;

/** Saves changes: [{s: store, i: id, d: data or null, b: the number it was based on, 0 = new}]. */
create or replace function public.sync_push(p_rows jsonb) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  me uuid := auth.uid();
  head user_sync;
  x jsonb;
  d jsonb;
  has user_records;
  size int;
  before bigint;
  done jsonb := '[]';
  stale jsonb := '[]';
  refused jsonb := '[]';
  is_full boolean := false;
begin
  if not is_active_user() then raise exception 'Not signed in.' using errcode = '42501'; end if;
  if jsonb_typeof(p_rows) is distinct from 'array' or jsonb_array_length(p_rows) > 1000 then
    raise exception 'Not a list of at most 1000 records.' using errcode = '22023';
  end if;
  insert into user_sync (user_id) values (me) on conflict do nothing;
  select * into head from user_sync where user_id = me for update;
  before := head.rev;

  for x in select value from jsonb_array_elements(p_rows) loop
    d := case when jsonb_typeof(x -> 'd') = 'object' then x -> 'd' end;
    size := coalesce(octet_length(d::text), 0);
    has := null;
    select * into has from user_records where user_id = me and store = x ->> 's' and id = x ->> 'i';
    if coalesce(has.rev, 0) <> coalesce((x ->> 'b')::bigint, 0) then
      stale := stale || jsonb_build_array(jsonb_build_object('s', x -> 's', 'i', x -> 'i'));
      continue;
    end if;
    if size > (case when x ->> 's' = 'media' then 6000000 else 1000000 end) then
      refused := refused || jsonb_build_array(jsonb_build_object('s', x -> 's', 'i', x -> 'i'));
      continue;
    end if;
    -- Making room always works, also when the account is full.
    if size > coalesce(has.bytes, 0) and head.bytes + size - coalesce(has.bytes, 0) > 80000000 then
      is_full := true;
      refused := refused || jsonb_build_array(jsonb_build_object('s', x -> 's', 'i', x -> 'i'));
      continue;
    end if;
    head.rev := head.rev + 1;
    head.bytes := head.bytes + size - coalesce(has.bytes, 0);
    insert into user_records (user_id, store, id, data, rev, bytes) values (me, x ->> 's', x ->> 'i', d, head.rev, size)
      on conflict (user_id, store, id) do update set data = excluded.data, rev = excluded.rev, bytes = excluded.bytes, updated_at = now();
    done := done || jsonb_build_array(jsonb_build_object('s', x -> 's', 'i', x -> 'i', 'r', head.rev));
  end loop;

  update user_sync set rev = head.rev, bytes = head.bytes where user_id = me;
  return jsonb_build_object('before', before, 'head', head.rev, 'done', done, 'stale', stale, 'refused', refused, 'full', is_full);
end $$;

-- "Download my data" now includes all of this (photos by name only).
create or replace function public.export_my_data() returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if auth.uid() is null then return null; end if;
  perform _audit('privacy.export', auth.uid(), null, null);
  return jsonb_build_object(
    'exported_at', now(),
    'profile', (select to_jsonb(p) - 'failed_logins' - 'locked_until' from profiles p where id = auth.uid()),
    'preferences', (select to_jsonb(u) from user_preferences u where user_id = auth.uid()),
    'training_summary', (select data from training_summaries where user_id = auth.uid()),
    'records', (select coalesce(jsonb_object_agg(store, list), '{}') from (
        select store, jsonb_agg(jsonb_build_object('id', id, 'data', data - 'b64') order by rev) as list
        from user_records where user_id = auth.uid() and data is not null group by store) s),
    'privacy_requests', (select coalesce(jsonb_agg(to_jsonb(r)), '[]') from privacy_requests r where user_id = auth.uid()),
    'sessions', (select coalesce(jsonb_agg(to_jsonb(s)), '[]') from my_sessions() s),
    'activity', (select coalesce(jsonb_agg(jsonb_build_object('at', at, 'action', action, 'result', result) order by at desc), '[]')
                 from (select * from audit_logs where target_id = auth.uid() or actor_id = auth.uid() order by at desc limit 500) a));
end $$;

revoke all on function public.sync_pull(bigint), public.sync_file(text), public.sync_push(jsonb), public.export_my_data() from public, anon, authenticated;
grant execute on function public.sync_pull(bigint), public.sync_file(text), public.sync_push(jsonb), public.export_my_data() to authenticated;
