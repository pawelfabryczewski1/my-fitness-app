# DECISIONS.md

| # | Date | Decision | Why | Status |
|---|------|----------|-----|--------|
| D1 | 2026-12-13 | Build as a PWA: React 19 + TypeScript + Vite, Tailwind CSS 4, Zustand, Dexie (IndexedDB), vite-plugin-pwa (Workbox) | Free install on iPhone, automatic updates, offline; Expo needs a paid Apple account | Agreed by Pawel |
| D2 | 2026-12-13 | No vibration on iPhone; audio and voice carry every cue; vibration kept for Android | iOS Safari has no Vibration API | Agreed (part of D1) |
| D3 | 2026-12-13 | Original SVG stick-figure rig is the main animation source; Lottie optional | Tiny, consistent, cheap to add exercises, no licence risk | Proposed (deviation from "Lottie first") |
| D4 | 2026-12-13 | Equipment and categories are editable database records, not fixed enums | Pawel wants to add/remove equipment | Agreed |
| D5 | 2026-12-13 | kg only, English only; all strings in `src/i18n/en.ts` | Polish later | Agreed |
| D6 | 2026-12-13 | Timer derived from timestamps; pure timeline engine with unit tests | No drift, survives backgrounding | Agreed (brief) |
| D7 | 2026-12-13 | Private GitHub repo + Cloudflare Pages hosting | GitHub Pages needs a paid plan for private repos | Proposed |
| D8 | 2026-12-13 | All records have id, timestamps, soft delete; sessions keep a circuit snapshot | Ready for cloud sync later | Agreed |
| D9 | 2026-12-13 | Seed exercises have stable ids (`ex_<slug>`) and a `SEED_VERSION`; re-seeding keeps favourites and equipment choices | Library can be improved without wiping user data | Done in M1 |
| D10 | 2026-12-13 | "Only what I have" hides an exercise unless all of its equipment is ticked; an exercise lists everything it needs | Simple, predictable filter | Done in M1 |
| D11 | 2026-12-13 | Built-in equipment can be unticked and renamed but not removed; custom equipment can be removed | Seed exercises reference built-in keys | Done in M1 |
| D12 | 2026-12-13 | Search: direct name/alias matches first, then fuzzy (Fuse.js) for queries of 4+ characters | Abbreviations like "rdl" stay precise, typos still work | Done in M1 |
