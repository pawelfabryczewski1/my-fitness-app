-- What the Edge Functions (service role) need, granted by name. Supabase used to give the service
-- role these rights on every new table and function; newer projects no longer do, and the coach then
-- answers "usage check failed". Nothing changes for anon and authenticated: they still get nothing here.
-- Safe to run on every deploy.
grant usage on schema public to service_role;

-- coach
grant execute on function public.coach_take(text, int, int) to service_role;

-- calendar-sync, calendar-feed, send-reminders
grant select, insert, update, delete on public.calendar_feeds, public.push_jobs to service_role;
