// Writes the coach prompt's context blocks from app data. Pure: the caller passes the records.
import type { CoachContext } from '../../../supabase/functions/_shared/coachPrompt.ts';
import type { Circuit, Equipment, Exercise, ScheduledWorkout, WorkoutSession } from '../types';
import { careOf } from './safety';
import { coachLevel, type CoachProfile, type ScreenFlag } from './types';
import { plusDays, weekdayOf } from '../calendar/time';

export const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const WEEKDAY_LONG = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

export const SCREEN_TEXT: Record<ScreenFlag, string> = {
  heart: 'heart, lung or metabolic condition',
  chestPain: 'chest pain, dizziness or fainting during exercise',
  injury: 'current injury or recent surgery',
  pregnancy: 'pregnancy or post-partum',
  medication: 'medication that affects heart rate or blood pressure',
  doctor: 'doctor-advised restrictions',
};

const GOAL_TEXT: Record<CoachProfile['goal'], string> = {
  strength: 'get stronger', muscle: 'build muscle', fatLoss: 'lose fat', endurance: 'endurance / fitness',
  sport: 'perform better in my sport', mobility: 'mobility / flexibility', health: 'general health',
};

export function profileBlock(p: CoachProfile): string {
  const lines = [
    `Goal: ${GOAL_TEXT[p.goal]}${p.goalNote ? ` (${p.goalNote})` : ''}`,
    `Experience: ${p.monthsTraining === undefined ? 'not told' : `${p.monthsTraining} months of consistent training`}; level ${coachLevel(p).toUpperCase()}${p.levelOverride ? ' (chosen by the user)' : ''}`,
  ];
  const body = [p.ageRange && `age ${p.ageRange}`, p.sex, p.heightCm && `${p.heightCm} cm`, p.weightKg && `${p.weightKg} kg`].filter(Boolean);
  if (body.length) lines.push(`About me: ${body.join(', ')}`);
  lines.push(`Injuries / limitations: ${p.injuries?.trim() || 'none mentioned'}`);
  const care = careOf(p);
  if (care.areas.length) lines.push(`Go easy on: ${care.areas.map((a) => (a === 'lowerBack' ? 'lower back' : a)).join(', ')}`);
  if (care.noJumps) lines.push('No jumps or other impact');
  if (!p.screen) lines.push('Safety screen: not answered yet');
  else lines.push(`Safety screen (answered ${new Date(p.screen.answeredAt).toISOString().slice(0, 10)}): ${p.screen.flags.length ? `YES to ${p.screen.flags.map((f) => SCREEN_TEXT[f]).join('; ')}` : 'no to all six questions'}${p.screen.notes ? ` (${p.screen.notes})` : ''}`);
  if (p.likes?.trim()) lines.push(`Likes: ${p.likes.trim()}`);
  if (p.dislikes?.trim()) lines.push(`Dislikes / avoid: ${p.dislikes.trim()}`);
  return lines.join('\n');
}

export function scheduleBlock(p: CoachProfile, upcoming: ScheduledWorkout[], workoutName: (id: string) => string, today: string): string {
  const lines: string[] = [];
  for (let d = 0; d < 7; d++) {
    const fixed = p.commitments.filter((c) => c.day === d).map((c) => `${c.label || c.kind}${c.time ? ` ${c.time}` : ''} (${c.kind})`);
    const free = p.freeDays.includes(d) ? `free ${p.sessionMinutes} min` : 'not free';
    lines.push(`${WEEKDAYS[d]}: ${[...fixed, free].join(', ')}`);
  }
  const soon = upcoming.filter((e) => !e.deletedAt && e.status === 'planned' && e.date >= today && e.date <= plusDays(today, 13))
    .sort((a, b) => a.date.localeCompare(b.date) || (a.startTime ?? '').localeCompare(b.startTime ?? ''));
  if (soon.length) {
    lines.push('Already planned in the app calendar (next 14 days):');
    for (const e of soon) lines.push(`- ${e.date} ${WEEKDAYS[weekdayOf(e.date)]}${e.startTime ? ` ${e.startTime}` : ''}: ${workoutName(e.workoutId)} (${e.durationMin} min)`);
  }
  return lines.join('\n');
}

export function equipmentBlock(p: CoachProfile, equipment: Equipment[]): string {
  const have = equipment.filter((e) => e.available && !e.deletedAt).map((e) => e.label);
  return [p.location?.trim() && `Location: ${p.location.trim()}`, `Equipment ticked in the app: ${have.length ? have.join(', ') : 'none (bodyweight only)'}`].filter(Boolean).join('\n');
}

const dayOf = (ms: number, tz: string) => new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit' }).format(ms);

export function trainingLogBlock(sessions: WorkoutSession[], schedule: ScheduledWorkout[], exercises: Map<string, Exercise>, today: string, tz: string): string {
  const since = plusDays(today, -28);
  const recent = sessions.filter((s) => !s.deletedAt && dayOf(s.startedAt, tz) >= since).sort((a, b) => b.startedAt - a.startedAt);
  const lines = recent.slice(0, 20).map((s) => {
    const date = dayOf(s.startedAt, tz);
    const sets = s.sets.filter((x) => x.status === 'completed');
    const best = new Map<string, string>();
    for (const x of sets) {
      if (!x.weightKg && !x.reps) continue;
      const name = exercises.get(x.exerciseId)?.name ?? x.exerciseId;
      if (!best.has(name)) best.set(name, `${name} ${x.reps ?? ''}${x.weightKg ? ` × ${x.weightKg} kg` : ''}`.trim());
    }
    const bits = [
      `${date} ${WEEKDAYS[weekdayOf(date)]}: ${s.circuitSnapshot.name}`,
      `${Math.round(s.activeDurationMs / 60000)} min`,
      s.endedEarly ? 'ended early' : 'completed',
      s.rpe !== undefined && `RPE ${s.rpe}`,
      best.size && `loads: ${[...best.values()].slice(0, 4).join('; ')}`,
      s.notes?.trim() && `notes: "${s.notes.trim().slice(0, 200)}"`,
    ].filter(Boolean);
    return `- ${bits.join(' · ')}`;
  });
  const missed = schedule.filter((e) => !e.deletedAt && e.date >= since && e.date < today && (e.status === 'planned' || e.status === 'skipped')).length;
  if (!lines.length) lines.push('No workouts logged in the last 4 weeks.');
  if (missed) lines.push(`Planned but not done in the last 4 weeks: ${missed}`);
  return lines.join('\n');
}

const SKIP_TAGS = new Set(['transitions', 'mobilitySets', 'cardioMoves', 'explosiveHiit']);

/** One line per exercise: id | name | equipment | level | tags. Sorted by id so the text is stable. */
export function libraryBlock(exercises: Exercise[], available: Set<string> | null): string {
  return exercises
    .filter((e) => !e.deletedAt && (!available || e.equipmentKeys.every((k) => available.has(k))))
    .sort((a, b) => a.id.localeCompare(b.id))
    .map((e) => `${e.id} | ${e.name} | ${e.equipmentKeys.join('+')} | ${e.difficulty} | ${e.categoryKeys.filter((k) => !SKIP_TAGS.has(k)).slice(0, 6).join(',')}`)
    .join('\n');
}

export const dateBlock = (today: string) => `${today} (${WEEKDAY_LONG[weekdayOf(today)]})`;

export interface ContextInput {
  profile: CoachProfile;
  equipment: Equipment[];
  exercises: Exercise[];
  sessions: WorkoutSession[];
  schedule: ScheduledWorkout[];
  circuits: Circuit[];
  today: string;
  timeZone: string;
}

export function buildCoachContext(i: ContextInput): CoachContext {
  const exMap = new Map(i.exercises.map((e) => [e.id, e]));
  const names = new Map(i.circuits.map((c) => [c.id, c.name]));
  const available = new Set(i.equipment.filter((e) => e.available && !e.deletedAt).map((e) => e.key));
  available.add('bodyweight');
  return {
    user_profile: profileBlock(i.profile),
    schedule: scheduleBlock(i.profile, i.schedule, (id) => names.get(id) ?? 'workout', i.today),
    equipment: equipmentBlock(i.profile, i.equipment),
    training_log: trainingLogBlock(i.sessions, i.schedule, exMap, i.today, i.timeZone),
    exercise_library: i.profile.includeLibrary === false ? '' : libraryBlock(i.exercises, i.profile.onlyMyEquipment === false ? null : available),
    date: dateBlock(i.today),
  };
}
