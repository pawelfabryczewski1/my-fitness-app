// Training done outside LevelApp, logged after the fact: a new one, or the rating of one that was planned that day.
import { dateIn } from '../calendar/time';
import { logCommitment, newCommitment, occurrenceOf } from './commitments';
import { commitmentItem, planItems, type PlanData, type PlanItem } from './plan';
import { AU_MAX } from './levels';
import type { Commitment, CommitmentLog } from './types';

/** How a load is given: minutes with an effort, or the AU itself. */
export interface LoadInput { by: 'effort' | 'au'; minutes?: number; effort?: number; au?: number }
export const isAu = (n: number | undefined): n is number => n !== undefined && Number.isInteger(n) && n >= 0 && n <= AU_MAX;
/** Only what was given; an effort is never worked out from AU. */
export const logOf = (x: LoadInput): CommitmentLog => (x.by === 'au' ? { au: x.au, ...(x.minutes && { minutes: x.minutes }) } : { ...(x.minutes !== undefined && { minutes: x.minutes }), ...(x.effort !== undefined && { effort: x.effort }) });
export const inputOf = (l: CommitmentLog | undefined, minutes?: number): LoadInput => ({ by: l?.au !== undefined ? 'au' : 'effort', minutes: l ? l.minutes : minutes, effort: l?.effort, au: l?.au });

export interface LoggedTraining { title: string; date: string; startTime?: string; load: LoadInput }
/** Kept with training elsewhere, so it syncs and is in the backup; `adhoc` keeps it from holding time. */
export function loggedRow(x: LoggedTraining, timeZone: string, now: number, was?: Commitment): Commitment {
  const fields = { kind: 'training' as const, title: x.title, date: x.date, startTime: x.startTime, allDay: false, beforeMin: 0, afterMin: 0, timeZone, adhoc: true };
  const row = newCommitment(fields, now);
  return { ...(was ? { ...was, title: row.title, date: x.date, startTime: x.startTime, updatedAt: Math.max(now, was.updatedAt + 1) } : row), logs: { [x.date]: logOf(x.load) } };
}
/** The rating of a planned one. What was expected of it stays as it was. */
export function rateRow(c: Commitment, key: string, load: LoadInput, d: PlanData): Commitment {
  const o = occurrenceOf(c, key)!;
  const i = commitmentItem(o, d.timeZone, d.effort, d.levels);
  return logCommitment(c, key, { ...logOf(load), ...(d.effort && { plan: o.log?.plan ?? { ...(i.plan?.effort !== undefined && { effort: i.plan.effort }), seconds: i.plan?.seconds ?? i.seconds } }) }, Math.max(d.now, c.updatedAt + 1));
}

/** Planned training elsewhere of that day which has begun and nobody has said anything about yet. */
export const openOn = (d: PlanData, date: string): PlanItem[] => planItems(d, date, date).filter((i) => i.source === 'external' && !i.adhoc && i.date === date && i.status === 'planned' && i.start! <= d.now);

export interface UsedName { name: string; minutes?: number }
/** Names of training elsewhere, the one used last first, with the minutes it took last time. Never its effort. */
export function usedNames(d: Pick<PlanData, 'commitments' | 'timeZone' | 'now' | 'levels'>, most = 6): UsedName[] {
  const today = dateIn(d.now, d.timeZone);
  const seen = new Map<string, UsedName & { at: string }>();
  for (const c of d.commitments) {
    if (c.deletedAt || c.kind === 'busy') continue;
    const last = Object.entries(c.logs ?? {}).filter(([, l]) => l.minutes).sort(([a], [b]) => b.localeCompare(a))[0];
    const o = last ? undefined : occurrenceOf(c, c.date);
    const planned = o && !o.adhoc ? Math.round((o.playMin ?? (d.levels ? d.levels.productive(o.date, (o.end - o.start) / 1000) / 60 : (o.end - o.start) / 60_000))) : undefined;
    const dates = [...Object.keys(c.logs ?? {}), c.date].filter((x) => x <= today).sort();
    const at = dates.at(-1) ?? '';
    const key = c.title.trim().toLowerCase();
    const was = seen.get(key);
    const x = { name: c.title.trim(), minutes: last?.[1].minutes ?? planned, at };
    if (!was || was.at < at) seen.set(key, { ...x, minutes: x.minutes ?? was?.minutes });
  }
  return [...seen.values()].sort((a, b) => b.at.localeCompare(a.at) || a.name.localeCompare(b.name)).slice(0, most).map(({ name, minutes }) => ({ name, minutes }));
}
