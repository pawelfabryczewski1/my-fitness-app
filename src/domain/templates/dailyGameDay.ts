import type { BlockSpec, TemplateDef } from './templates';

/**
 * Daily & Game Day workouts (D150): short, timed routines for a moment of the day or a game.
 * Rules: nothing repeats inside a workout, no equipment except a ball for the goalkeeper, and the
 * first tag says when to do it, because the workout card shows it next to the length.
 */
type Item = BlockSpec['items'][number];
/** Timed: one-side moves split the time over both sides. */
const t = (id: string, durationSec: number, notes?: string): Item => ({ id: `ex_${id}`, mode: 'time', durationSec, halvePerSide: true, ...(notes ? { notes } : {}) });
const part = (name: string, items: Item[], rest = 5, rounds = 1, roundRest = 0): BlockSpec => ({ name, rounds, restBetweenExercisesSec: rest, restBetweenRoundsSec: roundRest, format: { type: 'circuit' }, items });
const workout = (key: string, name: string, tags: string[], summary: string, description: string, ...blocks: BlockSpec[]): TemplateDef => ({
  key: `dg-${key}`, name, tags, folder: 'Daily & Game Day', getReadySec: 10, restBetweenBlocksSec: 20, summary, description, blocks,
});

export const DAILY_GAME_DAY_TEMPLATES: TemplateDef[] = [
  // ---------- mornings ----------
  workout('morning-1', 'Morning 1: Wake Up', ['After getting up', 'Mobility'], '8 easy moves, 7 minutes',
    'Do it right after getting up. Starts lying down and ends on your feet; nothing here should feel like training.',
    part('Wake up', [t('lying-knee-to-chest', 50), t('pelvic-tilts', 40), t('cat-cow', 50), t('puppy-pose', 40), t('standing-side-bend', 40), t('arm-swings', 40), t('hands-on-thighs-hip-hinge', 45), t('marching-in-place', 65)])),
  workout('morning-2', 'Morning 2: Mobility', ['Slow morning', 'Mobility'], '10 mobility moves from the floor up, 12 minutes',
    'For a morning with more time: upper back, hips and a deep squat. You need a free piece of wall for the last move.',
    part('Mobility', [t('open-book-rotation', 70), t('kneeling-t-spine-rotation', 70), t('bear-to-downward-dog', 60), t('half-kneeling-hip-flexor-reach', 70), t('half-kneeling-side-lunge-rock', 70), t('deep-squat-to-forward-fold', 65), t('deep-squat-reach', 60), t('lizard-extension-to-twist', 60), t('shin-box-get-up', 50, 'Use your hands to push up if you need them.'), t('wall-angels', 65)])),
  workout('morning-3', 'Morning 3: Energy', ['Busy morning', 'Strength'], 'Short warm-up, then 6 moves for 2 rounds, 14 minutes',
    'Instead of a short workout on a busy day. Not on the morning of a game.',
    part('Warm up', [t('jumping-jack', 45), t('arm-circles', 30), t('inchworm', 45)]),
    part('Circuit', [t('jump-squat', 30), t('t-push-up', 40), t('reverse-lunge-with-knee-drive', 45), t('single-leg-glute-bridge', 45), t('cross-body-mountain-climber', 30), t('hollow-body-hold', 30)], 15, 2, 30),
    part('Finish', [t('cobra-stretch', 30)])),
  workout('training-morning', 'Training Day Morning', ['Before training', 'Activation'], '9 activation moves, 10 minutes',
    'On the morning of an afternoon or evening session. Wakes up hips, core, shoulders and feet without tiring them.',
    part('Activate', [t('fire-hydrant', 60), t('dead-bug', 50), t('side-plank-with-leg-raise', 40), t('scapular-push-up', 45), t('hip-gate-opener', 60), t('side-lunge-pulse', 60), t('single-leg-balance-with-reach', 60), t('single-leg-calf-raise', 60), t('lunge-to-overhead-reach', 50)], 10)),
  // ---------- game day ----------
  workout('game-morning', 'Game Day Morning', ['Game morning', 'Football', 'Mobility'], '8 light moves, 10 minutes',
    'On the morning of a game. Very light on purpose: move, balance and stop. Save your legs for the pitch.',
    part('Stay loose', [t('supine-leg-circles', 60), t('quadruped-hip-cars', 60), t('lying-adductor-slide', 65), t('ankle-circles', 60), t('hip-circles', 65), t('bodyweight-good-morning', 65), t('standing-knee-raise', 65), t('single-leg-balance-hold', 60)], 10)),
  workout('pre-game', 'Pre-Game Warm-up', ['Before kick-off', 'Football', 'Warm-up'], 'From easy jogging to short fast runs, 16 minutes',
    'Start about 30 minutes before kick-off, then go on to the ball. You need about 30 metres of free pitch. No long stretches, because they can take the edge off your speed.',
    part('Get warm', [t('jog-in-place', 140, 'On the pitch: jog easily up and down.'), t('basic-skip', 40), t('lateral-shuffle', 40), t('carioca', 40)]),
    part('Open up', [t('leg-swings', 50), t('lateral-leg-swing', 50), t('worlds-greatest-stretch', 60)]),
    part('Get fast', [t('pogo-jumps', 15), t('power-skip', 20), t('split-step-sprint', 15), t('build-up-run', 20, 'Round 1 at 70 percent, round 2 at 80, round 3 at 90.')], 20, 3, 30)),
  workout('keeper', 'Goalkeeper Warm-up', ['Before kick-off', 'Football', 'Goalkeeper', 'Warm-up'], 'Legs, wide positions and hands with a ball, 15 minutes',
    'Instead of the Pre-Game Warm-up. You need a ball and soft grass or a mat. Afterwards let a team-mate shoot and cross.',
    part('Get warm', [t('three-step-shuffle', 45), t('seal-jack', 40), t('arm-windmill', 45), t('wrist-circles', 30)]),
    part('Get wide', [t('cossack-squat', 45), t('kneeling-block-slide', 40), t('drop-to-k-block', 30, 'Lower slowly at first, then drop faster.')], 10),
    part('Hands and feet', [t('low-ball-scoop', 30), t('high-ball-catch', 30), t('kneeling-side-dive', 40), t('lateral-jump', 15)], 15, 3, 30)),
  workout('half-time', 'Half-Time Re-Warm-up', ['Half-time', 'Football', 'Warm-up'], '7 moves that build up again, 5 minutes',
    'In the last 5 minutes of the break, before the second half starts. Gets your legs warm and quick again.',
    part('Back to speed', [t('boxer-shuffle', 55), t('squat-to-calf-raise', 30), t('forward-lunge-with-twist', 40), t('two-step-shuffle', 30), t('fast-feet', 15), t('vertical-jump', 15), t('build-up-run', 45, 'Two or three short runs, walk back in between.')], 10)),
  workout('post-game', 'Post-Game Cool-down', ['After the game', 'Football', 'Cool-down'], 'Easy walk and 7 stretches, 10 minutes',
    'Within 30 minutes of the final whistle. Stretch gently; tired muscles do not need force.',
    part('Cool down', [t('marching-in-place', 140, 'Or walk slowly around the pitch.'), t('standing-quad-stretch', 60), t('calf-stretch', 60), t('standing-hamstring-stretch', 60), t('low-lunge-stretch', 60), t('standing-wide-leg-fold', 50), t('butterfly-stretch', 45), t('seated-spinal-twist', 60)])),
  // ---------- recovery and evening ----------
  workout('recovery', 'Recovery Day', ['Day after a game', 'Recovery', 'Mobility'], '11 easy moves with long holds, 20 minutes',
    'The day after a game or on a rest day. Get the blood moving first, then take your time in the long holds.',
    part('Recover', [t('step-jack', 90, 'Slow and easy.'), t('down-dog-to-cobra', 90), t('tabletop-figure-four-rock-back', 100), t('thread-the-needle', 100), t('supported-90-90-hip-switch', 90), t('runners-hamstring-glide', 100), t('half-frog-stretch', 120), t('lizard-pose', 120), t('side-lying-quad-stretch', 120), t('sphinx-pose', 75), t('happy-baby-pose', 75)], 10)),
  workout('hard-day', 'After a Hard Day', ['Evening', 'Recovery', 'Mobility'], '8 slow stretches for legs and back, 15 minutes',
    'In the evening, for tired legs and a stiff back. Ends with your legs up a wall.',
    part('Unwind', [t('childs-pose', 90), t('kneeling-side-stretch', 80), t('hip-flexor-stretch', 100), t('seated-forward-fold', 75), t('figure-4-glute-stretch', 100), t('reclined-hamstring-stretch', 100), t('supine-twist', 90), t('legs-up-the-wall', 180)], 10)),
  workout('before-bed', 'Before Bed', ['Before bed', 'Recovery', 'Mobility'], '4 calm stretches and slow breathing, 8 minutes',
    'In the last 30 minutes of the day, with dim light and your phone out of reach when you are done.',
    part('Slow down', [t('seated-side-bend', 70), t('crossed-knee-sit-back', 70), t('half-happy-baby', 70), t('reclined-bound-angle-pose', 90), t('belly-breathing', 120)], 10)),
  // ---------- anywhere ----------
  workout('desk', 'Desk Break', ['Desk break', 'Mobility'], '7 standing moves in normal clothes, 5 minutes',
    'Between meetings, once or twice a day. No floor work.',
    part('Get up', [t('neck-tilts', 40), t('shoulder-blade-squeeze', 30), t('standing-chest-opener', 30), t('wrist-flexor-stretch', 40), t('bodyweight-squat', 40), t('standing-hip-flexor-stretch', 50), t('standing-knee-drive', 30)])),
  workout('travel', 'Travel Day', ['After sitting', 'Mobility'], '8 standing moves, only a wall needed, 8 minutes',
    'After a long drive or flight, at a rest stop, the airport or in the hotel. No floor work.',
    part('Undo the sitting', [t('standing-side-leg-raise', 60), t('calf-raise-hold', 30), t('standing-t-spine-opener', 60), t('sumo-squat', 45), t('standing-figure-four', 60, 'Hold the wall for balance.'), t('standing-it-band-stretch', 60), t('wall-lat-stretch', 60), t('wall-assisted-forward-fold', 45)])),
];
