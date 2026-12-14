import { MARK_DOT, MARK_LENGTH, MARK_POINTS, WORD_UPPER } from '../../brand/brand.ts';
import { bootLaunch } from './boot.ts';
import { decideLaunch } from './decide.ts';

/**
 * The splash lives in index.html (injected at build time by the Vite plugin in vite.config.ts),
 * not in React, so it paints with the first frame, before the app's JavaScript has loaded.
 * Plain SVG + CSS keyframes: no library, about 6 KB, GPU-friendly (transform, opacity, clip-path,
 * stroke-dashoffset), crisp at any size, and coloured by the theme's CSS variables.
 *
 * Timeline (full, ≈1.85 s):
 *   0.08–0.68 s  heartbeat line draws left to right (ease-out)
 *   0.62–0.94 s  accent dot pops 0 → 1.2 → 1
 *   0.74–1.34 s  one glow ring pulses out from the dot and fades
 *   0.90–1.30 s  LEVELAPP reveals with a mask wipe
 *   1.50–1.85 s  everything fades and scales up into the intro / app (the last frame is held,
 *                at most until 4 s, if the app has not rendered yet, e.g. the very first launch)
 * Reduced motion: the stacked lockup fades in and out (≈1.2 s). Tap or any key skips.
 */

/** Bump to show the intro again to everyone after a big update. */
export const INTRO_VERSION = 2; // 2: intro background video added

const WORD_SCALE = 0.4;
const wordW = +(WORD_UPPER.width * WORD_SCALE + 2).toFixed(1);
const wordH = Math.round(WORD_UPPER.capHeight * WORD_SCALE + 2);

export const SPLASH_MARKUP = `<div id="splash" aria-hidden="true">
<div class="sp-lockup">
<svg class="sp-mark" viewBox="0 0 64 64" fill="none">
<circle class="sp-glow" cx="${MARK_DOT.cx}" cy="${MARK_DOT.cy}" r="${MARK_DOT.r}"/>
<polyline class="sp-line" points="${MARK_POINTS}" stroke-dasharray="${MARK_LENGTH}" stroke-dashoffset="${MARK_LENGTH}"/>
<circle class="sp-dot" cx="${MARK_DOT.cx}" cy="${MARK_DOT.cy}" r="${MARK_DOT.r}"/>
</svg>
<svg class="sp-word" viewBox="-1 ${-WORD_UPPER.capHeight * WORD_SCALE - 1} ${wordW} ${wordH}">
<g transform="scale(${WORD_SCALE})"><path class="sp-level" d="${WORD_UPPER.level}"/><path class="sp-app" d="${WORD_UPPER.app}"/></g>
</svg>
</div>
</div>`;

export const SPLASH_CSS = `
#splash{display:none}
html[data-splash] #splash{display:flex;position:fixed;inset:0;z-index:1000;align-items:center;justify-content:center;background:var(--color-bg,#0b0d10);will-change:opacity,transform}
.sp-lockup{display:flex;flex-direction:column;align-items:center;gap:clamp(14px,3vh,22px)}
.sp-mark{width:clamp(84px,24vw,120px);height:auto;overflow:visible}
.sp-word{width:clamp(168px,48vw,240px);height:auto}
.sp-line{stroke:var(--color-text,#f3f5f7);stroke-width:6;stroke-linecap:round;stroke-linejoin:round}
.sp-dot{fill:var(--color-accent,#ff8a1f)}
.sp-glow{fill:none;stroke:var(--color-accent,#ff8a1f);stroke-width:2;opacity:0}
.sp-dot,.sp-glow{transform-box:fill-box;transform-origin:center}
.sp-level{fill:var(--color-text,#f3f5f7)}
.sp-app{fill:var(--color-accent,#ff8a1f)}
html[data-splash=full] .sp-line{animation:sp-draw .6s cubic-bezier(.22,.9,.3,1) .08s both}
html[data-splash=full] .sp-dot{animation:sp-pop .32s cubic-bezier(.3,1.4,.5,1) .62s both}
html[data-splash=full] .sp-glow{animation:sp-ring .6s ease-out .74s forwards}
html[data-splash=full] .sp-word{animation:sp-wipe .4s cubic-bezier(.6,0,.2,1) .9s both}
html[data-splash][data-splash-exit] #splash{animation:splash-out .35s cubic-bezier(.4,0,.2,1) both}
html[data-splash=fade] .sp-line{stroke-dashoffset:0}
html[data-splash=fade] .sp-lockup{animation:sp-fadein .25s ease-out both}
html[data-splash=skip] #splash{animation:splash-out .18s ease-in both}
html[data-splash=skip] .sp-line{stroke-dashoffset:0}
@keyframes sp-draw{to{stroke-dashoffset:0}}
@keyframes sp-pop{0%{transform:scale(0)}65%{transform:scale(1.2)}100%{transform:scale(1)}}
@keyframes sp-ring{0%{opacity:.7;transform:scale(1)}100%{opacity:0;transform:scale(4.2)}}
@keyframes sp-wipe{0%{clip-path:inset(0 100% 0 0);transform:translateX(-6px)}100%{clip-path:inset(0 0 0 0);transform:none}}
@keyframes sp-fadein{from{opacity:0}to{opacity:1}}
@keyframes splash-out{0%{opacity:1;transform:none}100%{opacity:0;transform:scale(1.06);visibility:hidden}}
@media (prefers-reduced-motion:reduce){html[data-splash] #splash{transform:none!important}}
`.trim();

/** The inline <head> script: theme colours + launch decision + splash wiring. */
export function bootScript(): string {
  return `(${bootLaunch.toString()})(window,${decideLaunch.toString()},${INTRO_VERSION});`;
}

/** Puts the splash back into the page and plays it (Settings → Replay intro). */
export function replaySplash(): void {
  const w = window as Window & { __launch?: { run: (m: 'full' | 'fade') => void } };
  document.getElementById('splash')?.remove();
  document.body.insertAdjacentHTML('afterbegin', SPLASH_MARKUP);
  const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  w.__launch?.run(reduced ? 'fade' : 'full');
}
