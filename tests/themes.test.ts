import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { db } from '../src/data/db';
import { settingsRepo } from '../src/data/repositories';
import { ensureSeeded } from '../src/data/seed/seedDb';
import { TODAY_STYLES } from '../src/domain/today/style';
import { LOOKS } from '../src/features/today/styles/looks';
import { DEFAULT_THEMES, THEMES, cssVarName, pickedTheme, themeById, themeFor } from '../src/theme/themes';
import { checkTheme, contrast } from '../src/theme/contrast';

describe('themes', () => {
  it('has 18 themes with unique ids', () => {
    expect(THEMES).toHaveLength(18);
    expect(new Set(THEMES.map((t) => t.id)).size).toBe(18);
  });
  it('contrast maths matches WCAG reference values', () => {
    expect(contrast('#000000', '#ffffff')).toBeCloseTo(21, 1);
    expect(contrast('#777777', '#ffffff')).toBeCloseTo(4.48, 1);
  });
  it('maps token keys to CSS variables', () => {
    expect(cssVarName('surface2')).toBe('--color-surface-2');
    expect(cssVarName('onAccent')).toBe('--color-on-accent');
  });
  for (const t of THEMES) {
    it(`${t.name} passes WCAG AA for every pair`, () => {
      const bad = checkTheme(t.tokens).filter((c) => !c.ok).map((c) => `${c.label} ${c.ratio.toFixed(2)}`);
      expect(bad).toEqual([]);
    });
  }
});

describe('which theme the app shows', () => {
  it('goes with the Today page until one is picked', () => {
    expect(themeFor(undefined).id).toBe('midnight');
    expect(TODAY_STYLES.map((todayStyle) => themeFor({ todayStyle }).id)).toEqual(['midnight', 'studio', 'poster', 'heartbeat', 'deck']);
    expect(themeFor({ todayStyle: 'something newer' }).id).toBe('midnight');
  });
  it('a picked theme wins, whatever the Today page', () => {
    for (const todayStyle of TODAY_STYLES) expect(themeFor({ todayStyle, themeId: 'ocean' }).id).toBe('ocean');
    expect(pickedTheme({ themeId: 'midnight' })?.id).toBe('midnight');
    expect(pickedTheme({ themeId: 'gone' })).toBeUndefined();
  });
  it('each default is a real theme, as light or dark and with the same accent as its Today page', () => {
    for (const [style, id] of Object.entries(DEFAULT_THEMES)) {
      expect(THEMES.some((x) => x.id === id), id).toBe(true);
      if (style === 'standard') continue;
      const theme = themeById(id), look = LOOKS[style as keyof typeof LOOKS];
      expect(theme.forToday).toBe(style);
      expect([theme.kind, theme.tokens.accent, theme.tokens.text]).toEqual([look.kind, look.tokens.accent, look.tokens.text]);
    }
  });
  it('is stored, and going back to the default clears it', async () => {
    await ensureSeeded(db);
    const saved = async () => (await db.settings.get('settings'))!;
    expect(themeFor(await saved()).id).toBe('midnight');
    await settingsRepo.update({ themeId: 'ocean', todayStyle: 'cover' });
    expect(themeFor(await saved()).id).toBe('ocean');
    await settingsRepo.update({ themeId: undefined });
    expect(await saved()).not.toHaveProperty('themeId');
    expect(themeFor(await saved()).id).toBe('studio');
  });
});
