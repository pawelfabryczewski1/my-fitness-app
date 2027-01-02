// Which body area is worked when: seconds of exercise, not load, and nothing about recovery.
import type { Circuit, Exercise, MuscleKey } from '../types';
import { activeSeconds } from './effort';
import type { PlanItem } from './plan';
import { counts } from './stats';

/** Raise when a muscle moves to another area. */
export const AREAS_VERSION = 1;
export const AREAS = {
  thighs: ['quads', 'hamstrings', 'adductors'],
  hips: ['glutes', 'abductors', 'hipFlexors'],
  calves: ['calves', 'tibialis'],
  core: ['abs', 'obliques', 'transverse', 'lowerBack'],
  back: ['upperBack', 'lats', 'traps'],
  chest: ['chest'],
  shoulders: ['frontDelts', 'rearDelts', 'sideDelts'],
  arms: ['biceps', 'triceps', 'forearms'],
} as const satisfies Record<string, MuscleKey[]>;
export type Area = keyof typeof AREAS;
export const AREA_KEYS = Object.keys(AREAS) as Area[];

export interface ExposureRow { i: PlanItem; exerciseId: string; name: string; seconds: number }
export interface Exposure {
  cells: Record<Area, Record<string, { seconds: number; rows: ExposureRow[] }>>;
  /** LevelApp workouts with known exercises, of all of them. */
  mapped: number;
  app: number;
  external: number;
  most: number;
}

/** An exercise counts once per area, however many muscles of it it trains, so areas overlap and never add up to the workout. */
export function exposure(items: PlanItem[], circuitOf: (i: PlanItem) => Circuit | undefined, exMap: Map<string, Exercise>): Exposure {
  const cells = Object.fromEntries(AREA_KEYS.map((a) => [a, {}])) as Exposure['cells'];
  const out: Exposure = { cells, mapped: 0, app: 0, external: 0, most: 0 };
  for (const i of items) {
    if (!counts(i)) continue;
    if (i.source !== 'app') { out.external += 1; continue; }
    out.app += 1;
    const c = circuitOf(i);
    const work = c ? [...activeSeconds(c)] : [];
    if (!work.length || work.some(([id]) => !exMap.has(id))) { if (!work.some(([id]) => exMap.has(id))) continue; } else out.mapped += 1;
    for (const [id, seconds] of work) {
      const ex = exMap.get(id);
      if (!ex) continue;
      for (const a of AREA_KEYS) {
        if (!ex.primaryMuscles.some((m) => (AREAS[a] as readonly string[]).includes(m))) continue;
        const cell = (cells[a][i.date] ??= { seconds: 0, rows: [] });
        cell.seconds += seconds;
        cell.rows.push({ i, exerciseId: id, name: ex.name, seconds });
        out.most = Math.max(out.most, cell.seconds);
      }
    }
  }
  return out;
}
