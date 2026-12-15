-- LevelApp AI coach (Gemini free tier): daily message counts, so one phone or a leaked
-- link can't use up the free quota. Only the hash of each phone's coach secret is stored.
create table if not exists public.coach_usage (
  secret_hash text not null check (secret_hash ~ '^[0-9a-f]{64}$'),
  day date not null default (now() at time zone 'utc')::date,
  count int not null default 0,
  primary key (secret_hash, day)
);
alter table public.coach_usage enable row level security;
revoke all on public.coach_usage from anon, authenticated;

-- Takes one message. Returns how many are left today on this phone,
-- -1 when the phone's limit is reached, -2 when the project's limit is reached.
create or replace function public.coach_take(p_hash text, p_limit int, p_global int) returns int
language plpgsql security definer set search_path = public as $$
declare
  today date := (now() at time zone 'utc')::date;
  used int;
  total int;
begin
  perform pg_advisory_xact_lock(hashtext('levelapp-coach'));
  select coalesce(sum(count), 0) into total from coach_usage where day = today;
  if total >= p_global then return -2; end if;
  insert into coach_usage (secret_hash, day, count) values (p_hash, today, 1)
    on conflict (secret_hash, day) do update set count = coach_usage.count + 1
    where coach_usage.count < p_limit
    returning count into used;
  if used is null then return -1; end if;
  return p_limit - used;
end $$;
revoke all on function public.coach_take(text, int, int) from public, anon, authenticated;

-- Counts older than 30 days are not needed.
select cron.unschedule(jobname) from cron.job where jobname = 'levelapp-coach-cleanup';
select cron.schedule('levelapp-coach-cleanup', '23 3 * * *', $$ delete from public.coach_usage where day < current_date - 30; $$);
