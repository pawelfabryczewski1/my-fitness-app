# Load levels and targets

How much a training, a day, a week or a month is on your own scale, and how it stands against what you wanted. Part of the planner ([PLANNER-V2.md](PLANNER-V2.md)), decision D185.

## The scale

AU = effort (0 to 10) × productive minutes.

| From, in AU | Training or day | Week | Month |
|---|---|---|---|
| Medium (75 min at effort 5) | 375 | 1,500 | 6,500 |
| High (effort 7) | 525 | 2,100 | 9,100 |
| Very high (effort 8) | 600 | 2,400 | 10,400 |

Low is everything above 0 and under Medium. Week = day × training days a week (4). Month = week × 52 ÷ 12. Every number can be changed in *Load levels*; one you typed stays, an emptied field is calculated again. It is a scale for comparing your own weeks, not medical advice.

**Load level is not effort.** Two short workouts at effort 8 are hard but a Low load. A *hard day* still looks at the highest effort of a day.

## What counts

- **Training elsewhere, planned:** its productive minutes when set, otherwise 75/90 of its length.
- **LevelApp workouts:** their whole length. Unplanned ones too.
- **Done:** exactly what was reported, minutes × effort or the AU you typed. No effort is ever worked out from AU.
- **Effort not set:** *At least …*. A result with something missing may be above a target, never below it.
- Games and training elsewhere count whatever *Count only LevelApp workouts* says (that one is about time). Blocked time never counts.

**Log training** (Block time, the … menu, Training load, Today) adds what was done without planning it. When a training was planned that day it asks whether it was that one, so nothing counts twice.

## Targets

For the week, the month (also *Follow my week*), days per level and single weekdays. None is set at the start. Until a week is over: on course, short by, over by; then: on target, below, above. Only logged training is achieved.

Changes of the scale and of targets count from the running week and month. Earlier ones keep what they had.

## For developers

| What | Where |
|---|---|
| Scale, targets, results | `src/domain/planner/levels.ts` |
| Logged training | `src/domain/planner/logged.ts` |
| Windows | `LoadWindow`, `LogSheet`, `LevelsSheet`, `TargetsSheet`, `DayPreview` in `src/features/planner/` |
| Badge, scale bar, words | `Levels.tsx`, `src/i18n/loadLevels.en.ts` |
| Workouts list and page | `useWorkoutLoad.ts` (one database question for all cards), `WorkoutLoad.tsx` |
| Tests | `tests/loadLevels.test.ts`, `tests/plannerLook.test.ts` |

**Data.** No new database version, no Supabase migration. New optional fields: `adhoc` on a commitment, `au` on its log, `load` in the planner settings. They sync and are in the backup. Levels are worked out when shown and never stored.

**Switch off.** Build with `VITE_LOAD_LEVELS=off`: the load window of before is back and every minute of a session counts again. Logged training stays on the plan and in the totals. Or revert the one commit; the fields stay and do no harm, but an older version shows logged training as ordinary training and one without a start time without its time.

## Not checked

A real iPhone, VoiceOver, Safari, two real devices with one account.
