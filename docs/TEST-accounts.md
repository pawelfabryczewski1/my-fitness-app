# Manual test checklist: user accounts

Automated: `tests/access.test.ts` (UI rules, input checks) and `tests/accessDb.test.ts` (30 database security
tests on PostgreSQL: escalation, other users' data, suspension, session revocation, lockout, MFA, registration
modes, invitations, audit log, custom roles). Do these on the deployed app once accounts are on.

## Authentication
- [ ] Super Admin invitation email arrives; the link opens the app, asks for a password, then the app opens.
- [ ] Sign out, sign in again. Wrong password 5× → "Too many failed sign-ins"; works again after 15 min.
- [ ] Forgot password → email → new password works; old one doesn't.
- [ ] Account → Security → turn on two-step verification; next sign-in asks for the code.
- [ ] Registration (set Access settings → Registration to Open): form needs both boxes; confirmation email; account active.
- [ ] Approval mode: confirmed account shows "Waiting for approval" until approved in User management.

## Roles
- [ ] Invite one account per role. Viewer: no Calendar/Coach/History tabs, workouts read-only, no Start.
- [ ] Standard user: trains as before; no Administration in Settings; /admin/users shows "no access".
- [ ] Coach: Content administration in Settings (media library, explainer editing); no Administration.
- [ ] Administrator: can't pick Administrator or Super Admin roles; can't change the Super Admin.
- [ ] Custom role: create, assign, untick a permission → the user loses it without signing out.

## Administration
- [ ] Search, filter (role, status, dates, activity), sort and page the user table; bulk suspend/reactivate.
- [ ] Suspend → the user's phone is signed out within 15 minutes (immediately for server data); reactivate.
- [ ] Revoke sessions, resend and cancel invitations, password reset, delete (type the email).
- [ ] Audit log shows each of the above, including denied attempts; CSV export opens in Excel.

## Regression
- [ ] Library, workouts, journeys, calendar, coach, media and history work as before, also offline.
- [ ] Without `ACCOUNTS_ENABLED`, the app has no sign-in and Admin mode works as before.
