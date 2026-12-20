import type { AssessmentRound, Journey, WorkoutSession } from '../types';
import type { TemplateDef } from '../templates/templates';
import { dayKey } from '../history/stats';
import { addDays, daysBetween } from './journey';

/**
 * A levelled journey programme (D104): fixed workout "slots" whose content steps up level by level,
 * plus physical tests repeated on set weeks. The journey keeps the same circuits; applying a level
 * rewrites their blocks and the weekly counts.
 */
export interface ProgrammeSlot {
  /** Template key of the circuit that fills this slot. */
  templateKey: string;
  name: string;
}

export interface ProgrammeLevel {
  n: number;
  name: string;
  /** 1-based, inclusive. */
  fromWeek: number;
  toWeek: number;
  focus: string[];
  /** Sessions per week by slot template key; missing = 0. */
  perWeek: Record<string, number>;
}

export type TestKind = 'number' | 'load';
export interface ProgrammeTest {
  key: string;
  name: string;
  /** What it measures. */
  measures: string;
  how: string;
  /** 'number': one value (per side when `sides`). 'load': kg × reps, compared by estimated 1-rep max. */
  kind: TestKind;
  unit: string;
  sides?: boolean;
  /** For 'load' tests and the "best logged set" hint. */
  exerciseId?: string;
  max?: number;
}

export interface Programme {
  key: string;
  weeks: number;
  slots: ProgrammeSlot[];
  levels: ProgrammeLevel[];
  tests: ProgrammeTest[];
  /** Weeks the tests are due: 0 = before the first session. */
  testWeeks: number[];
  /** The slot's workout at a level. */
  workout: (templateKey: string, level: number) => TemplateDef;
  /** Weekly-structure and match-week advice shown on the journey. */
  schedule: string[];
}

// ---------- weeks and levels ----------

/** 1-based week of the journey (0 = not started yet), capped at the programme length. */
export function journeyWeek(j: Pick<Journey, 'startDate'>, p: Pick<Programme, 'weeks'>, now = Date.now()): number {
  const d = daysBetween(j.startDate, dayKey(now));
  if (d < 0) return 0;
  return Math.min(p.weeks, Math.floor(d / 7) + 1);
}

export function levelForWeek(p: Pick<Programme, 'levels'>, week: number): ProgrammeLevel {
  return p.levels.find((l) => week >= l.fromWeek && week <= l.toWeek) ?? (week < 1 ? p.levels[0] : p.levels[p.levels.length - 1]);
}

/** Date range of a level, YYYY-MM-DD inclusive. */
export function levelDates(j: Pick<Journey, 'startDate'>, l: ProgrammeLevel): { from: string; to: string } {
  return { from: addDays(j.startDate, (l.fromWeek - 1) * 7), to: addDays(j.startDate, l.toWeek * 7 - 1) };
}

/** Weekly counts by circuit id for a level, for the journey's circuits that fill a slot. */
export function perWeekByCircuit(p: Programme, level: number, circuits: { id: string; templateKey?: string }[]): Record<string, number> {
  const l = p.levels.find((x) => x.n === level) ?? p.levels[0];
  const out: Record<string, number> = {};
  for (const c of circuits) if (c.templateKey && p.slots.some((s) => s.templateKey === c.templateKey)) out[c.id] = l.perWeek[c.templateKey] ?? 0;
  return out;
}

/** Planned sessions across the whole programme (sum of each level's weekly total × its weeks). */
export function plannedSessions(p: Programme): number {
  return p.levels.reduce((a, l) => a + Object.values(l.perWeek).reduce((x, y) => x + y, 0) * (l.toWeek - l.fromWeek + 1), 0);
}

export interface LevelProgress { level: ProgrammeLevel; done: number; planned: number; from: string; to: string; state: 'done' | 'current' | 'upcoming' }

export function levelProgress(p: Programme, j: Journey, sessions: WorkoutSession[], now = Date.now()): LevelProgress[] {
  const week = journeyWeek(j, p, now);
  const today = dayKey(now);
  const mine = sessions.filter((s) => !s.deletedAt && s.journeyId === j.id);
  return p.levels.map((level) => {
    const { from, to } = levelDates(j, level);
    const done = mine.filter((s) => { const d = dayKey(s.startedAt); return d >= from && d <= to; }).length;
    const planned = Object.values(level.perWeek).reduce((a, b) => a + b, 0) * (level.toWeek - level.fromWeek + 1);
    const state = today > to ? 'done' : week >= level.fromWeek ? 'current' : 'upcoming';
    return { level, done, planned, from, to, state };
  });
}

// ---------- tests ----------

/** Estimated one-rep max (Epley), rounded to 0.5 kg. Reps above 12 are not reliable, so they are capped. */
export function e1rm(kg: number, reps: number): number {
  if (!kg || !reps) return 0;
  const r = Math.min(reps, 12);
  return Math.round(kg * (1 + r / 30) * 2) / 2;
}

/** Result keys a test stores: "key", or "key:L" / "key:R"; load tests store "key:kg" and "key:reps". */
export function resultKeys(t: ProgrammeTest): string[] {
  if (t.kind === 'load') return [`${t.key}:kg`, `${t.key}:reps`];
  return t.sides ? [`${t.key}:L`, `${t.key}:R`] : [t.key];
}

/** The value compared across rounds, per side: e1RM for load tests. */
export function testValues(t: ProgrammeTest, results: Record<string, number> | undefined): { side?: 'L' | 'R'; value: number }[] {
  if (!results) return [];
  if (t.kind === 'load') {
    const kg = results[`${t.key}:kg`], reps = results[`${t.key}:reps`];
    return kg && reps ? [{ value: e1rm(kg, reps) }] : [];
  }
  if (t.sides) return (['L', 'R'] as const).flatMap((side) => (results[`${t.key}:${side}`] !== undefined ? [{ side, value: results[`${t.key}:${side}`] }] : []));
  return results[t.key] !== undefined ? [{ value: results[t.key] }] : [];
}

export const pctChange = (from: number | undefined, to: number | undefined) =>
  from === undefined || to === undefined || from === 0 ? undefined : Math.round(((to - from) / Math.abs(from)) * 1000) / 10;

export interface TestRow {
  test: ProgrammeTest;
  side?: 'L' | 'R';
  start?: number;
  previous?: number;
  current?: number;
  /** Current vs start, %. */
  change?: number;
  /** Current vs previous, %. */
  sincePrevious?: number;
}

/** Rounds in week order; "start" = first round with a value, "current" = latest, "previous" = the one before it. */
export function testRows(p: Programme, rounds: AssessmentRound[] = []): TestRow[] {
  const sorted = [...rounds].sort((a, b) => a.week - b.week || a.date.localeCompare(b.date));
  const rows: TestRow[] = [];
  for (const test of p.tests) {
    const sides: ('L' | 'R' | undefined)[] = test.kind === 'number' && test.sides ? ['L', 'R'] : [undefined];
    for (const side of sides) {
      const series = sorted.flatMap((r) => testValues(test, r.results).filter((v) => v.side === side).map((v) => v.value));
      const start = series[0];
      const current = series.length > 1 ? series[series.length - 1] : undefined;
      const previous = series.length > 2 ? series[series.length - 2] : undefined;
      rows.push({ test, side, start, previous, current, change: pctChange(start, current), sincePrevious: pctChange(previous, current) });
    }
  }
  return rows;
}

/** Best logged set (by e1RM) of an exercise in the journey's sessions. */
export function bestLoggedSet(sessions: WorkoutSession[], journeyId: string, exerciseId: string): { kg: number; reps: number } | undefined {
  let best: { kg: number; reps: number } | undefined;
  for (const s of sessions) {
    if (s.deletedAt || s.journeyId !== journeyId) continue;
    for (const x of s.sets) {
      if (x.status !== 'completed' || x.exerciseId !== exerciseId || !x.weightKg || !x.reps) continue;
      if (!best || e1rm(x.weightKg, x.reps) > e1rm(best.kg, best.reps)) best = { kg: x.weightKg, reps: x.reps };
    }
  }
  return best;
}

// ---------- milestones ----------

export interface Milestone { key: string; week: number; label: string; done: boolean; due: boolean }

/** Test rounds plus the end of each level. A level milestone is done once its last day has passed. */
export function milestones(p: Programme, j: Journey, now = Date.now()): Milestone[] {
  const week = journeyWeek(j, p, now);
  const today = dayKey(now);
  const rounds = new Set((j.assessments ?? []).filter((r) => Object.keys(r.results).length).map((r) => r.week));
  const out: Milestone[] = [];
  for (const w of p.testWeeks) {
    out.push({ key: `test-${w}`, week: w, label: w === 0 ? 'Starting tests' : w === p.weeks ? 'Final tests' : `Week ${w} tests`, done: rounds.has(w), due: !rounds.has(w) && week >= w });
  }
  for (const l of p.levels) {
    const { to } = levelDates(j, l);
    out.push({ key: `level-${l.n}`, week: l.toWeek, label: `Level ${l.n} complete: ${l.name}`, done: today > to, due: false });
  }
  return out.sort((a, b) => a.week - b.week || (a.key.startsWith('level') ? -1 : 1));
}

/** The test round due now (0 before the start, then each test week once reached), if not recorded yet. */
export function dueTestWeek(p: Programme, j: Journey, now = Date.now()): number | undefined {
  const week = journeyWeek(j, p, now);
  const done = new Set((j.assessments ?? []).filter((r) => Object.keys(r.results).length).map((r) => r.week));
  return p.testWeeks.find((w) => !done.has(w) && (w === 0 || week >= w));
}

/** For "Plan this journey": weekly counts by circuit for the programme week a date falls in. */
export function perWeekOnDate(p: Programme, j: Pick<Journey, 'startDate'>, circuits: { id: string; templateKey?: string }[]) {
  return (date: string) => perWeekByCircuit(p, levelForWeek(p, Math.max(1, Math.floor(daysBetween(j.startDate, date) / 7) + 1)).n, circuits);
}
