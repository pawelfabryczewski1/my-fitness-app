// The boundary for a future planning coach. It may only suggest: every suggestion is checked by the same code as a change you
// make by hand, and nothing is saved before you accept it. No provider ships with the app, no AI is called and no button shows.
import { isRestDay } from '../calendar/day';
import { live } from '../calendar/schedule';
import { dateIn } from '../calendar/time';
import type { Difficulty } from '../types';
import { freeGaps } from './availability';
import { previewChanges, type PlanContext, type PlanOp, type PlanPreview } from './changes';
import { snapshotOf } from './kinds';
import { planItems, planRevision } from './plan';

/** Stays off until Pawel decides about a planning coach. */
export const COACH_PLANNING: boolean = false;

export interface CoachRequest {
  revision: string;
  zone: string;
  from: string;
  to: string;
  /** Only when, never what: no titles, places or notes. */
  busy: { start: number; end: number }[];
  free: { date: string; from: string; to: string }[];
  workouts: { id: string; name: string; minutes: number; type: string; level?: Difficulty; equipment: string[] }[];
}
export interface CoachProposal { baseRevision: string; zone: string; operations: PlanOp[]; reason: string; expiresAt?: number }
export interface SuggestionProvider { suggest(request: CoachRequest, wish: string): Promise<CoachProposal> }

export interface CoachLimits { from: string; to: string; equipment?: string[]; levels?: Difficulty[] }
export type ProposalProblem = 'consent' | 'zone' | 'stale' | 'expired' | 'empty' | 'action' | 'period' | 'rest' | 'equipment' | 'level' | 'plan';
export interface ProposalCheck { ok: boolean; problems: { index?: number; problem: ProposalProblem }[]; preview?: PlanPreview }

/** What a coach would be told, and only after the person agreed to it. */
export function coachRequest(ctx: PlanContext, limits: CoachLimits, consent: boolean): CoachRequest | undefined {
  if (!consent) return undefined;
  const items = planItems(ctx, limits.from, limits.to);
  const free: CoachRequest['free'] = [];
  for (let d = limits.from; d <= limits.to; d = next(d)) if (!isRestDay(d, ctx.cal)) for (const g of freeGaps(d, items, ctx.cal.planner, ctx.timeZone, ctx.now)) free.push({ date: d, from: g.from, to: g.to });
  return {
    revision: planRevision(ctx.schedule, ctx.commitments), zone: ctx.timeZone, from: limits.from, to: limits.to, free,
    busy: items.filter((i) => i.blockStart !== undefined && i.status !== 'skipped').map((i) => ({ start: i.blockStart!, end: i.blockEnd! })),
    workouts: [...ctx.circuits.values()].filter((c) => !c.deletedAt && !c.isDraft).map((c) => ({ c, s: snapshotOf(c, ctx.exMap) })).filter(({ s }) => allowed(s, limits) === undefined)
      .map(({ c, s }) => ({ id: c.id, name: s.name, minutes: Math.ceil(s.seconds / 60), type: s.type, level: s.level, equipment: s.equipment })),
  };
}
const next = (d: string) => dateIn(Date.parse(`${d}T12:00:00Z`) + 86_400_000, 'UTC');
const allowed = (s: { equipment: string[]; level?: Difficulty }, l: CoachLimits): 'equipment' | 'level' | undefined =>
  (l.equipment && !s.equipment.every((k) => k === 'bodyweight' || l.equipment!.includes(k)) ? 'equipment' : l.levels && (!s.level || !l.levels.includes(s.level)) ? 'level' : undefined);

/** All or nothing: one thing wrong and the plan stays as it is. The caller saves `preview` only after the person accepted it. */
export function checkProposal(ctx: PlanContext, p: CoachProposal, limits: CoachLimits): ProposalCheck {
  const problems: ProposalCheck['problems'] = [];
  if (p.zone !== ctx.timeZone) problems.push({ problem: 'zone' });
  if (p.baseRevision !== planRevision(ctx.schedule, ctx.commitments)) problems.push({ problem: 'stale' });
  if (p.expiresAt !== undefined && p.expiresAt <= ctx.now) problems.push({ problem: 'expired' });
  if (!p.operations.length) problems.push({ problem: 'empty' });
  p.operations.forEach((op, index) => {
    // It may add and move, never remove, replace or skip.
    if (op.action !== 'add' && op.action !== 'move') { problems.push({ index, problem: 'action' }); return; }
    const date = op.localStart.slice(0, 10);
    if (date < limits.from || date > limits.to) problems.push({ index, problem: 'period' });
    if (isRestDay(date, ctx.cal, live(ctx.schedule).filter((e) => e.date === date))) problems.push({ index, problem: 'rest' });
    const c = op.action === 'add' ? ctx.circuits.get(op.workoutId) : undefined;
    const bad = c && allowed(snapshotOf(c, ctx.exMap), limits);
    if (bad) problems.push({ index, problem: bad });
  });
  // Fields the app doesn't know are dropped here rather than trusted.
  const preview = previewChanges(ctx, p.operations.map((o): PlanOp => (o.action === 'add' ? { action: 'add', workoutId: o.workoutId, localStart: o.localStart, id: o.id } : o)), limits);
  preview.results.forEach((r, index) => { if (r.problem) problems.push({ index, problem: 'plan' }); });
  return { ok: !problems.length, problems, preview };
}
