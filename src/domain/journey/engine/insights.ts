// What a coach would point out about a journey right now. Facts from stored results and workouts only; words are in i18n.
import type { WorkoutSession } from '../../types';
import { isCompleted } from '../../history/stats';
import type { EngineState, GuidedJourney, TestStanding } from './engine';
import { effortOf, paceOf } from './adapt';
import { profileOf } from './profile';
import type { Area } from './types';

export type Insight =
  | { kind: 'opportunity'; area: Area }
  | { kind: 'better'; test: TestStanding }
  | { kind: 'noChange'; test: TestStanding }
  | { kind: 'worse'; test: TestStanding }
  | { kind: 'consistency'; done: number; planned: number; weeks: number }
  | { kind: 'effort'; level: 'easy' | 'hard'; n: number }
  | { kind: 'nextChallenge'; name: string; left?: number };

const WEEK = 7 * 86_400_000;

export function insights(j: GuidedJourney, state: EngineState, sessions: WorkoutSession[], now = Date.now()): Insight[] {
  const out: Insight[] = [];
  const { weakest } = profileOf(j.run.def, j.run.tests);
  if (weakest.length) out.push({ kind: 'opportunity', area: weakest[0] });

  // The newest repeated test says how it is going.
  const tests = [...new Set(state.areas.flatMap((a) => a.tests))].filter((s) => s.results.length > 1 && s.def.kind !== 'skill').sort((a, b) => b.latest!.at - a.latest!.at);
  const last = tests[0];
  if (last) {
    const by = (last.latest!.value - last.baseline!.value) * (last.def.lowerIsBetter ? -1 : 1);
    out.push({ kind: by > 0 ? 'better' : by < 0 ? 'worse' : 'noChange', test: last });
  }

  const mine = sessions.filter((s) => !s.deletedAt && s.journeyId === j.id).sort((a, b) => a.endedAt - b.endedAt);
  const weeks = Math.min(4, Math.floor((now - (mine[0]?.startedAt ?? now)) / WEEK));
  if (weeks >= 1) out.push({ kind: 'consistency', done: mine.filter((s) => isCompleted(s) && s.endedAt > now - weeks * WEEK).length, planned: weeks * paceOf(j.adjustments, j.run.def.perWeek), weeks });

  const signs = mine.flatMap((s) => effortOf(s) ?? []).slice(-3);
  if (signs.length === 3 && signs.every((x) => x === signs[0]) && signs[0] !== 'fine') out.push({ kind: 'effort', level: signs[0], n: 3 });

  const at = state.current ? state.challenges.indexOf(state.current) : -1;
  const next = at >= 0 ? state.challenges[at + 1] : undefined;
  if (next) { const g = state.current!.goals.find((x) => x.cond.type === 'steps' || x.cond.type === 'workouts'); out.push({ kind: 'nextChallenge', name: next.def.name, left: g && Math.max(0, g.need - g.have) }); }
  return out;
}
