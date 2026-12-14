# LevelApp — Brand brief (decided, use as-is)

## Name
- **App name:** LevelApp (a play on "level up": progress, Journeys, getting stronger).
- **Store subtitle (suggested):** LevelApp – Gym Circuits & Interval Timer
- Write it as one word with a capital L and A: **LevelApp**. In the uppercase wordmark: **LEVELAPP**, with "APP" in the accent color.

## Logo mark — "Beat Up"
A single heartbeat stroke that rises from left to right and ends in an accent dot at its peak. It means "level up" through effort.
- The line uses the theme's text color (`currentColor`); the dot always uses the theme's accent color.
- File: `levelapp-mark.svg` (primary). `levelapp-mark-small.svg` is a heavier-stroke version for 32 px and below (favicon, tab bar).
- The original flat "Beat" mark (`levelapp-mark-flat.svg`) may be used as a secondary/loading indicator.

## Wordmarks
- **Primary (horizontal):** mark + "Level**App**", Space Grotesk Bold (700), letter-spacing −0.03em, "App" in accent.
- **Uppercase:** mark + "LEVEL**APP**", Space Grotesk SemiBold (600), letter-spacing 0.12em, "APP" in accent.
- **Stacked (splash/intro):** mark above the uppercase wordmark, centered.

## Colors
- Default accent: ember orange **#F0501A**. Alternatives offered in themes: heart red #E8304F, blue #3D7BFF, gold #E8B10E.
- Dark ground #0E0F11, light text #F4F4F2; light ground #FAFAF8 / #FFFFFF, dark text #0E0F11.
- Never use Spotify green or any Spotify-like styling.
- In the theme configurator, the logo dot and the "App"/"APP" letters always follow the active theme's accent.

## Typography
- Headings and wordmark: **Space Grotesk** (500/600/700). Body/UI: **Inter** (400/500). Both from Google Fonts (SIL Open Font License).

## App icon
- The mark centered on a dark rounded square (#0E0F11), mark ≈ 60% of icon width.
- At 32 px and below, use the small version (stroke 8, dot radius 6).

## Splash animation (1.5–2 s)
1. The rising heartbeat line draws itself from left to right (stroke-dashoffset, fast ease-out, ~600 ms).
2. The accent dot pops in at the peak with a slight overshoot (scale 0 → 1.2 → 1).
3. One soft glow ring pulses out from the dot and fades.
4. "LEVELAPP" reveals with a quick mask wipe (~400 ms).
5. Everything fades/scales into the intro page.
- Respect `prefers-reduced-motion`: a simple fade-in of the stacked lockup.

## SVG source

Primary mark (`levelapp-mark.svg`):
```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" fill="none">
  <polyline points="5,46 15,46 21,28 30,56 38,30 43,38 50,22"
            stroke="currentColor" stroke-width="6"
            stroke-linecap="round" stroke-linejoin="round"/>
  <circle cx="56" cy="13" r="4.5" fill="#F0501A"/>
</svg>
```

Small mark (`levelapp-mark-small.svg`):
```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" fill="none">
  <polyline points="5,46 15,46 21,28 30,56 38,30 43,38 50,22"
            stroke="currentColor" stroke-width="8"
            stroke-linecap="round" stroke-linejoin="round"/>
  <circle cx="56" cy="13" r="6" fill="#F0501A"/>
</svg>
```

Flat "Beat" mark (`levelapp-mark-flat.svg`):
```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" fill="none">
  <polyline points="5,34 17,34 24,13 34,53 42,25 47,34 52,34"
            stroke="currentColor" stroke-width="6"
            stroke-linecap="round" stroke-linejoin="round"/>
  <circle cx="58" cy="34" r="4.5" fill="#F0501A"/>
</svg>
```

## Name notes
- A Polish iOS app named "LevelApp" exists in the Travel category (RV leveling). "Level" is common in fitness names. Always pair the name with the subtitle in stores, and get a trademark check before a big public launch.
