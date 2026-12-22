import type { TemplateDef } from './templates';

/** Workouts that belong to the guided journeys. They are added to your workouts when you start one that uses them. */
type Item = [string, number] | [string, number, 'reps'];
const legs = (n: number, name: string, items: Item[], rounds = 3, rest = 45): TemplateDef => ({
  key: `legs-${String(n).padStart(2, '0')}`, name, tags: ['Legs', 'Strength'], getReadySec: 30, folder: 'Journey workouts',
  summary: `${items.length} exercises × ${rounds} rounds, ${rest} s between exercises`,
  blocks: [
    { kind: 'warmup', name: 'Warm-up', rounds: 1, restBetweenExercisesSec: 0, restBetweenRoundsSec: 0, format: { type: 'circuit' },
      items: [{ id: 'ex_leg-swings', mode: 'time', durationSec: 40 }, { id: 'ex_hip-circles', mode: 'time', durationSec: 30 }] },
    { name, rounds, restBetweenExercisesSec: rest, restBetweenRoundsSec: 90, format: { type: 'circuit' },
      items: items.map(([id, v, reps]) => (reps ? { id: `ex_${id}`, mode: 'reps' as const, reps: v } : { id: `ex_${id}`, mode: 'time' as const, durationSec: v })) },
  ],
});

const core = (n: number, name: string, description: string, items: Item[], rounds: number, rest: number): TemplateDef => {
  const main = legs(n, name, items, rounds, rest).blocks[1];
  return {
    key: `core-${String(n).padStart(2, '0')}`, name: `Core ${n}: ${name}`, tags: rest < 20 ? ['Core', 'Mobility'] : ['Core', 'Strength'], getReadySec: 30, folder: 'Journey workouts', description,
    summary: `${items.length} exercises × ${rounds} rounds, ${rest} s between exercises`,
    blocks: [
      { kind: 'warmup', name: 'Warm-up', rounds: 1, restBetweenExercisesSec: 0, restBetweenRoundsSec: 0, format: { type: 'circuit' },
        items: [{ id: 'ex_cat-cow', mode: 'time', durationSec: 40 }, { id: 'ex_hip-circles', mode: 'time', durationSec: 30 }] },
      { ...main, restBetweenRoundsSec: rest < 20 ? 20 : 60 },
    ],
  };
};

const upper = (key: string, name: string, tag: string, description: string, warm: [string, number][], items: Item[], rounds: number, rest: number): TemplateDef => ({
  key, name, tags: [tag, 'Strength'], getReadySec: 30, folder: 'Journey workouts', description, summary: `${items.length} exercises × ${rounds} rounds, ${rest} s between exercises`,
  blocks: [
    { kind: 'warmup', name: 'Warm-up', rounds: 1, restBetweenExercisesSec: 0, restBetweenRoundsSec: 0, format: { type: 'circuit' }, items: warm.map(([id, durationSec]) => ({ id: `ex_${id}`, mode: 'time' as const, durationSec })) },
    { ...legs(1, name, items, rounds, rest).blocks[1], restBetweenRoundsSec: 120 },
  ],
});
const SHOULDERS: [string, number][] = [['arm-circles', 30], ['cat-cow', 40]];

export const GUIDED_TEMPLATES: TemplateDef[] = [
  legs(1, 'Bodyweight Squats', [['bodyweight-squat', 12, 'reps'], ['glute-bridge', 12, 'reps'], ['wall-sit', 20]]),
  legs(2, 'Reverse Lunges', [['reverse-lunge', 8, 'reps'], ['bodyweight-squat', 12, 'reps'], ['bird-dog', 30]]),
  legs(3, 'Glute Bridges', [['glute-bridge', 15, 'reps'], ['clamshell', 12, 'reps'], ['single-leg-glute-bridge', 8, 'reps']]),
  legs(4, 'Wall Sit', [['wall-sit', 40], ['bodyweight-squat', 15, 'reps'], ['lateral-lunge', 8, 'reps']]),
  legs(5, 'Single-Leg Balance', [['single-leg-balance-hold', 40], ['reverse-lunge', 10, 'reps'], ['single-leg-glute-bridge', 10, 'reps']]),
  legs(6, 'Bulgarian Split Squats', [['bulgarian-split-squat', 8, 'reps'], ['glute-bridge', 15, 'reps'], ['wall-sit', 40]], 3, 60),
  legs(7, 'Goblet Squats', [['goblet-squat', 10, 'reps'], ['reverse-lunge', 10, 'reps'], ['single-leg-balance-hold', 40]], 3, 60),
  legs(8, 'Step-Ups', [['step-up', 10, 'reps'], ['goblet-squat', 10, 'reps'], ['single-leg-glute-bridge', 10, 'reps']], 3, 60),
  legs(9, 'Romanian Deadlifts', [['dumbbell-romanian-deadlift', 10, 'reps'], ['step-up', 10, 'reps'], ['lateral-lunge', 10, 'reps']], 3, 60),
  legs(10, 'Single-Leg Squats', [['single-leg-squat-to-bench', 6, 'reps'], ['dumbbell-romanian-deadlift', 10, 'reps'], ['bulgarian-split-squat', 8, 'reps']], 3, 60),
  // ---------- core ----------
  core(1, 'Introduction', 'Learn to brace your middle and keep your lower back still.', [['dead-bug', 8, 'reps'], ['plank', 20], ['glute-bridge', 12, 'reps']], 2, 30),
  core(2, 'Basic Strength', 'First strength sets for the front of your core.', [['crunch', 12, 'reps'], ['plank', 25], ['reverse-crunch', 10, 'reps']], 3, 30),
  core(3, 'Mobility', 'Move your spine and hips freely, so you can train the core through its full range.', [['cat-cow', 40], ['supine-twist', 40], ['hip-flexor-stretch', 40], ['childs-pose', 45]], 2, 10),
  core(4, 'Stability', 'Stay steady while arms and legs move.', [['bird-dog', 30], ['side-plank', 20], ['dead-bug', 10, 'reps']], 3, 30),
  core(5, 'Progressive Strength', 'The same patterns with longer holds and more work.', [['plank', 35], ['bicycle-crunch', 16, 'reps'], ['reverse-crunch', 12, 'reps']], 3, 30),
  core(6, 'Rotation', 'Strength for turning, and for stopping a turn.', [['crunch-with-twist', 16, 'reps'], ['plank-shoulder-tap', 16, 'reps'], ['heel-tap-crunch', 20, 'reps']], 3, 30),
  core(7, 'Advanced Mobility', 'Longer stretches for hips and spine after a week of strength.', [['worlds-greatest-stretch', 60], ['cat-cow', 45], ['supine-twist', 60], ['hip-flexor-stretch', 60]], 2, 10),
  core(8, 'Combined Training', 'Front, sides and rotation in one session.', [['plank', 40], ['side-plank', 30], ['mountain-climber', 30], ['bicycle-crunch', 16, 'reps']], 3, 30),
  core(9, 'Hollow Hold', 'The body position behind most advanced core exercises.', [['hollow-body-hold', 20], ['dead-bug', 12, 'reps'], ['lying-leg-raise', 8, 'reps']], 3, 40),
  core(10, 'Side Strength', 'Strong sides for running, jumping and turning.', [['side-plank-with-hip-dips', 10, 'reps'], ['side-plank', 40], ['cross-body-mountain-climber', 30]], 3, 40),
  core(11, 'Control', 'Keep your hips level while you move.', [['plank-reach-out', 12, 'reps'], ['spiderman-plank', 12, 'reps'], ['bird-dog', 40]], 3, 40),
  core(12, 'Strength Endurance', 'Good form when you get tired.', [['plank', 50], ['mountain-climber', 40], ['bicycle-crunch', 20, 'reps'], ['up-down-plank', 10, 'reps']], 3, 40),
  core(13, 'Leg Raises', 'More load on the lower part of your core.', [['lying-leg-raise', 12, 'reps'], ['hollow-body-hold', 30], ['reverse-crunch', 15, 'reps']], 4, 40),
  core(14, 'Dynamic Planks', 'Planks that move, with your middle still.', [['up-down-plank', 12, 'reps'], ['plank-shoulder-tap', 20, 'reps'], ['side-plank-with-hip-dips', 12, 'reps']], 4, 40),
  core(15, 'Recovery', 'An easy session before the last one.', [['childs-pose', 60], ['cat-cow', 45], ['supine-twist', 60], ['hip-flexor-stretch', 60]], 2, 10),
  core(16, 'Final Challenge', 'Everything you built in four weeks.', [['v-up', 10, 'reps'], ['hollow-body-hold', 40], ['plank', 60], ['side-plank-with-hip-dips', 12, 'reps'], ['mountain-climber', 45]], 4, 45),
  // ---------- balance and coordination ----------
  upper('skill-balance', 'Balance in Motion', 'Balance', 'Move on one leg, stop, and stay there. Slow is harder than fast.', [['leg-swings', 40], ['hip-circles', 30]], [['single-leg-romanian-deadlift', 8, 'reps'], ['single-leg-balance-hold', 40], ['single-leg-hop', 8, 'reps'], ['step-up', 8, 'reps']], 3, 45),
  upper('skill-rhythm', 'Rhythm and Coordination', 'Coordination', 'Easy patterns at an even beat. Speed up only when they feel smooth.', [['arm-circles', 30], ['leg-swings', 40]], [['jump-rope-alternate-foot', 30], ['dead-bug', 10, 'reps'], ['lateral-shuffle', 30], ['quick-crossover-steps', 30]], 3, 45),
  // ---------- push-ups and pull-ups ----------
  upper('push-base', 'Push-Up Foundation', 'Push-ups', 'Easier push-ups with a full range, for clean form and more total work.', SHOULDERS, [['knee-push-up', 10, 'reps'], ['scapular-push-up', 10, 'reps'], ['plank', 30], ['slow-negative-push-up', 4, 'reps']], 3, 60),
  upper('push-volume', 'Push-Up Volume', 'Push-ups', 'Many good repetitions well below your limit. Stop each set two before form goes.', SHOULDERS, [['push-up', 15, 'reps'], ['hand-release-push-up', 10, 'reps'], ['wide-push-up', 12, 'reps'], ['diamond-push-up', 8, 'reps']], 4, 60),
  upper('pull-base', 'Pull-Up Foundation', 'Pull-ups', 'Grip, shoulder blades and pulling strength before full pull-ups.', SHOULDERS, [['dead-hang', 20], ['scapular-pull-up', 8, 'reps'], ['banded-row', 12, 'reps'], ['superman-hold', 30]], 3, 60),
  upper('pull-assisted', 'Assisted Pull-Ups', 'Pull-ups', 'The full movement with a band, and holds at the top.', SHOULDERS, [['band-assisted-pull-up', 6, 'reps'], ['chin-up-hold', 10], ['scapular-pull-up', 8, 'reps'], ['banded-lat-pulldown', 12, 'reps']], 3, 75),
  upper('pull-strength', 'Pull-Up Strength', 'Pull-ups', 'Short, strong sets with full rest.', SHOULDERS, [['pull-up', 3, 'reps'], ['chin-up', 3, 'reps'], ['banded-row', 12, 'reps'], ['hollow-body-hold', 20]], 4, 90),
  upper('pull-volume', 'Pull-Up Volume', 'Pull-ups', 'More total pull-ups, spread over many sets.', SHOULDERS, [['pull-up', 6, 'reps'], ['band-assisted-pull-up', 10, 'reps'], ['chin-up', 5, 'reps'], ['dead-hang', 40]], 4, 90),
];
