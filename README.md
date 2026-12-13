# My Fitness App

A personal, offline-first gym app: exercise library, circuit builder and a hands-free interval player.
Built as an installable web app (PWA) for iPhone.

## Status
- **M1 (this version):** exercise library with 197 exercises, fuzzy search with aliases, filters, favourites,
  recently viewed, exercise detail with a placeholder stick figure, editable equipment list, installable and offline.
- **M2:** circuit builder with blocks, rounds, rests, warm-up/cool-down, time or reps, kg, L/R split, drag to reorder,
  7 templates, live summary with body map, tags, folders and favourites.
- **M3:** workout player: pre-start checklist, get ready, big ring clock, phase colours, Next up, Done for reps,
  EMOM/AMRAP, beeps, voice, wake lock, resume after interruption, finish screen with RPE and notes.
- Next: M4 real animations and custom media, M5 history.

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

## Project layout
- `src/domain` pure TypeScript: types, search (and later the timer engine). No React.
- `src/data` Dexie database, repositories, seed data (`seed/exercises/*.ts`).
- `src/animation` exercise animation (placeholder rig now, full rig in M4).
- `src/features` screens: library, settings, workouts, history.
- `src/i18n/en.ts` every user-facing string (Polish later).

## Adding exercises
Add a line to one of `src/data/seed/exercises/*.ts` using the compact `e(...)` format documented in
`build.ts`, then bump `SEED_VERSION` in `src/data/seed/exercises/index.ts`. `npm test` checks every entry.
