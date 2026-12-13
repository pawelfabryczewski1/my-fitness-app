# Spec: User Access Management (multi-user, admin approval)

Status: **parked**. Pawel asked on 2026-12-13 to put this on the to-do list without starting. The first step, when it is picked up, is an architecture proposal; no code until Pawel confirms it.

Pawel's request, kept as written:

## Backend & architecture
- Propose a managed backend with auth + database + storage. Default suggestion is **Supabase** (Postgres, Row Level Security, Auth, Storage); compare it briefly with Firebase.
- Keep the app **offline-capable at the gym**: local IndexedDB cache with sync when online. Workouts must still run with no connection.
- Migrate my existing local data (exercises, workouts, journeys, history, theme) into my admin account without loss.

## Roles
- **Admin** (me): manages users, the global exercise library, and preconfigured workouts/journeys.
- **User**: uses global content and manages their own private content.
- Enforce permissions **on the server** (RLS policies or security rules), not only in the UI.

## Sign-up & approval flow
1. User signs up with email + password, or a magic link / Google sign-in (propose which). Email verification is required.
2. The new account gets status **Pending**. The user sees a friendly "Waiting for approval" screen and can't access app content.
3. I get notified (in-app admin badge, optionally an email) and can **Approve / Reject**, with an optional message.
4. Later I can **Suspend / Reactivate / Delete** a user. Account statuses: pending, active, rejected, suspended.
5. The user is informed of the decision by email and in the app.

## Content access
- **Global content** (created by admin): exercise library, preconfigured workouts, and journey templates. These are read-only for users, who can **duplicate** them into their own space to customize.
- **Personal content**: each user creates, edits and deletes their own workouts, journeys and history. It's private to them, and I as admin don't edit it.
- Data model: add `ownerId` and `visibility` (`global` | `private`) to exercises, workouts and journeys, plus a `profiles` table (name, role, status, createdAt, lastActiveAt) and per-user settings (theme, units, sounds).

## Exercise requests
- Users can **request a new exercise**: name, description, category/equipment/muscles, optional link or media upload, and a reason.
- Request statuses: submitted, in review, approved, rejected. Users see their requests and statuses.
- Admin review queue: approve (creates or edits the exercise in the global library, then publishes it to everyone), edit before approving, merge into an existing exercise as an alias, or reject with a comment.
- Optional for now: users can add **private custom exercises** to use immediately while the request is pending.

## Admin panel (inside the app, admin-only routes)
- Users list with filters by status, plus approve/reject/suspend actions and a pending-count badge.
- Exercise requests queue.
- Management of global exercises, workouts and journey templates.

## Security & privacy
- Secure session handling, password reset, rate limiting on sign-up and requests, and validation of all inputs and uploaded media (type and size limits).
- Users can delete their account and data (GDPR-friendly), and I can export a user's data on request.
- No secrets in the client, and environment config documented.

## Constraints
- No monetization, payments or subscriptions at this stage, but nothing in the design should block adding them later.

## Deliverables
Architecture proposal, then DB schema + migrations + security policies, auth screens (sign up, sign in, pending, reset password), admin panel, request flow, a local → cloud data migration script, a setup guide (env variables, deploy steps), and a manual test checklist covering each role and status.

## Notes for whoever picks this up
- Already in place that will help: every table has SyncMeta (`id`, `createdAt`, `updatedAt`, `deletedAt` soft delete), ids are ULIDs (safe to create offline), built-in exercises have stable `ex_<slug>` ids, and the backup file (Settings → Backup) already holds all data, so it can feed the local → cloud migration.
- The app is hosted on GitHub Pages (static), so the backend must be a separate managed service; only the public anon key may live in the client.
