// "Show only": hides things on the board and picks the subset in the statistics. Totals of the board always count everything.
import type { Difficulty } from '../types';
import type { PlanItem } from './plan';
import type { TrainingType } from './types';

export interface PlanFilter {
  source: 'all' | 'app' | 'external' | 'busy';
  status: 'all' | 'open' | 'done' | 'missed';
  types: TrainingType[];
  levels: (Difficulty | 'none')[];
  /** Journey ids; 'none' = workouts outside a journey. */
  journeys: string[];
  tag?: string;
  date?: string;
}
export const NO_PLAN_FILTER: PlanFilter = { source: 'all', status: 'all', types: [], levels: [], journeys: [] };
export const planFilterCount = (f: PlanFilter) => Number(f.source !== 'all') + Number(f.status !== 'all') + f.types.length + f.levels.length + f.journeys.length + Number(!!f.tag) + Number(!!f.date);

export function matchesPlan(i: PlanItem, f: PlanFilter): boolean {
  if (f.source !== 'all' && i.source !== f.source) return false;
  if (f.date && i.date !== f.date) return false;
  if (f.status === 'open' && i.status !== 'planned') return false;
  if (f.status === 'done' && i.status !== 'completed') return false;
  if (f.status === 'missed' && i.status !== 'missed' && i.status !== 'skipped') return false;
  // What only a workout has.
  if (!f.types.length && !f.levels.length && !f.journeys.length && !f.tag) return true;
  return i.source === 'app' && (!f.types.length || f.types.includes(i.type ?? 'other')) && (!f.levels.length || f.levels.includes(i.level ?? 'none'))
    && (!f.journeys.length || f.journeys.includes((i.entry ?? i.session)?.journeyId ?? 'none')) && (!f.tag || i.tags.some((x) => x.trim().toLowerCase() === f.tag!.trim().toLowerCase()));
}
