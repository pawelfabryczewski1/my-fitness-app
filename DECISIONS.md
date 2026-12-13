# DECISIONS.md

| # | Date | Decision | Why | Status |
|---|------|----------|-----|--------|
| D1 | 2026-12-13 | Build as a PWA: React 19 + TypeScript + Vite, Tailwind CSS 4, Zustand, Dexie (IndexedDB), vite-plugin-pwa (Workbox) | Free install on iPhone, automatic updates, offline; Expo needs a paid Apple account | Agreed by Pawel |
| D2 | 2026-12-13 | No vibration on iPhone; audio and voice carry every cue; vibration kept for Android | iOS Safari has no Vibration API | Agreed (part of D1) |
| D3 | 2026-12-13 | Original SVG stick-figure rig is the main animation source; Lottie optional | Tiny, consistent, cheap to add exercises, no licence risk | Done in M4 (deviation from "Lottie first"; Pawel to confirm) |
| D4 | 2026-12-13 | Equipment and categories are editable database records, not fixed enums | Pawel wants to add/remove equipment | Agreed |
| D5 | 2026-12-13 | kg only, English only; all strings in `src/i18n/en.ts` | Polish later | Agreed |
| D6 | 2026-12-13 | Timer derived from timestamps; pure timeline engine with unit tests | No drift, survives backgrounding | Agreed (brief) |
| D7 | 2026-12-13 | Public GitHub repo + GitHub Pages, deployed by GitHub Actions after tests pass | No extra accounts; code has no secrets; user data stays on the phone | Agreed by Pawel |
| D8 | 2026-12-13 | All records have id, timestamps, soft delete; sessions keep a circuit snapshot | Ready for cloud sync later | Agreed |
| D9 | 2026-12-13 | Seed exercises have stable ids (`ex_<slug>`) and a `SEED_VERSION`; re-seeding keeps favourites and equipment choices | Library can be improved without wiping user data | Done in M1 |
| D10 | 2026-12-13 | "Only what I have" hides an exercise unless all of its equipment is ticked; an exercise lists everything it needs | Simple, predictable filter | Done in M1 |
| D11 | 2026-12-13 | Built-in equipment can be unticked and renamed but not removed; custom equipment can be removed | Seed exercises reference built-in keys | Done in M1 |
| D12 | 2026-12-13 | Search: direct name/alias matches first, then fuzzy (Fuse.js) for queries of 4+ characters | Abbreviations like "rdl" stay precise, typos still work | Done in M1 |
| D13 | 2026-12-13 | Builder autosaves (400 ms after the last change); no Save button | Fewer taps, nothing lost if the phone locks | Done in M2 |
| D14 | 2026-12-13 | Time estimates count rep-based work as 3 s per rep and show "≈" | Reps have no fixed duration until the player measures them | Done in M2 |
| D15 | 2026-12-13 | One "rest between blocks" value per circuit; rest between exercises and rounds per block | Matches the brief, keeps the builder short | Done in M2 |
| D16 | 2026-12-13 | EMOM and AMRAP are block formats with their own time (minutes / cap); rounds are hidden for them | They are time-boxed, not round-based | Done in M2 |
| D17 | 2026-12-13 | Templates come pre-filled with example exercises you can swap | A template is usable straight away | Done in M2 |
| D18 | 2026-12-13 | Warm-up is always first and cool-down always last; main blocks reorder with arrows, exercises with drag handles | Drag only where it matters, safe for scrolling | Done in M2 |
| D19 | 2026-12-13 | Timer state is plain data from `Date.now()` timestamps; a 100 ms interval only re-renders. After backgrounding, `tick` replays missed phases from their exact end times | No drift; survives the phone sleeping or the app being swapped out | Done in M3 |
| D20 | 2026-12-13 | Unilateral exercises run left, 5 s switch, right | Hands-free side change | Done in M3 |
| D21 | 2026-12-13 | EMOM = one timed minute per exercise in rotation; AMRAP = one capped phase with a "+1 round" counter | Matches how these formats are trained | Done in M3 |
| D22 | 2026-12-13 | Cue sounds are synthesized with Web Audio (no files); `navigator.audioSession.type = 'ambient'` to mix with music | Original sounds, tiny, mixes with Spotify/Apple Music | Done in M3 (verify on iPhone) |
| D23 | 2026-12-13 | The running workout is saved to localStorage and offered for resume (paused) for 4 h | iPhone may close a background web app | Done in M3 |
| D24 | 2026-12-13 | "Previous" restarts the current phase after 3 s, otherwise goes to the previous exercise | Same as music players | Done in M3 |
| D25 | 2026-12-13 | Finish screen with RPE and notes saves the session now; history views come in M5 | No workout is lost before M5 | Done in M3 |
| D26 | 2026-12-13 | Rig clips use absolute joint angles, 2 to 4 key poses each, eased; one clip can serve several exercises (e.g. all curls), each exercise adds its own props (dumbbells, bench, bar, cable...) | About 150 clips cover 197 exercises; adding an exercise is one line in `exerciseClips.ts` | Done in M4 |
| D27 | 2026-12-13 | Every rig animation is original work (licence: original). Uploaded media stores its licence (I made it / CC0 / CC BY / CC BY-SA / other) with author and source link | Brief: record the licence per asset | Done in M4 |
| D28 | 2026-12-13 | Built-in exercises are read-only; "Make my version" copies one into an editable custom exercise. Custom exercises are soft-deleted | Seed upgrades can never overwrite your edits | Done in M4 |
| D29 | 2026-12-13 | Uploads (photo, GIF/WebP, video, max 25 MB) live in IndexedDB on the phone and are shown before the rig; the rig stays as fallback | Works offline, no server | Done in M4 |
| D30 | 2026-12-13 | Reduced motion (iPhone setting) shows the key pose, a faint start pose and a yellow arrow instead of a loop | Accessibility, and a clearer still image | Done in M4 |
| D31 | 2026-12-13 | Library export is a versioned JSON file with custom exercises, favourites and media (base64). Import adds new ones, updates only if newer, never touches built-ins | Safe to import the same file twice | Done in M4 |
| D32 | 2026-12-13 | Cue audio mode setting: "Mix with music" (audio session ambient, silent switch mutes) or "Always play" (session playback, plays on silent, may pause other music). Audio and speech re-unlock on every tap | Pawel reported no sound or voice; iPhone's silent switch mutes ambient web audio | Done |
| D33 | 2026-12-13 | Cue sounds fall back to pre-rendered WAV <audio> elements (unlocked on a tap) when Web Audio is interrupted, e.g. after Spotify takes the audio. Speech may still pause music on iPhone (speech uses its own audio session) | Pawel heard music but no cues in Mix mode | Testing |
| D34 | 2026-12-13 | Streak counts weeks (Monday start) with at least one workout; this week keeps the streak alive until it ends | Daily streaks punish rest days | Done in M5 |
| D35 | 2026-12-13 | "Last time" shows the heaviest logged set of the most recent session with that exercise, in the builder and the player | The number you need when choosing today's weight | Done in M5 |
| D36 | 2026-12-13 | Full backup is one versioned JSON file (all tables, media as base64); restore replaces everything after a confirm, then re-adds built-ins | Simple and predictable; library export stays for sharing exercises | Done in M5 |
| D37 | 2026-12-13 | App updates wait for a tap on an "Update" banner (hidden during a workout) instead of reloading on their own | An update must never interrupt a workout | Done in M5 |
| D38 | 2026-12-13 | Body regions, types and muscles are editable lists in Settings (add, rename; remove only your own). Muscles live in the same table with a "muscle." key prefix. HIIT added as a type and tagged on plyometric/conditioning moves (seed v2) | Pawel's request; built-ins stay so the library and filters keep working | Done |
| D39 | 2026-12-13 | Settings sections fold away and remember open/closed | Pawel's request: long lists took too much space | Done |
| D40 | 2026-12-13 | Workout picture mode is one app setting (Animation / Still picture / Name only), switchable on the pre-start screen | Read "option for workouts" as a setting you can flip before each workout | Done |
| D41 | 2026-12-13 | "Same time for all exercises" per workout: sets every timed exercise and makes new ones timed; rep exercises are left alone; each exercise can still be changed | Pawel's request | Done |
| D42 | 2026-12-13 | New workouts start as drafts: the builder shows Save instead of Start; leaving asks Save / Discard / Keep editing; unsaved drafts stay in the list marked Draft so nothing is lost if the app closes. Saved workouts keep autosaving | Pawel's request | Done |
| D43 | 2026-12-13 | Workouts move to folders by dragging the ⠿ handle onto a folder (also No folder, Favourites); drop is decided by the finger position | Pawel's request; the handle keeps scrolling and tapping unchanged | Done |
| D44 | 2026-12-13 | 17 push-up variations added as built-ins (seed v3, now 214 exercises) with a new "Push-ups" type on all 25; typing #tag in Library search lists everything with that type or region | Pawel's request; built-ins get filters, history and animation like the rest | Done |
| D45 | 2026-12-13 | 17 crunch variations added (seed v4, now 231 exercises) with a "Crunches" type on all 20; new equipment item "Stability ball" | Pawel's request | Done |
| D46 | 2026-12-13 | Lunges, Sit-ups, Planks and Holds lists added (seed v5, 62 new, now 293 exercises) with a type each. Names that are the same exercise as an existing one become aliases instead of copies (e.g. Side Lunges = Lateral Lunge, Jumping and Split Jump Lunges = Split Squat Jump, Commando Plank = Up-Down Plank, Lunge Hold = Split Squat Hold, Push-Up Hold = High Plank). Name matches now rank above alias matches in search | Pawel's request; duplicates would split history | Done |
| D47 | 2026-12-13 | Squats, Jumps and Cardio moves lists added (seed v6, 38 new, now 331 exercises) with a type each, plus "Jump rope" equipment. Duplicates became aliases (e.g. Wall Squat = Wall Sit, Long Jumps = Broad Jump, Ankle Hops = Pogo Jumps, Speed Skaters = Skater Jumps, Bicycle Kicks = Bicycle Crunch). Single-Leg Squat is a bench-assisted version so it differs from Pistol Squat. Cardio list uses a new "Cardio moves" type because "Cardio / Conditioning" already covers machines | Pawel's request | Done |
| D48 | 2026-12-13 | Abs list: 11 new exercises (seed v7, now 342), new "Abs" type on all 49 distinct ones (Straight-Leg Raises = Lying Leg Raise), new "Ab wheel" equipment. Type key "abs" does not clash with the Abs muscle, which is stored as "muscle.abs" | Pawel's request | Done |
