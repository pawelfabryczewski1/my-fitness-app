# Setup: AI coach

The **Coach** tab works without any setup:
- **Plan**: today's session and a weekly plan made on the phone from the coach rules (no AI, offline).
- **Ask AI → Copy to a free chat**: copies the coach prompt with your profile, calendar, training log and
  exercise list filled in. Paste it into a free [Claude](https://claude.ai/new) or [ChatGPT](https://chatgpt.com/) chat,
  then paste the JSON answer back under **Paste a plan back** to save it as a workout or put it on your calendar.
  The full exercise list is long (about 20k tokens); if a chat refuses it, untick *Send my exercise list* in the profile.

The **in-app chat** uses Google Gemini's free tier through the Supabase project you already set up for calendar sync
(docs/SETUP-calendar-sync.md). It costs nothing; the free tier has small daily limits, and Google may use
free-tier chats to improve its products.

## Turn on the in-app chat (5 minutes)
1. Open [Google AI Studio → API keys](https://aistudio.google.com/app/apikey) and click **Create API key** (free tier, no billing needed).
2. In GitHub: **Settings → Secrets and variables → Actions → Secrets → New repository secret**:
   - `GEMINI_API_KEY` = the key.
   - `COACH_ACCESS_CODE` = any word (recommended). The app is public, so this stops strangers using your quota.
     Type the same word in the app under **Coach → Ask AI → Coach access code**.
3. Optional **Variables**: `GEMINI_MODEL` (default `gemini-3.5-flash`; pick one that has free quota on
   [aistudio.google.com/rate-limit](https://aistudio.google.com/rate-limit)), `COACH_DAILY_LIMIT` (per phone, default 25),
   `COACH_GLOBAL_DAILY_LIMIT` (whole project, default 200).
4. **Actions → Deploy calendar sync and coach to Supabase → Run workflow.**
5. In the app: **Coach → Ask AI**, accept the Gemini notice, and send a message.

## How it works
| Piece | Where | What it does |
| --- | --- | --- |
| `coach` function | Supabase Edge Functions | Adds the coach system prompt to the app's context blocks and chat, calls Gemini. The key never reaches the phone. |
| `coach_usage` + `coach_take()` | Postgres | Counts messages per phone (hash of its secret) and per day. RLS on, no policies. |
| Chat history | Phone (localStorage) | Last 60 messages. Not on the server. |

## Troubleshooting
- *"isn't set up on this copy of the app yet"*: calendar sync isn't deployed (no `SUPABASE_PROJECT_REF`), or `GEMINI_API_KEY` is missing; rerun the workflow.
- *"Gemini's free quota is used up"*: wait (quota resets daily at Pacific midnight) or set `GEMINI_MODEL` to another free model.
- *"Gemini said: … not found"*: the model name changed; set `GEMINI_MODEL` from the AI Studio list.
- *"could not check today's message count"* (before: "usage check failed"): the server can't use its database. The reason is in Supabase → Edge Functions → coach → Logs (a line starting with `coach_take:`). `permission denied` means `20261227000000_service_role_grants.sql` hasn't run: rerun the workflow.
