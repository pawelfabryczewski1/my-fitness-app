import { isRestDay, type DayStatus } from '../../../domain/calendar/day';
import { unplannedSessions } from '../../../domain/calendar/schedule';
import { dateIn, mondayOf, plusDays, timeIn } from '../../../domain/calendar/time';
import { consistency } from '../../../domain/history/consistency';
import { needsDoctor } from '../../../domain/coach/safety';
import type { Reason, SuggestInput } from '../../../domain/coach/suggest';
import { summarizeCircuit } from '../../../domain/summary/summary';
import { focusOf, poseOf, shortWorkouts, type Pose } from '../../../domain/today/today';
import type { Circuit, Journey, JourneyGoal } from '../../../domain/types';
import { t } from '../../../i18n/en';
import { balanceOf, periodView } from '../../balance/useBalance';
import { overviewOf } from '../../calendar/DayOverview';
import { timeLabel } from '../../calendar/parts';
import { fmtDay, type CalendarData } from '../../calendar/calendarUI';
import { reasonText } from '../../coach/reasons';
import type { QuestInfo } from '../../challenges/TodayQuest';
import { journeyView } from '../../journeys/JourneyCard';
import type { Unsaved } from '../../player/useUnsaved';

const ts = t.todayStyles;

export interface DayItem { key: string; name: string; to: string; done: boolean; min: number }
export interface Day { date: string; label: string; num: string; today: boolean; status: DayStatus; /** Trained, or planned when nothing is done yet. */ minutes: number; items: DayItem[] }
export interface Hero {
  kind: 'resume' | 'workout' | 'rest' | 'done' | 'free';
  title: string;
  /** The workout's own page. */
  about?: string;
  minutes?: number;
  exercises?: string;
  /** When, or why. */
  note?: string;
  caution?: string;
  action: string;
  short: string;
  to: string;
  pose: Pose;
}
export interface JourneyInfo { name: string; to: string; line: string; pct: number; week?: number; weeks?: number; next?: { name: string; to: string }; others: number }
export interface TodayView {
  weekday: string; short: string; date: string;
  hero: Hero;
  /** Other workouts still planned today. */
  more: number;
  week: Day[];
  /** Three days before today, today, three after. */
  around: Day[];
  done: number; left: number; minutes: number; streak: number;
  journey?: JourneyInfo;
  /** The running challenge or quest closest to its target or its end. */
  quest?: QuestInfo;
  /** Beside the journey, or beside the invitation to pick one. */
  journeyPose: Pose;
  quick: { id: string; name: string; to: string; min: number; pose: Pose }[];
  balance?: number;
}

const GOAL_POSES: Record<JourneyGoal, Pose> = { strength: 'push', fatLoss: 'run', endurance: 'knee', mobility: 'split', skill: 'lunge', custom: 'jump' };

/** Who stands in when a pose is on the page already, the closest kind of training first. */
const LIKE: Record<Pose, Pose[]> = {
  split: ['reach', 'lunge', 'feet'], reach: ['split', 'lunge', 'push'], lunge: ['squat', 'knee', 'feet'], squat: ['lunge', 'knee', 'press'],
  knee: ['run', 'feet', 'jump'], run: ['knee', 'jump', 'feet'], feet: ['run', 'jump', 'knee'], jump: ['feet', 'run', 'knee'],
  push: ['rollout', 'press', 'row'], rollout: ['push', 'reach', 'knee'], row: ['press', 'push', 'squat'], press: ['row', 'squat', 'push'],
};
/** Hands out poses so that no picture is on the page twice. */
function poses() {
  const used = new Set<Pose>();
  return (want: Pose) => {
    const pose = [want, ...LIKE[want]].find((x) => !used.has(x)) ?? want;
    used.add(pose);
    return pose;
  };
}

function dayOf(date: string, data: CalendarData): Day {
  const o = overviewOf(date, data);
  const extra = unplannedSessions(data.sessions, data.schedule).filter((s) => dateIn(s.startedAt, data.cal.timeZone) === date);
  const items: DayItem[] = [
    ...data.shown.filter((e) => e.date === date && e.status !== 'skipped').map((e) => ({
      key: e.id, name: data.circuits.get(e.workoutId)?.name ?? t.calendar.workoutGone, done: e.status === 'completed', min: e.durationMin,
      to: e.completedSessionId ? `/history/${e.completedSessionId}` : '/calendar',
    })),
    ...extra.map((s) => ({ key: s.id, name: data.circuits.get(s.circuitId)?.name ?? s.circuitSnapshot?.name ?? '—', done: true, min: Math.round(s.activeDurationMs / 60_000), to: `/history/${s.id}` })),
  ];
  return { date, label: fmtDay(date, { weekday: 'short' }), num: fmtDay(date, { day: 'numeric' }), today: date === data.today, status: o.status, minutes: o.trainedMin || o.leftMin, items };
}

function journeyInfo(j: Journey, others: number, data: CalendarData): JourneyInfo {
  const v = journeyView(j, data);
  const { p } = v;
  const weeks = p.totalDays ? Math.ceil(p.totalDays / 7) : undefined;
  const week = weeks && p.day > 0 ? Math.min(weeks, Math.ceil(p.day / 7)) : undefined;
  return {
    name: j.name, to: `/journeys/${j.id}`, others, week, weeks,
    line: p.day <= 0 ? t.today.startsOn(fmtDay(j.startDate, { day: 'numeric', month: 'short' })) : week && weeks ? ts.weekOf(week, weeks) : ts.journeyDone(p.done),
    pct: Math.max(0, Math.min(1, p.pct ?? (p.weekly ? p.thisWeek / p.weekly : 0))),
    next: v.next && { name: v.next.name, to: `/circuits/${v.next.id}/play?${v.nextQuery}&from=today` },
  };
}

/** Everything the Today page styles show, in words, from the same data and rules as the Standard page. */
export function todayView(data: CalendarData, unsaved: Unsaved | undefined, available: Set<string>, quest?: QuestInfo, now = Date.now()): TodayView {
  const { today } = data;
  const input: SuggestInput = {
    today, timeZone: data.cal.timeZone, now, circuits: data.circuits, journeys: data.journeys, schedule: data.schedule,
    sessions: data.sessions, exMap: data.exMap, profile: data.settings.coach,
  };
  const day = dayOf(today, data);
  const doneItems = day.items.filter((x) => x.done);
  const focus = focusOf(input, { done: doneItems.length > 0, rest: day.status === 'rest' });
  const say = (r: Reason | undefined) => r && reasonText(r);
  const facts = (c: Circuit) => {
    const s = summarizeCircuit(c, (id) => data.exMap.get(id));
    return { title: c.name || t.builder.untitled, about: `/circuits/${c.id}`, minutes: Math.max(1, Math.round(s.totalSec / 60)), exercises: ts.exercises(s.exerciseCount), pose: poseOf(c, data.exMap) };
  };
  const red = needsDoctor(input.profile);
  const td = t.coach.doctor;
  let hero: Hero;
  if (red && !unsaved && focus.kind !== 'done') {
    hero = { kind: 'free', title: td.short, note: `${td.body} ${td.now}`, action: td.change, short: td.changeShort, to: '/coach?tab=profile', pose: 'reach' };
  } else if (unsaved) {
    hero = { ...facts(unsaved.c), kind: 'resume', caution: red ? td.short : undefined, note: unsaved.finished ? t.today.finishedHint : t.today.continueTitle, action: unsaved.finished ? ts.save : ts.resume, short: unsaved.finished ? ts.save : ts.resume, to: unsaved.to };
  } else if (focus.kind === 'workout') {
    const plannedAt = focus.planned?.startTime && timeLabel(focus.planned);
    const query = new URLSearchParams({ ...(focus.scheduleId && { schedule: focus.scheduleId }), ...(focus.journeyId && data.journeys.has(focus.journeyId) && { journey: focus.journeyId }), from: 'today' });
    hero = {
      ...facts(data.circuits.get(focus.workoutId)!), kind: 'workout', caution: say(focus.caution), action: ts.start, short: ts.startShort, to: `/circuits/${focus.workoutId}/play?${query}`,
      note: focus.planned ? (plannedAt ? ts.plannedAt(plannedAt) : ts.plannedToday) : focus.caution ? undefined : say(focus.reason),
      ...(focus.planned && { minutes: focus.planned.durationMin }),
    };
  } else if (focus.kind === 'rest') {
    hero = { kind: 'rest', title: focus.reason ? ts.easyTitle : ts.restTitle, note: say(focus.reason) ?? ts.restText, action: ts.easy, short: ts.easy, to: '/coach?do=recovery', pose: 'reach' };
  } else if (focus.kind === 'done') {
    const c = data.sessions.find((s) => dateIn(s.startedAt, data.cal.timeZone) === today)?.circuitSnapshot;
    hero = { kind: 'done', title: ts.doneTitle, note: ts.doneText(day.minutes), action: ts.doneOpen, short: ts.doneOpen, to: doneItems.length === 1 ? doneItems[0].to : '/history', pose: poseOf(c, data.exMap) };
  } else hero = { kind: 'free', title: ts.freeTitle, note: ts.freeText, action: ts.choose, short: ts.chooseShort, to: '/workouts', pose: 'knee' };

  const pose = poses();
  pose(hero.pose);
  const con = consistency(data.sessions, { today, timeZone: data.cal.timeZone, isRest: (d) => isRestDay(d, data.cal) });
  const days = (from: string) => Array.from({ length: 7 }, (_, n) => dayOf(plusDays(from, n), data));
  const week = days(mondayOf(today));
  const active = [...data.journeys.values()].filter((j) => j.status === 'active');
  const mine = active.find((j) => j.id === (focus.kind === 'workout' ? focus.journeyId : undefined)) ?? active[0];
  const journey = mine && { ...journeyInfo(mine, active.length - 1, data), ...(red && { next: undefined }) };
  const heroId = unsaved?.c.id ?? (focus.kind === 'workout' ? focus.workoutId : undefined);
  return {
    weekday: fmtDay(today, { weekday: 'long' }), short: fmtDay(today, { weekday: 'short' }), date: fmtDay(today, { day: 'numeric', month: 'long' }),
    hero, week, around: days(plusDays(today, -3)),
    more: day.items.filter((x) => !x.done).length - (!unsaved && focus.kind === 'workout' && focus.planned ? 1 : 0),
    done: con.week.workouts, minutes: con.week.minutes, streak: con.streak,
    left: week.filter((d) => d.date >= today).reduce((n, d) => n + d.items.filter((x) => !x.done).length, 0),
    quest, journey, journeyPose: pose(mine ? GOAL_POSES[mine.goal] : 'jump'),
    quick: shortWorkouts(input, available, Number(timeIn(now, data.cal.timeZone).slice(0, 2)), heroId)
      .map(({ c, sec }) => ({ id: c.id, name: c.name, to: `/circuits/${c.id}/play?from=today`, min: Math.max(1, Math.round(sec / 60)), pose: pose(poseOf(c, data.exMap)) })),
    balance: periodView(balanceOf(data), '30d').score,
  };
}
