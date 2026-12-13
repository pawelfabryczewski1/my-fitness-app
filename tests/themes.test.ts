import { describe, expect, it } from 'vitest';
import { THEMES, cssVarName } from '../src/theme/themes';
import { checkTheme, contrast } from '../src/theme/contrast';

describe('themes', () => {
  it('has 10 themes with unique ids', () => {
    expect(THEMES).toHaveLength(10);
    expect(new Set(THEMES.map((t) => t.id)).size).toBe(10);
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
