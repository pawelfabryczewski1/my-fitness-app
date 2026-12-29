# Test: your data in your account (D164)

1. On your phone, open the app twice (the second time it is the new version). Settings → **Saved in your account** says *Everything is saved*.
2. Sign in with a private window on a computer. Your history, workouts, theme and picture style are there after a moment.
3. Change the theme on the computer. Switch to another app on the phone and back: the phone has it too.
4. Turn on flight mode on the phone, finish a short workout, save it. Settings says there is no connection. Turn flight mode off: a few seconds later it says *Everything is saved*, and the workout is on the computer.
5. If both had settings of their own, the app asks once which to keep.
6. On the computer: **Sign out and clear this browser**. Sign in again: everything comes back.

Automatic: `tests/accountSync.test.ts` (browsers), `tests/syncDb.test.ts` (real PostgreSQL, needs LEVELAPP_TEST_PG).
