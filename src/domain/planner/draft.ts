// A proposal for one or more weeks: moves, swaps and additions that keep to what you asked for. Works everything out on a copy
// and saves nothing. The same input gives the same proposal. Saving goes through commitPlan, like a change made by hand.
import { live, placed } from '../calendar/schedule';
import { dateIn, minutesOf, plusDays, timeIn, zonedToUtc } from '../calendar/time';
import type { Circuit, ScheduledWorkout } from '../types';
import { windowsFor } from './availability';
import { previewChanges, type OpProblem, type PlanContext, type PlanOp } from './changes';
import { workoutEffort } from './effort';
import { snapshotOf } from './kinds';
import { loadFor, type Load } from './load';
import { appItem, countedItems, planRevision, type PlanItem } from './plan';
import type { Commitment, PlanSnapshot, WeekPrefs, WeekTarget } from './types';
import { daysBetween, isOpen, issuesOf, reasonFor, targetStates, usualStart, weekState, weekView, type Issue, type Reason, type Scenario, type WeekState, type WeekView } from './week';

/** Raise when the ranking or the rules change. */
export const DRAFT_VERSION = 1;
/** Starts are tried on this grid, in minutes; if none of them fits, also right after and right before what is there. */
export const GRID_MIN = 15;

export type ActionKind = 'move' | 'swap' | 'add';
export interface DraftAction {
  /** Stable within a draft. */
  id: string;
  kind: ActionKind;
  week: string;
  op: PlanOp;
  /** As it is now; missing for an addition. */
  from?: PlanItem;
  to: PlanItem;
  reason: Reason | { kind: 'target'; target: WeekTarget; nth: number } | { kind: 'makeup'; of: PlanItem };
}
/** A target that stays open, and why. */
export interface Unmet { week: string; target: WeekTarget; missing: number; why: 'noMatch' | 'noTime' | 'noSlot' | 'overBudget'; leftSec?: number; shortestSec?: number }
export interface Draft { version: number; revision: string; weeks: string[]; scenario: Scenario; actions: DraftAction[]; unmet: Unmet[] }

export interface DraftOptions {
  scenario?: Scenario;
  /** Add workouts for targets that are still open. */
  fill?: boolean;
  /** Equipment you have, where a week says nothing of its own. */
  gear?: string[];
}

interface Option { c: Circuit; snap: PlanSnapshot; key: string }
const fitsGear = (s: PlanSnapshot, gear: string[] | undefined) => !gear || s.equipment.every((k) => k === 'none' || k === 'bodyweight' || gear.includes(k) || (k === 'plates' && gear.includes('barbell')));
const mins = (s: Pick<PlanSnapshot, 'seconds'>) => Math.ceil(s.seconds / 60);

/** Everything in the library that could be planned at all. */
function library(ctx: PlanContext): Option[] {
  const out: Option[] = [];
  for (const c of ctx.circuits.values()) if (!c.deletedAt && !c.isDraft && c.blocks.some((b) => b.exercises.length)) out.push({ c, snap: snapshotOf(c, ctx.exMap), key: c.templateKey ?? c.id });
  return out.filter((o) => o.snap.seconds > 0).sort((a, b) => (a.key < b.key ? -1 : a.key > b.key ? 1 : 0));
}

const musclesOf = (c: Circuit, ctx: PlanContext) => new Set(c.blocks.flatMap((b) => b.exercises.flatMap((x) => ctx.exMap.get(x.exerciseId)?.primaryMuscles ?? [])));
const movesOf = (c: Circuit) => new Set(c.blocks.flatMap((b) => b.exercises.map((x) => x.exerciseId)));
const common = <T,>(a: Set<T>, b: Set<T>) => { let n = 0; for (const x of a) if (b.has(x)) n += 1; return n; };

/** Same kind, level and body parts, and it asks for nothing you don't have. Closest first. */
function alike(i: PlanItem, all: Option[], ctx: PlanContext, gear: string[] | undefined): Option[] {
  const src = ctx.circuits.get(i.entry!.workoutId);
  if (!src) return [];
  const [muscles, moves] = [musclesOf(src, ctx), movesOf(src)];
  return all.filter((o) => o.c.id !== src.id && o.snap.type === i.type && o.snap.level === i.level && fitsGear(o.snap, gear && [...gear, ...i.equipment]))
    .map((o) => ({ o, m: common(musclesOf(o.c, ctx), muscles), x: common(movesOf(o.c), moves) })).filter((r) => r.m > 0)
    .sort((a, b) => b.m - a.m || b.x - a.x || b.o.snap.seconds - a.o.snap.seconds || (a.o.key < b.o.key ? -1 : 1)).map((r) => r.o);
}

class Builder {
  ctx: PlanContext;
  actions: DraftAction[] = [];
  unmet: Unmet[] = [];
  readonly all: Option[];
  readonly today: string;
  readonly base: PlanContext;
  readonly s: Scenario;
  readonly gear?: string[];
  constructor(base: PlanContext, s: Scenario, gear?: string[]) {
    this.base = base; this.s = s; this.gear = gear;
    this.ctx = base;
    this.all = library(base);
    this.today = dateIn(base.now, base.timeZone);
  }
  view(week: string): WeekView { return weekView(this.ctx, week); }
  gearOf(p: WeekPrefs) { return p.gear ?? this.gear; }

  /** The row a workout would be at a time, as an item of the plan. */
  item(x: { entry?: ScheduledWorkout; c?: Circuit; id?: string; date: string; time?: string }): PlanItem {
    const c = x.c ?? this.ctx.circuits.get(x.entry!.workoutId);
    const own = x.entry && (!x.c || x.c.id === x.entry.workoutId);
    const snap = own ? x.entry!.snap ?? (c && snapshotOf(c, this.ctx.exMap)) : snapshotOf(c!, this.ctx.exMap);
    const row: ScheduledWorkout = placed({
      ...(x.entry ?? { id: x.id!, userId: 'local', reminderOffsets: [], allDay: false, status: 'planned' as const, createdAt: this.ctx.now, updatedAt: this.ctx.now }),
      ...(!own && { workoutId: c!.id, durationMin: mins(snap!), effort: undefined, est: this.ctx.effort && workoutEffort(c!, snap!.seconds, this.ctx.effort) }),
      snap, date: x.date, startTime: x.time, timeZone: this.ctx.timeZone,
    } as ScheduledWorkout);
    return appItem(row, this.ctx, this.today);
  }
  propose(a: Omit<DraftAction, 'id'>) {
    const id = a.from ? `${a.kind}:${a.from.id}` : `add:${a.to.id}`;
    this.actions.push({ ...a, id });
    this.ctx = { ...this.ctx, schedule: [...this.ctx.schedule.filter((e) => e.id !== a.to.id), a.to.entry!] };
  }

  /** May it stand here? An effort nobody knows is no reason against moving a workout you chose yourself. */
  fits(i: PlanItem, v: WeekView, own: boolean): boolean {
    if (!isOpen(i, this.ctx.now, this.today)) return false;
    const r = reasonFor(i, v, this.s, true);
    return !r || (own && r.kind === 'unverified');
  }

  /** The best place in the week for a workout: an open day rather than one with practice, near where it was or your usual start, not next to the same kind. */
  slot(v: WeekView, x: { entry?: ScheduledWorkout; c?: Circuit; id?: string }, from?: PlanItem): PlanItem | undefined {
    const tz = this.ctx.timeZone;
    let best: { i: PlanItem; cost: number } | undefined;
    for (let date = v.week; date <= v.to; date = plusDays(date, 1)) {
      if (date < this.today) continue;
      const day = v.near.filter((y) => y.date === date && y.id !== from?.id && y.source !== 'busy' && y.status !== 'skipped');
      const probe = this.item({ ...x, date, time: '12:00' });
      if (day.some((y) => y.source === 'app' && y.type === probe.type)) continue;
      const aim = minutesOf(from?.startTime ?? usualStart(v.prefs, date, this.ctx.cal.defaultTime));
      const len = Math.ceil(probe.seconds / 60);
      const at = new Set<number>();
      const edges = new Set<number>();
      for (const w of windowsFor(date, this.ctx.cal.planner)) {
        const [a, b] = [minutesOf(w.from), minutesOf(w.to)];
        for (let m = Math.ceil(a / GRID_MIN) * GRID_MIN; m + len <= b; m += GRID_MIN) at.add(m);
        edges.add(a); edges.add(b - len);
        for (const y of v.near) if (y.blockEnd !== undefined) for (const ms of [Math.ceil(y.blockEnd / 60_000) * 60_000, Math.floor(y.blockStart! / 60_000) * 60_000 - len * 60_000]) if (dateIn(ms, tz) === date) edges.add(minutesOf(timeIn(ms, tz)));
      }
      const near = (list: Set<number>) => [...list].filter((m) => m >= 0 && m + len <= 1440).sort((p, q) => Math.abs(p - aim) - Math.abs(q - aim) || p - q);
      let found: { i: PlanItem; off: number } | undefined;
      for (const list of [near(at), near(edges)]) {
        for (const m of list) {
          const time = `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
          // A time the clocks skip that night is not a time.
          if (timeIn(zonedToUtc(date, time, tz), tz) !== time) continue;
          const i = this.item({ ...x, date, time });
          if (this.fits(i, v, !!from)) { found = { i, off: Math.abs(m - aim) }; break; }
        }
        if (found) break;
      }
      if (!found) continue;
      const beside = v.near.some((y) => y.source === 'app' && y.status !== 'skipped' && y.id !== from?.id && y.type === probe.type && daysBetween(y.date, date) === 1);
      const cost = (beside ? 750 : 0) + day.filter((y) => y.source === 'external').length * 10_000 + (from ? daysBetween(from.date, date) * 220 : 0) + (day.reduce((n, y) => n + y.seconds, 0) / 60) * 6 + found.off;
      if (!best || cost < best.cost) best = { i: found.i, cost };
    }
    return best?.i;
  }

  /** Each thing in the way: first a like workout in its place where the length or the effort is the matter, then another time. */
  repair(week: string) {
    const before = this.view(week);
    const clashes = new Set<string>();
    for (const { item, reason, hold } of issuesOf(before, this.s)) {
      if (hold || reason.kind === 'unverified') continue;
      const v = this.view(week);
      const now = v.items.find((i) => i.id === item.id);
      if (!now || clashes.has(item.id)) continue;
      // Moving one of two that overlap may have settled it.
      const still = reasonFor(now, v, this.s);
      if (!still || still.kind === 'unverified') continue;
      clashes.add(item.id);
      const entry = now.entry!;
      let to: PlanItem | undefined;
      const swap = (ok: (i: PlanItem) => boolean) => {
        for (const o of alike(now, this.all, this.ctx, this.gearOf(v.prefs))) {
          const i = this.item({ entry, c: o.c, date: now.date, time: now.startTime });
          if (ok(i) && (now.start === undefined || this.fits(i, v, false))) return i;
        }
        return undefined;
      };
      if (still.kind === 'less') to = swap((i) => i.seconds <= still.max * 60);
      else if (still.kind === 'light' || still.kind === 'matchEffort' || still.kind === 'dayEffort' || still.kind === 'hardRun') {
        const was = now.plan?.effort;
        // Lighter means less effort. Shorter alone is not.
        if (was !== undefined) to = swap((i) => i.seconds <= now.seconds && i.plan?.effort !== undefined && i.plan.effort < was && (still.kind !== 'light' || i.plan.effort <= still.max));
      }
      if (to) { this.propose({ kind: 'swap', week, op: { action: 'replace', id: entry.id, workoutId: to.entry!.workoutId }, from: now, to, reason: still }); continue; }
      to = this.slot(v, { entry }, now);
      if (to) this.propose({ kind: 'move', week, op: { action: 'move', id: entry.id, localStart: `${to.date}T${to.startTime}` }, from: now, to, reason: still });
    }
  }

  fill(week: string, recent: Set<string>) {
    const prefs = weekView(this.base, week).prefs;
    const counted = () => countedItems(this.ctx, week, plusDays(week, 6)).filter((i) => i.date >= week);
    const matching = (x: WeekTarget) => this.all.filter((o) => o.snap.type === x.type && (x.level ?? prefs.level ? o.snap.level === (x.level ?? prefs.level) : true) && (!prefs.cap || o.snap.seconds <= prefs.cap * 60) && fitsGear(o.snap, this.gearOf(prefs)));
    const targets = targetStates(counted(), prefs);
    targets.forEach((x, k) => {
      for (;;) {
        const now = targetStates(counted(), prefs);
        const missing = now[k].n - now[k].have;
        if (missing <= 0) return;
        const st = weekState(this.ctx, week);
        const left = st.limit === undefined ? Infinity : st.limit - st.spent;
        const possible = matching(x);
        const shortest = Math.min(...possible.map((o) => o.snap.seconds));
        const fail = (why: Unmet['why']) => this.unmet.push({ week, target: { type: x.type, level: x.level, n: x.n }, missing, why, ...(left !== Infinity && { leftSec: Math.max(0, left) }), ...(possible.length && { shortestSec: shortest }) });
        if (!possible.length) return void fail('noMatch');
        if (left < 0) return void fail('overBudget');
        let list = possible.filter((o) => o.snap.seconds <= left);
        if (!list.length) return void fail('noTime');
        // Room for the shortest workout of every other open target, where that is possible.
        const reserve = now.reduce((sum, y, j) => {
          const open = Math.max(0, y.n - y.have - (j === k ? 1 : 0));
          const short = open ? Math.min(...matching(y).map((o) => o.snap.seconds)) : 0;
          return sum + (Number.isFinite(short) ? open * short : 0);
        }, 0);
        const sparing = list.filter((o) => o.snap.seconds + reserve <= left);
        if (sparing.length) list = sparing;
        const here = new Set(counted().filter((i) => i.source === 'app').map((i) => (i.entry?.workoutId ?? i.session?.circuitId)!));
        const seen = (o: Option) => 2 * Number(here.has(o.c.id)) + Number(recent.has(o.c.id));
        const gearCount = (o: Option) => o.snap.equipment.filter((e) => e !== 'bodyweight' && e !== 'none').length;
        const v = this.view(week);
        const ranked = [...list].sort((a, b) => seen(a) - seen(b) || mins(b.snap) - mins(a.snap) || gearCount(a) - gearCount(b) || (a.key < b.key ? -1 : 1));
        let to: PlanItem | undefined;
        // Two workouts of one length and effort fit the same places, so each such pair is looked at once.
        const tried = new Set<string>();
        for (const o of ranked) {
          const eff = this.ctx.effort ? workoutEffort(o.c, o.snap.seconds, this.ctx.effort).value : undefined;
          const same = `${o.snap.seconds}/${eff}`;
          if (tried.has(same)) continue;
          tried.add(same);
          to = this.slot(v, { c: o.c, id: `new-${week}-${x.type}${x.level ? `-${x.level}` : ''}-${now[k].have + 1}` });
          if (to) break;
        }
        if (!to) return void fail('noSlot');
        this.propose({ kind: 'add', week, op: { action: 'add', workoutId: to.entry!.workoutId, localStart: `${to.date}T${to.startTime}` }, to, reason: { kind: 'target', target: { type: x.type, level: x.level, n: x.n }, nth: now[k].have + 1 } });
      }
    });
  }

  /** A second chance for one that was missed. The missed one stays as it is. */
  makeUp(id: string, weeks: string[]) {
    const key = `makeup:${id}`;
    const e = live(this.ctx.schedule).find((x) => x.id === id);
    const c = e && this.ctx.circuits.get(e.workoutId);
    if (!e || !c || c.deletedAt || live(this.ctx.schedule).some((x) => x.copyOf === key)) return;
    const of = appItem(e, this.ctx, this.today);
    for (const week of weeks) {
      const st = weekState(this.ctx, week);
      if (st.limit !== undefined && st.spent + of.seconds > st.limit) continue;
      const to = this.slot(this.view(week), { c, id: key });
      if (to) { this.propose({ kind: 'add', week, op: { action: 'add', workoutId: c.id, localStart: `${to.date}T${to.startTime}`, copyOf: key, journeyId: e.journeyId }, to, reason: { kind: 'makeup', of } }); return; }
    }
  }
}

/** Takes one week after the other, so each sees what was proposed for the ones before. */
export function buildDraft(ctx: PlanContext, weeks: string[], o: DraftOptions = {}): Draft {
  const scenario = o.scenario ?? { is: 'check' };
  const b = new Builder(ctx, scenario, o.gear);
  const recent = new Set<string>();
  if (scenario.is === 'missed') b.makeUp(scenario.id, weeks);
  else for (const week of weeks) {
    b.repair(week);
    if (o.fill) b.fill(week, recent);
    for (const i of weekState(b.ctx, week).items) if (i.source === 'app' && i.entry) recent.add(i.entry.workoutId);
  }
  return { version: DRAFT_VERSION, revision: planRevision(ctx.schedule, ctx.commitments), weeks, scenario, actions: b.actions, unmet: b.unmet };
}

// ---------- what a choice of it would do ----------

export type Block =
  | { kind: 'clash'; action: DraftAction; with: PlanItem; /** The change that would make room for it. */ needs?: DraftAction }
  | { kind: 'over'; week: string; bySec: number }
  | { kind: 'rule'; action: DraftAction; reason: Reason }
  | { kind: 'covered'; item: PlanItem; with: PlanItem }
  | { kind: 'problem'; action: DraftAction; problem: OpProblem };
export interface WeekChange { before: WeekState; after: WeekState; loadBefore: Load; loadAfter: Load; issues: Issue[]; chosen: number; total: number }
export interface Evaluation { ok: boolean; blocks: Block[]; ops: PlanOp[]; weeks: WeekChange[] }

/** Always worked out from the plan as it is plus the chosen changes, never from the last choice. */
export function evaluateDraft(ctx: PlanContext, d: Draft, chosen: ReadonlySet<string>, pending?: Commitment[], now: PlanContext = ctx): Evaluation {
  const picked = d.actions.filter((a) => chosen.has(a.id));
  const ops = picked.map((a) => a.op);
  const preview = previewChanges(ctx, ops);
  const blocks: Block[] = [];
  preview.results.forEach((r, k) => {
    const action = picked[k];
    if (!r.problem) return;
    if (r.problem !== 'conflict') { blocks.push({ kind: 'problem', action, problem: r.problem }); return; }
    blocks.push({ kind: 'clash', action, with: r.with!, needs: d.actions.find((a) => a.from?.id === r.with!.id && !chosen.has(a.id)) });
  });
  const rows = preview.results.flatMap((r) => (r.row ? [r.row] : []));
  const ids = new Set(rows.map((r) => r.id));
  const after: PlanContext = { ...ctx, schedule: [...ctx.schedule.filter((e) => !ids.has(e.id)), ...rows] };
  const weeks = d.weeks.map((week): WeekChange => {
    const [a, b] = [weekState(now, week), weekState(after, week)];
    if (b.limit !== undefined && b.spent > Math.max(a.spent, b.limit) && picked.some((x) => x.week === week)) blocks.push({ kind: 'over', week, bySec: b.spent - b.limit });
    // The same view as the week at a glance: what is done counts as it was.
    const series = ctx.levels && dateIn(ctx.now, ctx.timeZone) > week ? 'forecast' : 'planned';
    return {
      before: a, after: b, loadBefore: loadFor(a.items, week, a.to, ctx.timeZone, series), loadAfter: loadFor(b.items, week, b.to, ctx.timeZone, series), issues: issuesOf(weekView(after, week), { is: 'check' }),
      chosen: picked.filter((x) => x.week === week).length, total: d.actions.filter((x) => x.week === week).length,
    };
  });
  picked.forEach((action, k) => {
    const row = preview.results[k].row;
    if (!row || preview.results[k].problem) return;
    const i = appItem(row, after);
    const reason = reasonFor(i, weekView(after, action.week), d.scenario, true);
    if (reason && reason.kind !== 'unverified' && reason.kind !== 'overlap') blocks.push({ kind: 'rule', action, reason });
  });
  // A changed game may not be saved on top of a workout.
  if (pending?.length) for (const w of weeks) for (const x of w.issues) if (x.reason.kind === 'overlap' && x.reason.with.source !== 'app' && pending.some((c) => c.id === (x.reason as { with: PlanItem }).with.occurrence?.commitmentId)) blocks.push({ kind: 'covered', item: x.item, with: x.reason.with });
  return { ok: !blocks.length && (picked.length > 0 || !!pending?.length), blocks, ops, weeks };
}
