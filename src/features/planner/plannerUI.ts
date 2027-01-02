import { useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import { create } from 'zustand';
import { commitPlan, keepRecord, type PlanChange } from '../../data/plannerRepo';
import { checkStorage } from '../../data/storageCheck';
import { mondayOf, plusDays, weekdayOf } from '../../domain/calendar/time';
import type { PlanContext, PlanOp } from '../../domain/planner/changes';
import { countedItems, planItems, planRevision, type PlanItem } from '../../domain/planner/plan';
import { effortBase } from '../../domain/planner/effort';
import { RATINGS } from '../../domain/planner/ratings';
import type { Commitment, CommitmentKind, SavedWeek } from '../../domain/planner/types';
import { issuesOf, weekView, type Reason, type Scenario } from '../../domain/planner/week';
import type { ScheduledWorkout } from '../../domain/types';
import { t } from '../../i18n/en';
import { toast } from '../../state/toastStore';
import { fmtDay, useCalendarData, type CalendarData } from '../calendar/calendarUI';
import { levelsAt } from '../../domain/planner/levels';
import { loadLevelsOn, plannerV2On } from './flag';

export type PlannerSheet =
  | { is: 'pick'; date: string; /** Missing = any time. */ time?: string; replace?: ScheduledWorkout; /** Minutes at most: for a shorter one. */ max?: number }
  | { is: 'block'; date?: string; time?: string; kind?: CommitmentKind; edit?: { id: string; key: string } }
  | { is: 'place'; id: string; mode: 'move' | 'duplicate'; date?: string; time?: string }
  | { is: 'entry'; id: string }
  | { is: 'commitment'; id: string; key: string }
  | { is: 'copy'; week: string; saved?: SavedWeek }
  | { is: 'saved'; week: string }
  | { is: 'stats'; date: string; scope: 'week' | 'month' }
  | { is: 'prefs' }
  // the second edition
  | { is: 'effort'; id: string; date: string }
  | { is: 'load'; date: string; scope?: LoadScope }
  | { is: 'log'; date?: string; /** One that was logged before. */ edit?: string }
  | { is: 'levels' }
  | { is: 'targets'; date?: string }
  | { is: 'week'; week: string }
  | { is: 'review'; week: string; weeks?: string[]; /** A change of a commitment to be saved together with the review. */ pending?: PendingBlock; scenario?: Scenario }
  | { is: 'four'; date: string; plan?: boolean }
  | { is: 'group'; id: string; date: string }
  | { is: 'muscles'; week: string };
export type LoadScope = 'day' | 'week' | 'month';
export interface PendingBlock { rows: Commitment[]; name: string }
interface PlannerUI {
  sheet?: PlannerSheet;
  /** The page shows the picker beside the board itself. */
  docked: boolean;
  open: (s: PlannerSheet) => void;
  close: () => void;
  setDocked: (on: boolean) => void;
}
export const usePlannerUI = create<PlannerUI>()((set) => ({
  docked: false,
  open: (sheet) => set({ sheet }),
  close: () => set({ sheet: undefined }),
  setDocked: (docked) => set({ docked }),
}));
export const openPlanner = (s: PlannerSheet) => usePlannerUI.getState().open(s);

/** Everything you can do with one thing on the plan. */
export const openItem = (i: PlanItem) => openPlanner(i.occurrence ? { is: 'commitment', id: i.occurrence.commitmentId, key: i.occurrence.key } : { is: 'entry', id: i.id });

/** The time, once a minute: what is over and what is still free depends on it. */
function useMinute() {
  const [now, setNow] = useState(Date.now);
  useEffect(() => { const id = setInterval(() => setNow(Date.now()), 60_000); return () => clearInterval(id); }, []);
  return now;
}

export interface Plan {
  data: CalendarData;
  ctx: PlanContext;
  /** Everything on these days; asked twice, worked out once. */
  items: (from: string, to: string) => PlanItem[];
  /** The same, with what was done without being planned. For totals and lists. */
  counted: (from: string, to: string) => PlanItem[];
  weekOf: (date: string) => string;
  /** What about it doesn't keep to what you asked of the week. */
  warn: (i: PlanItem) => Reason | undefined;
}
function once(find: Plan['items']): Plan['items'] {
  const known = new Map<string, PlanItem[]>();
  return (from, to) => { const k = `${from}/${to}`; let r = known.get(k); if (!r) known.set(k, (r = find(from, to))); return r; };
}
export function usePlan(): Plan | undefined {
  const data = useCalendarData();
  const minute = useMinute();
  const effort = useMemo(() => (data && plannerV2On() ? effortBase(RATINGS, data.sessions, data.commitments, data.cal.planner?.personalEffort !== false) : undefined), [data]);
  return useMemo(() => {
    if (!data) return undefined;
    const ctx: PlanContext = { schedule: data.schedule, commitments: data.commitments, circuits: data.circuits, exMap: data.exMap, sessions: data.sessions, timeZone: data.cal.timeZone, now: Math.max(minute, Date.now()), cal: data.cal, effort, levels: loadLevelsOn() ? levelsAt(data.cal.planner) : undefined };
    const first = data.cal.planner?.weekStart ?? 0;
    const weekOf = (d: string) => (first ? plusDays(d, -((weekdayOf(d) - first + 7) % 7)) : mondayOf(d));
    const warnings = new Map<string, Map<string, Reason>>();
    return {
      data, ctx,
      items: once((from, to) => planItems(ctx, from, to)),
      counted: once((from, to) => countedItems(ctx, from, to)),
      weekOf,
      warn: (i) => {
        if (!plannerV2On() || i.status !== 'planned' || i.source !== 'app') return undefined;
        const w = weekOf(i.date);
        let known = warnings.get(w);
        if (!known) warnings.set(w, (known = new Map(issuesOf(weekView(ctx, w)).filter((x) => x.reason.kind !== 'unverified').map((x) => [x.item.id, x.reason]))));
        return known.get(i.id);
      },
    };
  }, [data, minute, effort]);
}

/** Room for seven columns: a PC, or a tablet on its side. No phone is this tall and this wide. */
const BOARD = '(min-width: 900px) and (min-height: 600px)';
const media = () => (typeof matchMedia === 'undefined' ? undefined : matchMedia(BOARD));
const follow = (changed: () => void) => { const q = media(); q?.addEventListener('change', changed); return () => q?.removeEventListener('change', changed); };
export const useBoard = () => useSyncExternalStore(follow, () => !!media()?.matches, () => false);

export const when = (i: Pick<PlanItem, 'date' | 'startTime' | 'endTime' | 'adhoc'>, day = true) =>
  // One that was logged may have a day only.
  [day && fmtDay(i.date), i.startTime ? (i.endTime === i.startTime ? i.startTime : `${i.startTime}–${i.endTime}`) : undefined].filter(Boolean).join(', ') || (i.adhoc ? t.planner.noTime : t.planner.allDay);

/** Why something can't go there, by name and time. */
export function takenBy(i: PlanItem): string {
  const o = i.occurrence;
  const around = o && !o.allDay && (o.beforeMin || o.afterMin);
  const at = o?.allDay ? t.planner.allDay : `${i.startTime}–${i.endTime}`;
  return `${t.planner.taken(i.name, at)}${around ? ` ${t.planner.takenBuffer(clock(i.blockStart!, o.timeZone), clock(i.blockEnd!, o.timeZone))}` : ''}`;
}
export const clock = (ms: number, tz: string) => new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZone: tz }).format(ms);

/** Never leaves a button waiting without a word: a lost connection to the saved data is opened again and the save tried once more. */
async function save(base: string, change: PlanChange) {
  const slow = setTimeout(() => void checkStorage(), 4000);
  try {
    return await commitPlan(base, change);
  } catch (e) {
    console.error('plan', e);
    if (await checkStorage() === 'lost') return undefined;
    try { return await commitPlan(base, change); } catch { toast(t.ui.notSaved, { tone: 'error' }); return undefined; }
  } finally { clearTimeout(slow); }
}

/** Saves a change with a message and one Undo for all of it. True when it is saved. */
export async function applyPlan(ctx: PlanContext, change: PlanChange, text: string, { keep }: { /** Undo stays on offer in the planner after the message is gone. */ keep?: boolean } = {}): Promise<boolean> {
  const r = await save(planRevision(ctx.schedule, ctx.commitments), change);
  if (!r) return false;
  if (r.state === 'saved') {
    if (keep) await keepRecord(r.record).catch(() => undefined);
    toast(text, { action: { label: t.ui.undo, run: async () => { const u = await r.undo().catch(async () => { if (await checkStorage() !== 'lost') toast(t.ui.notSaved, { tone: 'error' }); }); if (u && keep && !u.kept) await keepRecord(undefined); if (u) toast(u.kept ? t.planner.undoKept : t.planner.undone, u.kept ? { tone: 'error' } : undefined); } } });
    return true;
  }
  if (r.state === 'repeated') { toast(t.planner.repeated); return true; }
  if (r.state === 'stale') { toast(t.planner.stale, { tone: 'error' }); return false; }
  const bad = r.preview.results.find((x) => x.problem);
  toast(bad?.with ? takenBy(bad.with) : bad?.problem ? t.planner.problem[bad.problem] : t.planner.problem.conflict, { tone: 'error' });
  return false;
}
export const applyOps = (ctx: PlanContext, ops: PlanOp[], text: string) => applyPlan(ctx, { ops }, text);
export const nameOf = (data: CalendarData, e: Pick<ScheduledWorkout, 'workoutId' | 'snap'>) => data.circuits.get(e.workoutId)?.name ?? e.snap?.name ?? t.calendar.workoutGone;
