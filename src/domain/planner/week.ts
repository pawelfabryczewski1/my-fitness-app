// What you asked of a week, and where the plan doesn't keep to it. Pure rules over the whole calendar, hidden items included.
import { isMarkedRest } from '../calendar/day';
import { dateIn, diffDays, plusDays, weekdayOf, zonedToUtc } from '../calendar/time';
import { conflictAt, laneOf, windowsFor } from './availability';
import type { PlanContext } from './changes';
import { EFFORT_RULES } from './effort';
import { countedItems, planItems, type PlanItem } from './plan';
import { counts, planStats, type PlanStats } from './stats';
import type { PlannerSettings, TrainingType, WeekPrefs, WeekTarget } from './types';

const HOUR = 3_600_000;
export const prefsOf = (p: PlannerSettings | undefined, week: string): WeekPrefs => p?.weeks?.[week] ?? p?.week ?? {};
export const hasPrefs = (w: WeekPrefs) => Object.values(w).some((v) => v !== undefined && v !== false && !(Array.isArray(v) && !v.length));
export const hardFrom = (w: WeekPrefs) => w.hard ?? EFFORT_RULES.hard;

// ---------- workouts that follow each other ----------

export const GROUP_GAP_MIN = 5;
/** Open LevelApp workouts that follow each other within five minutes, in the same half of a day. Only a way to show them: each one stays its own. */
export function clusters(items: PlanItem[]): PlanItem[][] {
  const timed = items.filter((i) => i.start !== undefined && i.status !== 'skipped').sort((a, b) => a.start! - b.start! || a.end! - b.end!);
  const out: PlanItem[][] = [];
  const member = (i: PlanItem) => i.source === 'app' && !i.session && (i.status === 'planned' || i.status === 'missed');
  for (const i of timed) {
    const g = out.at(-1);
    const last = g?.at(-1);
    const gap = last ? i.start! - last.end! : -1;
    if (g && last && member(i) && member(last) && gap >= 0 && gap <= GROUP_GAP_MIN * 60_000 && i.date === last.date && laneOf(i.startTime!) === laneOf(last.startTime!)) g.push(i);
    else out.push([i]);
  }
  return out.filter((g) => g.length > 1);
}
export interface GroupFacts { from: string; to: string; seconds: number; gaps: number; type?: TrainingType; name?: string }
export function groupFacts(g: PlanItem[]): GroupFacts {
  const seconds = g.reduce((s, i) => s + i.seconds, 0);
  const plain = (i: PlanItem) => i.name.replace(/\s*\((Beginner|Intermediate|Advanced)\)$/, '');
  return {
    from: g[0].startTime!, to: g.at(-1)!.endTime!, seconds, gaps: (g.at(-1)!.end! - g[0].start!) / 1000 - seconds,
    type: g.every((i) => i.type === g[0].type) ? g[0].type : undefined, name: g.every((i) => plain(i) === plain(g[0])) ? plain(g[0]) : undefined,
  };
}

// ---------- rules ----------

export type Reason =
  | { kind: 'overlap'; with: PlanItem }
  | { kind: 'lost' }
  | { kind: 'less'; max: number }
  | { kind: 'light'; effort?: number; max: number }
  | { kind: 'match'; gapSec: number; hours: number; game: PlanItem }
  | { kind: 'matchDay'; game: PlanItem }
  | { kind: 'rest' }
  | { kind: 'hours' }
  | { kind: 'timeNeeded'; game: PlanItem }
  | { kind: 'matchEffort'; effort: number; max: number; game: PlanItem }
  | { kind: 'dayEffort'; effort: number; max: number }
  | { kind: 'hardRun'; days: number; max: number }
  | { kind: 'unverified' };
/** A real overlap first, wishes about effort last. */
const RANK: Reason['kind'][] = ['overlap', 'lost', 'less', 'light', 'match', 'matchDay', 'rest', 'hours', 'matchEffort', 'dayEffort', 'hardRun', 'timeNeeded', 'unverified'];
/** Why nothing moves it by itself. */
export type Hold = 'locked' | 'group' | 'fixed';
export interface Issue { item: PlanItem; reason: Reason; hold?: Hold }

/** A wish for one review only; nothing of it is kept. */
export type Scenario =
  | { is: 'check' }
  | { is: 'lost'; date: string }
  | { is: 'less'; date: string; max: number }
  | { is: 'light'; date: string; max: number }
  | { is: 'missed'; id: string };

/** One week with enough around it: games after it, hard days before and after, anything that reaches over midnight. */
export interface WeekView {
  ctx: PlanContext;
  week: string;
  to: string;
  prefs: WeekPrefs;
  /** Without what was done unplanned. */
  items: PlanItem[];
  /** `items` and the days around them. */
  near: PlanItem[];
  games: PlanItem[];
}
export function weekView(ctx: PlanContext, week: string): WeekView {
  const prefs = prefsOf(ctx.cal.planner, week);
  const after = Math.max(Math.ceil((prefs.matchHours ?? 0) / 24) + 1, (prefs.hardRun ?? 0) + 1);
  const to = plusDays(week, 6);
  const near = planItems(ctx, plusDays(week, -(prefs.hardRun ?? 0) - 1), plusDays(to, after));
  return { ctx, week, to, prefs, near, items: near.filter((i) => i.date >= week && i.date <= to), games: near.filter((i) => i.kind === 'game' && !i.adhoc && i.status !== 'skipped') };
}

/** Still to come, so a plan may be made for it. */
export const isOpen = (i: PlanItem, now: number, today: string) => i.status === 'planned' && (i.start === undefined ? i.date >= today : i.start > now);

const asks = (w: WeekPrefs) => w.matchEffort !== undefined || w.hardRun !== undefined || !!w.dayEffort && Object.keys(w.dayEffort).length > 0;

/** Effort wishes: how it would be with this one in its place. Unknown is said, never taken for easy. */
function effortReason(i: PlanItem, v: WeekView): Reason | undefined {
  const { prefs } = v;
  if (!asks(prefs)) return undefined;
  const effort = i.plan?.effort;
  const cap = prefs.dayEffort?.[weekdayOf(i.date)];
  const game = prefs.matchEffort !== undefined && prefs.matchHours && i.end !== undefined ? v.games.find((g) => g.id !== i.id && g.start! - i.end! >= 0 && g.start! - i.end! < prefs.matchHours! * HOUR) : undefined;
  if (effort === undefined) return cap !== undefined || game || prefs.hardRun !== undefined ? { kind: 'unverified' } : undefined;
  if (game && effort > prefs.matchEffort!) return { kind: 'matchEffort', effort, max: prefs.matchEffort!, game };
  if (cap !== undefined && effort > cap) return { kind: 'dayEffort', effort, max: cap };
  const hard = hardFrom(prefs);
  if (prefs.hardRun !== undefined && effort >= hard) {
    const isHard = (d: string) => v.near.some((x) => x.id !== i.id && x.date === d && counts(x) && (x.reported ?? x.plan?.effort ?? -1) >= hard);
    let days = 1;
    for (const dir of [-1, 1]) for (let n = 1; n <= prefs.hardRun && isHard(plusDays(i.date, dir * n)); n++) days += 1;
    if (days > prefs.hardRun) return { kind: 'hardRun', days, max: prefs.hardRun };
  }
  return undefined;
}

/** Why a workout can't or shouldn't be where it is, the strongest reason first. `placing`: for a new place, where usual hours and rest days hold too. */
export function reasonFor(i: PlanItem, v: WeekView, s: Scenario, placing = false): Reason | undefined {
  const { prefs, ctx } = v;
  if (i.start !== undefined) {
    const hit = conflictAt(i.start, i.seconds, v.near.filter((x) => x.id !== i.id));
    if (hit) return { kind: 'overlap', with: hit };
  }
  if (s.is === 'lost' && s.date === i.date) return { kind: 'lost' };
  if (s.is === 'less' && s.date === i.date && i.seconds > s.max * 60) return { kind: 'less', max: s.max };
  if (s.is === 'light' && s.date === i.date && (i.plan?.effort === undefined || i.plan.effort > s.max)) return { kind: 'light', effort: i.plan?.effort, max: s.max };
  const guarded = !!prefs.matchHours && !!i.type && !!prefs.matchTypes?.includes(i.type);
  if (guarded && i.end !== undefined) {
    // From the end of the workout to the start of the game; exactly the chosen hours are enough.
    const game = v.games.find((g) => g.start! >= i.end! && g.start! - i.end! < prefs.matchHours! * HOUR);
    if (game) return { kind: 'match', gapSec: (game.start! - i.end!) / 1000, hours: prefs.matchHours!, game };
  }
  const today = v.games.find((g) => g.date === i.date);
  if (prefs.matchDayClear && today) return { kind: 'matchDay', game: today };
  if (isMarkedRest(i.date, ctx.cal) || (placing && ctx.cal.restWeekdays?.includes(weekdayOf(i.date)) && ctx.cal.restDates?.[i.date] === undefined)) return { kind: 'rest' };
  if (i.start !== undefined && (placing || ctx.cal.planner?.windows?.length)) {
    const [from, end] = [i.start, i.end!];
    const inside = windowsFor(i.date, ctx.cal.planner).some((w) => zonedToUtc(i.date, w.from, ctx.timeZone) <= from && end <= zonedToUtc(i.date, w.to, ctx.timeZone));
    if (!inside) return { kind: 'hours' };
  }
  const effort = effortReason(i, v);
  if (effort && effort.kind !== 'unverified') return effort;
  if (i.start === undefined && guarded) {
    const dayEnd = zonedToUtc(plusDays(i.date, 1), '00:00', ctx.timeZone);
    const dayStart = zonedToUtc(i.date, '00:00', ctx.timeZone);
    const game = v.games.find((g) => g.start! > dayStart && g.start! - dayEnd < prefs.matchHours! * HOUR);
    if (game) return { kind: 'timeNeeded', game };
  }
  return effort;
}

export function issuesOf(v: WeekView, s: Scenario = { is: 'check' }): Issue[] {
  const today = dateIn(v.ctx.now, v.ctx.timeZone);
  const grouped = new Set(clusters(v.items).flat().map((i) => i.id));
  const out = v.items.filter((i) => isOpen(i, v.ctx.now, today)).flatMap((item): Issue[] => {
    if (item.source === 'busy') return [];
    if (item.source === 'external') {
      // Never moved; said so the limit is not silently broken by what is fixed.
      const reason = effortReason(item, v);
      return reason && reason.kind !== 'unverified' ? [{ item, reason, hold: 'fixed' }] : [];
    }
    const reason = reasonFor(item, v, s);
    return reason ? [{ item, reason, hold: item.locked ? 'locked' : grouped.has(item.id) ? 'group' : undefined }] : [];
  });
  return out.sort((a, b) => Number(a.hold === 'fixed') - Number(b.hold === 'fixed') || RANK.indexOf(a.reason.kind) - RANK.indexOf(b.reason.kind) || a.item.date.localeCompare(b.item.date) || (a.item.start ?? 0) - (b.item.start ?? 0) || a.item.id.localeCompare(b.item.id));
}

// ---------- time and targets ----------

export interface TargetState extends WeekTarget { have: number }
const meets = (i: PlanItem, x: WeekTarget) => i.source === 'app' && counts(i) && i.type === x.type && (!x.level || i.level === x.level);
export const targetStates = (items: PlanItem[], w: WeekPrefs): TargetState[] => (w.targets ?? []).filter((x) => x.n > 0).map((x) => ({ ...x, have: items.filter((i) => meets(i, x)).length }));
export const openTargets = (x: TargetState[]) => x.reduce((n, y) => n + Math.max(0, y.n - y.have), 0);

export interface WeekState {
  week: string;
  to: string;
  prefs: WeekPrefs;
  stats: PlanStats;
  /** Seconds that count towards the budget. */
  spent: number;
  limit?: number;
  targets: TargetState[];
  games: number;
  items: PlanItem[];
}
export const spentOf = (s: Pick<PlanStats, 'sec' | 'app'>, w: WeekPrefs) => (w.budgetApp ? s.app.sec : s.sec);
export function weekState(ctx: PlanContext, week: string): WeekState {
  const to = plusDays(week, 6);
  const items = countedItems(ctx, week, to);
  const prefs = prefsOf(ctx.cal.planner, week);
  const stats = planStats(items, week, to, ctx.timeZone);
  return { week, to, prefs, stats, spent: spentOf(stats, prefs), limit: prefs.budgetMin ? prefs.budgetMin * 60 : undefined, targets: targetStates(items.filter((i) => i.date >= week && i.date <= to), prefs), games: stats.game.n, items };
}

/** The usual start you gave for this weekday. */
export const usualStart = (w: WeekPrefs, date: string, fallback: string) => (weekdayOf(date) >= 5 ? w.weekendStart : w.weekdayStart) ?? fallback;
export const daysBetween = (a: string, b: string) => Math.abs(diffDays(a, b));
