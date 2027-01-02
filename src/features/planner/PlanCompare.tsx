import type { WorkoutSession } from '../../domain/types';
import { compareText } from './compare';

/** After a workout: what was planned against what you report. */
export function PlanCompare({ s }: { s: WorkoutSession }) {
  const c = compareText({ plan: s.plan, reported: s.rpe, actualSec: Math.round(s.activeDurationMs / 1000) });
  return <p role="status" className="mb-2 text-[15px] text-muted tabular-nums">{c.line} · <b className="text-text">{c.diff}</b></p>;
}
