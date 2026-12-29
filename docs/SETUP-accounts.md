# User accounts: setup

LevelApp's user access management (accounts, roles, permissions, invitations, audit log) runs on the
same free Supabase project as calendar sync and the coach. Until you turn it on, the app works
exactly as before: no sign-in, everything on the phone, Admin mode in Settings.

## What you need
- The Supabase project from [SETUP-calendar-sync.md](SETUP-calendar-sync.md) (secret `SUPABASE_ACCESS_TOKEN`, variable `SUPABASE_PROJECT_REF`).
- An email sender. Supabase's built-in email only reaches your project's team members and sends a few
  messages an hour, so invitations to anyone else need your own SMTP: see "Email through Brevo" below.

## Email through Brevo
1. [Brevo → Domains](https://app.brevo.com/senders/domain/list): add `levelapp.uk` and authenticate it (Brevo code,
   DKIM and DMARC records in Cloudflare; set CNAME records to "DNS only").
2. [Brevo → Senders](https://app.brevo.com/senders): add `noreply@levelapp.uk`, name `LevelApp`.
3. [Brevo → SMTP & API](https://app.brevo.com/settings/keys/smtp): generate a **Standard** SMTP key (not an API key).
4. Set the GitHub secrets, then run the Supabase workflow by hand (changing a secret does not start it):

| Secret | Value |
|---|---|
| `SMTP_HOST` | `smtp-relay.brevo.com` |
| `SMTP_PORT` | `587` |
| `SMTP_USER` | the **Login** shown on Brevo's SMTP page (often `...@smtp-brevo.com`, not always your email) |
| `SMTP_PASS` | the SMTP key |
| `SMTP_SENDER` | `noreply@levelapp.uk` |

Good to know: the Free plan sends 300 emails a day with a "Sent with Brevo" label, and Brevo switches off a key
that has sent nothing for 90 days (it warns by email a week before). Keep blocking of unknown IP addresses off for
SMTP keys, because Supabase sends the emails. If an email doesn't arrive, look in Brevo → Transactional → Logs.

## Turn it on (GitHub → Settings → Secrets and variables → Actions)
| Kind | Name | Value |
|---|---|---|
| variable | `ACCOUNTS_ENABLED` | `true` |
| variable | `SUPER_ADMIN_EMAIL` | your email: you are invited as the first Super Admin |
| variable | `SUPABASE_ANON_KEY` | Supabase → Project Settings → API → API Keys → **Publishable key** (`sb_publishable_...`) or the legacy anon key. It is public by design. Never the secret key (`sb_secret_...`) or service_role key: the build refuses a secret key. |
| secret | `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_SENDER` | your email sender (`SMTP_SENDER` = the from address) |
| variable (optional) | `PASSWORD_MIN_LENGTH` | default `10` |
| variable (optional) | `PASSWORD_RULE` | `none`, `letters_digits`, `lower_upper_digits` (default) or `lower_upper_digits_symbols` |

Then run **Actions → Deploy calendar sync and coach to Supabase** and **Test and deploy to GitHub Pages**.
The first one creates the tables, turns on the two Auth hooks, sets the password rules, sign-in URLs and
email sender, deploys the `access` function and emails you the Super Admin invitation. Open the link
on your phone, choose a password, and you are in. Then Settings → Administration.

To turn accounts off again, set `ACCOUNTS_ENABLED` to `false` and rerun the Pages deploy: the app
goes back to no sign-in (the server data stays).

## How it works
| Part | Where | What it does |
|---|---|---|
| Supabase Auth | Supabase | Passwords (hashed by Supabase), email confirmation, invitations, password reset, TOTP two-step verification, sessions |
| `supabase/migrations/20261221000000_access.sql` | Postgres | Profiles, roles, permissions, invitations, audit log, settings; row-level security; checked admin functions; Auth hooks |
| `access_token_hook` | Auth hook | No tokens for suspended, deactivated or locked accounts, or past the session / idle limit |
| `before_user_created_hook` | Auth hook | Registration mode (invitation only / approval / open) and terms acceptance |
| `supabase/functions/access` | Edge Function | Sign-in with lockout after failed attempts; invitations, suspend (with an Auth ban), delete and password reset through the Auth admin API, each after a database permission check |
| `src/access/` | App | Session, permissions cache (works offline at the gym), what each screen needs |

Password rules and email confirmation are Supabase Auth settings, so they change through the variables
above. Registration mode, default role, session length, idle sign-out, MFA by role, lockout and the
inactivity policy change in the app (Administration → Access settings).

## Limits worth knowing
- The exercise library, workouts, journeys, media and history still live on each phone (the app is
  offline-first). Roles decide who sees and uses the editing tools; there is no shared server copy of
  that content yet, so "Coach edits a workout" changes it on the coach's device, shipped to everyone as before.
- Sign-in through the access function counts failed attempts per address. Someone calling Supabase Auth
  directly skips that count but still meets Supabase's own per-address rate limits, and the token hook
  refuses tokens while an address is locked.
- Session length and idle sign-out are enforced by LevelApp's hook and database checks (Supabase's own
  session limits are a paid feature). Access tokens last 15 minutes.
