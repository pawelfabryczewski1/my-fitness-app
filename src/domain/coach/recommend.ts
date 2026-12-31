// Ranks your own workouts for what you ask: time, goal, kind, level, equipment, area. Builds on the
// suggestion for today (calendar, journeys, history), and says for every workout what fits and what doesn't.
import type { WorkoutFacets } from '../search/workoutFilters';
import { NO_EQUIPMENT } from '../search/workoutFilters';
import { dateIn, diffDays } from '../calendar/time';
import { fitsMinutes } from '../summary/summary';
import type { Circuit } from '../types';
import { careOf, clashesIn, needsDoctor } from './safety';
import { dayFit, isCaution, isUsable, suggestToday, trained, type Reason, type SuggestInput } from './suggest';
import type { CoachGoal, CoachLevel } from './types';

export interface Criteria {
  minutes?: number;
  goal?: CoachGoal;
  level?: CoachLevel;
  /** Keys of the workout filters. */
  categories: string[];
  muscles: string[];
  /** 'mine' = only what is ticked in Settings, 'none' = bodyweight, 'any' = don't look. */
  equipment: 'mine' | 'none' | 'any';
}
export const NO_CRITERIA: Criteria = { categories: [], muscles: [], equipment: 'any' };

/** Workout types (see TYPE_KINDS) that serve a goal. General health takes any. */
export const GOAL_TYPES: Record<CoachGoal, string[]> = {
  strength: ['strength'], muscle: ['strength'], fatLoss: ['cardio'], endurance: ['cardio'], sport: ['plyometrics', 'speed', 'strength', 'balance'], mobility: ['mobility', 'flexibility'], health: [],
};

export interface Recommendation {
  circuit: Circuit;
  journeyId?: string;
  scheduleId?: string;
  reasons: Reason[];
  /** How many of your wishes it misses. */
  misses: number;
}

export interface RecommendInput extends SuggestInput {
  facets: (c: Circuit) => WorkoutFacets;
  available: Set<string>;
}

export function recommend(i: RecommendInput, q: Criteria, max = 5): Recommendation[] {
  if (needsDoctor(i.profile)) return [];
  const care = careOf(i.profile);
  const suggested = suggestToday(i).filter((s) => s.workoutId);
  const fit = dayFit(i);
  const sessions = trained(i);
  const out: (Recommendation & { score: number })[] = [];
  for (const c of i.circuits.values()) {
    // Your own calendar and journeys still count; the start screen says what to look out for.
    if (!isUsable(c) || (!suggested.some((s) => s.workoutId === c.id) && clashesIn(c, i.exMap, care).length)) continue;
    const w = i.facets(c);
    const good: Reason[] = [];
    const bad: Reason[] = [];
    if (q.minutes) (fitsMinutes(w.seconds, q.minutes) ? good : bad).push({ kind: 'time', minutes: Math.round(w.seconds / 60), have: q.minutes });
    if (q.goal && GOAL_TYPES[q.goal].length) { const ok = w.types.some((x) => GOAL_TYPES[q.goal!].includes(x)); (ok ? good : bad).push({ kind: 'goal', goal: q.goal, ok }); }
    if (q.categories.length) { const hit = q.categories.filter((x) => w.categories.includes(x) || w.types.includes(x)); (hit.length ? good : bad).push({ kind: 'category', keys: hit.length ? hit : q.categories, ok: hit.length > 0 }); }
    if (q.muscles.length) { const hit = q.muscles.filter((x) => w.muscles.includes(x)); (hit.length ? good : bad).push({ kind: 'muscle', keys: hit.length ? hit : q.muscles, ok: hit.length > 0 }); }
    if (q.level) { const ok = w.levels.includes(q.level); (ok ? good : bad).push({ kind: 'level', level: w.levels[0], ok }); }
    if (q.equipment !== 'any') {
      const lacking = w.equipment.filter((k) => k !== NO_EQUIPMENT && (q.equipment === 'none' || !i.available.has(k)));
      (lacking.length ? bad : good).push({ kind: 'equipment', keys: lacking, none: w.equipment.includes(NO_EQUIPMENT) });
    }
    const rank = suggested.findIndex((s) => s.workoutId === c.id);
    const s = suggested[rank];
    const last = sessions.find((x) => x.circuitId === c.id);
    const days = last && diffDays(dateIn(last.startedAt, i.timeZone), i.today);
    // Why it is suggested today comes first; "last done" isn't said twice.
    const reasons: Reason[] = s ? [...s.reasons] : [...fit(c.id)];
    if (days === 0) reasons.push({ kind: 'doneToday' });
    else if (days !== undefined && !reasons.some((r) => r.kind === 'lastDone')) reasons.push({ kind: 'lastDone', days });
    else if (days === undefined && !reasons.some((r) => r.kind === 'favourite')) reasons.push({ kind: 'neverDone' });
    const cautions = reasons.filter(isCaution).length;
    const score = good.length * 6 - bad.length * 25 - cautions * 14 - (days === 0 ? 30 : days === 1 ? 12 : 0)
      + (s ? 16 - rank * 3 + (s.reasons[0].kind === 'planned' ? 20 : 0) : 0) + (c.isFavorite ? 3 : 0) + Math.min(w.timesDone, 4) * 0.5
      + (q.minutes ? Math.min(1, w.seconds / (q.minutes * 60)) * 6 : 0);
    const all = [...reasons, ...good];
    out.push({ circuit: c, journeyId: s?.journeyId, scheduleId: s?.scheduleId, reasons: [...all.filter((r) => !isCaution(r)), ...all.filter(isCaution), ...bad.map((r): Reason => ({ kind: 'miss', of: r }))], misses: bad.length, score });
  }
  out.sort((a, b) => b.score - a.score || a.circuit.name.localeCompare(b.circuit.name));
  // Near misses are shown only when nothing fits everything.
  const exact = out.filter((x) => !x.misses);
  const least = Math.min(...out.map((x) => x.misses));
  return (exact.length ? exact : out.filter((x) => x.misses === least)).slice(0, max).map(({ score: _score, ...x }) => x);
}
