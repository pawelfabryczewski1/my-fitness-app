# LevelApp

_Formerly "My Fitness App". Gym circuits & interval timer. Brand brief: [docs/brand/LevelApp-brand.md](docs/brand/LevelApp-brand.md)._

A personal, offline-first gym app: exercise library, circuit builder and a hands-free interval player.
Built as an installable web app (PWA) for iPhone.

## Status
- **M1 (this version):** exercise library with 831 exercises, fuzzy search with aliases, filters, favourites,
  recently viewed, exercise detail with a placeholder stick figure, editable equipment list, installable and offline.
- **M2:** circuit builder with blocks, rounds, rests, warm-up/cool-down, time or reps, kg, L/R split, drag to reorder,
  7 templates, live summary with body map, tags, folders and favourites.
- **M3:** workout player: pre-start checklist, get ready, big ring clock, phase colours, Next up, Done for reps,
  EMOM/AMRAP, beeps, voice, wake lock, resume after interruption, finish screen with RPE and notes.
- **M4:** original animated stick figure with equipment for all 831 exercises, reduced-motion stills,
  animation speed and rep-tempo setting, your own exercises (new, edit, copy a built-in, delete) with your own
  photo/GIF/video and licence, library export/import (Excel, CSV or JSON).
- **M5:** history with calendar, week streak and totals, workout detail, "last time" kg × reps hints,
  full backup and restore, update banner.

## Install on iPhone
1. Open the app link in **Safari** (not Chrome).
2. Tap **Share**, then **Add to Home Screen**, then **Add**.
3. Always open it from the home screen icon. It works without internet after the first open.

## For developers
```bash
npm install
npm run dev        # http://localhost:5173
npm test           # unit tests (Vitest)
npm run build      # production build in dist/
npm run preview    # serve the production build
```

Hosting: GitHub Pages at https://pawelfabryczewski1.github.io/my-fitness-app/, deployed by `.github/workflows/deploy.yml`
on every push to `main` (tests must pass). Set `BASE_PATH` to build for a sub-path.
The same workflow publishes https://levelapp.uk on Cloudflare once its two secrets are set: [docs/SETUP-levelapp-uk.md](docs/SETUP-levelapp-uk.md).

## Navigation
- Four tabs: **Today** (home), **Train** (Workouts, Planner, Exercises, Muscles), **Progress** (Journeys, Challenges, History, Stats, Balance), **Coach**. Settings is the gear at the top, or in the side menu on wide screens. Structure and permissions: `src/app/nav.ts`; bars: `src/app/Navigation.tsx`.
- Muscle map (Train → Muscles): groups and weights in `src/domain/muscles`, screens in `src/features/muscles` (D147). Manual test checklist: `docs/TEST-muscles.md`.
- Training balance (Progress → Balance): areas, score, suggestions and weekly plan in `src/domain/balance`, screens in `src/features/balance` (D151). Manual test checklist: `docs/TEST-balance.md`.
- Challenges and quests (Progress → Challenges): counting rules, exercise families and the ready-made set in `src/domain/quests`, screens in `src/features/challenges` (D156). Manual test checklist: `docs/TEST-challenges.md`.
- Walking and running by speed, and Free Run: pace, distance and records in `src/domain/running`, screens in `src/features/running` (D158). Manual test checklist: `docs/TEST-running.md`.
- PC and TV: the PC condition in `src/app/pc.ts`, PC-only screens in `src/features/pc` and `PcPlayer.tsx`, the TV's remote in `src/tvpage` and `src/tv/link` (D169, D170). After a change to a shared screen compare the iPhone: `node scripts/iphone-shots.mjs URL OUT [REFERENCE]`. Manual test checklist: `docs/TEST-pc-tv.md`.
- Safety: what somebody goes easy on, and chest pain, dizziness or fainting, in `src/domain/coach/safety.ts` (D171). Every screen that suggests or starts a workout has to ask it. Manual test checklist: `docs/TEST-review-fixes.md`.
- Manual test checklist: `docs/TEST-navigation-today.md`.

## Project layout
- `src/domain` pure TypeScript: types, search (and later the timer engine). No React.
- `src/data` Dexie database, repositories, seed data (`seed/exercises/*.ts`).
- `src/animation` exercise animation. `rig/rig.ts` (skeleton maths), `rig/clips.ts` (movements),
  `rig/exerciseClips.ts` (exercise → movement + props), `rig/props.tsx`, `rig/RigFigure.tsx`.
  In `npm run dev`, open `/dev/rig` for a sheet of every exercise's pose.
- `src/features` screens: library, settings, workouts, history.
- `src/i18n/en.ts` every user-facing string (Polish later).

## Themes and journeys

- Themes: `src/theme/themes.ts` holds every colour as tokens; `npx vitest run tests/themes.test.ts` checks WCAG AA for all of them. Until a theme is picked, the app takes the one that goes with the Today page style (`DEFAULT_THEMES` in the same file).
- Journeys: `src/domain/journey/journey.ts` (progress maths, templates), screens in `src/features/journeys/`.
- Manual test checklist: `docs/TEST-themes-journeys.md`.

## Guided tours and What's New
- Settings → Guides & What's New: tours of every main area, quiet suggestions (off by default) and release notes. **When a visible flow changes, check its guide**; when something is worth telling, add a note.
- How to add a guide or a note, the coverage table and how to switch a faulty one off: [docs/GUIDES.md](docs/GUIDES.md). Manual test checklist: `docs/TEST-guides.md`.

## Exercise explainers
- Tap **i** on any exercise (Library, Builder, Player) for how to do it: picture, steps, breathing, YouTube video, then mistakes, tips and More details. Component: `src/features/explainer/`.
- Built-in text lives in `src/data/seed/explainers/` (summaries, mistake fixes, breathing/tempo/safety by family, easier/harder links).
  Regenerate links with `npm run explainers:links`.
- Admin mode (Settings → Admin) edits built-in explainers on the phone. To ship those edits to everyone:
  Settings → Admin → Export explainer edits, then `npm run explainers:ship -- <file>` and commit.
- Manual test checklist: `docs/TEST-explainers.md`.

## Exercise media (videos and illustrations)
- Each exercise can show its original animation, a ≈5 s demo video or an anatomical illustration. Settings → Exercise pictures → Exercise visuals (Automatic / Video / Illustration / Animation, and the Automatic order); also on the pre-start screen, as tabs on the exercise page and as a chip in the player.
- Ship media to everyone: put files named `Exercise_Name_Illustration.png` / `Exercise_Name_Demo.mp4` in a folder (sub-folders are fine) and run `npm run media:import -- <folder>` (needs ffmpeg). It matches them to built-in exercises, compresses them, uploads them to the media store (below), updates `src/data/seed/exerciseMedia.ts` and prints an import summary; `--map File.png=ex_id` resolves unmatched or ambiguous files.
- **Realistic set** (Settings → Exercise pictures → Picture style): photo-like pictures and videos next to the illustrated ones. Name each file with the exercise id (`90-90-hamstring-flush.png`, `.jpg`, `.webp`, `.mp4`, `.mov`; `ex_` in front is fine) and run `npm run media:realistic -- <folder>`. Only an exact id matches; the script lists new, existing, duplicate and unknown files, imports only what is new, and replaces a realistic file only with `--replace=<id>`. `--check` only lists, `--remove=<id>.mp4` takes a file out, `--list=<file.xlsx>` writes all ids with their file names. It ends with the size of the app and an estimate against the 1 GB limit of GitHub Pages. Files go to `realistic/` in the media store, the list to `src/data/seed/realisticMedia.ts`.
- **Media store (Cloudflare R2)**: all exercise pictures and videos are in the bucket whose public address is in `src/data/mediaAddress.ts`, not in this repository. Both import commands upload to it. They need `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID` and `R2_SECRET_ACCESS_KEY` as environment variables; never put these in the code, in GitHub or in a chat. `npm run media:upload -- <folder>` uploads a folder as it is, `npm run media:check` checks that every listed file is there (also done before publishing). To try it without the real bucket, set `R2_ENDPOINT` and `VITE_MEDIA_ADDRESS` to a local S3 server.
- On a phone, admin mode → Open exercise media library adds, replaces and removes media on that device only. Code: `src/features/media/`, logic in `src/domain/media/exerciseMedia.ts`.
- Manual test checklist: `docs/TEST-exercise-media.md`.

## Today page styles
- Settings → Today page: Standard (follows the colours in Appearance), Studio cover, Colour poster, Heartbeat or Card deck. Code: `src/features/today/styles/`; `view.ts` works out what is shown, the four pages only draw it. Rules in `src/domain/today/today.ts`.
- Manual test checklist: `docs/TEST-today-styles.md`.

## Training planner and calendar
- Train → Planner: workouts, training elsewhere, games and busy time in one plan. How it works, migration and switching it off: [docs/PLANNER.md](docs/PLANNER.md) (D178). Manual test checklist: `docs/TEST-planner.md`. Second edition with effort, training load, Review week and four weeks: [docs/PLANNER-V2.md](docs/PLANNER-V2.md) (D182), checks in `docs/TEST-planner-v2.md`.
- Under it: the calendar (its own page is only used with `VITE_PLANNER=off`), today's training on the Today screen, scheduling with repeats, journey planning. Logic in `src/domain/calendar/` (time zones, RRULE, scheduling, .ics), screens in `src/features/calendar/`.
- Phone calendar subscription feed and push reminders run on Supabase (`supabase/`): setup in [docs/SETUP-calendar-sync.md](docs/SETUP-calendar-sync.md). Without it, .ics export still works.
- Manual test checklist: `docs/TEST-calendar.md`.

## User accounts and access
- Accounts, roles (Super Admin, Administrator, Coach, Standard user, Viewer, custom), invitations, audit log and self-service run on Supabase Auth; off until `ACCOUNTS_ENABLED` is set. Setup: [docs/SETUP-accounts.md](docs/SETUP-accounts.md).
- Database: `supabase/migrations/20261221000000_access.sql`. App: `src/access/` (session, permissions), screens in `src/features/auth/`, `src/features/account/`, `src/features/admin/`.
- Security tests run against a real PostgreSQL: `LEVELAPP_TEST_PG=postgres://… npm test` (CI starts one). Manual checklist: `docs/TEST-accounts.md`.

## Adding exercises
Add a line to one of `src/data/seed/exercises/*.ts` using the compact `e(...)` format documented in
`build.ts`, then bump `SEED_VERSION` in `src/data/seed/exercises/index.ts`, and add its movement to
`src/animation/rig/exerciseClips.ts`. `npm test` checks every entry.
