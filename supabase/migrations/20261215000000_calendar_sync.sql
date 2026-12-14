-- LevelApp training calendar: phone calendar feed + push reminders.
-- No accounts yet: each phone has a random 256-bit secret; only its SHA-256 hash is stored.
-- RLS is on with no policies, so the public anon key can read or write nothing here;
-- only the Edge Functions (service role) touch these tables.

create table if not exists public.calendar_feeds (
  id uuid primary key default gen_random_uuid(),
  secret_hash text not null unique check (secret_hash ~ '^[0-9a-f]{64}$'),
  ics text not null default '',
  privacy text not null default 'full' check (privacy in ('full', 'minimal')),
  push jsonb,
  -- Filled in by the accounts project later; null = a device-only feed.
  owner_id uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.push_jobs (
  id bigint generated always as identity primary key,
  feed_id uuid not null references public.calendar_feeds(id) on delete cascade,
  fire_at timestamptz not null,
  title text not null,
  body text not null,
  url text not null,
  start_url text,
  tag text,
  sent_at timestamptz
);
create index if not exists push_jobs_due on public.push_jobs (fire_at) where sent_at is null;
create index if not exists push_jobs_feed on public.push_jobs (feed_id);

alter table public.calendar_feeds enable row level security;
alter table public.push_jobs enable row level security;
revoke all on public.calendar_feeds, public.push_jobs from anon, authenticated;

-- Sent reminders are kept a week, then cleaned up.
create or replace function public.levelapp_cleanup() returns void language sql security definer set search_path = public as $$
  delete from push_jobs where sent_at < now() - interval '7 days';
$$;
revoke all on function public.levelapp_cleanup() from public, anon, authenticated;

-- Every minute: call send-reminders. The project URL and the cron secret live in Vault
-- (added by the setup workflow), so no secret is written in this file.
create extension if not exists pg_cron;
create extension if not exists pg_net;

select cron.unschedule(jobname) from cron.job where jobname in ('levelapp-send-reminders', 'levelapp-cleanup');

select cron.schedule('levelapp-send-reminders', '* * * * *', $$
  select net.http_post(
    url := (select decrypted_secret from vault.decrypted_secrets where name = 'levelapp_project_url') || '/functions/v1/send-reminders',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer ' || (select decrypted_secret from vault.decrypted_secrets where name = 'levelapp_cron_secret')
    ),
    body := '{}'::jsonb,
    timeout_milliseconds := 30000
  )
  where exists (select 1 from push_jobs where sent_at is null and fire_at <= now());
$$);

select cron.schedule('levelapp-cleanup', '17 3 * * *', $$ select public.levelapp_cleanup(); $$);
