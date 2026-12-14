import type { BlockSpec, TemplateDef } from './templates';

/**
 * Pawel's mobility sets (D70): each topic's Set 1, 2 and 3 become the three blocks of one workout.
 * 40 s work / 20 s rest; one-side timed moves get 20 s per side (40 s in total).
 * Strength moves that work better for a set number of reps use reps (per side for one-side moves).
 */
type Entry = string | [string, number] | [string, number | null, string];
const item = (x: Entry) => {
  const [id, reps, notes] = typeof x === 'string' ? [x, null, undefined] : [x[0], x[1] ?? null, x[2]];
  return reps
    ? { id: `ex_${id}`, mode: 'reps' as const, reps, notes }
    : { id: `ex_${id}`, mode: 'time' as const, durationSec: 40, halvePerSide: true, notes };
};
const set = (n: number | string, list: Entry[]): BlockSpec => ({
  name: typeof n === 'number' ? `Set ${n}` : n, rounds: 1, restBetweenExercisesSec: 20, restBetweenRoundsSec: 0, format: { type: 'circuit' }, items: list.map(item),
});
const SUMMARY = '3 sets of 8, 40 s work / 20 s rest (20 s per side), reps where they work better, 1 min between sets';
const SUMMARY3 = (n: number) => `${n} sets of 8, 40 s work / 20 s rest (20 s per side), reps where they work better, 1 min between sets`;
const base = { tags: ['Mobility'], getReadySec: 30, restBetweenBlocksSec: 60, folder: 'Mobility sets', summary: SUMMARY };

export const MOBILITY_TEMPLATES: TemplateDef[] = [
  { ...base, key: 'mob-adductor', name: 'Adductor Mobility', blocks: [
    set(1, ['butterfly-stretch', 'standing-wide-leg-fold', 'lying-adductor-slide', 'kneeling-adductor-stretch', 'pancake-stretch', 'cossack-squat', 'side-lying-inner-thigh-lift', 'frog-stretch']),
    set(2, ['side-lunge-pulse', 'butterfly-pry', 'kneeling-adductor-slide', 'lateral-leg-swing', 'sumo-squat-pry', 'prone-frog-press', 'kneeling-adductor-stretch', 'seated-side-bend']),
    set(3, ['side-lunge-stretch', 'kneeling-adductor-slide', 'pancake-stretch', 'lateral-lunge', 'side-lying-inner-thigh-circles', ['frog-stretch', null, 'Dynamic: rock slowly in and out of the stretch'], ['cossack-squat', null, 'Modified: hands on the floor or a box for support'], 'standing-wide-leg-fold']),
  ] },
  { ...base, key: 'mob-adductor-adv', name: 'Advanced Adductor Mobility', blocks: [
    set(1, ['cossack-squat', ['wide-stance-eccentric-squat', 8], ['elevated-adductor-lift', 8], 'banded-standing-adduction', 'seated-straddle-pnf', ['hanging-leg-raise-with-adductor-squeeze', 8], 'kneeling-adductor-rock-back-with-rotation', 'reclined-wide-angle-leg-raise']),
    set(2, [['squat-with-adductor-squeeze', 12], 'cossack-pulse', 'reclined-wide-angle-adductor-pulse', ['standing-adductor-slide-with-lateral-raise', 8], ['hanging-adductor-squeeze-with-rotation', 8], ['side-kneeling-adductor-lift', 10], 'banded-standing-adduction', ['single-leg-glute-bridge-with-adductor-squeeze', 10]]),
    set(3, [['barbell-cossack-squat', 6], ['wide-stance-eccentric-squat-with-pause', 6], ['hanging-single-leg-adductor-raise', 8], ['cable-hip-adduction-with-rotation', 10], 'kneeling-adductor-pnf-stretch', ['reclined-wide-angle-leg-raise', null, 'With ankle weights'], 'partner-pnf-straddle-stretch', ['side-plank-clamshell', 10]]),
  ] },
  { ...base, key: 'mob-hamstring-adv', name: 'Advanced Hamstring Mobility', blocks: [
    set(1, [['nordic-curl', 5], ['single-leg-romanian-deadlift', 8, 'Loaded'], ['slider-hamstring-curl', 8], ['good-morning', 10, 'Barbell'], 'staggered-stance-pnf-hamstring-stretch', 'sliding-pike-to-straddle-compression', 'active-standing-straddle-reach', 'active-straight-leg-raise-hold']),
    set(2, [['dumbbell-jefferson-curl', 6, 'Barbell or dumbbell, very light'], ['deficit-single-leg-romanian-deadlift', 8], 'elevated-pnf-hamstring-stretch', ['nordic-razor-curl', 6], ['seated-straddle-good-morning', 10], ['slider-reverse-lunge-to-hamstring-extension', 8], 'prone-isometric-hamstring-hold', 'hanging-pike-hold']),
    set(3, ['single-leg-glute-bridge-hold', 'seated-pike-fold-pulse', 'leg-swings', 'pike-hold', 'cossack-squat', 'seated-straddle-fold-with-twist', 'cross-legged-fold-pulse', 'standing-forward-fold-pulse']),
  ] },
  { ...base, key: 'mob-hip-glute-adv', name: 'Advanced Hip Flexor & Glute Mobility', blocks: [
    set(1, [['bulgarian-split-squat-with-overhead-reach', 8], ['deficit-dumbbell-hip-thrust', 12], 'couch-stretch-pnf', ['banded-single-leg-glute-bridge', 10], ['kneeling-sissy-squat-to-hip-extension', 8], 'elevated-pigeon-pnf-stretch', 'dragon-lunge-to-hip-flexor-reach', ['prone-single-leg-hip-extension', 12]]),
    set(2, ['standing-pnf-hip-flexor-stretch', ['kettlebell-swing', 15, 'Glute-bias: snap the hips, squeeze the glutes at the top'], 'prone-pnf-quad-stretch', ['single-leg-romanian-deadlift', 8], 'kneeling-pnf-hip-flexor-stretch', 'prone-active-hip-flexor-swings', ['goblet-squat', 10, 'Pause 2 s at the bottom, then drive up'], 'dynamic-pigeon-flow']),
    set(3, ['couch-stretch-pnf', ['banded-single-leg-hip-thrust', 10], ['bulgarian-split-squat-to-hip-extension', 8], ['banded-single-leg-rdl-to-lateral-pull', 8], 'partner-hip-flexor-overpressure', ['kneeling-l-sit-hip-flexor-lift', 8], ['medicine-ball-glute-bridge-drive', 10], ['banded-clamshell-kick', 10]]),
  ] },
  { ...base, key: 'mob-straddle-adv', name: 'Advanced Straddle Widening', blocks: [
    set(1, ['seated-straddle-pnf', 'low-cossack-pass', 'supine-partner-straddle-opener', 'kneeling-adductor-rock-back-with-rotation', 'active-straddle-leg-lift', ['explosive-banded-side-lying-abduction', 12], 'partner-pnf-butterfly-stretch', ['frog-stretch', null, 'Dynamic rockers; add a light weight on the lower back if comfortable']]),
    set(2, ['standing-partner-pnf-straddle', 'prone-internal-rotation-with-adductor-squeeze', 'kneeling-adductor-pnf-stretch', ['single-leg-rdl-to-lateral-step', 8], 'seated-adductor-iso-hold', 'kneeling-banded-abduction-pulse', ['supine-butterfly-rockers', null, 'With ankle weights'], 'partner-pnf-frog-stretch']),
    set(3, [['wide-leg-jefferson-curl', 6], ['kettlebell-cossack-flow', 6], 'partner-vertical-split', ['wide-leg-glute-bridge-with-band', 12], 'seated-straddle-leg-lift-with-twist', ['banded-clamshell-kick', 10], 'partner-supine-90-90-pnf', 'wide-stance-lunge-to-adductor-slide']),
  ] },
  { ...base, key: 'mob-hamstring', name: 'Hamstring Mobility', blocks: [
    set(1, ['standing-hamstring-stretch', 'seated-forward-fold', ['reclined-hamstring-stretch', null, 'Use a strap around the foot'], '90-90-hamstring-flush', 'standing-figure-four', ['inchworm', 6], 'half-split-stretch', 'supine-leg-lowering']),
    set(2, ['standing-toe-touch-pnf', 'pancake-stretch', 'active-straight-leg-raise-hold', ['bodyweight-good-morning', 12, 'Dynamic, smooth tempo'], 'runners-hamstring-glide', 'wall-hamstring-stretch', 'seated-pnf-hamstring-stretch', 'standing-figure-4-dynamic-stretch']),
    set(3, ['seated-pnf-hamstring-stretch', 'standing-wide-leg-fold', 'supine-leg-circles', ['bodyweight-good-morning', 10, 'Weighted: hold a plate or dumbbell at the chest'], 'half-kneeling-hamstring-glide-pnf', 'wall-slide-hamstring-stretch', ['pancake-stretch', null, 'Reach with a strap around the feet'], 'standing-figure-four']),
  ] },
  { ...base, key: 'mob-hip-external-rotation', name: 'Hip External Rotation Mobility', blocks: [
    set(1, ['seated-figure-4-stretch', ['90-90-hip-switch', null, 'Rotate slowly between internal and external rotation'], 'supine-clamshell', 'kneeling-adductor-rock-back-with-rotation', 'butterfly-stretch', 'prone-frog-press', 'standing-hip-external-rotation-pnf', ['figure-4-glute-stretch', null, 'Use a strap to pull the legs in']]),
    set(2, ['lying-piriformis-pnf', '90-90-pnf-rotation', ['clamshell', null, 'With a band; hold 3 s at the top'], 'kneeling-adductor-pnf-stretch', 'seated-straddle-pnf', 'prone-internal-rotation-mobilization', 'standing-figure-4-pnf-stretch', ['figure-4-glute-stretch', null, 'Pull with a band; press the knee out 5 s, relax, go deeper']]),
    set(3, ['lying-piriformis-pnf', ['90-90-hip-switch', null, 'Press the front knee down with your hand at each end'], 'prone-clamshell-with-ankle-lift', 'kneeling-hip-rotation-pnf', 'seated-straddle-pnf-with-rotation', ['prone-internal-rotation-mobilization', null, 'Gravity assisted: let the feet hang and relax'], 'standing-figure-4-dynamic-stretch', ['figure-4-glute-stretch', null, 'Partner presses gently; no partner? use a strap']]),
  ] },
  { ...base, key: 'mob-hip-glute', name: 'Hip Flexor & Glute Mobility', blocks: [
    set(1, ['hip-flexor-stretch', ['glute-bridge', 15], 'couch-stretch', 'bird-dog', 'standing-figure-four', 'clamshell', 'hip-gate-opener', ['prone-single-leg-hip-extension', 12, 'Ankle weight optional']]),
    set(2, ['half-kneeling-hip-flexor-reach', ['single-leg-glute-bridge', 10], ['couch-stretch', null, 'Back foot on a bench'], 'clamshell', 'pigeon-stretch', 'glute-band-monster-walk', 'frog-stretch', 'figure-4-glute-stretch']),
    set(3, ['kneeling-hip-flexor-reach-with-rotation', ['weighted-glute-bridge', 12], 'worlds-greatest-stretch', 'banded-lateral-walk', ['pigeon-stretch', null, 'Front shin on a bench'], 'fire-hydrant', ['frog-pump', 20], 'scorpion-stretch']),
  ] },
  // Round 3 (D72): one workout per topic, its numbered sets as blocks
  { ...base, folder: 'Strength sets', tags: ['Bands', 'Full body'], summary: SUMMARY3(2), key: 'set-band-full-body', name: 'Banded Full Body', blocks: [
    set('Set 1: Strength & Power', ['banded-squat-to-press', 'banded-bent-over-row', 'banded-leg-press', 'band-overhead-press', 'banded-lat-pulldown', 'banded-reverse-lunge', 'banded-superman-press', 'banded-reverse-crunch']),
    set('Set 2: Conditioning & Isolation', ['banded-ski-pull', 'banded-leg-drive', 'banded-standing-abduction', ['band-overhead-press', null, 'Seated'], 'banded-lateral-raise', 'banded-bent-over-row', 'banded-standing-oblique-crunch', 'banded-reverse-lunge']),
  ] },
  { ...base, folder: 'Strength sets', tags: ['Dumbbells', 'Full body'], summary: SUMMARY3(4), key: 'set-dumbbell-full-body', name: 'Dumbbell Full Body', blocks: [
    set('Set 1: Explosive & Compound', ['dumbbell-clean', 'dumbbell-goblet-squat', 'incline-dumbbell-press', 'dumbbell-row', 'dumbbell-push-press', ['reverse-lunge', null, 'Hold dumbbells'], 'dumbbell-pullover', 'weighted-crunch']),
    set('Set 2: Lower Body & Mobility', ['dumbbell-overhead-squat', 'step-up', ['dumbbell-jefferson-curl', 6, 'Very light, very slow'], ['kettlebell-lateral-lunge', null, 'Goblet side lunge with a dumbbell'], ['dumbbell-pistol-squat', 5, 'Hold a box or bench if needed'], 'walking-lunge', 'goblet-lunge', 'dumbbell-shrug']),
    set('Set 3: Upper Body Push & Pull', ['dumbbell-bench-press', 'chest-supported-dumbbell-row', 'dumbbell-floor-press', 'rear-delt-fly', 'dumbbell-cuban-press', 'upright-row', 'lateral-raise', 'dumbbell-fly']),
    set('Set 4: Arms & Shoulders', [['dumbbell-clean-jerk', 8], 'dumbbell-scaption-raise', 'front-raise', 'dumbbell-curl', 'dumbbell-skull-crusher', 'dumbbell-zottman-curl', ['dumbbell-kickback', null, 'Kickbacks or overhead extensions'], 'concentration-curl']),
  ] },
  { ...base, tags: ['Mobility', 'Yoga'], summary: SUMMARY3(6), key: 'set-full-body-mobility', name: 'Full-Body Mobility & Yoga Flow', blocks: [
    set('Set 1: Joint Activation & Spine', ['ankle-circles', 'hip-circles', ['arm-windmill', null, 'Forward, then backward halfway'], 'cat-cow', 'back-roll', ['standing-calf-raise', null, 'Calf raises, then heel raises (toes up) halfway'], 'thread-the-needle', 'standing-side-bend']),
    set('Set 2: Posterior Chain & Hamstrings', ['elevated-weighted-toe-reach', 'bodyweight-good-morning', 'straddle-pancake-good-morning', 'seated-forward-fold', 'standing-hamstring-stretch', 'pike-hold', 'cobra-stretch', ['superman-hold', null, 'Ground back extensions: lift and lower with control']]),
    set('Set 3: Thoracic Spine & Shoulders', ['floor-angels', 'kneeling-t-spine-rotation', 'cow-face-arms', 'chest-stretch', 'wall-lat-stretch', 'prone-reverse-fly', 'foam-roller-t-spine-opener', 'overhead-triceps-stretch']),
    set('Set 4: Deep Hip & Adductors', ['kneeling-adductor-stretch', 'couch-stretch', 'pigeon-stretch', 'pancake-stretch', 'happy-baby-pose', 'prone-hip-circles', 'scorpion-stretch', ['crow-pose', null, 'Hold what you can, step out and go again']]),
    set('Set 5: Core, Glutes & Posture', ['dead-bug', 'bear-crawl', 'bicycle-crunch', 'prone-diagonal-arm-leg-raise', 'bridge-with-leg-raise', 'single-leg-glute-bridge', 'side-plank-with-hip-dips', 'arnold-press']),
    set('Set 6: Flow, Balance & Yoga', ['worlds-greatest-stretch', 'downward-dog', 'down-dog-to-cobra', 'extended-side-angle-pose', 'triangle-pose', 'half-moon-pose', 'chair-pose', 'tree-pose']),
  ] },
  { ...base, folder: 'Strength sets', tags: ['Abs'], summary: SUMMARY3(2), key: 'set-core-abs', name: 'Core & Obliques', blocks: [
    set('Set 1: Stability & Rectus Abdominis', ['dead-bug', 'bicycle-crunch', 'pike-hold', 'assisted-leg-raise', 'bear-crawl', 'prone-diagonal-arm-leg-raise', ['crow-pose', null, 'Hold what you can, step out and go again'], 'back-roll']),
    set('Set 2: Obliques & Rotation', ['side-plank-with-hip-dips', 'standing-side-bend', 'figure-4-windshield-wipers', 'thread-the-needle', 'supine-twist', 'bicycle-crunch', 'bear-crawl', 'pike-hold']),
  ] },
  { ...base, folder: 'Strength sets', tags: ['Glutes', 'Bands'], summary: SUMMARY3(2), key: 'set-glute-band', name: 'Glute Band', blocks: [
    set('Set 1: Standing & Gait', [['glute-band-monster-walk', null, 'Forward'], ['glute-band-monster-walk', null, 'Backward'], 'banded-lateral-walk', 'glute-band-curtsy-lunge', 'glute-band-hip-flexion', 'banded-standing-abduction', 'glute-band-bicycle-crunch', 'glute-band-knees-to-chest']),
    set('Set 2: Floor & Posterior Chain', ['clamshell', 'banded-fire-hydrant', 'banded-donkey-kick', ['bridge-with-leg-raise', null, 'With a glute band'], 'banded-glute-bridge', 'glute-band-scissor-kicks', 'glute-band-curtsy-lunge', 'banded-lateral-walk']),
  ] },
  { ...base, folder: 'Strength sets', tags: ['Kettlebells', 'Full body'], summary: SUMMARY3(2), key: 'set-kettlebell-power', name: 'Kettlebell Power & Conditioning', blocks: [
    set('Set 1: Explosive Power', ['kettlebell-snatch', 'kettlebell-goblet-split-squat', ['kettlebell-clean-jerk', 6], 'kettlebell-bent-over-row', 'kettlebell-swing', 'single-arm-kettlebell-press', ['kettlebell-high-pull', null, 'Sumo stance'], 'kettlebell-overhead-walk']),
    set('Set 2: Conditioning & Hypertrophy', ['kettlebell-clean', 'kettlebell-jerk', ['kettlebell-swing', null, 'Single-arm: switch hands halfway'], ['kettlebell-goblet-split-squat', 6, 'Tempo: 3 s down'], ['kettlebell-high-pull', null, 'Sumo stance, pull high'], ['kettlebell-bent-over-row', null, 'Double or single'], ['single-arm-kettlebell-press', 6, 'Strict, pause 2 s overhead'], ['kettlebell-overhead-walk', null, 'Single-arm carry']]),
  ] },
];
