# ASSETS.md: third-party assets and their licences

Everything else in the app (logo, splash, icons, the intro's motion graphic, the exercise rig animations and the cue sounds) is original work made for this project.

## Fonts

| Asset | Source | Licence | Where it is used |
|---|---|---|---|
| Space Grotesk 600 (outlined to SVG paths for the LEVELAPP / LevelApp wordmarks, `src/brand/brand.ts`) | [Google Fonts](https://fonts.google.com/specimen/Space+Grotesk), Florian Karsten | [SIL Open Font License 1.1](https://openfontlicense.org) | Splash, intro, icons |
| Space Grotesk 700, latin subset (`src/assets/fonts/space-grotesk-700-latin.woff2`, 13 KB) | Google Fonts | SIL OFL 1.1 | Intro tagline (`font-display`) |

## Intro background video

**Status: not added yet.** The intro uses the animated graphic (pulsing rings + heartbeat mark) until a clip is added. That graphic is also what shows when video is off, the connection is slow or on Data Saver, the clip isn't cached offline, or reduced motion is on.

Suggested clips (all from Mixkit, so one licence covers them):

| # | Clip | Link | Notes |
|---|---|---|---|
| 1 | Shirtless young man swings battle ropes with vigorous movement (52088) | https://mixkit.co/free-stock-video/a-shirtless-young-man-swings-the-battle-ropes-with-vigorous-52088/ | First choice: rhythmic, loops well |
| 2 | Young muscular man exercises moving the battle ropes (52087) | https://mixkit.co/free-stock-video/a-young-shirtless-muscular-man-exercises-moving-the-battle-ropes-52087/ | Alternative angle of the same set |
| 3 | Young muscular man training at the gym (52079) | https://mixkit.co/free-stock-video/a-young-muscular-man-training-at-the-gym-with-the-52079/ | Backup |

Licence: [Mixkit Stock Video Free License](https://mixkit.co/license/#videoFree). Free for commercial and personal projects, no attribution required. You may not redistribute the clip on its own as stock footage.

Before adding a clip, check that **no frame shows a recognisable brand, logo or readable text** (clothing, equipment, gym signage).

How to add one:
1. Download the 720p (or 1080p) file from the clip page.
2. `scripts/encode-intro-video.sh <file> <start-s> <length-s>`. This picks a 6–12 s window and cross-fades the end into the start so it loops with no jump. It writes `public/intro/intro-720.webm`, `intro-720.mp4` (both muted, 720p, warns if over 3 MB) and `intro-poster.jpg`.
3. In `src/features/intro/introMedia.ts`, set
   `INTRO_VIDEO = { webm: \`${import.meta.env.BASE_URL}intro/intro-720.webm\`, mp4: …, poster: … }`.
4. Fill in the row below.

| File | Source clip | Licence | Checked for logos | Added |
|---|---|---|---|---|
| (none yet) | | | | |

The clip is never precached. It loads after the splash, only on a decent connection, and the service worker caches it the first time it plays.
