// The expected effort and length of a planned workout as they were when it started, kept beside the running workout.
import { startPlanOf } from '../../data/plannerRepo';
import type { StartPlan } from '../../domain/planner/types';

const KEY = 'player-plan';
export async function keepStartPlan(startedAt: number, scheduleId?: string) {
  try {
    localStorage.removeItem(KEY);
    const plan = scheduleId && await startPlanOf(scheduleId);
    if (plan) localStorage.setItem(KEY, JSON.stringify({ startedAt, plan }));
  } catch { /* the workout itself goes on; the plan is read again when it is saved */ }
}
export function startPlanFor(startedAt: number): { plan?: StartPlan } {
  try {
    const x = JSON.parse(localStorage.getItem(KEY) ?? 'null') as { startedAt: number; plan: StartPlan } | null;
    return x?.startedAt === startedAt ? { plan: x.plan } : {};
  } catch { return {}; }
}
