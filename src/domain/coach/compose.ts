// Builds one workout from a request (typed in words or picked with chips), using only the exercise
// library. Every choice that shaped it is returned in `why`, so it can be shown and questioned.
import type { Exercise } from '../types';
import { isRun } from '../running/pace';
import { MUSCLE_GROUPS } from '../search/workoutFilters';
import { sessionSeconds, type Match } from './edit';
import { exerciseMatcher } from './plan';
import { themeForGoal, type Area, type Theme, type WorkoutRequest } from './request';
import { assumptions, LEVEL_RANK, noLinks, patternsOf, questions, RED_FLAG_TEXT, rng, rx, safetyNotes, safetyOf, toPlanExercise, type Links, type Pattern, type Rx } from './rules';
import { addCare, careOf, clashes, hasCare, isImpact, type Care } from './safety';
import { coachLevel, type CoachLevel, type CoachPlan, type CoachProfile, type PlanBlock, type PlanExercise, type PlanSession } from './types';

export interface Why { text: string; caution?: boolean }
export interface Built { plan: CoachPlan; why: Why[] }

export interface BuildInput {
  library: Exercise[];
  /** Equipment ticked in Settings, bodyweight included. */
  available: Set<string>;
  equipmentLabel?: (key: string) => string;
  profile: CoachProfile;
  request: WorkoutRequest;
  seed: string;
  links?: Links;
  /** Exercises done in the last few days: others are preferred. */
  recent?: Set<string>;
  /** Body areas trained in the last two days; a recovery session starts with these. */
  tired?: string[];
}

export const THEME_LABEL: Record<Theme, string> = {
  strength: 'Strength', mobility: 'Mobility', plyometric: 'Plyometrics', agility: 'Fast feet', conditioning: 'Conditioning', recovery: 'Recovery', warmup: 'Warm-up',
};
export const AREA_LABEL: Record<Area, string> = {
  upper: 'Upper body', legs: 'Legs', abs: 'Core', glutes: 'Glutes', hips: 'Hips', adductors: 'Adductors', hamstrings: 'Hamstrings', quads: 'Quads',
  calves: 'Calves', back: 'Back', shoulders: 'Shoulders', chest: 'Chest', arms: 'Arms',
};
const AREA_ADJECTIVE: Partial<Record<Area, string>> = { legs: 'Leg', glutes: 'Glute', hips: 'Hip', adductors: 'Adductor', hamstrings: 'Hamstring', quads: 'Quad', calves: 'Calf', shoulders: 'Shoulder', arms: 'Arm' };
/** Names that belong to an area although their main muscle is a neighbour, e.g. Pigeon Stretch for the hips. */
const AREA_NAMES: Partial<Record<Area, RegExp>> = { hips: /\bhips?\b|90\/90|pigeon|\bfrog\b|couch stretch/, calves: /ankle|\bcalf\b/, back: /thoracic|t-spine|cat-cow/ };

const groupOf = (a: Area) => MUSCLE_GROUPS.filter((g) => (a === 'upper' ? ['chest', 'back', 'shoulders', 'arms'].includes(g.key) : g.key === a));

/** 2 = trains the area first and foremost, 1 = also trains it, 0 = no. */
export function areaFit(e: Exercise, a: Area): 0 | 1 | 2 {
  const groups = groupOf(a);
  if (e.primaryMuscles[0] && groups.some((g) => g.muscles.includes(e.primaryMuscles[0]))) return 2;
  if (AREA_NAMES[a]?.test(e.name.toLowerCase())) return 2;
  return e.primaryMuscles.some((m) => groups.some((g) => g.muscles.includes(m))) ? 1 : 0;
}

const has = (e: Exercise, ...keys: string[]) => keys.some((k) => e.categoryKeys.includes(k));
const isJump = isImpact;
const isStretchy = (e: Exercise) => has(e, 'mobility', 'mobilitySets', 'stretches', 'splits', 'foamRoll', 'cooldown');

const IS_THEME: Record<Theme, (e: Exercise) => boolean> = {
  strength: (e) => has(e, 'strength', 'hypertrophy', 'isometric', 'abs') && !isJump(e) && !isStretchy(e) && !has(e, 'cardio'),
  mobility: (e) => has(e, 'mobility', 'mobilitySets', 'stretches', 'splits') && !isJump(e) && !has(e, 'hiit', 'cardio'),
  plyometric: (e) => has(e, 'plyometric', 'jumps') && !isStretchy(e),
  agility: (e) => has(e, 'ladder', 'fastFeet'),
  conditioning: (e) => has(e, 'cardio', 'hiit') && !has(e, 'ladder') && !isStretchy(e),
  recovery: (e) => has(e, 'stretches', 'foamRoll', 'cooldown', 'mobility') && !isJump(e) && !has(e, 'strength', 'hiit', 'cardio') && !/pnf|iso-hold/i.test(e.name),
  warmup: (e) => has(e, 'warmup') && !isJump(e),
};
/** Things an exercise needs that are not in the equipment list. */
const NEEDS_MORE = /hurdle|stair|partner|cones?\b/i;
const SPORT_NAME: Record<string, string> = { Goalkeeper: 'goalkeeping' };
const SPORT_MOVES = /lateral|side lunge|single-leg|split|adductor|copenhagen|skater|bound/i;

interface Context { i: BuildInput; theme: Theme; level: CoachLevel; allowed: Set<string>; rand: () => number; /** Equipment, movements and muscles already in the workout. */ kit: Set<string>; seen: Map<string, number>; muscles?: WorkoutRequest['muscles']; /** What to go easy on. */ care: Care }

/** Orders the exercises for a role by how well they fit, spreading movements and muscles. */
function choose(c: Context, is: (e: Exercise) => boolean, areas: Area[], max: number, used: Set<string>, main: boolean): Exercise[] {
  const { request: q, profile, recent, tired } = c.i;
  const likes = (profile.likes ?? '').toLowerCase().split(/[,;\n]/).map((s) => s.trim()).filter((s) => s.length > 2);
  const dislikes = [...(profile.dislikes ?? '').toLowerCase().split(/[,;\n]/).map((s) => s.trim()).filter((s) => s.length > 2), ...q.avoid];
  const list = c.i.library.flatMap((e) => {
    const name = e.name.toLowerCase();
    // An exercise asked for by name counts even when it is filed under another kind of training.
    const named = main && q.words.some((w) => name.includes(w)) && !isStretchy(e);
    if (e.deletedAt || used.has(e.id) || !(is(e) || named) || !e.equipmentKeys.every((k) => c.allowed.has(k))) return [];
    if (LEVEL_RANK[e.difficulty] > LEVEL_RANK[c.level] || dislikes.some((d) => name.includes(d)) || (q.noJumps && isJump(e)) || clashes(e, c.care)) return [];
    if (q.avoidAreas.some((a) => areaFit(e, a) === 2)) return [];
    if ((NEEDS_MORE.test(name) || isRun(e)) && !q.words.some((w) => name.includes(w))) return [];
    const picked = main ? c.muscles?.keys : undefined;
    const fit = picked ? (picked.includes(e.primaryMuscles[0]) ? 2 : e.primaryMuscles.some((m) => picked.includes(m)) ? 1 : 0) : areas.length ? Math.max(...areas.map((a) => areaFit(e, a))) : 0;
    if ((picked || areas.length) && !fit) return [];
    if (main && q.gear.length && !e.equipmentKeys.some((k) => q.gear.includes(k))) return [];
    const below = LEVEL_RANK[c.level] - LEVEL_RANK[e.difficulty];
    const loaded = e.equipmentKeys.some((k) => k !== 'bodyweight');
    const score = fit * 2 + [2, 1, -1.5][below]
      + (e.isFavorite ? 1.5 : 0) + (likes.some((l) => name.includes(l)) ? 1.5 : 0) + (named ? 6 : 0)
      + (main && c.theme === 'strength' && loaded && c.level !== 'beginner' ? 1.5 : 0) + (main && q.sport && SPORT_MOVES.test(name) ? 1.5 : 0)
      + (c.theme === 'recovery' && tired?.length && e.categoryKeys.some((k) => tired.includes(k)) ? 2 : 0)
      - (loaded && (!main || c.theme === 'recovery' || c.theme === 'warmup') ? 2.5 : 0) - (recent?.has(e.id) ? 3 : 0) + c.rand() * 2;
    return [{ e, score, gear: e.equipmentKeys.filter((k) => k !== 'bodyweight'), pattern: patternsOf(e).find((p) => p !== 'mobility' && p !== 'warmup' && p !== 'conditioning'), muscle: e.primaryMuscles[0] }];
  });
  const out: Exercise[] = [];
  const { kit, seen } = c;
  // A workout that needs six different things is hard to set up, so new equipment costs a little.
  const count = (k: string | undefined) => (k ? seen.get(k) ?? 0 : 0);
  while (out.length < max && list.length) {
    let best = 0;
    const value = (x: (typeof list)[number]) => x.score - count(x.pattern) * 2.5 - count(x.muscle && `m:${x.muscle}`) * (c.muscles || (areas.length === 1 && areas[0] !== 'upper' && areas[0] !== 'legs') ? 0.5 : 1.5) - x.gear.filter((k) => !kit.has(k)).length * (kit.size >= 2 ? 1.5 : 0.3);
    for (let k = 1; k < list.length; k++) if (value(list[k]) > value(list[best])) best = k;
    const [x] = list.splice(best, 1);
    out.push(x.e);
    used.add(x.e.id);
    for (const k of x.gear) kit.add(k);
    for (const k of [x.pattern, x.muscle && `m:${x.muscle}`]) if (k) seen.set(k, count(k) + 1);
  }
  return out;
}

const COMPOUND = ['squat', 'hinge', 'lunge', 'hpush', 'hpull', 'vpush', 'vpull'];
const isCompound = (e: Exercise) => patternsOf(e).some((p) => COMPOUND.includes(p));

/** The big movements a balanced session has, most important first. */
const movements = (areas: Area[]): Pattern[] =>
  !areas.length ? ['squat', 'hpush', 'hinge', 'hpull', 'lunge', 'vpush', 'antiExt'] : areas.join() === 'upper' ? ['hpush', 'hpull', 'vpush', 'vpull'] : areas.join() === 'legs' ? ['squat', 'hinge', 'lunge'] : [];

/** Work, sets and rest for the main part. `sets` is what the fitting below may change. */
function dose(c: Context, e: Exercise, place: number, sets: number | undefined, careful: boolean): Rx {
  const side = e.isUnilateral ? '/side' : '';
  const timed = e.defaultMode === 'time';
  const beginner = c.level === 'beginner';
  const own = (seconds: number, fallback: number) => (timed ? { reps: null, duration: seconds } : { reps: `${e.defaultReps ?? fallback}${side}`, duration: null });
  switch (c.theme) {
    case 'strength': {
      const r = rx(patternsOf(e).some((p) => p.startsWith('anti')) || has(e, 'abs') ? 'core' : place < 3 && isCompound(e) ? 'main' : 'accessory', e, c.i.profile.goal, c.level);
      return { ...r, sets: sets ?? r.sets, intensity: careful ? 'RPE 6–7, smooth technique' : r.intensity };
    }
    case 'plyometric': return { ...(timed ? { reps: null, duration: 20 } : { reps: `5${side}`, duration: null }), sets: sets ?? 3, intensity: 'max intent, stop before you slow down', rest: beginner ? 60 : 90 };
    case 'agility': return { ...own(20, 6), sets: sets ?? 3, intensity: 'fast and light, stop when your feet slow down', rest: 40 };
    case 'conditioning': return { reps: null, duration: beginner ? 30 : 40, sets: sets ?? 3, intensity: careful ? 'RPE 6, you can still talk' : beginner ? 'RPE 6–7' : 'RPE 7–8', rest: beginner ? 30 : 20 };
    case 'mobility': return { ...own(40, 8), sets: 1, intensity: 'slow and controlled, no pain', rest: 20 };
    case 'recovery': return { ...own(45, 8), sets: 1, intensity: 'gentle, no pain', rest: 20 };
    case 'warmup': return { ...own(30, 8), sets: 1, intensity: 'easy', rest: 5 };
  }
}

/** How many exercises and sets a theme may use, so a long session doesn't turn into endless jumps. */
const RANGE: Record<Theme, { exercises: [number, number]; sets: (level: CoachLevel) => (number | undefined)[] }> = {
  strength: { exercises: [2, 9], sets: () => [undefined, 2, 3, 4] },
  plyometric: { exercises: [2, 6], sets: (l) => (l === 'beginner' ? [2, 3] : l === 'intermediate' ? [3, 2] : [3, 4, 2]) },
  agility: { exercises: [2, 8], sets: () => [3, 2, 4] },
  conditioning: { exercises: [3, 8], sets: () => [3, 2, 4, 5] },
  mobility: { exercises: [3, 18], sets: () => [1] },
  recovery: { exercises: [3, 14], sets: () => [1] },
  warmup: { exercises: [3, 12], sets: () => [1] },
};

/** Kinds that are short by nature, when no time is given. */
const USUAL_MINUTES: Partial<Record<Theme, number>> = { recovery: 20, mobility: 20, warmup: 10 };

function title(q: WorkoutRequest, theme: Theme): string {
  const area = q.muscles ? list(q.muscles.names) : q.areas.length === 1 ? (theme === 'conditioning' ? '' : AREA_ADJECTIVE[q.areas[0]] ?? AREA_LABEL[q.areas[0]]) : q.areas.length ? q.areas.map((a) => AREA_LABEL[a]).join(' + ') : theme === 'strength' ? 'Full-body' : '';
  const kind = theme === 'agility' && q.gear.includes('agilityLadder') ? 'Ladder fast feet' : THEME_LABEL[theme];
  const words = [q.sport, area, kind].filter(Boolean).join(' ').toLowerCase();
  return words.charAt(0).toUpperCase() + words.slice(1);
}

const AREA_CARE: Record<Care['areas'][number], string> = { knee: 'knees', ankle: 'ankles', hip: 'hips', lowerBack: 'lower back', neck: 'neck', shoulder: 'shoulders', elbow: 'elbows', wrist: 'wrists' };
/** What was left out because of what the person told about their body. */
export const careText = (c: Care) => `Leaves out ${[c.areas.length && `exercises that load your ${list(c.areas.map((a) => AREA_CARE[a]))}`, c.noJumps && 'jumps'].filter(Boolean).join(' and ')}. This is a simple rule, not medical advice: skip anything that hurts.`;
const PREGNANCY_TEXT = 'During pregnancy and in the months after birth, ask your doctor or midwife what suits you first. Then tick it in the safety questions of your coach profile, and the coach keeps sessions easy.';

const list = (words: string[]) => (words.length < 2 ? words.join('') : `${words.slice(0, -1).join(', ')} and ${words.at(-1)}`);

export function buildWorkout(i: BuildInput): Built {
  const { profile, request: q } = i;
  const safety = safetyOf(profile);
  const base = { assumptions: assumptions(profile), safety_notes: safetyNotes(profile, safety), questions_for_user: questions(profile) };
  const none = (summary: string): Built => ({ plan: { type: 'message', summary, ...base, sessions: [] }, why: [] });
  if (safety.redFlag || q.warning) return none(RED_FLAG_TEXT);
  if (q.pregnant && !profile.screen?.flags.includes('pregnancy')) return none(PREGNANCY_TEXT);

  const label = i.equipmentLabel ?? ((k: string) => k);
  const why: Why[] = [];
  const careful = safety.flagged || safety.underage;
  const own = coachLevel(profile);
  const care = addCare(careOf(profile), q.care);
  if (hasCare(care)) why.push({ caution: true, text: careText(care) });
  let level = q.level ?? own;
  if (careful && LEVEL_RANK[level] > LEVEL_RANK[own]) {
    level = own;
    why.push({ caution: true, text: `Kept at ${own} level because of your safety answers.` });
  }
  let theme = q.theme ?? (q.areas.length || q.sport ? 'strength' : themeForGoal(profile.goal));
  if (q.pain) {
    theme = 'recovery';
    level = 'beginner';
    why.push({ caution: true, text: 'You mentioned pain or an injury, so this is gentle mobility only. Skip anything that hurts and see a physio if it lasts more than about a week.' });
  } else if (theme === 'plyometric' && (safety.flagged || (safety.underage && level === 'beginner') || q.noJumps || care.noJumps)) {
    theme = 'strength';
    why.push({ caution: true, text: q.noJumps || care.noJumps ? 'No jumps, as you asked, so this is strength work.' : 'No jumps because of your safety answers: this is controlled strength work instead.' });
  }

  const allowed = new Set(q.noGear ? ['bodyweight'] : [...i.available, ...q.gear]);
  for (const k of q.without) allowed.delete(k);
  const c: Context = { i, theme, level, allowed, rand: rng(i.seed), kit: new Set(), seen: new Map(), muscles: q.muscles, care };
  const usual = USUAL_MINUTES[theme];
  const minutes = q.minutes ?? Math.min(profile.sessionMinutes, usual ?? Infinity);
  const target = minutes * 60;
  const used = new Set<string>();

  const { exercises: [min, max], sets } = RANGE[theme];
  let areas = q.areas;
  // Words you used come first, then for strength one exercise per big movement, then the best of the rest.
  const named = q.words.length ? choose(c, (e) => q.words.some((w) => e.name.toLowerCase().includes(w)), areas, 3, used, true) : [];
  const big = theme === 'strength' && !q.muscles ? movements(areas).flatMap((p) => choose(c, (e) => IS_THEME.strength(e) && patternsOf(e).includes(p), areas, 1, used, true)) : [];
  let main = [...named, ...big].slice(0, max);
  main.push(...choose(c, IS_THEME[theme], areas, max - main.length, used, true));
  // A workout named after a muscle must train it.
  if (c.muscles && !main.length) return none(`I can't build this: your library has no ${THEME_LABEL[theme].toLowerCase()} exercise for ${list(c.muscles.names.map((n) => n.toLowerCase()))} that fits your equipment and level. Try another kind of workout, or add a muscle.`);
  if (main.length < min && (areas.length || c.muscles)) {
    why.push({ caution: true, text: `Your library has too few matching exercises for ${list(c.muscles?.names.map((n) => n.toLowerCase()) ?? areas.map((a) => AREA_LABEL[a].toLowerCase()))}, so other areas are included.` });
    areas = [];
    c.muscles = undefined;
    main = [...main, ...choose(c, IS_THEME[theme], areas, max - main.length, used, true)];
  }
  if (main.length < 2) return none(`I can't build this from your library${hasCare(care) ? ` with what you want to go easy on` : ''}: ${main.length ? 'only one exercise fits' : 'no exercise fits'} the equipment, level and words you gave. Try another level, or allow more equipment.`);

  const extras = theme === 'strength' || theme === 'plyometric' || theme === 'agility' || theme === 'conditioning';
  const links = i.links ?? noLinks;
  // Two of the warm-up moves prepare the areas trained; the rest get you warm.
  const warmN = !extras ? 0 : minutes < 15 ? 2 : minutes < 30 ? 3 : 4;
  const light: Context = { ...c, seen: new Map(), level: level === 'advanced' ? 'intermediate' : level };
  const legs = theme === 'agility' || theme === 'plyometric' ? (['legs'] as Area[]) : areas;
  const warm = warmN ? choose(light, IS_THEME.warmup, legs, legs.length ? Math.ceil(warmN / 2) : 0, used, false) : [];
  if (warm.length < warmN) warm.unshift(...choose(light, IS_THEME.warmup, [], warmN - warm.length, used, false));
  const cool = extras && minutes >= 15 ? choose(light, (e) => IS_THEME.recovery(e) && has(e, 'stretches', 'cooldown'), legs, minutes < 30 ? 1 : 2, used, false) : [];

  const match: Match = exerciseMatcher(i.library);
  const plain = (e: Exercise, seconds: number, intensity: string): PlanExercise =>
    toPlanExercise(e, { sets: 1, ...(e.defaultMode === 'time' ? { reps: null, duration: seconds } : { reps: `${Math.min(e.defaultReps ?? 8, 10)}${e.isUnilateral ? '/side' : ''}`, duration: null }), intensity, rest: 10 }, links);
  const build = (n: number, s: number | undefined): PlanSession => {
    let picked = main.slice(0, n);
    // Big lifts first; everything else from easier to harder.
    picked = theme === 'strength' ? [...picked].sort((a, b) => Number(isCompound(b)) - Number(isCompound(a))) : [...picked].sort((a, b) => LEVEL_RANK[a.difficulty] - LEVEL_RANK[b.difficulty]);
    const items = picked.map((e, k) => toPlanExercise(e, dose(c, e, k, s, careful), links));
    const blocks: PlanBlock[] = [
      { name: 'warm-up', exercises: warm.map((e) => plain(e, 30, 'easy')) },
      { name: theme === 'conditioning' ? 'conditioning' : 'main', exercises: items },
      { name: 'cool-down', exercises: cool.map((e) => plain(e, 40, 'gentle, no pain')) },
    ];
    return { day: null, date: null, title: title({ ...q, areas }, theme), focus: '', duration_min: 0, intensity: 'medium', blocks: blocks.filter((b) => b.exercises.length) };
  };

  // Try every mix of exercises and sets; keep the one closest to the time without running over.
  let best: { s: PlanSession; seconds: number; score: number } | undefined;
  sets(level).forEach((s, si) => {
    for (let n = Math.min(min, main.length); n <= main.length; n++) {
      const session = build(n, s);
      const seconds = sessionSeconds(session, match);
      const score = Math.abs(target - seconds) + (seconds > target + 45 ? 6000 : 0) + si * 60;
      if (!best || score < best.score) best = { s: session, seconds, score };
    }
  });
  const { s: session, seconds } = best!;
  const real = Math.max(1, Math.round(seconds / 60));
  session.duration_min = real;
  session.intensity = theme === 'mobility' || theme === 'recovery' || theme === 'warmup' ? 'low' : careful || areas.join() === 'abs' || (level === 'beginner' && theme !== 'conditioning') ? 'medium' : 'high';

  const mainItems = session.blocks.find((b) => b.name === 'main' || b.name === 'conditioning')!.exercises;
  const chosen = mainItems.map((x) => match(x)!);
  if (real < minutes * 0.8) {
    why.push({ caution: true, text: theme === 'plyometric' ? `${real} of the ${minutes} minutes: more jumps in one session would be tired jumps.` : chosen.length >= max ? `${real} of the ${minutes} minutes: more exercises would add tired sets, not progress.` : `${real} of the ${minutes} minutes: there are not enough matching exercises to fill more.` });
  } else if (real > minutes + 1) why.push({ caution: true, text: `Takes about ${real} minutes, more than the ${minutes} you have: this is the shortest useful version.` });
  else why.push({ text: `${real < minutes - 2 ? `Takes about ${real} of` : 'Fits'} the ${minutes} minutes ${q.minutes ? 'you asked for' : minutes === usual ? `usual for ${THEME_LABEL[theme].toLowerCase()}` : 'from your coach profile'}.` });
  if (q.muscles) {
    const n = chosen.filter((e) => e.primaryMuscles.some((m) => q.muscles!.keys.includes(m))).length;
    why.push({ text: `${q.muscles.names.join(', ')}: a main muscle in ${n} of ${chosen.length} main exercises.` });
  } else if (areas.length) {
    const n = chosen.filter((e) => areas.some((a) => areaFit(e, a))).length;
    why.push({ text: `${n} of ${chosen.length} main exercises train ${list(areas.map((a) => AREA_LABEL[a].toLowerCase()))}.` });
  }
  if (!q.theme && !q.muscles && !q.areas.length && !q.sport && !q.pain) why.push({ text: `${THEME_LABEL[theme]} follows your main goal.` });
  if (!q.pain) why.push({ text: q.level && level === q.level ? `Exercises up to ${level} level, as you asked.` : `Exercises up to ${level} level, ${profile.levelOverride || profile.monthsTraining !== undefined ? 'from your coach profile' : 'because your profile has no training experience yet'}.` });
  const needs = [...new Set(session.blocks.flatMap((b) => b.exercises.flatMap((x) => match(x)!.equipmentKeys)))].filter((k) => k !== 'bodyweight');
  why.push({ text: needs.length ? `Equipment needed: ${list(needs.map(label))}.` : 'No equipment needed.' });
  const missing = q.gear.filter((k) => needs.includes(k) && !i.available.has(k));
  if (missing.length) why.push({ caution: true, text: `${list(missing.map(label))} ${missing.length > 1 ? 'are' : 'is'} not ticked in your equipment list.` });
  if (theme === 'recovery' && i.tired?.length && chosen.some((e) => e.categoryKeys.some((k) => i.tired!.includes(k)))) why.push({ text: 'Starts from the areas you trained in the last two days.' });
  if (i.recent?.size && !chosen.some((e) => i.recent!.has(e.id))) why.push({ text: 'Leaves out exercises you did in the last three days.' });
  if (q.sport) why.push({ text: `General fitness work for ${SPORT_NAME[q.sport] ?? q.sport.toLowerCase()}: the library has no sport-technique drills.` });
  session.focus = why.filter((w) => !w.caution).slice(0, 2).map((w) => w.text).join(' ');
  return { plan: { type: 'workout', summary: '', ...base, sessions: [session] }, why: why.sort((a, b) => Number(!!a.caution) - Number(!!b.caution)) };
}
