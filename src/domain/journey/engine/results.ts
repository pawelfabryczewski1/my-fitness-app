// What a finished journey brought, from its own workouts and tests only. Nothing here is estimated.
import type { Exercise, WorkoutSession } from '../../types';
import { exerciseHistories, type ExerciseHistory } from '../../history/records';
import { isCompleted } from '../../history/stats';
import { profileOf, type FitnessProfile } from './profile';
import { evaluate, testStanding, type GuidedJourney, type TestStanding } from './engine';

export interface JourneyResults {
  workouts: number;
  ms: number;
  /** Tests whose best result beats the first one. */
  tests: TestStanding[];
  /** Targets reached, the ones held from the start included. */
  targets: number;
  challenges: { done: number; total: number };
  profile: FitnessProfile;
  /** Exercises whose best logged set beats the one from the first time in this journey, biggest gain first. */
  exercises: { h: ExerciseHistory; first: ExerciseHistory['record'] }[];
}

/** A longer stretch or warm-up is not a better performance. */
const EASY = ['mobility', 'stretches', 'warmup'];
const performs = (e: Exercise | undefined) => !!e && (e.categoryKeys.includes('strength') || !e.categoryKeys.some((k) => EASY.includes(k)));

export function journeyResults(j: GuidedJourney, all: WorkoutSession[], exMap: Map<string, Exercise>, max = 5): JourneyResults {
  const mine = [...new Map(all.filter((s) => !s.deletedAt && s.journeyId === j.id).map((s) => [s.id, s])).values()];
  const exercises = [...exerciseHistories(mine).values()].map((h) => ({ h, first: h.points[0] })).filter((x) => x.h.record !== x.first && performs(exMap.get(x.h.exerciseId)));
  const { challenges } = evaluate(j, all);
  const gain = (x: (typeof exercises)[number]) => x.h.record.value / x.first.value;
  return {
    workouts: mine.filter(isCompleted).length,
    challenges: { done: challenges.filter((c) => c.status === 'done').length, total: challenges.length },
    profile: profileOf(j.run.def, j.run.tests),
    targets: challenges.flatMap((c) => c.milestones).filter((m) => m.status === 'done').length,
    ms: mine.reduce((a, s) => a + s.activeDurationMs, 0),
    tests: j.run.def.tests.map((t) => testStanding(t, j.run.tests)).filter((s) => s.best && s.baseline && s.best.value !== s.baseline.value),
    exercises: exercises.sort((a, b) => gain(b) - gain(a)).slice(0, max),
  };
}
