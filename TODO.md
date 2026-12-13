# TODO.md

## Waiting on Pawel
- [x] Install on iPhone
- [ ] Test M3 at the gym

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
- [ ] M4 Rig animations, custom exercises and media upload, JSON import/export
- [ ] M5 History, finish screen, offline polish

## Backlog (not v1)
- [ ] Polish language
- [ ] Cloud sync
- [ ] Expo port if vibration or background cues become essential
