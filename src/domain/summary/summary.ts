import type { Block, Circuit, CircuitExercise, Exercise } from '../types';
import { WEIGHT } from '../muscles/taxonomy';
import { SIDE_SWITCH_SEC } from '../timeline/buildTimeline';

/** Rough time per rep, used only for estimates of rep-based work. */
export const SEC_PER_REP = 3;

export function workSec(x: CircuitExercise): number {
  const one = x.mode === 'time' ? (x.durationSec ?? 0) : (x.reps ?? 0) * SEC_PER_REP;
  return x.splitSides ? one * 2 + (x.switchSec ?? SIDE_SWITCH_SEC) : one;
}

/** Whether a workout fits the time you have; estimates may run up to a minute over. */
export const fitsMinutes = (totalSec: number, minutes: number) => totalSec <= minutes * 60 + 60;

export interface BlockEstimate {
  totalSec: number;
  approximate: boolean; // true when rep-based work is estimated
}

export function estimateBlock(b: Block): BlockEstimate {
  const approximate = b.exercises.some((x) => x.mode === 'reps');
  const f = b.format;
  if (f?.type === 'amrap') return { totalSec: f.capSec, approximate: false };
  if (f?.type === 'emom') return { totalSec: f.minutes * f.minuteSec, approximate: false };
  if (b.exercises.length === 0) return { totalSec: 0, approximate: false };
  const n = b.exercises.length;
  // Unilateral exercises include the short switch between sides (see workSec).
  const perRound = b.exercises.reduce((s, x) => s + workSec(x), 0) + (n - 1) * b.restBetweenExercisesSec;
  const total = b.rounds * perRound + (b.rounds - 1) * b.restBetweenRoundsSec;
  return { totalSec: total, approximate };
}

export interface CircuitSummary {
  totalSec: number;
  approximate: boolean;
  exerciseCount: number; // distinct exercise slots
  setCount: number; // exercise slots × rounds
  muscles: Partial<Record<string, number>>; // 0..1 intensity
  equipmentKeys: string[];
}

export function summarizeCircuit(c: Circuit, lookup: (id: string) => Exercise | undefined): CircuitSummary {
  const blocks = c.blocks.filter((b) => b.exercises.length > 0 || b.format?.type === 'amrap' || b.format?.type === 'emom');
  let total = blocks.length ? c.getReadySec + (c.finishSec ?? 0) : 0;
  let approximate = false;
  let exerciseCount = 0;
  let setCount = 0;
  const load: Partial<Record<string, number>> = {};
  const equipment = new Set<string>();

  blocks.forEach((b, i) => {
    const est = estimateBlock(b);
    total += est.totalSec + (i > 0 ? c.restBetweenBlocksSec : 0);
    approximate ||= est.approximate;
    exerciseCount += b.exercises.length;
    setCount += b.exercises.length * (b.format?.type === 'amrap' || b.format?.type === 'emom' ? 1 : b.rounds);
    for (const x of b.exercises) {
      const ex = lookup(x.exerciseId);
      if (!ex) continue;
      const weight = b.kind === 'main' ? b.rounds : 0.5;
      for (const m of ex.primaryMuscles) load[m] = (load[m] ?? 0) + weight;
      for (const m of ex.secondaryMuscles) load[m] = (load[m] ?? 0) + weight * WEIGHT.secondary;
      for (const k of ex.equipmentKeys) if (k !== 'bodyweight') equipment.add(k);
    }
  });

  const max = Math.max(0, ...Object.values(load).map((v) => v ?? 0));
  const muscles: Partial<Record<string, number>> = {};
  if (max > 0) for (const [m, v] of Object.entries(load)) muscles[m] = Math.round(((v ?? 0) / max) * 100) / 100;

  return { totalSec: total, approximate, exerciseCount, setCount, muscles, equipmentKeys: [...equipment] };
}

export function formatDuration(sec: number): string {
  const s = Math.round(sec);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const r = s % 60;
  if (h) return `${h} h ${m} min`;
  if (m >= 10 || (m && !r)) return `${m} min`;
  if (m) return `${m}:${String(r).padStart(2, '0')} min`;
  return `${r} s`;
}
