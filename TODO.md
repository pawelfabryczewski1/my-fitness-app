# TODO.md

## Waiting on Pawel
- [x] Install on iPhone
- [ ] Test M3 at the gym
- [ ] Look through M4 animations, try a custom exercise with a video

## M1 Setup and library (done)
- [x] Vite + React + TS + Tailwind, PWA manifest, service worker, icons
- [x] Domain types, Dexie schema, repositories, seeding with version upgrades
- [x] 197 seed exercises across all regions, types and equipment
- [x] Library list, search (aliases + fuzzy), filters, favourites, recently viewed
- [x] Exercise detail with placeholder figure, pause and speed
- [x] Equipment editor in Settings, "Only what I have" filter
- [x] Unit tests (seed integrity, search, seeding)

## M2 Builder and templates (done)
- [x] Circuit create, edit, duplicate, delete (with confirm), autosave
- [x] Blocks with rounds and three independent rests; warm-up and cool-down blocks
- [x] Exercises: time or reps, kg, L/R split for unilateral moves, notes, drag to reorder
- [x] Multi-select exercise picker; "Add to circuit" from exercise detail
- [x] 7 templates: Tabata, HIIT 40/20, EMOM, AMRAP, classic circuit, straight sets, supersets
- [x] Live summary: total time, exercises, sets, front/back body map, equipment
- [x] Tags, folders, favourites, filters on the Workouts screen
- [ ] Later: move an exercise between blocks by drag (currently remove + add)

## Later milestones
## M3 Timer engine and player (done)
- [x] Pure timeline builder and timestamp clock, unit-tested (pause, skip, previous, ±10 s, Done, catch-up)
- [x] Pre-start with equipment checklist and overview; 10 s get ready
- [x] Player: phase colours, ring clock, looping animation, Next up, reps Done + stopwatch, EMOM, AMRAP
- [x] Beeps 3-2-1, phase sounds, voice, vibration (Android), wake lock, resume after interruption
- [x] Finish screen with RPE and notes, session saved
- [ ] Pawel to verify at the gym: sounds mix with music, voice is clear, screen stays on
- [ ] Later: kg/reps log for supersets with no rest (log on finish screen in M5)

## M4 Animations and your own exercises (done)
- [x] Original SVG stick-figure rig: side and front views, floor and bar anchoring, props per equipment
- [x] About 150 movement clips, mapped to all 197 exercises (tests check every one stays in frame and off the floor)
- [x] Reduced-motion still with motion arrow; animation speed setting; match rep tempo option
- [x] Custom exercises: new, edit, "Make my version" of a built-in, delete
- [x] Attach your own photo, GIF or video with licence
- [x] Library export / import (JSON)
- [ ] Pawel to check: do the animations read well at 1 to 2 m? Flag any that look wrong
- [ ] Later: a few floor and seated stretches (90/90, butterfly, figure 4) could be clearer

## M5 History and polish (done)
- [x] History list and workout detail (sets, kg × reps, volume, effort, notes, repeat, delete)
- [x] Month calendar, week streak, this week / this month totals
- [x] "Last time" kg × reps in the builder and the player
- [x] Full backup and restore in Settings
- [x] Update banner instead of surprise reloads
- [ ] Later: charts per exercise (weight over time), personal records list

## Parked: next big features (do not start until Pawel says so)
- [ ] **User Access Management** (multi-user, admin approval, Supabase-style backend, offline sync, admin panel, exercise requests). Full spec: `docs/specs/user-access-management.md`. Step 1 when picked up is an architecture proposal (Supabase vs Firebase) for Pawel to confirm. No code before that.

## Backlog (not v1)
- [ ] Cues over Spotify: confirm beeps mix with music in Mix mode; replace speech with recorded phrases that mix (speech pauses music on iPhone)
- [ ] Polish language
- [ ] Cloud sync
- [ ] Expo port if vibration or background cues become essential
