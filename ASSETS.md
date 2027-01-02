# ASSETS.md: third-party assets and their licences

Everything else in the app (logo, splash, icons, the intro's motion graphic, the exercise rig animations, the exercise illustrations and demo videos in the media store (drawn in code for this project) and the cue sounds) is original work made for this project.

## Fonts

| Asset | Source | Licence | Where it is used |
|---|---|---|---|
| Space Grotesk 600 (outlined to SVG paths for the LEVELAPP / LevelApp wordmarks, `src/brand/brand.ts`) | [Google Fonts](https://fonts.google.com/specimen/Space+Grotesk), Florian Karsten | [SIL Open Font License 1.1](https://openfontlicense.org) | Splash, intro, icons |
| Space Grotesk 700, latin subset (`src/assets/fonts/space-grotesk-700-latin.woff2`, 13 KB) | Google Fonts | SIL OFL 1.1 | Intro tagline (`font-display`) |

## Intro background video

**Status: added** (Mixkit clip 52088, battle ropes). The animated graphic (pulsing rings + heartbeat mark) is drawn underneath and is what shows when video is off, the connection is slow or on Data Saver, the clip isn't cached offline, or reduced motion is on.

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
2. If any frame shows a logo, blur it first (see `scripts/blur-intro-logos.sh`, which holds the 52088 plate positions).
3. `scripts/encode-intro-video.sh <file> <start-s> <length-s>`. This picks a 6–12 s window and cross-fades the end into the start so it loops with no jump. It writes `public/intro/intro-720.webm`, `intro-720.mp4` (both muted, 720p, warns if over 3 MB) and `intro-poster.jpg`.
4. In `src/features/intro/introMedia.ts`, set
   `INTRO_VIDEO = { webm: \`${import.meta.env.BASE_URL}intro/intro-720.webm\`, mp4: …, poster: … }`.
5. Fill in the row below.

| File | Source clip | Licence | Checked for logos | Added |
|---|---|---|---|---|
| `public/intro/intro-720.webm` (564 KB), `intro-720.mp4` (749 KB), `intro-poster.jpg` | [Mixkit 52088](https://mixkit.co/free-stock-video/a-shirtless-young-man-swings-the-battle-ropes-with-vigorous-52088/), 1080p, window 1–11 s, loop 9.5 s | Mixkit Stock Video Free License | Yes, 2026-12-14. The round plates on the wall rigs carry a gym logo ("X" / "PSC"); they are blurred with `scripts/blur-intro-logos.sh` before encoding. No other brands or readable text (shorts, shoes and floor markings are plain). | 2026-12-14 |

The clip is never precached. It loads after the splash, only on a decent connection, and the service worker caches it the first time it plays.

## Realistic exercise pictures

Files in `realistic/` in the media store (README, "Exercise media") are supplied by Pawel. The originals are not in this repository.

The cut-out people on the Today page (`src/features/today/figures/`) are made from twelve of these pictures with `scripts/cut-today-figures.py`. The small pictures in Settings (`src/features/settings/today-previews/`) are screenshots of the app.

## Body drawing of the muscle map

`src/features/muscles/bodyShapes.ts` is based on [react-native-body-highlighter](https://www.npmjs.com/package/react-native-body-highlighter) 3.2.0, changed for LevelApp: sides renamed to the person's own left and right; lats, hip flexors, hip abductors and flanks made separate; outer hip added. The deep belly muscle in `BodyFigure.tsx` is our own. Licence of the original:

```
MIT License

Copyright (c) 2022 ELABBASSI Hicham

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```
