// Training load in three separate views: what was planned, what was logged, and the two together for the rest of the week.
// One place for all of it, so the board, the panel, the previews and the four weeks can never disagree.
import { plusDays, zonedToUtc } from '../calendar/time';
import { isEffort, loadOf } from './effort';
import { counts } from './stats';
import type { PlanItem } from './plan';

export const SERIES = ['planned', 'logged', 'forecast'] as const;
export type Series = (typeof SERIES)[number];

export interface LoadRow {
  i: PlanItem;
  date: string;
  effort?: number;
  /** Seconds of it on this day. Missing = the time was not recorded. */
  seconds?: number;
  /** Missing = not known, never zero. */
  au?: number;
  /** Reported rather than expected. */
  logged: boolean;
  /** The part after midnight of something that began the day before. */
  carried: boolean;
}
export interface LoadSum {
  /** Of the rated ones. */
  au: number;
  /** Highest effort of one session. */
  top?: number;
  n: number;
  rated: number;
  seconds: number;
  ratedSeconds: number;
  /** From LevelApp workouts, of `au`. */
  appAu: number;
}
export interface LoadDay extends LoadSum { date: string; rows: LoadRow[] }
export interface Load extends LoadSum { series: Series; days: LoadDay[] }

const empty = (): LoadSum => ({ au: 0, n: 0, rated: 0, seconds: 0, ratedSeconds: 0, appAu: 0 });

/** Effort and length of one session in a view; undefined = it is not part of it. */
function valueOf(i: PlanItem, series: Series): { effort?: number; seconds?: number; au?: number; logged: boolean } | undefined {
  if (!counts(i)) return undefined;
  const done = i.status === 'completed';
  const logged = { effort: i.reported, seconds: i.actualSec, au: i.au, logged: true };
  if (series === 'logged') return done ? logged : undefined;
  if (series === 'forecast' && done) return logged;
  // Done without being planned; or its day went by without it.
  if (i.session || i.adhoc || (series === 'forecast' && i.status === 'missed')) return undefined;
  return { effort: i.plan?.effort, seconds: i.plan?.seconds ?? i.seconds, logged: false };
}

/** The effort holds for the whole session, so its minutes are split at midnight and rated alike. */
export function loadFor(items: PlanItem[], from: string, to: string, timeZone: string, series: Series = 'planned'): Load {
  const out: Load = { ...empty(), series, days: [] };
  const rows = new Map<string, LoadRow[]>();
  const put = (r: LoadRow) => { const l = rows.get(r.date); if (l) l.push(r); else rows.set(r.date, [r]); };
  const midnight = new Map<string, number>();
  const startOf = (d: string) => { let x = midnight.get(d); if (x === undefined) midnight.set(d, (x = zonedToUtc(d, '00:00', timeZone))); return x; };
  for (const i of items) {
    const v = valueOf(i, series);
    if (!v) continue;
    // A load you typed in stands for itself: no effort is worked out from it, so it never makes a hard day.
    const effort = v.au === undefined && isEffort(v.effort) ? v.effort : undefined;
    const auOf = (seconds: number | undefined) => (v.au !== undefined ? v.au * (v.seconds ? (seconds ?? v.seconds) / v.seconds : 1) : effort === undefined || seconds === undefined ? undefined : loadOf(effort, seconds));
    const row = (date: string, seconds: number | undefined) => put({ i, date, effort, seconds, au: auOf(seconds), logged: v.logged, carried: date !== i.date });
    if (i.start === undefined || !v.seconds) { row(i.date, v.seconds); continue; }
    const end = i.start + v.seconds * 1000;
    for (let d = i.date, at = i.start; at < end; d = plusDays(d, 1)) {
      const stop = Math.min(end, startOf(plusDays(d, 1)));
      row(d, (stop - at) / 1000);
      at = stop;
    }
  }
  for (let d = from; d <= to; d = plusDays(d, 1)) {
    const day: LoadDay = { ...empty(), date: d, rows: rows.get(d) ?? [] };
    for (const r of day.rows) {
      const one = r.carried ? 0 : 1;
      day.n += one; day.seconds += r.seconds ?? 0;
      if (r.effort !== undefined) day.top = Math.max(day.top ?? 0, r.effort);
      if (r.au === undefined) continue;
      day.au += r.au; day.rated += one; day.ratedSeconds += r.seconds ?? 0;
      if (r.i.source === 'app') day.appAu += r.au;
    }
    out.days.push(day);
    for (const k of ['au', 'n', 'rated', 'seconds', 'ratedSeconds', 'appAu'] as const) out[k] += day[k];
    if (day.top !== undefined) out.top = Math.max(out.top ?? 0, day.top);
  }
  return out;
}
/** Days with a session at or above `hard`. */
export const hardDays = (l: Load, hard: number) => l.days.filter((d) => d.top !== undefined && d.top >= hard).length;

/** The load of one session by itself: as done once it is done, until then as planned. */
export function itemLoad(i: PlanItem): { au?: number; logged: boolean } {
  const v = valueOf(i, i.status === 'completed' ? 'logged' : 'planned');
  if (!v) return { logged: false };
  return { au: v.au ?? (isEffort(v.effort) && v.seconds !== undefined ? loadOf(v.effort, v.seconds) : undefined), logged: v.logged };
}
