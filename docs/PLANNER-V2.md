# Planner, second edition (V2)

Built on [PLANNER.md](PLANNER.md): the same page, the same plan, the same saving. It adds what to do when a week changes, and how demanding a week is.

## Using it

- **This week at a glance**, under the date: time against your limit, targets, the one thing that matters most, and **Review week**.
- **Week settings** (the cog there): most training per week, workouts per kind, level, length, equipment, usual starts, hours to keep free before a match, effort wishes. For every week, one week, or this and the next three. Saving them moves nothing.
- **Review week**: check the schedule, a lost day, less time, an easier day, a changed match, a missed workout. You see Move, Swap and Add with the reason, before and after. Nothing is saved until **Apply**, then all of it at once. *Undo it* stays in the summary for 7 days.
- **Four weeks**: each week with its own games, limits and targets. *Plan four weeks* is one proposal; leave out whole weeks or single changes.
- **Effort** on every card, 0 to 10, always as number, word and steps. Tap a card to change it, for training elsewhere for one date or the whole series.
- **Training load** = effort × productive minutes (AU), with load levels and targets: [LOAD-LEVELS.md](LOAD-LEVELS.md). Planned, Logged and Forecast, by day, week or month. After a session: one question, which you may skip. *What does AU mean?* in the window and the guide *Understand your training load* under **?** explain it.
- **Muscle map**: seconds of exercise by area and day. Tap a number for the workouts and exercises behind it.
- Workouts within five minutes of each other are shown as one card. Each stays its own workout. *…* → *One by one* turns that off.

## Where effort comes from

First one that is known: set for this date → usual value of the series → the middle of your latest 5 ratings (at least 3, same workout content, within 20% of its length) → reviewed value of the workout → its exercises, weighted by active time, when at least 80% of it has a score. Otherwise it is *not set*, never guessed. Effort of training elsewhere is never guessed from its name. An estimate is kept with the plan and doesn't change by itself.

**Coverage.** 998 of 998 exercises have a provisional score, 0 a reviewed one; with them all 505 ready-made workouts get an estimate (2 to 7).

**Limits.** All 998 exercise scores are **provisional**: proposed by the review file, not checked by a trainer. Every number that rests on them says so. The 0–10 words, 80%, 20%, 3 and 5 ratings and "hard from 7" are choices of the prompt, not measured on athletes. Load compares your own weeks. It says nothing about calories, health, injury or recovery.

### Putting in reviewed scores

1. Review in `LevelApp-Effort-Review.html` and export.
2. `npm run effort:import -- <file.json> --check`, then the same without `--check`. The whole file is refused when an exercise is unknown, a proposal changed, a reviewer is missing or a score isn't a whole number from 0 to 10. What is on hold stays provisional.
3. `npm run effort:import -- --audit` shows the coverage. Workouts already planned keep their old estimate until *Estimate again*.

## What was there before (gap check, 2027-01-02)

| Already there, kept | Where |
|---|---|
| One plan, atomic saving, Undo, refusal of an old plan | `src/data/plannerRepo.ts` `commitPlan`, `tests/plannerData.test.ts` |
| Repeats with exceptions, buffers, clock changes | `src/domain/planner/commitments.ts`, `availability.ts`, `tests/planner.test.ts` |
| Lock, skip, replace, missed, Any time | `src/domain/planner/changes.ts`, `src/features/calendar/EntrySheet.tsx` |
| Training hours, also for single dates; weekly goal; copy and saved weeks | `PlannerPrefs.tsx`, `CopySheet.tsx` |
| Statistics, filters, counting of unplanned workouts | `stats.ts`, `filter.ts`, `tests/planner.test.ts` |
| Notes of a practice (minutes, effort 1–10), effort after a workout | `CommitmentSheet.tsx`, `FinishScreen.tsx` |
| Boundary for a planning coach, switched off | `coach.ts` |

Missing before and added now: expected effort and load, 0 as an effort, the plan as it stood at the start, targets by kind and level, time limit, match rules, proposals, four weeks, groups, muscle map, import of reviewed scores.

## For developers

| What | Where |
|---|---|
| Effort, load | `src/domain/planner/effort.ts`, `ratings.ts`, `load.ts` |
| Wishes of a week, what breaks them, groups | `week.ts` |
| Proposals and checking a choice of them | `draft.ts` (`buildDraft`, `evaluateDraft`): no writes, same input gives the same answer |
| Muscle areas | `exposure.ts` (`AREAS_VERSION`) |
| Scores, import | `src/data/seed/effort/effortRatings.json`, `reviewImport.ts`, `scripts/import-effort.ts` |
| Screens | `WeekSummary`, `WeekPrefsSheet`, `ReviewSheet`, `FourWeeks`, `MuscleSheet`, `LoadSheet`, `LoadHelp`, `EffortSheet`, `groups` in `src/features/planner/` |
| Words | `src/i18n/plannerV2.en.ts` |
| Tests | `tests/plannerV2.test.ts`, `plannerV2Data.test.ts`; the 49 checks: [TEST-planner-v2.md](TEST-planner-v2.md) |

### Data and migration

No new database version (still 9), no Supabase migration, nothing is rewritten. Only optional fields were added: `effort`, `est` on a planned workout, `effort`, `playMin` on a commitment or one date of it, `plan` on a log and a session, `week`, `weeks`, `personalEffort` in the planner settings. They go through sync and backup like the rest. `settings.planChange` (for *Undo it*) stays on the device. Workouts of before get an estimate on the screen but no rating is invented or saved for them.

### Rollout

1. Merging puts it live with the switch **on**. To ship it dark, build with `VITE_PLANNER_V2=off`.
2. Try it on one phone first with the list in TEST-planner-v2.md.
3. Import reviewed scores when there are some. The word *Provisional* goes away by itself.

### Going back

1. **Switch off:** `VITE_PLANNER_V2=off` brings the planner of 31 December back. Accepted changes stay on the plan; efforts, ratings and week settings stay stored and come back with the switch. Tested with data of V2.
2. **Take the code out:** revert the merge commit. Older code ignores the new fields.
3. The copy of the code from before is `levelapp-code-2027-01-02-before-planner-v2.bundle`.

### Speed

Chromium, iPhone size, development build, all 505 workouts, January with 3 extra workouts a day (93). From tap to window: review 0.2 s, plan four weeks 0.3 s, load and map 0.05 s. With the processor slowed 4×: 0.8 s, 1.1 s, 0.2 s. Everything is worked out on the device from data already loaded; no query per card. No limit was given to measure against; not measured on a real iPhone.

### Not built

- Linking workouts so that they move as one. Groups are only a way to show them; a review leaves them and says so.
- Equipment by place or by training window. Equipment is set per week.
- Named preference sets (One match, Two matches, Travel), marked optional in the prompt.
- Planning coach with an AI. The boundary of V1 is unchanged and off.
