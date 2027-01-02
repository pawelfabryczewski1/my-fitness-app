# Training planner

Train → **Planner** (`/calendar`). It is the calendar of before, grown into a plan for the whole week: LevelApp workouts, training elsewhere, games and busy time together. There is one plan, not two.

The second edition (effort, training load, Review week, four weeks, muscle map) is described in [PLANNER-V2.md](PLANNER-V2.md).

## Using it

- **Week, Month, Day, List.** Tap a day or a **+** to add there. On a tablet or PC the week is a board with Any time, before noon and after noon. On a phone it is a strip of days with the chosen day under it, as a list or on a time scale.
- **Add workout** opens the workouts with a date and a start. It says how long you have and until when, and *Fits this time* leaves out what is too long. **Plan several** gives each chosen workout a free time that you can change before saving.
- **Block time** is for what LevelApp doesn't run. *Training* and *Game* count as training time, *Busy* only keeps the time free. Set time before and after under More.
- **Tap a card** to move, duplicate, replace, lock, skip or remove it. On a PC you can also drag it; the card shows the time it will get.
- **Copy week** and **Saved weeks** (in …) take the workouts only. Football and other blocked time is never copied. What is already there is not added twice.
- **Conflicts** are never saved over. You see what is in the way and up to three free times.
- **Undo** follows every change of the plan. It leaves alone what was changed again since.

### Example: football every Tuesday and Thursday

1. Planner → **Block time** → *Training*. Name: `Football training`. Sport: `Football`.
2. Date: the first week. Starts `19:00`, ends `21:00`.
3. Turn on **Repeat every week**, tap **Tue** and **Thu**, leave Ends on **Never**. *Next dates* shows what you will get.
4. **Save.** If workouts are in the way, choose for each: move, any time that day, or skip.

One practice at another time: tap it → **Change** → *Only this date*. No practice that week: tap it → **Remove** → *Only this date*. New season times: *This and following*.

### How time is counted

- The week total is LevelApp workouts plus training elsewhere and games. Workouts you did without planning them count too, with the time you trained, on the day you did them. They are in the difficulty, the mix, the weekly targets and List, but not in *Done, of what was due*. One you stopped early while it is still open on the plan counts once, as planned. Busy time, skipped and removed workouts don't count.
- A workout counts with the full length its player shows, on its planned day. Finishing it in 18 instead of 20 minutes keeps 20 as planned time; Statistics shows the actual time beside it.
- A month counts its own days only, also when the grid shows days of the next one.
- Difficulty and mix are about LevelApp workouts. With tags, one workout counts in each of its tags, so tags may add up to more than the total.

## For developers

| What | Where |
|---|---|
| Rules, no React and no database | `src/domain/planner/`: `commitments` (repeats, exceptions), `availability` (gaps), `changes` (preview, copy, displaced), `plan` (one list of everything), `stats`, `find`, `filter`, `coach` |
| Saving, all or nothing, Undo | `src/data/plannerRepo.ts` (`commitPlan`) |
| Screens | `src/features/planner/`; the entry and schedule dialogs stay in `src/features/calendar/` |
| Loading the windows, and what happens when that fails | `src/features/planner/PlannerGate.tsx` |
| Lost connection to the saved data | `src/data/storageCheck.ts`, `src/app/StorageNotice.tsx` |
| Words | `src/i18n/planner.en.ts` |
| Tests | `tests/planner.test.ts`, `plannerData.test.ts`, `plannerLook.test.ts`; by hand: [TEST-planner.md](TEST-planner.md) |

A change is previewed on the data the person saw and carries its `planRevision`. `commitPlan` works it out again inside one transaction. If the plan changed since, or something is in the way, nothing is saved and the new preview is shown.

### Data and migration

Database version 9 adds two tables, `commitments` and `savedWeeks`. Nothing is rewritten: workouts on a day stay in `schedule` and only gained optional fields (`snap`, `locked`, …). Settings are in `settings.calendar.planner`. Both tables are in the account sync, the backup and the phone calendar feed. No Supabase migration is needed: the account keeps records by kind. After the update each browser asks the account for everything once.

### Going back

1. **Switch off:** build with `VITE_PLANNER=off`. The old calendar and its place under Progress come back. Planned workouts stay; blocked time stays stored and synced but isn't shown, and no longer keeps workouts away.
2. **Take the code out:** revert the merge commit. The older version still opens a version 9 database (tested) and ignores the two tables. Deploying the planner again shows the blocked time again.

### Planning coach: prepared, not there

`src/domain/planner/coach.ts` holds the boundary for a later planning coach. `COACH_PLANNING` is `false`, no provider ships, nothing calls an AI and no button shows. What is ready and tested:

- without consent there is no request, and a request says only *when* you are busy, never what, where or your notes
- a suggestion may add and move, never remove, replace or skip
- unknown workouts, blocked evenings, rest days, wrong equipment or level, an old plan or an expired suggestion are refused as a whole
- checking saves nothing; saving goes through the same `commitPlan` as by hand

The draft cards with Accept, Change and Dismiss are not built.
