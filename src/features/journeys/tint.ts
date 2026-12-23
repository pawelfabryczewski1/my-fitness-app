import type { JourneyColor, JourneyGoal } from '../../domain/types';

/** One colour per category, so you recognise the kind of journey at a glance. */
const CATEGORY: Record<JourneyGoal, string> = { strength: '#d9480f', mobility: '#2f6bf0', skill: '#8650f0', endurance: '#188a43', fatLoss: '#d61f5b', custom: '#64748b' };
/** Colours picked by hand. */
const PICKED: Record<Exclude<JourneyColor, 'category'>, string> = { accent: '#d9480f', rest: '#2f6bf0', ready: '#b07510', done: '#188a43', danger: '#dc3535', muted: '#64748b' };

/** Every journey tint: the same in all themes, dark enough for a white drawing and light enough to stand out on dark cards (tests/journeyIcons.test.ts). */
export const JOURNEY_TINTS = [...Object.values(CATEGORY), ...Object.values(PICKED)];

/** A journey calls its category `goal`, a shared definition `category`. */
export type Tinted = { color: JourneyColor } & ({ goal: JourneyGoal } | { category: JourneyGoal });
/** The colour a journey is drawn in. */
export function journeyTint(j: Tinted): string {
  return j.color === 'category' ? CATEGORY['goal' in j ? j.goal : j.category] : PICKED[j.color];
}
