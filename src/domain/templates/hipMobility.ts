import type { BlockSpec, TemplateDef } from './templates';

/**
 * Hip Mobility workouts (D142): about 100 mobility videos Pawel shared, merged into 8 workouts.
 * Rules: 10 different main exercises per workout, and no main exercise in more than one of them.
 * Which videos feed which workout: docs/TEST-hip-mobility.md.
 */
type Item = BlockSpec['items'][number];
/** Timed: one-side moves split the time over both sides. */
const t = (id: string, durationSec: number, notes?: string): Item => ({ id: `ex_${id}`, mode: 'time', durationSec, halvePerSide: true, ...(notes ? { notes } : {}) });
/** Reps: per side for one-side moves. */
const r = (id: string, reps: number, notes?: string): Item => ({ id: `ex_${id}`, mode: 'reps', reps, ...(notes ? { notes } : {}) });

const block = (kind: 'warmup' | 'cooldown', items: Item[]): BlockSpec => ({ kind, rounds: 1, restBetweenExercisesSec: 0, restBetweenRoundsSec: 0, format: { type: 'circuit' }, items });
const WARMUP = block('warmup', [t('marching-in-place', 40), t('cat-cow', 40), t('hip-circles', 30)]);
const COOLDOWN = block('cooldown', [t('childs-pose', 40), t('happy-baby-pose', 40)]);
interface Plan { rounds: number; rest: number; roundRest: number }
const workout = (key: string, name: string, tags: string[], summary: string, description: string, p: Plan, first: [string, Item[]], second: [string, Item[]]): TemplateDef => ({
  key: `hm-${key}`, name, tags: ['Mobility', 'Hips', ...tags], folder: 'Hip Mobility', getReadySec: 20, restBetweenBlocksSec: 45, summary, description,
  blocks: [WARMUP, ...[first, second].map(([title, items]): BlockSpec => ({ name: title, rounds: p.rounds, restBetweenExercisesSec: p.rest, restBetweenRoundsSec: p.roundRest, format: { type: 'circuit' }, items })), COOLDOWN],
});
/** Slow, controlled work with short breaks. */
const FLOW: Plan = { rounds: 2, rest: 10, roundRest: 30 };
/** Strength-like work. */
const STRONG: Plan = { rounds: 2, rest: 20, roundRest: 45 };

export const HIP_MOBILITY_TEMPLATES: TemplateDef[] = [
  workout('rotation', '90/90 & Hip Rotation', [], '10 rotation moves, 2 rounds, 10 s between exercises',
    'Turns the hips in and out in every position. No equipment. Move slowly and stop before the lower back takes over.', FLOW,
    ['Open', [t('supported-90-90-hip-switch', 40), t('single-leg-hip-opener', 60), t('figure-4-windshield-wipers', 40), t('90-90-hip-opener', 60), r('half-kneeling-hip-internal-rotation', 8)]],
    ['Control', [r('90-90-external-rotation-lift', 8), r('90-90-internal-rotation-lift', 8), r('90-90-hip-lift', 8), r('90-90-hip-hurdle', 6, 'Easier: keep both hands on the floor behind you.'), t('shin-box-get-up', 40, 'Use your hands to push up if you need them.')]]),
  workout('frog', 'Frog & Inner Thighs', ['Adductors'], '10 inner-thigh moves, 2 rounds, 10 s between exercises',
    'Opens the inner thighs, then makes them strong in the new range. You need a bench or chair for the Copenhagen Plank; light weights for the butterfly hold are optional.', FLOW,
    ['Open', [t('butterfly-pry', 40), t('frog-stretch', 45), t('half-frog-stretch', 60), t('kneeling-adductor-stretch', 60), r('kneeling-side-leg-sit-back', 10)]],
    ['Use it', [r('frog-foot-lifts', 10), r('straight-leg-fire-hydrant', 10), r('straddle-pancake-good-morning', 10), t('weighted-butterfly-hold', 30, 'No weights? Press your knees down with your elbows.'), t('copenhagen-plank', 40, 'Easier: support the knee instead of the foot.')]]),
  workout('deep-squat', 'Deep Squat Prep', ['Squat'], '10 moves for a deeper squat, 2 rounds, 10 s between exercises',
    'Ankles, hips and upper back for a comfortable deep squat. Heels rise? Put a thin book or weight plate under them.', FLOW,
    ['Prepare', [r('ankle-cars', 5), r('kneel-to-squat-rock', 8), r('half-kneeling-side-lunge-rock', 10), r('deep-squat-to-forward-fold', 8), t('sumo-squat-pry', 40)]],
    ['Go deep', [t('deep-squat-side-shift', 40), t('deep-squat-knee-drops', 40), t('deep-squat-reach', 40), r('cossack-squat', 8), t('deep-squat-hold', 40)]]),
  workout('control', 'Active Hip Control', ['Strength'], '10 control moves, 2 rounds, 20 s between exercises',
    'Lifts, circles and balance: your hips learn to hold the range that stretching gives them. You need a wall or chair, a low object and a step.', STRONG,
    ['On the floor', [r('quadruped-hip-cars', 5), r('seated-leg-over-lift', 8), r('kneeling-l-sit-hip-flexor-lift', 8), r('side-lying-hip-abduction', 12), r('figure-four-reverse-tabletop', 8)]],
    ['Kneeling and standing', [r('tabletop-figure-four-rock-back', 8), r('half-kneeling-leg-over-lift', 8), r('half-kneeling-hip-cars', 5), r('supported-hip-airplane', 6), r('standing-hip-hike', 12)]]),
  workout('front-split', 'Hip Flexors, Hamstrings & Front Split', ['Hamstrings', 'Splits'], '10 moves for the front and back of the hip, 2 rounds',
    'Long hip flexors and hamstrings for running, kicking and the front split. A sofa or bench helps for Couch Stretch.', FLOW,
    ['Loosen', [t('half-kneeling-hip-flexor-reach', 60), t('runners-hamstring-glide', 60), t('walking-hamstring-sweep', 40), r('bear-to-downward-dog', 8), t('crossed-knee-sit-back', 60)]],
    ['Lengthen', [r('lizard-extension-to-twist', 6), t('dynamic-pigeon-flow', 60), r('pigeon-push-up', 8), t('couch-stretch', 60), t('active-split-pulses', 40, 'Hands on blocks or a chair until you are close to the floor.')]]),
  workout('bench', 'Bench & Chair Hips', ['Bench'], '10 moves with a bench or stable chair, 2 rounds, 20 s between exercises',
    'You need a bench, box or sturdy chair that cannot slide, and a small ball or pillow.', STRONG,
    ['Loosen', [r('seated-ball-squeeze-hip-rotation', 12), t('seated-figure-4-stretch', 60), r('bench-hip-rotation', 10), t('elevated-hamstring-stretch', 60), r('elevated-side-lunge', 8)]],
    ['Load', [r('elevated-pigeon-hip-drive', 8), t('elevated-pigeon-pnf-stretch', 60), r('bulgarian-split-squat-to-hip-extension', 8), r('elevated-adductor-lift', 8), r('figure-four-sit-to-stand', 5, 'Easier: push off with one hand or use a higher seat.')]]),
  workout('band', 'Mini Band Hips', ['Bands', 'Glutes'], '10 mini band moves, 2 rounds, 20 s between exercises',
    'One light mini band, above the knees unless the exercise says around the feet. Slow and tight, never bouncing.', STRONG,
    ['On the floor', [r('banded-glute-bridge', 15), r('banded-clamshell-kick', 10), r('side-plank-clamshell', 10, 'Easier: lie on your side instead of the plank.'), r('banded-bridge-march', 12), r('glute-band-knees-to-chest', 12)]],
    ['Kneel and stand', [r('banded-fire-hydrant', 12), t('kneeling-banded-abduction-pulse', 40), r('banded-half-kneeling-hip-opener', 10), r('banded-lateral-lunge', 10), r('banded-drop-squat', 8)]]),
  workout('keeper', 'Goalkeeper Blocks & Side Split', ['Football', 'Goalkeeper', 'Splits'], '10 moves for wide blocks and the side split, 2 rounds, 20 s between exercises',
    'Get wide quickly and safely: ground blocks first, then long holds for the side split. Use a mat or soft grass for the knees.', STRONG,
    ['Get wide', [r('lateral-lunge', 10), t('side-lunge-stretch', 60), t('kneeling-block-slide', 40), t('hurdle-sit-switch', 40), t('drop-to-k-block', 30, 'Lower slowly in round 1. Drop faster only when it feels smooth.')]],
    ['Hold it', [t('seated-side-bend', 60), t('seated-forward-fold', 45), t('pancake-stretch', 45), t('side-split-wall-hold', 60), t('middle-split-hold', 40, 'Support yourself with your hands. Stop if the knees hurt.')]]),
];
