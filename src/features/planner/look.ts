// Colour, icon and name of what is on the plan. A colour always comes with its icon and word.
import type { CSSProperties } from 'react';
import type { PlanItem } from '../../domain/planner/plan';
import type { Band } from '../../domain/planner/effort';
import type { LoadLevel } from '../../domain/planner/types';
import type { TrainingType } from '../../domain/planner/types';
import { t } from '../../i18n/en';
import type { IconName } from '../../ui/Icon';

export const TYPE_HUE: Record<TrainingType, string> = {
  strength: '#7c5cf0', mobility: '#0fa594', core: '#e08a00', cardio: '#e5446d', fullBody: '#2f7de1', recovery: '#4f9d2f',
  power: '#e0571a', agility: '#0891b2', balance: '#a15bd6', warmup: '#c99700', other: '#7a8699',
};
export const TYPE_ICON: Record<TrainingType, IconName> = {
  strength: 'train', mobility: 'mobility', core: 'target', cardio: 'cardio', fullBody: 'fullBody', recovery: 'leaf',
  power: 'power', agility: 'agility', balance: 'balance', warmup: 'sun', other: 'other',
};
/** How much of the hue goes into the text and the background. tests/plannerLook.test.ts checks the result in every theme. */
export const INK = 50;
export const FILL = 15;
const mix = (hue: string, pct: number, base: string) => `color-mix(in srgb, ${hue} ${pct}%, var(--color-${base}))`;
export const inkOf = (type: TrainingType) => mix(TYPE_HUE[type], INK, 'text');
export const fillOf = (type: TrainingType) => mix(TYPE_HUE[type], FILL, 'surface');

export const EXTERNAL = { training: '#22314f', game: '#5a2350' };
export const ON_EXTERNAL = '#ffffff';
const hatch = (line: string) => `repeating-linear-gradient(135deg, ${line} 0 1px, transparent 1px 8px)`;

export function lookOf(i: Pick<PlanItem, 'source' | 'type' | 'kind'>): { icon: IconName; label: string; card: CSSProperties; ink?: string; dark?: boolean } {
  if (i.source === 'external') {
    const game = i.kind === 'game';
    const color = game ? EXTERNAL.game : EXTERNAL.training;
    return { icon: game ? 'trophy' : 'ball', label: t.planner.kinds[i.kind ?? 'training'], ink: ON_EXTERNAL, dark: true, card: { backgroundColor: color, backgroundImage: hatch('rgb(255 255 255 / .13)'), borderColor: mix('#ffffff', 25, 'line'), color: ON_EXTERNAL } };
  }
  if (i.source === 'busy') return { icon: 'lock', label: t.planner.kinds.busy, card: { backgroundColor: 'var(--color-surface-2)', backgroundImage: hatch('var(--color-line)'), borderColor: 'var(--color-line)' } };
  const type = i.type ?? 'other';
  return { icon: TYPE_ICON[type], label: t.planner.types[type], ink: inkOf(type), card: { backgroundColor: fillOf(type), borderColor: mix(TYPE_HUE[type], 35, 'line') } };
}
/** A plain colour for a dot or a bar. */
export const markOf = (i: Pick<PlanItem, 'source' | 'type' | 'kind'>) => (i.source === 'app' ? TYPE_HUE[i.type ?? 'other'] : i.source === 'external' ? mix(EXTERNAL[i.kind === 'game' ? 'game' : 'training'], 70, 'text') : 'var(--color-muted)');

/** Effort from green to red. The number and the word always stand beside it. */
export const BAND_HUE: Record<Band, string> = { veryLight: '#3fa45b', light: '#3fa45b', moderate: '#d9a300', hard: '#ef7d22', veryHard: '#dc3545' };
export const bandMark = (b: Band) => mix(BAND_HUE[b], 75, 'text');
/** Time and load by where it comes from, the same in every chart. */
export const SHARE = { app: '#3b76e8', external: mix('#22314f', 70, 'text') };

/** Load levels are steps of the theme's accent, so they never look like the green to red of effort. tests/plannerLook.test.ts checks them. */
export const LEVEL_MIX: Record<LoadLevel, [pct: number, base: 'surface' | 'text']> = { low: [20, 'surface'], medium: [42, 'surface'], high: [100, 'surface'], veryHigh: [50, 'text'] };
export const levelFill = (l: LoadLevel) => mix('var(--color-accent)', ...LEVEL_MIX[l]);
/** What is written on it. */
export const LEVEL_INK: Record<LoadLevel, 'text' | 'on-accent' | 'bg'> = { low: 'text', medium: 'text', high: 'on-accent', veryHigh: 'bg' };
/** Still planned: the same colour in stripes. */
export const STRIPES = 'repeating-linear-gradient(135deg, var(--color-accent) 0 3px, color-mix(in srgb, var(--color-accent) 25%, var(--color-surface)) 3px 6px)';
