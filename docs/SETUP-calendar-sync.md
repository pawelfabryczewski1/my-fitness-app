# Setup: phone calendar feed and push reminders (Supabase)

The in-app calendar and the one-off `.ics` export work without any of this. These steps turn on the
**subscription link** (Google, Apple, Outlook Calendar stay up to date) and **push reminders**.
It takes about 10 minutes and costs nothing on Supabase's free plan.

## 1. Create the Supabase project
1. Sign up at [supabase.com](https://supabase.com) and click **New project**.
2. Name: `levelapp`. Region: **Central EU (Frankfurt)**. Pick any database password (you won't need it here). Plan: Free.
3. When it's ready, copy the **project ref**: the part before `.supabase.co` in the Project URL
   (Project Settings → General → Project ID). Example: `abcdefghijklmnopqrst`.

## 2. Create an access token
1. Open [Account → Access Tokens](https://supabase.com/dashboard/account/tokens) and click **Generate new token**.
2. Name it `github-deploy` and copy the token (you only see it once).

## 3. Give both to GitHub
In the repository: **Settings → Secrets and variables → Actions**.
1. **Secrets** tab → **New repository secret**: name `SUPABASE_ACCESS_TOKEN`, value = the token.
2. **Variables** tab → **New repository variable**: name `SUPABASE_PROJECT_REF`, value = the project ref.

## 4. Deploy
1. **Actions → Deploy calendar sync to Supabase → Run workflow.** It creates the tables, the every-minute
   reminder job, the push keys, and deploys three Edge Functions. It runs again by itself whenever `supabase/` changes.
2. **Actions → Test and deploy to GitHub Pages → Run workflow.** This rebuilds the app with the sync address.

## 5. Turn it on in the app
Open LevelApp, tap **Update** when the banner shows, then **Settings → Phone calendar & reminders → Turn on phone calendar sync**.
Then **Add to Apple Calendar** (or Google / Outlook) and, for reminders, **Turn on push reminders**
(on iPhone the app must be opened from the Home Screen icon).

## What runs where
| Piece | Where | What it does |
| --- | --- | --- |
| `calendar-sync` function | Supabase Edge Functions | Receives the phone's schedule (already formatted as iCalendar) and reminder times. Auth: the feed secret. |
| `calendar-feed` function | Supabase Edge Functions | Serves `…/calendar-feed/<secret>.ics` to calendar apps. 410 after a reset. |
| `send-reminders` function | Supabase Edge Functions | Called every minute by `pg_cron`; sends due reminders with Web Push (VAPID). |
| `calendar_feeds`, `push_jobs` | Postgres | RLS on, no policies: nothing is readable with the public key. Only the secret's SHA-256 hash is stored. |

Secrets the workflow sets on Supabase: `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT` (made once),
`CRON_SECRET` (new on each deploy, also stored in Vault for pg_cron), `ALLOWED_ORIGINS`.

## Good to know
- **Free plan pausing:** Supabase pauses a free project after 7 days without activity. Calendar apps polling the
  feed should keep it awake; if it does pause, the feed and pushes stop until you press **Restore** in the dashboard.
- **Refresh lag is the calendar app's, not ours:** Apple Calendar on the iPhone can refresh every 5–15 minutes;
  Google refreshes subscriptions about every 8–24 hours and can't be forced.
- **Resetting the link** (Settings) deletes the old feed: anyone with the old link sees nothing.
- **Accounts later:** `calendar_feeds.owner_id` is ready for the accounts project to attach feeds to users.

## Troubleshooting
- *Settings says "Live sync isn't set up on this copy of the app yet":* step 4.2 didn't run after the variable was set.
- *"Couldn't reach the server":* check **Actions → Deploy calendar sync** succeeded, and the project isn't paused.
- *Push test never arrives on iPhone:* the app must be on the Home Screen (iOS 16.4+), notifications allowed
  (Settings → Notifications → LevelApp), and Focus modes can hold them back.
