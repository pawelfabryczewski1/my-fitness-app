// Guided journeys that ship with the app. Nothing is copied per person: everyone's progress points here by id.
// An administrator's changes are kept as a definition with the same id, which replaces the shipped one.
import type { Difficulty } from '../../types';
import type { Area, ChallengeDef, Condition, JourneyDefinition, MilestoneDef, TestDef, WorkoutStep } from './types';

const B: Difficulty = 'beginner', I: Difficulty = 'intermediate', A: Difficulty = 'advanced';
const step = (id: string, key: string, more: Partial<WorkoutStep> = {}): WorkoutStep => ({ id, workout: `tpl:${key}`, ...more });
const list = (id: string, keys: string[]) => keys.map((k, i) => step(`${id}-${i + 1}`, k));
const levels = (id: string, items: [string, Difficulty][]) => items.map(([k, level], i) => step(`${id}-${i + 1}`, k, { level }));
const result = (testId: string, target: number): Condition => ({ type: 'test', testId, target });
const goal = (id: string, name: string, ...conditions: Condition[]): MilestoneDef => ({ id, name, conditions });
const base = { publication: 'published' as const, createdAt: 0, updatedAt: 0 };

const PUSH_UPS: TestDef = { id: 'push-ups', name: 'Push-ups in one set', kind: 'reps', unit: 'reps', area: 'strength', levels: { intermediate: 10, advanced: 25 },
  how: 'After a short warm-up, do as many push-ups as you can without a break. Chest close to the floor, body in one line. Stop when your form goes.' };
const BROAD_JUMP: TestDef = { id: 'broad-jump', name: 'Standing broad jump', kind: 'distance', unit: 'cm', area: 'power', levels: { intermediate: 160, advanced: 210 },
  how: 'Stand behind a line, jump forward with both feet and land under control. Measure from the line to your heels. Take the best of three.' };

// ---------- 1. sequential ----------
const STRONGER_LEGS: JourneyDefinition = {
  ...base, id: 'def_stronger-legs', name: 'Road to Stronger Legs', category: 'strength', difficulty: B, icon: '🦵', color: 'accent', cover: { exerciseId: 'ex_goblet-squat' },
  description: 'Ten leg workouts that build on each other. Each one unlocks the next, from bodyweight basics to single-leg strength.',
  weeks: 4, perWeek: 3, outcomes: ['Stronger thighs and glutes', 'Steadier on one leg', 'Good form in the main leg exercises'], path: 'fixed', tests: [],
  challenges: [
    { id: 'legs-foundation', name: 'Foundation', description: 'Learn the basic patterns with your own bodyweight.', mode: 'sequential', milestones: [], steps: list('lf', ['legs-01', 'legs-02', 'legs-03', 'legs-04', 'legs-05']) },
    { id: 'legs-strength', name: 'Strength Development', description: 'Add load and work one leg at a time.', mode: 'sequential', milestones: [], steps: list('ls', ['legs-06', 'legs-07', 'legs-08', 'legs-09', 'legs-10']) },
  ],
};

/** A week of a longer sequence: its workouts continue the numbering of the week before. */
const week = (n: number, name: string, description: string, from: number, names: string[]): ChallengeDef => ({
  id: `core-week-${n}`, name: `Week ${n} – ${name}`, description, mode: 'sequential', milestones: [],
  steps: names.map((x, i) => step(`cw-${from + i}`, `core-${String(from + i).padStart(2, '0')}`, { name: x })),
});
const ADVANCED_CORE: JourneyDefinition = {
  ...base, id: 'def_advanced-core', name: 'Road to Advanced Core Strength', category: 'strength', difficulty: I, icon: '🛡️', color: 'rest', cover: { exerciseId: 'ex_hollow-body-hold' },
  description: 'Four weeks from a first plank to hollow holds, leg raises and moving planks. Four workouts a week, on the days that suit you. Test your plank before the first and after the last workout to see what changed.',
  weeks: 4, perWeek: 4, outcomes: ['A longer plank with good form', 'More control of your hips and lower back', 'A base for harder core exercises'], path: 'fixed',
  tests: [{ id: 'plank-hold', name: 'Forearm plank', kind: 'time', unit: 's', how: 'Forearms and toes on the floor, body in one line. Start the time and stop when your hips drop or rise.' }],
  challenges: [
    week(1, 'Foundation', 'Learn to brace and to stay still.', 1, ['Introduction', 'Basic Strength', 'Mobility', 'Stability']),
    week(2, 'Development', 'Longer holds, and rotation.', 5, ['Progressive Strength', 'Rotation', 'Advanced Mobility', 'Combined Training']),
    week(3, 'Control', 'Harder positions, more rounds.', 9, ['Hollow Hold', 'Side Strength', 'Control', 'Strength Endurance']),
    week(4, 'Peak', 'The hardest week, with an easy day before the end.', 13, ['Leg Raises', 'Dynamic Planks', 'Recovery', 'Final Challenge']),
  ],
};

// ---------- 2. milestones ----------
const HUNDRED: JourneyDefinition = {
  ...base, id: 'def_100-push-ups', name: 'Road to 100 Push-Ups', category: 'strength', icon: '💪', color: 'done', cover: { exerciseId: 'ex_push-up' },
  description: 'Six targets on the way to 100 push-ups in one set. You move on when a test shows it, not by the number of workouts.',
  weeks: 16, perWeek: 3, outcomes: ['100 push-ups in one set', 'Stronger chest, shoulders and arms', 'A firm core'], path: 'fixed', tests: [{ ...PUSH_UPS }],
  challenges: [
    { id: 'push-base', name: 'First sets', description: 'Clean push-ups first: a full range and a straight body.', mode: 'milestone', steps: list('pb', ['push-01', 'push-02']),
      milestones: [goal('push-10', '10 push-ups', result('push-ups', 10)), goal('push-20', '20 push-ups', result('push-ups', 20))] },
    { id: 'push-build', name: 'Build volume', description: 'More sets and more time under tension.', mode: 'milestone', steps: list('pv', ['push-01', 'push-02', 'plank-01']),
      milestones: [goal('push-40', '40 push-ups', result('push-ups', 40)), goal('push-60', '60 push-ups', result('push-ups', 60))] },
    { id: 'push-peak', name: 'To one hundred', description: 'Long sets, full rest and patience.', mode: 'milestone', steps: list('pp', ['push-02', 'push-01', 'plank-01']),
      milestones: [goal('push-80', '80 push-ups', result('push-ups', 80)), goal('push-100', '100 push-ups', result('push-ups', 100))] },
  ],
};

// ---------- 3. adaptive ----------
const ATHLETIC_TESTS: TestDef[] = [
  PUSH_UPS,
  BROAD_JUMP,
  { id: 'sprint-20', name: '20 m sprint', kind: 'time', unit: 's', lowerIsBetter: true, area: 'speed', levels: { intermediate: 4, advanced: 3.4 }, how: 'Mark 20 metres. Start standing still and run through the finish. Take the best of three with full rest.' },
  { id: 'shuttle', name: '5-10-5 shuttle', kind: 'time', unit: 's', lowerIsBetter: true, area: 'agility', levels: { intermediate: 6, advanced: 5.2 }, how: 'From the middle line run 5 m to one side, 10 m to the other and 5 m back through the middle. Touch each line. Take the best of three.' },
  { id: 'deep-squat', name: 'Deep squat hold', kind: 'time', unit: 's', area: 'mobility', levels: { intermediate: 30, advanced: 90 }, how: 'Sit in a deep squat with your heels down and chest up. Stop the time when your heels lift.' },
  { id: 'toe-reach', name: 'Sit and reach', kind: 'flexibility', unit: 'cm', area: 'flexibility', levels: { intermediate: 0, advanced: 10 }, how: 'Sit with straight legs and reach forward slowly. Measure from your toes: past them is plus, before them is minus.' },
  { id: 'one-leg', name: 'Single-leg stand, eyes closed', kind: 'time', unit: 's', area: 'stability', levels: { intermediate: 10, advanced: 30 }, how: 'Stand on one leg next to a wall, hands on hips, and close your eyes. Stop when you touch down. Write down your weaker side.' },
  { id: 'run-12', name: '12-minute run', kind: 'distance', unit: 'm', area: 'endurance', levels: { intermediate: 1800, advanced: 2400 }, how: 'Warm up, then cover as much distance as you can in 12 minutes on flat ground. Walking is fine.' },
];
const develop = (area: Area, level: Difficulty, id: string, name: string, description: string, items: [string, Difficulty][]): ChallengeDef =>
  ({ id, name, description, mode: 'adaptive', area, level, steps: levels(id, items), milestones: [], minWorkouts: 6 });
const ATHLETIC: JourneyDefinition = {
  ...base, id: 'def_athletic-performance', name: 'Road to Better Athletic Performance', category: 'custom', icon: '⚡', color: 'rest', cover: { exerciseId: 'ex_box-jump' },
  description: 'Eight short tests show where you stand. You get a path that starts with what holds you back most, and you decide whether to follow it.',
  weeks: 10, perWeek: 3, outcomes: ['Your weakest area improved', 'All-round athletic base', 'Test results you can compare'], path: 'adaptive', tests: ATHLETIC_TESTS,
  challenges: [
    develop('strength', B, 'strength-1', 'Strength Foundation', 'Whole-body strength with simple equipment.', [['full-01', B], ['set-band-full-body', B], ['set-dumbbell-full-body', I]]),
    { id: 'strength-2', name: 'Lower Body Strength', description: 'Loaded and single-leg work for strong legs.', mode: 'sequential', area: 'strength', level: I, milestones: [], steps: list('strength-2', ['legs-06', 'legs-07', 'legs-08', 'legs-09', 'legs-10']) },
    develop('power', B, 'power-1', 'Plyometric Introduction', 'Light, quick contacts and soft landings before big jumps.', [['feet-01', B], ['legs-01', B], ['feet-02', I]]),
    develop('power', I, 'power-2', 'Explosive Power Development', 'Short all-out efforts with full rest.', [['feet-02', B], ['power-01', I], ['power-02', A]]),
    develop('speed', B, 'speed-1', 'Quick Feet', 'Rhythm and fast ground contacts.', [['feet-01', B], ['feet-02', I]]),
    develop('speed', I, 'speed-2', 'Acceleration', 'Explosive first steps and fast legs.', [['feet-02', B], ['agility-02', I], ['power-01', A]]),
    develop('agility', B, 'agility-1', 'Footwork and Turns', 'Clean footwork, then changes of direction.', [['feet-01', B], ['agility-01', I]]),
    develop('agility', I, 'agility-2', 'Change of Direction', 'Brake, turn and go at speed.', [['agility-01', I], ['agility-02', A]]),
    develop('mobility', B, 'mobility-1', 'Mobility Foundation', 'Open tight hips with short sessions.', [['hips-01', B], ['mob-hip-glute', B], ['hips-02', I]]),
    develop('mobility', I, 'mobility-2', 'Advanced Hip Mobility', 'Control and strength at the end of your range.', [['hips-02', B], ['hipmob-01', I], ['mob-hip-glute-adv', A], ['hipmob-02', A]]),
    develop('flexibility', B, 'flexibility-1', 'Flexibility Foundation', 'Longer hamstrings and hips.', [['mob-hamstring', B], ['hips-01', B], ['splits-01', I]]),
    develop('flexibility', I, 'flexibility-2', 'Deeper Range', 'Work towards the splits, a little at a time.', [['splits-01', I], ['splits-02', I], ['mob-hamstring-adv', A]]),
    develop('stability', B, 'stability-1', 'Stability Foundation', 'A firm core and steady single-leg work.', [['plank-01', B], ['gk-stability', B], ['control-01', I]]),
    develop('stability', I, 'stability-2', 'Full-Body Control', 'Slow, controlled bodyweight skills.', [['control-01', I], ['control-02', A]]),
    develop('endurance', B, 'endurance-1', 'Endurance Base', 'Steady circuits that raise your heart rate.', [['cardio-01', B], ['full-01', B], ['cardio-02', I]]),
    develop('endurance', I, 'endurance-2', 'High-Intensity Endurance', 'Harder intervals with short rest.', [['cardio-02', I], ['hiit-40-20', I], ['tabata', A]]),
    { id: 'integrated', name: 'Integrated Athletic Performance', description: 'Strength, power, agility and control together.', mode: 'sequential', finale: true, milestones: [], steps: list('integrated', ['mix-01', 'agility-01', 'power-01', 'mix-02', 'control-01']) },
  ],
};

// ---------- 4. all three ----------
const EXPLOSIVE: JourneyDefinition = {
  ...base, id: 'def_explosive-performance', name: 'Road to Explosive Performance', category: 'strength', difficulty: I, icon: '🔥', color: 'ready', cover: { exerciseId: 'ex_broad-jump' },
  description: 'Four stages, each with its own way of moving on: a fixed order, targets to reach, workouts that follow your level, and a final jump test.',
  weeks: 10, perWeek: 3, outcomes: ['A longer standing jump', 'Stronger legs', 'Safe, soft landings'], path: 'fixed', adaptive: { reassessWeeks: 3 },
  tests: [
    BROAD_JUMP,
    { id: 'squats', name: 'Bodyweight squats in one set', kind: 'reps', unit: 'reps', how: 'Thighs level with the floor, heels down, no break. Stop when your form goes.' },
    { id: 'wall-sit', name: 'Wall sit', kind: 'time', unit: 's', how: 'Back flat on the wall, knees at 90°. Stop the time when you slide or push off with your hands.' },
  ],
  challenges: [
    { id: 'exp-foundation', name: 'Foundation & Stability', description: 'Balance, core and hips before you jump.', mode: 'sequential', milestones: [],
      steps: [step('ef-1', 'control-01'), step('ef-2', 'plank-01', { alternatives: ['tpl:set-core-abs'] }), step('ef-3', 'hips-01', { optional: true }), step('ef-4', 'gk-stability'), step('ef-5', 'legs-05')] },
    { id: 'exp-strength', name: 'Lower Body Strength', description: 'Reach both targets to show your legs are ready for hard jumps.', mode: 'milestone', steps: list('es', ['legs-06', 'legs-07', 'legs-09']),
      milestones: [goal('squats-40', '40 squats in one set', result('squats', 40)), goal('wall-90', '90 s wall sit and 4 workouts', result('wall-sit', 90), { type: 'workouts', count: 4 })] },
    { id: 'exp-plyo', name: 'Plyometric Development', description: 'Jump training at the level your test shows.', mode: 'adaptive', area: 'power', steps: levels('ep', [['feet-01', B], ['power-01', I], ['power-02', A]]), milestones: [], minWorkouts: 6 },
    { id: 'exp-peak', name: 'Explosive Performance', description: 'Turn it into distance.', mode: 'milestone', steps: list('ex', ['power-01', 'power-02']),
      milestones: [goal('jump-180', '180 cm broad jump', result('broad-jump', 180)), goal('jump-210', '210 cm broad jump', result('broad-jump', 210))] },
  ],
};

export const SHIPPED_JOURNEYS: JourneyDefinition[] = [ADVANCED_CORE, STRONGER_LEGS, HUNDRED, ATHLETIC, EXPLOSIVE];
