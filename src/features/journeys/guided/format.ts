import type { TestDef } from '../../../domain/journey/engine/types';
import { t } from '../../../i18n/en';

/** "45 reps", "3.4 s"; a skill is yes or not yet. */
export const formatTestValue = (d: Pick<TestDef, 'kind' | 'unit'>, value: number) => (d.kind === 'skill' ? (value ? t.guided.yes : t.guided.no) : `${Math.round(value * 100) / 100} ${d.unit}`.trim());

/** How much better the best result is than the first, in percent; nothing when that says little (from zero or below). */
export function improvement(d: Pick<TestDef, 'kind' | 'lowerIsBetter'>, first: number, best: number): string | undefined {
  if (d.kind === 'skill' || d.kind === 'flexibility' || d.kind === 'angle' || first <= 0 || best < 0) return undefined;
  const pct = Math.round((Math.abs(best - first) / first) * 100);
  return pct ? `${d.lowerIsBetter ? '−' : '+'}${pct}%` : undefined;
}
