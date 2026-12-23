// What the Today page styles show: today's one thing to do, short workouts for a busy day, and the week as a heartbeat.
// Pure functions; see tests/today.test.ts.
import { mainItems } from '../circuit/profile';
import { workoutMix } from '../balance/analysis';
import type { TrainingArea } from '../balance/taxonomy';
import { sortEntries } from '../calendar/schedule';
import { dayFit, isCaution, isUsable, suggestToday, trained, type Reason, type SuggestInput } from '../coach/suggest';
import { dateIn, diffDays } from '../calendar/time';
import { summarizeCircuit } from '../summary/summary';
import type { Circuit, Exercise, ScheduledWorkout, TodayStyle } from '../types';

export const TODAY_STYLES: TodayStyle[] = ['standard', 'cover', 'poster', 'heartbeat', 'deck'];
/** The style to draw; anything unknown (an older or newer backup) is Standard. */
export const todayStyleOf = (s: unknown): TodayStyle => TODAY_STYLES.find((x) => x === s) ?? 'standard';

// ---------- today's one thing ----------
export type Focus =
  | { kind: 'workout'; workoutId: string; scheduleId?: string; journeyId?: string; /** Set when it is on today's calendar. */ planned?: ScheduledWorkout; reason?: Reason; caution?: Reason }
  | { kind: 'rest'; /** Why, when it is not one of your rest days. */ reason?: Reason }
  | { kind: 'done' | 'free' };

/** Planned training first, then what is done, your rest day, the coach's suggestion, or nothing. */
export function focusOf(i: SuggestInput, { done, rest }: { done: boolean; rest: boolean }): Focus {
  const planned = i.schedule.filter((e) => !e.deletedAt && e.date === i.today && e.status === 'planned' && isUsable(i.circuits.get(e.workoutId))).sort(sortEntries)[0];
  if (planned) {
    return { kind: 'workout', workoutId: planned.workoutId, scheduleId: planned.id, journeyId: planned.journeyId, planned, caution: dayFit(i)(planned.workoutId).find(isCaution) };
  }
  if (done) return { kind: 'done' };
  if (rest) return { kind: 'rest' };
  const s = suggestToday(i)[0];
  if (!s) return { kind: 'free' };
  if (!s.workoutId) return { kind: 'rest', reason: s.reasons[0] };
  return { kind: 'workout', workoutId: s.workoutId, scheduleId: s.scheduleId, journeyId: s.journeyId, reason: s.reasons[0], caution: s.reasons.find(isCaution) };
}

// ---------- short workouts ----------
/** Longest time in minutes of each of the short workouts offered. */
const SHORT = [6, 12, 20];
const MORNING = ['after getting up', 'slow morning', 'busy morning'];
const EVENING = ['evening', 'before bed'];
/** Made for a game or a training session, so out of place on any other day. */
const OCCASION = ['football', 'before training', 'day after a game'];

/** Up to three short workouts of different lengths that you have the equipment for and that suit the hour. */
export function shortWorkouts(i: SuggestInput, available: Set<string>, hour: number, skip?: string): { c: Circuit; sec: number }[] {
  const fit = dayFit(i);
  const last = new Map<string, number>();
  for (const s of trained(i)) if (!last.has(s.circuitId)) last.set(s.circuitId, diffDays(dateIn(s.startedAt, i.timeZone), i.today));
  const out: { c: Circuit; sec: number }[] = [];
  const best = SHORT.map(() => -Infinity);
  for (const c of i.circuits.values()) {
    if (c.id === skip || !isUsable(c)) continue;
    const has = (list: string[]) => c.tags.some((tag) => list.includes(tag.toLowerCase()));
    if (has(OCCASION) || (has(MORNING) && hour >= 12) || (has(EVENING) && hour < 18)) continue;
    const { totalSec, equipmentKeys } = summarizeCircuit(c, (id) => i.exMap.get(id));
    const slot = SHORT.findIndex((m) => totalSec <= m * 60 + 30);
    if (slot < 0 || !equipmentKeys.every((k) => available.has(k))) continue;
    const ago = last.get(c.id);
    const score = (c.isFavorite ? 4 : 0) + (ago === undefined ? 0 : ago <= 1 ? -6 : 2) - (fit(c.id).some(isCaution) ? 10 : 0);
    if (score > best[slot] || (score === best[slot] && c.name.localeCompare(out[slot].c.name) < 0)) { best[slot] = score; out[slot] = { c, sec: totalSec }; }
  }
  return out.filter(Boolean);
}

// ---------- the person in the picture ----------
export type Pose = 'run' | 'jump' | 'feet' | 'knee' | 'push' | 'rollout' | 'row' | 'press' | 'squat' | 'lunge' | 'split' | 'reach';

/** Always the same one of a list for the same id. */
const pickBy = <T>(id: string, list: T[]): T => list[[...id].reduce((n, ch) => (n * 31 + ch.charCodeAt(0)) >>> 0, 7) % list.length];

/** A pose that fits what the workout mostly trains. */
export function poseOf(c: Circuit | undefined, exMap: Map<string, Exercise>): Pose {
  const mix = c && workoutMix(c, exMap);
  if (!c || !mix) return 'knee';
  if (mix.main === 'flexibility') return 'split';
  if (mix.main === 'mobility') return pickBy<Pose>(c.id, ['reach', 'split']);
  if (mix.main === 'balance') return 'lunge';
  if (mix.main === 'speed') return pickBy<Pose>(c.id, ['run', 'jump', 'feet']);
  if (mix.main === 'cardio') return pickBy<Pose>(c.id, ['knee', 'run', 'feet']);
  const part = (a: TrainingArea) => mix.areas.get(a) ?? 0;
  const [top] = (['functionalStrength', 'lowerStrength', 'upperStrength', 'coreStrength'] as const).slice().sort((a, b) => part(b) - part(a));
  const items = mainItems(c);
  const dumbbells = items.filter((x) => exMap.get(x.exerciseId)?.equipmentKeys.includes('dumbbell')).length > items.length / 3;
  if (top === 'coreStrength') return 'rollout';
  if (top === 'lowerStrength') return pickBy<Pose>(c.id, ['squat', 'lunge']);
  if (dumbbells) return pickBy<Pose>(c.id, ['row', 'press']);
  return top === 'upperStrength' ? 'push' : pickBy<Pose>(c.id, ['run', 'squat', 'push']);
}

// ---------- the week as a heartbeat ----------
export interface BeatDay { minutes: number }
const SLOT = 41;
/** Chart size, and where today's dot sits. */
export const BEAT = { width: 390, height: 300, x: 195, y: 118, r: 68 };
/** Middle of a day: three before today, three after. */
export const beatX = (n: number) => (n < 3 ? 26 + n * SLOT : 282 + (n - 4) * SLOT);

/** One day: flat without training, otherwise a beat as tall as the minutes. */
function beat(x: number, y: number, minutes: number): string {
  if (minutes <= 0) return `H${x + SLOT / 2}`;
  const a = Math.round(14 + Math.min(1, minutes / 60) * 46);
  return `H${x - 14} L${x - 7} ${y - a} L${x + 3} ${y + a * 0.9} L${x + 10} ${y - a * 0.45} L${x + 14} ${y} H${x + SLOT / 2}`;
}

/** The line before today, climbing to the dot, and the one that is still to come. `days`: seven, today in the middle. */
export function beatPaths(days: BeatDay[]): { past: string; future: string } {
  const low = 226;
  const past = `M-10 ${low} ${days.slice(0, 3).map((d, n) => beat(beatX(n), low, d.minutes)).join(' ')} L${BEAT.x} ${BEAT.y}`;
  const later = BEAT.y + 24;
  const future = `M${BEAT.x} ${later} ${days.slice(4).map((d, n) => beat(beatX(n + 4), later, d.minutes)).join(' ')} H${BEAT.width + 10}`;
  return { past, future };
}

/** Size of a headline as a part of the width it has (0..1), so that its longest word fits and long names stay short. */
export function headlineSize(text: string, max: number): number {
  const wide = (word: string) => [...word].reduce((n, ch) => n + (/[A-Z0-9&]/.test(ch) ? 0.68 : /[mw]/.test(ch) ? 0.82 : /[iljtfr.,:'-]/.test(ch) ? 0.36 : 0.55), 0);
  const longest = Math.max(1, ...text.split(/\s+/).map(wide));
  const byLength = text.length > 34 ? 0.58 : text.length > 24 ? 0.72 : 1;
  return Math.min(max * byLength, 0.96 / longest);
}
