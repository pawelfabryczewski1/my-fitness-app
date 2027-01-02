# Planner V2: checks (2027-01-02)

The 49 checks of the package, done by Claude with automated tests and a real Chromium. 42 passed, 6 partly, 1 not possible here.

## For Pawel, on the iPhone

- [ ] Train → Planner: the summary fits under the date, nothing overlaps.
- [ ] Week settings: a limit, two targets, 30 h before a match. Save: no workout moved.
- [ ] Review week: take one change out, Apply, then *Undo it*.
- [ ] *I have less time*, today, 10 minutes.
- [ ] Finish a planned workout, rate it or skip. Look at Training load → Logged.
- [ ] Football: *Note how it went*, 8 of 10. The plan keeps its 6.
- [ ] Four weeks → open a week → Back to the four weeks.
- [ ] VoiceOver: a card says effort as words; a group says how many workouts.
- [ ] Phone and PC with the same account: an effort set on one shows on the other.

## All checks

| | Check | Result | How |
|---|---|---|---|
| V2-001 P0 | Audit the live planner | ✓ | Gap list in PLANNER-V2.md; 2,345 tests passed before the change; old screens with the switch off seen in the browser |
| V2-002 P0 | Preserve existing data | ✓ | plannerV2Data.test.ts: old rows unchanged, no rating invented, database still version 9; switched off in the browser with V2 data |
| V2-003 P0 | Use only eligible workouts | ✓ | Drafts and deleted workouts are never offered (plannerV2.test.ts). The app has one shared catalogue, so there are no other people’s workouts to refuse |
| V2-004 P0 | Audit source coverage | partly | 998 of 998 ids match, 0 reviewed. The bundled reference tests came in a ZIP that was not received, so they were not run |
| V2-005 P1 | Keep the existing navigation | partly | Browser: week, month, list, sheets opened and closed; date in the address; rules use hidden items too. Coming back from the workout picker is as before and was not tried again |
| V2-006 P0 | Repeat football in local time | ✓ | planner.test.ts (repeats, clock changes, single dates) |
| V2-007 P0 | Protect blocked time | ✓ | planner.test.ts, plannerV2.test.ts; exact boundary counts as free |
| V2-008 P0 | Preserve fixed sessions and history | ✓ | Locked, done, skipped and past workouts stay (plannerV2.test.ts) |
| V2-009 P0 | Verify date-only sessions | ✓ | plannerV2.test.ts: asks for a time, never assumes midnight |
| V2-010 P0 | Use actual player timing | ✓ | 1,200 s and 640 s active; native formats use the player’s own length |
| V2-011 P1 | Edit grouped workouts | ✓ | plannerV2.test.ts and browser, 5 and 6 minutes |
| V2-012 P1 | Settings scope and availability | ✓ | Browser: four weeks with one exception named before saving; nothing moved |
| V2-013 P1 | Test time and goal accounting | ✓ | plannerV2.test.ts: general and level target, LevelApp-only limit |
| V2-014 P0 | Load the football fixture | ✓ | plannerV2.test.ts: 384, 54, 330, 2/2, 0/1, 0/1, 36 left |
| V2-015 P0 | Review the sample week | ✓ | Test and browser: Friday 10:00, 09:45 and 10:00 on Saturday, 409 min, 11 left |
| V2-016 P0 | Reject a required move | ✓ | Test and browser: both named, Apply disabled |
| V2-017 P0 | Cap Monday at 10 minutes | ✓ | Test: 404 min, Dumbbell Push and Pull |
| V2-018 P0 | Lose a day | ✓ | plannerV2.test.ts: lost Monday; no windows left |
| V2-019 P0 | Move a game | ✓ | Browser: changed match and workout saved together, Undo takes both back. A locked or grouped workout in the way is asked about one by one |
| V2-020 P0 | Check exact match spacing | ✓ | plannerV2.test.ts: 30 h, one second less, Monday game, clock change |
| V2-021 P1 | Replace missed work deliberately | ✓ | plannerV2.test.ts: once, only when asked |
| V2-022 P1 | Fit scarce time and equipment | ✓ | plannerV2.test.ts: room kept for the other target, no missing equipment, reasons |
| V2-023 P1 | Check stable ranking | ✓ | plannerV2.test.ts: same question, same answer |
| V2-024 P0 | Plan a four-week block | partly | 21 h 57 min and 13 changes as in the reference. The end is about 24 h 36 min instead of 24 h 32 min, because the real catalogue has other lengths; a week left out keeps its minutes |
| V2-025 P0 | Commit and undo multiple weeks | ✓ | plannerV2Data.test.ts: one save, Undo after a restart, other edits stay; browser: asked again adds nothing |
| V2-026 P0 | Check calendar boundaries | ✓ | plannerV2.test.ts over New Year and midnight; other first weekday uses the same rule as V1 (not clicked through) |
| V2-027 P1 | Reconcile reporting surfaces | ✓ | plannerV2.test.ts: 1/8, 3/38, 1/8 |
| V2-028 P1 | Inspect the muscle map | ✓ | Test and browser: 10:00 and 6:00 on Friday, list and drill-down |
| V2-029 P1 | Handle incomplete muscle data | ✓ | plannerV2.test.ts: not mapped is said, not shown as zero |
| V2-030 P0 | Reproduce planned load | ✓ | 2,379 AU, 2,040 and 339 |
| V2-031 P0 | Check group and circuit loads | ✓ | 144 AU and highest 7; 120 AU |
| V2-032 P0 | Handle unknown and explicit zero | ✓ | 1,659 AU of 264/384 min; 0; 2,619 AU |
| V2-033 P0 | Keep overrides and source order | ✓ | plannerV2.test.ts |
| V2-034 P0 | Weight actual timed evidence | ✓ | plannerV2.test.ts: 6; 79% and 80% |
| V2-035 P1 | Test personal history | ✓ | plannerV2.test.ts |
| V2-036 P1 | Show accessible effort labels | partly | Bands tested, steps at least 3:1 in every theme, number and word always there. Not every score was looked at on every kind of card |
| V2-037 P0 | Log Tuesday’s practice | ✓ | plannerV2.test.ts: 840, 2,499, plan stays 2,379 |
| V2-038 P0 | Edit, skip and clear feedback | ✓ | Scores below 0, above 10 and halves are refused; starts unselected; may be skipped and changed later |
| V2-039 P1 | Compare views and coverage | ✓ | Browser: one scale for all three views; month opens a day |
| V2-040 P0 | Check effort-aware scheduling | ✓ | plannerV2.test.ts |
| V2-041 P0 | Redistribute versus add load | ✓ | Friday 249 AU, week 2,379; with additions Saturday 95, 2,474 AU, 409 min |
| V2-042 P1 | Review hard-day sequences | ✓ | plannerV2.test.ts: Sunday to Monday; off until you set it |
| V2-043 P0 | Protect account boundaries | not possible here | Needs two real accounts on the live server. No change to access rules or the server; the app collects no usage statistics |
| V2-044 P0 | Revalidate every accepted draft | ✓ | plannerV2Data.test.ts: a changed effort or plan stops the save. Two real devices not tried |
| V2-045 P0 | Handle retries and failures | ✓ | plannerV2Data.test.ts: same ids on a second try, all or nothing |
| V2-046 P0 | Enforce the future coach boundary | ✓ | planner.test.ts (boundary of V1, still off). No AI is called |
| V2-047 P1 | Verify accessibility and touch | partly | Keyboard (focus stays inside, Escape, back to the button), 360 and 390 px, reduced motion: checked. VoiceOver and a real iPhone: not possible for Claude |
| V2-048 P1 | Measure real performance | ✓ | Numbers in PLANNER-V2.md, in Chromium, not on a real phone |
| V2-049 P0 | Rehearse release rollback | partly | Switched off with V2 data: nothing lost. Sign-off is Pawel’s |
