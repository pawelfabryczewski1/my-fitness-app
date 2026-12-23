import type { BlockSpec, TemplateDef } from './templates';

/**
 * Speed & Power workouts (D140): more than 80 training videos Pawel shared, merged into 10 workouts.
 * Rules: 10 different main exercises per workout, and no main exercise in more than one of them.
 * Which videos feed which workout: docs/TEST-reels.md.
 */
type Item = BlockSpec['items'][number];
const t = (id: string, durationSec: number, notes?: string): Item => ({ id: `ex_${id}`, mode: 'time', durationSec, halvePerSide: true, ...(notes ? { notes } : {}) });
const r = (id: string, reps: number, notes?: string): Item => ({ id: `ex_${id}`, mode: 'reps', reps, ...(notes ? { notes } : {}) });

const WARMUP: BlockSpec = {
  kind: 'warmup', rounds: 1, restBetweenExercisesSec: 0, restBetweenRoundsSec: 0, format: { type: 'circuit' },
  items: [t('marching-in-place', 40), t('hip-circles', 30), t('leg-swings', 40), t('bodyweight-squat', 30), t('ankle-circles', 30)],
};
const COOLDOWN: BlockSpec = {
  kind: 'cooldown', rounds: 1, restBetweenExercisesSec: 0, restBetweenRoundsSec: 0, format: { type: 'circuit' },
  items: [t('standing-quad-stretch', 40), t('standing-hamstring-stretch', 40), t('hip-flexor-stretch', 40), t('calf-stretch', 40)],
};
interface Plan { rounds: number; rest: number; roundRest: number }
const workout = (key: string, name: string, tags: string[], summary: string, description: string, p: Plan, first: [string, Item[]], second: [string, Item[]]): TemplateDef => ({
  key: `sp-${key}`, name, tags, folder: 'Speed & Power', getReadySec: 20, restBetweenBlocksSec: 90, summary, description,
  blocks: [WARMUP, ...[first, second].map(([block, items]): BlockSpec => ({ name: block, rounds: p.rounds, restBetweenExercisesSec: p.rest, restBetweenRoundsSec: p.roundRest, format: { type: 'circuit' }, items })), COOLDOWN],
});
const JUMPS: Plan = { rounds: 3, rest: 40, roundRest: 90 };
const FEET: Plan = { rounds: 2, rest: 20, roundRest: 60 };

export const SPEED_POWER_TEMPLATES: TemplateDef[] = [
  workout('jump-power', 'Jump Power', ['Plyometrics', 'Legs'], '10 jumps, 4–6 reps each, 3 rounds with real rest',
    'Landing first, then height and distance. No equipment. Every rep is fast; end the round early if your landings get loud.', JUMPS,
    ['Load and land', [r('snap-down-landing', 5), r('drop-split-squat', 6), r('jump-squat', 5), r('lunge-to-jump', 6, 'Hold the knee high for a moment at the top.'), r('hop-to-single-leg-stick', 4)]],
    ['Explode', [r('split-squat-jump', 6), r('squat-to-hip-twist-jump', 6), r('kneeling-jump-to-tuck-jump', 4, 'Easier: Kneeling Jump to Squat.'), r('rotational-broad-jump', 3), r('jumping-lunge-to-squat', 6)]]),
  workout('box-power', 'Box Power', ['Plyometrics', 'Legs', 'Box'], '10 box and bench jumps, 4–6 reps each, 3 rounds with real rest',
    'You need a stable box and a bench. Step down after every rep, never jump down, unless the exercise is a drop.', JUMPS,
    ['Up', [r('box-jump', 5), r('step-up-jump', 5), r('seated-box-jump', 4), r('lateral-box-jump', 6), r('bulgarian-split-squat-jump', 5)]],
    ['Drop and react', [r('drop-jump', 5), r('single-leg-drop-landing', 4), r('depth-jump', 4), r('lateral-drop-to-bound', 4), r('single-leg-box-jump', 4, 'Use a low box. Swap for Step-up Jump if you cannot land it cleanly.')]]),
  workout('lateral-power', 'Lateral Power', ['Plyometrics', 'Football', 'Legs'], '10 side-to-side moves, 25 s work / 25 s rest, 3 rounds',
    'Sideways power for goalkeepers, football and court sports. Use a cone, ball or low hurdle for the hops.', { rounds: 3, rest: 25, roundRest: 90 },
    ['Push off', [t('lateral-shuffle', 25), t('skater-jumps', 25), t('side-lunge-to-hop', 25), t('lateral-hurdle-hops', 25), t('lateral-bound-with-stick-landing', 30, 'Hold every landing for two seconds.')]],
    ['React', [t('drop-step-shuffle', 25), t('single-leg-lateral-bounds', 30), t('lateral-bound-and-hop', 25), t('jumping-skater-to-tuck', 25), t('kneeling-180-to-tuck-jump', 25, 'Easier: Kneeling Jump to Squat.')]]),
  workout('spring-sprint', 'Spring & Sprint', ['Plyometrics', 'Speed'], '10 bouncy running drills, 20 s work / 40 s rest, 2 rounds',
    'Stiff ankles and fast ground contact for running speed. You need about 15 m of flat space.', { rounds: 2, rest: 40, roundRest: 90 },
    ['Spring', [t('pogo-jumps', 20), t('lateral-pogo-jumps', 20), t('scissor-jump', 20), t('jumping-knee-drive', 20), t('hurdle-jumps', 20)]],
    ['Travel', [t('straight-leg-bounds', 20), t('alternating-bounds', 20), t('single-leg-rdl-hop', 30), r('single-leg-broad-jump', 3), t('quick-feet-to-sprint', 20)]]),
  workout('fast-feet', 'Fast Feet', ['Agility', 'Cardio'], '10 footwork drills, 25 s work / 20 s rest, 2 rounds',
    'Quick, light steps around a line or a few cones. Stop a drill when your feet slow down.', FEET,
    ['On the spot', [t('in-and-out-feet', 25), t('front-back-line-hops', 25), t('boxer-shuffle', 25), t('side-to-side-line-hops', 25), t('double-tap-squat', 25)]],
    ['Side to side', [t('lateral-fast-feet', 25), t('heisman-shuffle', 25), t('high-knee-fast-feet', 25), t('two-step-shuffle', 25), t('quick-feet-around-cones', 25)]]),
  workout('step-feet', 'Step Quick Feet', ['Agility', 'Cardio', 'Box'], '10 drills on a low step, 25 s work / 20 s rest, 2 rounds',
    'You need one low, stable step (10–20 cm). Look at the step for the first round, then lift your eyes.', FEET,
    ['Taps and steps', [t('jumping-toe-taps', 25), t('quick-forward-steps', 25, 'Step up, up, down, down on the step.'), t('quick-scissor-steps', 25, 'Front foot taps the step on every switch.'), t('quick-crossover-steps', 25, 'Cross one foot over onto the step.'), t('step-jack', 25)]],
    ['Hops', [t('in-and-out-step-jumps', 25), t('jumping-lateral-step-up', 25), t('reactive-box-jumps', 25), t('single-leg-line-hops', 30, 'Hop beside the step first; hop on and off it when that is easy.'), t('split-squat-front-foot-lift', 30, 'Put the front foot on the step.')]]),
  workout('ladder-1', 'Ladder 1: Basics', ['Agility', 'Ladder'], '10 agility ladder drills, 30 s each / 20 s rest, 2 rounds',
    'Learn every pattern slowly, then add speed. No ladder? Chalk or tape works too.', FEET,
    ['Run', [t('ladder-single-step-run', 30), t('ladder-two-feet-in-each-box', 30), t('ladder-in-in-out-out', 30), t('ladder-lateral-two-foot-run', 30), t('icky-shuffle', 30)]],
    ['Hop and shuffle', [t('ladder-double-leg-hops', 30), t('ladder-in-and-out-hops', 30), t('ladder-hopscotch', 30), t('ladder-lateral-in-and-out', 30), t('lateral-shuffle-through-ladder', 30)]]),
  workout('ladder-2', 'Ladder 2: Advanced', ['Agility', 'Ladder'], '10 harder ladder drills, 30 s each / 20 s rest, 2 rounds',
    'Crossing, turning, backward and single-leg patterns. Start here when Ladder 1 feels easy.', FEET,
    ['Cross and turn', [t('ali-shuffle', 30), t('ladder-crossover-step-run', 30), t('carioca-ladder-run', 30), t('ladder-criss-cross-hops', 30), t('ladder-hip-twist-hops', 30)]],
    ['Balance and speed', [t('ladder-backward-two-in-two-out', 30), t('ladder-slalom-hops', 30), t('ladder-single-leg-hops', 30), t('ladder-lateral-single-leg-hops', 30), t('ladder-run-with-90-degree-turn', 30)]]),
  workout('band-speed', 'Mini Band Speed & Hips', ['Bands', 'Agility', 'Glutes'], '10 mini band moves, 30 s work / 20 s rest, 2 rounds',
    'One light mini band, around the ankles unless the exercise says above the knees. Keep the band tight all the time.', FEET,
    ['Control', [t('banded-hip-opener', 40), t('banded-lateral-walk', 30), t('banded-multi-directional-taps', 40), t('banded-squat-to-side-kick', 30), t('banded-standing-adduction', 40)]],
    ['Speed', [t('banded-in-and-out-steps', 25), t('banded-high-knees', 25), t('banded-leg-cross-jacks', 25), t('banded-split-jumps', 25), t('glute-band-hip-flexion', 30)]]),
  workout('full-body', 'Full-body Explosive', ['HIIT', 'Full body'], '10 full-body moves, 30 s work / 20 s rest, 2 rounds',
    'Burpees, push-ups and jumps with core work in between. No equipment.', { rounds: 2, rest: 20, roundRest: 90 },
    ['Build', [t('jumping-jack', 30), t('squat-with-floor-touch', 30), t('sprawl', 30), t('knee-drive-push-up', 30), t('plank-ski-hops', 30)]],
    ['Push', [t('squat-to-knee-drive', 30), t('push-up-burpee', 30), t('high-knees-to-single-leg-rdl', 30), t('v-up', 30), t('tuck-jump-burpee', 25)]]),
];
