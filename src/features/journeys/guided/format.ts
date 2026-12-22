import type { TestDef } from '../../../domain/journey/engine/types';
import { t } from '../../../i18n/en';

/** "45 reps", "3.4 s"; a skill is yes or not yet. */
export const formatTestValue = (d: Pick<TestDef, 'kind' | 'unit'>, value: number) => (d.kind === 'skill' ? (value ? t.guided.yes : t.guided.no) : `${Math.round(value * 100) / 100} ${d.unit}`.trim());
