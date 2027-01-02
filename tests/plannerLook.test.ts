// Every kind of training must be readable on the board, in all themes.
import { describe, expect, it } from 'vitest';
import { LOAD_LEVELS, TRAINING_TYPES, type LoadLevel } from '../src/domain/planner/types';
import { BAND_HUE, EXTERNAL, FILL, INK, LEVEL_INK, LEVEL_MIX, ON_EXTERNAL, TYPE_HUE, TYPE_ICON } from '../src/features/planner/look';
import { contrast, mix } from '../src/theme/contrast';
import { THEMES } from '../src/theme/themes';

describe('planner colours', () => {
  it.each(Object.values(THEMES).map((x) => [x.id, x.tokens] as const))('are readable in %s', (_, tokens) => {
    for (const type of TRAINING_TYPES) {
      const ink = mix(TYPE_HUE[type], tokens.text, INK / 100);
      const card = mix(TYPE_HUE[type], tokens.surface, FILL / 100);
      for (const [fg, bg] of [[ink, card], [ink, tokens.surface], [ink, tokens.bg], [tokens.text, card]]) expect(contrast(fg, bg), `${type} ${fg} on ${bg}`).toBeGreaterThanOrEqual(4.5);
    }
  });
  it.each(Object.values(THEMES).map((x) => [x.id, x.tokens] as const))('the effort steps stand out in %s', (_, tokens) => {
    for (const hue of Object.values(BAND_HUE)) expect(contrast(mix(hue, tokens.text, 0.75), tokens.surface), hue).toBeGreaterThanOrEqual(3);
  });
  it('training elsewhere and games are readable, also over the light stripes', () => {
    for (const c of Object.values(EXTERNAL)) expect(contrast(ON_EXTERNAL, mix('#ffffff', c, 0.13))).toBeGreaterThanOrEqual(4.5);
  });
  it('no two kinds share an icon, so colour is never the only sign', () => {
    expect(new Set(Object.values(TYPE_ICON)).size).toBe(TRAINING_TYPES.length);
  });
});
describe('load levels', () => {
  it.each(Object.values(THEMES).map((x) => [x.id, x.tokens] as const))('can be read and told apart in %s', (_, tokens) => {
    const fill = (l: LoadLevel) => { const [pct, base] = LEVEL_MIX[l]; return mix(tokens.accent, tokens[base], pct / 100); };
    const ink = { text: tokens.text, 'on-accent': tokens.onAccent, bg: tokens.bg };
    for (const l of LOAD_LEVELS) expect(contrast(ink[LEVEL_INK[l]], fill(l)), l).toBeGreaterThanOrEqual(4.5);
    // Very high also has a line inside it, for themes whose accent is the colour of the text.
    expect(new Set((['low', 'medium', 'high'] as const).map(fill)).size).toBe(3);
  });
});
