import type { Joined, QuestProgress } from '../../domain/quests/progress';
import type { Measure, QuestDef } from '../../domain/quests/types';
import { t } from '../../i18n/en';
import { fmtDay } from '../calendar/calendarUI';

const tq = t.quests;
export const day = (d: string) => fmtDay(d, { day: 'numeric', month: 'short' });
/** With the year when it isn't this one. */
export const dayLong = (d: string, today: string) => fmtDay(d, d.slice(0, 4) === today.slice(0, 4) ? { day: 'numeric', month: 'long' } : { day: 'numeric', month: 'long', year: 'numeric' });

const minutes = (min: number) => (min < 180 ? `${tq.num(min)} min` : `${tq.num(Math.floor(min / 60))} h${min % 60 ? ` ${min % 60} min` : ''}`);
const time = (sec: number) => (sec < 60 ? `${Math.round(sec)} s` : sec < 600 && sec % 60 ? `${Math.floor(sec / 60)} min ${Math.round(sec % 60)} s` : minutes(Math.floor(sec / 60)));

/** What the repetitions are of: push-ups when only that family counts. */
const noun = (m: Measure) => (m.families?.length === 1 && !m.add?.length ? tq.family[m.families[0]] : tq.reps);

/** "412", or with the unit where a number alone says nothing: "26 min", "80 kg". */
export function short(m: Measure, n: number): string {
  if (m.kind === 'time') return time(n);
  if (m.kind === 'minutes') return minutes(n);
  return m.kind === 'weight' ? `${tq.num(n)} kg` : tq.num(n);
}
/** "412 push-ups", "5 workouts", "26 min". */
export function amount(m: Measure, n: number): string {
  if (m.kind === 'reps') return `${tq.num(n)} ${noun(m)}`;
  return m.kind === 'time' || m.kind === 'minutes' || m.kind === 'weight' ? short(m, n) : tq.units[m.kind](n);
}
/** What is still to do: "588", "1 week", "4 min". */
export const rest = (m: Measure, n: number) => (m.kind === 'reps' ? short(m, n) : m.kind === 'streak' ? tq.weeks(n) : amount(m, n));
/** What is needed, or done, on average: per day, or per week when a day is too short for it. */
export function rate(m: Measure, perDay: number): string {
  if (m.kind === 'workouts' || (m.kind === 'sets' && perDay < 1)) return tq.perWeek(tq.units[m.kind](Math.round(perDay * 70) / 10));
  const n = m.kind === 'time' ? Math.ceil(perDay / 5) * 5 : Math.ceil(perDay);
  return tq.perDay(m.kind === 'reps' ? amount(m, n) : short(m, n));
}
/** Totals never look further than they are: 1.5 minutes done is 1. */
export const reachedLevels = (p: QuestProgress) => p.levels.filter((l) => l.reached).length;

/** "Challenge, 18 days left" and the like. */
export function subtitle({ def, p, q }: Joined): string {
  const kind = tq.kind[def.kind];
  if (p.status === 'done' || p.status === 'expired' || p.status === 'paused') return `${kind} · ${tq.status[p.status]}`;
  if (p.status === 'scheduled') return `${kind} · ${tq.startsOn(day(q.startDate))}`;
  if (p.daysLeft !== undefined) return `${kind} · ${tq.daysLeft(p.daysLeft)}`;
  return def.levels.length > 1 ? `${kind} · ${tq.levelsReached(reachedLevels(p), def.levels.length)}` : kind;
}
export const offer = (d: QuestDef) => `${tq.kind[d.kind]} · ${d.kind === 'challenge' ? tq.days(d.days ?? 30) : tq.levelsReached(0, d.levels.length)}`;
