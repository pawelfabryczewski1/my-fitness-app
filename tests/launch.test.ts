import { describe, expect, it } from 'vitest';
import { decideLaunch, type LaunchState } from '../src/app/launch/decide';
import { bootLaunch, type LaunchHandle } from '../src/app/launch/boot';
import { bootScript, INTRO_VERSION, SPLASH_CSS, SPLASH_MARKUP } from '../src/app/launch/splashHtml';
import { INTRO_VIDEO, shouldTryVideo } from '../src/features/intro/introMedia';

const NOW = 1_800_000_000_000;
const MIN = 60_000;
const base: LaunchState = { introSeen: 1, lastActive: NOW - 60 * MIN, showIntro: false, playSplash: true };

describe('decideLaunch', () => {
  it('first launch: full splash + intro', () => {
    expect(decideLaunch({ ...base, introSeen: 0, lastActive: 0 }, NOW, 1, false)).toEqual({ splash: 'full', intro: true });
  });
  it('after a big update (intro version bumped): intro again', () => {
    expect(decideLaunch(base, NOW, 2, false).intro).toBe(true);
  });
  it('later launch: short splash only', () => {
    expect(decideLaunch(base, NOW, 1, false)).toEqual({ splash: 'full', intro: false });
  });
  it('opened in the last 10 minutes: straight in', () => {
    expect(decideLaunch({ ...base, lastActive: NOW - 3 * MIN }, NOW, 1, false)).toEqual({ splash: 'none', intro: false });
  });
  it('"Show intro on launch" shows it every time, with the splash even if recent', () => {
    expect(decideLaunch({ ...base, showIntro: true, lastActive: NOW - MIN }, NOW, 1, false)).toEqual({ splash: 'full', intro: true });
  });
  it('"Play splash animation" off: no splash, intro still on first launch', () => {
    expect(decideLaunch({ ...base, playSplash: false, introSeen: 0 }, NOW, 1, false)).toEqual({ splash: 'none', intro: true });
  });
  it('reduced motion: fade instead of the animation', () => {
    expect(decideLaunch(base, NOW, 1, true).splash).toBe('fade');
  });
  it('a clock that went backwards counts as not recent', () => {
    expect(decideLaunch({ ...base, lastActive: NOW + 5 * MIN }, NOW, 1, false).splash).toBe('full');
  });
});

/** Minimal window for the boot script. */
function fakeWindow(store: Record<string, string>, reduced = false) {
  const attrs: Record<string, string> = {};
  const vars: Record<string, string> = {};
  const listeners: string[] = [];
  const w = {
    localStorage: { getItem: (k: string) => store[k] ?? null },
    matchMedia: () => ({ matches: reduced }),
    performance: { now: () => 0 },
    setTimeout: () => 0,
    dispatchEvent: () => true,
    document: {
      documentElement: { style: { setProperty: (k: string, v: string) => { vars[k] = v; } }, setAttribute: (k: string, v: string) => { attrs[k] = v; }, removeAttribute: (k: string) => { delete attrs[k]; } },
      querySelector: () => null,
      getElementById: () => null,
      addEventListener: (t: string) => { listeners.push(t); },
      removeEventListener: () => undefined,
    },
  };
  return { w: w as unknown as Window & { __launch?: LaunchHandle }, attrs, vars, listeners };
}

describe('bootLaunch (inline script)', () => {
  it('applies cached theme colours before the first frame', () => {
    const f = fakeWindow({ 'theme-tokens': JSON.stringify({ '--color-bg': '#ffffff', '--color-accent': '#b93a08' }) });
    bootLaunch(f.w, decideLaunch, 1);
    expect(f.vars['--color-bg']).toBe('#ffffff');
  });
  it('first launch starts the splash and allows tap to skip', () => {
    const f = fakeWindow({});
    const h = bootLaunch(f.w, decideLaunch, 1);
    expect(h.plan).toEqual({ splash: 'full', intro: true });
    expect(f.attrs['data-splash']).toBe('full');
    expect(f.listeners).toContain('pointerdown');
    expect(h.isReady).toBe(false);
    h.ready();
    expect(h.isReady).toBe(true);
    expect(f.w.__launch).toBe(h);
  });
  it('reads the settings toggles and falls back safely on bad data', () => {
    const off = fakeWindow({ launch: JSON.stringify({ introSeen: 1, playSplash: false }) });
    expect(bootLaunch(off.w, decideLaunch, 1).plan).toEqual({ splash: 'none', intro: false });
    expect(off.attrs['data-splash']).toBeUndefined();
    const bad = fakeWindow({ launch: '{not json' });
    expect(bootLaunch(bad.w, decideLaunch, 1).plan.intro).toBe(true);
  });
  it('reduced motion uses the fade', () => {
    const f = fakeWindow({}, true);
    bootLaunch(f.w, decideLaunch, 1);
    expect(f.attrs['data-splash']).toBe('fade');
  });
});

describe('splash html', () => {
  it('serialised boot script is self-contained and parses', () => {
    const src = bootScript();
    expect(() => new Function(src)).not.toThrow();
    expect(src).not.toMatch(/\bimport\b|require\(/);
    expect(src).toContain(`,${INTRO_VERSION});`);
  });
  it('stays tiny (well under 100 KB) and uses theme tokens, not fixed colours', () => {
    const total = bootScript().length + SPLASH_CSS.length + SPLASH_MARKUP.length;
    expect(total).toBeLessThan(15_000);
    expect(SPLASH_CSS).toContain('var(--color-accent');
    expect(SPLASH_CSS).toContain('var(--color-text');
  });
  it('the full animation stays within 1.5–2.5 s', () => {
    // exit starts at 1.5 s and lasts 0.35 s
    expect(bootScript()).toMatch(/mode === "full" \? 1500 : 900/);
    const dur = Number(SPLASH_CSS.match(/data-splash-exit\] #splash\{animation:splash-out ([\d.]+)s/)![1]);
    expect(1.5 + dur).toBeGreaterThanOrEqual(1.5);
    expect(1.5 + dur).toBeLessThanOrEqual(2.5);
  });
});

describe('intro video', () => {
  it('plays the configured clip on a decent connection with motion allowed', () => {
    expect(INTRO_VIDEO).not.toBeNull();
    expect(shouldTryVideo({}, false)).toBe(true);
    expect(shouldTryVideo({ connection: { effectiveType: '4g' } }, false)).toBe(true);
  });

  it('is skipped with reduced motion, Data Saver or slow networks', () => {
    expect(shouldTryVideo({}, true)).toBe(false);
    expect(shouldTryVideo({ connection: { saveData: true } }, false)).toBe(false);
    for (const effectiveType of ['3g', '2g', 'slow-2g']) {
      expect(shouldTryVideo({ connection: { effectiveType } }, false)).toBe(false);
    }
  });
});
