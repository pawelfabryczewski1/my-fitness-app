import type { BlockSpec, TemplateDef } from './templates';
import type { Programme, ProgrammeLevel } from '../journey/programme';

/**
 * "Road to a Stronger Goal Kick" (D104): general physical preparation for a goalkeeper's kick.
 * Strength, power, core, mobility and single-leg stability only: no ball work or football drills.
 * Five workouts (slots) step up over four levels; the level-1 versions are the ready-made workouts.
 */
export const GK_FOLDER = 'Road to a Stronger Goal Kick';
export const GK = { lower: 'gk-lower-strength', power: 'gk-explosive-power', core: 'gk-core-rotation', mobility: 'gk-hip-mobility', stability: 'gk-stability' } as const;
type Slot = (typeof GK)[keyof typeof GK];

type Item = BlockSpec['items'][number];
const t = (id: string, durationSec: number, notes?: string): Item => ({ id: `ex_${id}`, mode: 'time', durationSec, notes });
const r = (id: string, reps: number, notes?: string): Item => ({ id: `ex_${id}`, mode: 'reps', reps, notes });

/** One exercise as straight sets: sets × reps (per side for one-sided moves) with rest between sets. */
const sets = (name: string, n: number, it: Item, rest: number): BlockSpec =>
  ({ name, rounds: n, restBetweenExercisesSec: 0, restBetweenRoundsSec: rest, format: { type: 'straightSets', sets: n }, items: [it] });
/** Contrast pair: a heavy lift, a short pause, then a jump; rest after each pair. */
const pair = (name: string, n: number, lift: Item, jump: Item, rest: number): BlockSpec =>
  ({ name, rounds: n, restBetweenExercisesSec: 20, restBetweenRoundsSec: rest, format: { type: 'superset' }, items: [lift, jump] });
const circuit = (name: string, rounds: number, work: Item[], rest: number, roundRest: number): BlockSpec =>
  ({ name, rounds, restBetweenExercisesSec: rest, restBetweenRoundsSec: roundRest, format: { type: 'circuit' }, items: work });
const once = (kind: 'warmup' | 'cooldown', items: Item[]): BlockSpec =>
  ({ kind, rounds: 1, restBetweenExercisesSec: 0, restBetweenRoundsSec: 0, format: { type: 'circuit' }, items });

// ---------- warm-ups and cool-downs ----------
const WARMUP_LEGS = once('warmup', [t('hip-circles', 30), t('leg-swings', 20), t('lateral-leg-swing', 20), r('worlds-greatest-stretch', 3), r('glute-bridge', 10), t('bodyweight-squat', 30)]);
const WARMUP_POWER = once('warmup', [...WARMUP_LEGS.items, t('pogo-jumps', 20, 'Small, quick and springy'), t('high-knees', 20)]);
const WARMUP_CORE = once('warmup', [t('cat-cow', 40), r('bird-dog', 6), t('hip-circles', 30), r('worlds-greatest-stretch', 3)]);
const WARMUP_MOBILITY = once('warmup', [t('hip-circles', 30), t('cat-cow', 30), t('bodyweight-squat', 30, 'Slow, full depth')]);
const COOLDOWN_LEGS = once('cooldown', [t('standing-hamstring-stretch', 30), t('hip-flexor-stretch', 30), t('calf-stretch', 30), t('childs-pose', 45)]);
const COOLDOWN_CORE = once('cooldown', [t('childs-pose', 45), t('figure-4-glute-stretch', 30)]);
const COOLDOWN_MOBILITY = once('cooldown', [t('pigeon-stretch', 45), t('couch-stretch', 45), t('butterfly-stretch', 40)]);

const LEVEL_NAMES = ['Build the Foundation', 'Build the Strength', 'Develop Explosive Power', 'Maximum Performance'];
const SLOT_NAMES: Record<Slot, string> = {
  [GK.lower]: 'Goal Kick 1: Lower Body Strength',
  [GK.power]: 'Goal Kick 2: Explosive Power',
  [GK.core]: 'Goal Kick 3: Core & Rotation',
  [GK.mobility]: 'Goal Kick 4: Hip Mobility',
  [GK.stability]: 'Goal Kick 5: Stability & Single-leg',
};
const TAGS: Record<Slot, string[]> = {
  [GK.lower]: ['Strength'], [GK.power]: ['Power'], [GK.core]: ['Core'], [GK.mobility]: ['Mobility'], [GK.stability]: ['Balance', 'Strength'],
};
const SUMMARIES: Record<Slot, string[]> = {
  [GK.lower]: ['Light loads, 3 s lowering, 2–3 sets', 'Heavier, 3–4 sets of 8', 'Heavy sets of 6, more rest', 'Heavy lift + jump contrast pairs'],
  [GK.power]: ['Landing school, small jumps you stick', 'More jumps, still sticking landings', 'Full-effort jumps, full rest', 'Max effort, fewer reps, full rest'],
  [GK.core]: ['Core activation circuit, 3 rounds', 'Longer holds, more reps', 'Fast throws and chops, rotational power', 'Heavier ball and cable, 45 s planks'],
  [GK.mobility]: ['3 rounds, 40 s / 20 s, gentle range', '3 rounds, 45 s / 15 s, bigger range', '3 rounds with 2 s end-range pauses', '3 rounds, loaded Cossacks, full range'],
  [GK.stability]: ['Body weight, slow and steady', 'Add dumbbells', 'Heavier, bigger reaches and bounds', 'Heavy single-leg work, long bounds'],
};

// ---------- the five workouts, by level ----------
function blocks(slot: Slot, L: number): { blocks: BlockSpec[]; restBetweenBlocksSec: number } {
  const x = L - 1;
  const pick = <T,>(a: T[]) => a[x];
  switch (slot) {
    case GK.lower:
      if (L === 4) return { restBetweenBlocksSec: 75, blocks: [WARMUP_POWER,
        pair('Squat + jump', 3, r('goblet-squat', 5, 'Heavy, then 20 s later jump'), r('jump-squat', 3, 'Max height, stick each landing'), 90),
        pair('Split squat + lateral bound', 3, r('bulgarian-split-squat', 5, 'Heavy dumbbells'), r('lateral-bound-with-stick-landing', 3, 'Freeze 2 s'), 90),
        pair('RDL + broad jump', 3, r('barbell-romanian-deadlift', 5, 'Heavy, flat back'), r('broad-jump', 2, 'Max distance, stick it'), 90),
        sets('Reverse lunge', 2, r('reverse-lunge', 6, 'Dumbbells, drive up fast'), 60),
        sets('Calf raise', 2, r('single-leg-calf-raise', 10, 'Explode up, 3 s down'), 45),
        COOLDOWN_LEGS] };
      return { restBetweenBlocksSec: 60, blocks: [WARMUP_LEGS,
        sets('Bulgarian split squat', 3, r('bulgarian-split-squat', pick([8, 8, 6]), pick(['Body weight or light dumbbells · 3 s down', 'Dumbbells: last 2 reps hard', 'Heavy dumbbells · drive up fast'])), pick([75, 90, 105])),
        sets('Romanian deadlift', pick([3, 4, 3]), r('barbell-romanian-deadlift', pick([10, 8, 6]), pick(['Light bar · 3 s down, feel the hamstrings', 'Heavier than Level 1 · flat back', 'Heavy · flat back, hips drive through'])), pick([90, 90, 120])),
        sets('Goblet squat', 3, r('goblet-squat', pick([10, 8, 6]), pick(['3 s down, pause 1 s at the bottom', 'Heavier bell · 2 s down', 'Heaviest bell you can keep upright'])), pick([75, 90, 105])),
        sets('Reverse lunge', 2, r('reverse-lunge', pick([8, 8, 6]), pick(['Body weight', 'Hold dumbbells', 'Heavy dumbbells'])), pick([60, 60, 75])),
        sets('Calf raise', pick([2, 3, 3]), r('single-leg-calf-raise', pick([12, 12, 10]), pick(['1 s pause at the top', 'Hold a dumbbell', 'Hold a dumbbell · explode up'])), 45),
        COOLDOWN_LEGS] };
    case GK.power:
      return { restBetweenBlocksSec: 60, blocks: [WARMUP_POWER,
        sets('Jump squat', pick([3, 3, 4, 3]), r('jump-squat', pick([4, 5, 5, 4]), pick(['Small jumps · stick each landing 2 s', 'Higher · stick each landing', 'Max height · reset between jumps', 'Max height, or hold light dumbbells'])), pick([60, 60, 60, 90])),
        sets('Broad jump', pick([3, 3, 4, 4]), r('broad-jump', pick([3, 3, 3, 3]), pick(['Half effort · hold the landing 2 s', 'Three-quarter effort · stick it', 'Max distance · stick it', 'Max distance · beat your test'])), pick([60, 75, 75, 90])),
        sets('Single-leg bounds', pick([2, 3, 3, 3]), r('single-leg-bounds', pick([3, 3, 4, 5]), pick(['3 short bounds per leg', 'Short bounds, quiet landings', '4 bounds, push for distance', '5 long bounds per leg'])), pick([60, 60, 75, 75])),
        sets('Box jump', pick([3, 3, 3, 3]), r('box-jump', pick([4, 4, 4, 3]), pick(['Low box · step down', 'Mid box · step down', 'Higher box · step down', 'Highest box you land softly on'])), pick([60, 60, 75, 90])),
        sets('Lateral bound', pick([2, 3, 3, 3]), r('lateral-bound-with-stick-landing', pick([4, 4, 5, 5]), pick(['Short bounds · freeze 2 s', 'Further · freeze 2 s', 'Far · freeze 2 s', 'As far as you can still freeze'])), pick([45, 45, 60, 60])),
        COOLDOWN_LEGS] };
    case GK.core:
      return { restBetweenBlocksSec: 60, blocks: [WARMUP_CORE,
        circuit('Core circuit', 3, [
          r('medicine-ball-rotational-throw', pick([6, 8, 8, 8]), pick(['Light ball (2–3 kg) · smooth turn', '3–4 kg ball', 'Throw as hard as you can', '4–6 kg ball · max power'])),
          r('cable-woodchopper', pick([8, 10, 10, 8]), pick(['Light · slow both ways', 'Moderate · 2 s back', 'Fast down, slow up', 'Heavier · fast down, slow up'])),
          r('pallof-press', pick([8, 10, 10, 8]), pick(['Hold 2 s arms out', 'Hold 2 s arms out', 'Hold 3 s arms out', 'Heavier · hold 3 s'])),
          t('side-plank', pick([20, 30, 40, 45]), pick(['Knees down if needed', undefined, undefined, 'Top leg lifted if you can'])),
          r('dead-bug', pick([6, 8, 10, 8]), pick(['Back flat · 3 s reach', '3 s reach', 'Slow, full reach', 'Hold a light plate overhead'])),
        ], 20, 75),
        COOLDOWN_CORE] };
    case GK.mobility:
      return { restBetweenBlocksSec: 30, blocks: [WARMUP_MOBILITY,
        circuit('Hip mobility', 3, [
          t('90-90-hip-switch', pick([40, 45, 45, 50]), pick(['Hands behind for support', 'Hands free if you can', 'Pause 2 s on each side', 'Hands free, chest tall'])),
          r('worlds-greatest-stretch', pick([3, 4, 4, 4]), pick([undefined, undefined, 'Pause 2 s at the top', 'Pause 2 s at the top'])),
          t('leg-swings', pick([25, 30, 30, 30]), 'Front to back · grow the range'),
          t('lateral-leg-swing', pick([25, 30, 30, 30]), 'Side to side'),
          r('cossack-squat', pick([5, 6, 6, 6]), pick(['Hold a support if needed', 'Go a little deeper', 'Pause 2 s at the bottom', 'Hold a light kettlebell at your chest'])),
        ], pick([20, 15, 15, 15]), 60),
        COOLDOWN_MOBILITY] };
    case GK.stability:
      return { restBetweenBlocksSec: 45, blocks: [WARMUP_LEGS,
        sets('Single-leg RDL', 3, r('single-leg-romanian-deadlift', pick([8, 8, 6, 6]), pick(['Body weight · touch a wall if needed', 'Hold a dumbbell', 'Heavier dumbbell', 'Heavy · slow down'])), pick([45, 45, 60, 60])),
        sets('Balance with reach', 3, r('single-leg-balance-with-reach', pick([4, 5, 6, 6]), pick(['Forward, side, back = 1 rep', 'Reach a little further', 'Reach as far as you control', 'On a cushion, or eyes closed between reaches'])), 30),
        sets('Calf raise', 2, r('single-leg-calf-raise', pick([12, 12, 10, 12]), pick(['Slow, full range', 'Hold a dumbbell', 'Explode up, 3 s down', 'Heavier dumbbell'])), 45),
        sets('Bulgarian split squat', pick([2, 3, 3, 3]), r('bulgarian-split-squat', pick([8, 8, 6, 5]), pick(['Body weight', 'Dumbbells', 'Heavier dumbbells', 'Heavy'])), pick([60, 60, 75, 75])),
        sets('Lateral bound', pick([2, 3, 3, 3]), r('lateral-bound-with-stick-landing', pick([4, 4, 5, 5]), pick(['Small bounds · freeze 2 s', 'Freeze 2 s', 'Bound further · freeze 2 s', 'Long bounds · freeze 2 s'])), 45),
        COOLDOWN_LEGS] };
  }
}

export function goalKickWorkout(templateKey: string, level: number): TemplateDef {
  const slot = templateKey as Slot;
  const L = Math.min(4, Math.max(1, Math.round(level)));
  const b = blocks(slot, L);
  return {
    key: templateKey, name: SLOT_NAMES[slot], tags: TAGS[slot], folder: GK_FOLDER, getReadySec: 20,
    summary: `${LEVEL_NAMES[L - 1]} · ${SUMMARIES[slot][L - 1]}`,
    restBetweenBlocksSec: b.restBetweenBlocksSec,
    blocks: b.blocks.map((s) => (s.kind ? s : { ...s, name: `L${L} · ${s.name}` })),
  };
}

const LEVELS: ProgrammeLevel[] = [
  { n: 1, name: LEVEL_NAMES[0], fromWeek: 1, toWeek: 2,
    focus: ['Basic lower-body strength', 'Core activation', 'Hip mobility', 'Balance', 'Controlled movement patterns'],
    perWeek: { [GK.lower]: 1, [GK.stability]: 1, [GK.core]: 1, [GK.mobility]: 1, [GK.power]: 0 } },
  { n: 2, name: LEVEL_NAMES[1], fromWeek: 3, toWeek: 4,
    focus: ['Progressive lower-body resistance', 'Unilateral strength', 'Posterior chain', 'Better core stability'],
    perWeek: { [GK.lower]: 1, [GK.stability]: 1, [GK.core]: 1, [GK.mobility]: 1, [GK.power]: 0 } },
  { n: 3, name: LEVEL_NAMES[2], fromWeek: 5, toWeek: 6,
    focus: ['Plyometrics', 'Explosive leg movements', 'Rotational power', 'Dynamic stability'],
    perWeek: { [GK.power]: 1, [GK.stability]: 1, [GK.core]: 1, [GK.mobility]: 1, [GK.lower]: 0 } },
  { n: 4, name: LEVEL_NAMES[3], fromWeek: 7, toWeek: 8,
    focus: ['Strength + explosiveness combined', 'Keep the mobility', 'Unilateral control', 'Repeatable, high-quality movement'],
    perWeek: { [GK.lower]: 1, [GK.power]: 1, [GK.core]: 1, [GK.mobility]: 1, [GK.stability]: 0 } },
];

export const GOAL_KICK_PROGRAMME: Programme = {
  key: 'goal-kick',
  weeks: 8,
  slots: (Object.values(GK) as Slot[]).map((templateKey) => ({ templateKey, name: SLOT_NAMES[templateKey] })),
  levels: LEVELS,
  testWeeks: [0, 4, 8],
  workout: goalKickWorkout,
  tests: [
    { key: 'broad-jump', name: 'Standing broad jump', measures: 'Explosive horizontal power', kind: 'number', unit: 'cm', exerciseId: 'ex_broad-jump',
      how: 'Toes behind a line, jump forward with both feet and stick the landing. Measure to the back of the nearest heel. Best of 3, 60 s rest.' },
    { key: 'sl-balance', name: 'Single-leg balance, eyes closed', measures: 'Stability', kind: 'number', unit: 's', sides: true, max: 60, exerciseId: 'ex_single-leg-balance-eyes-closed',
      how: 'Barefoot, hands on hips, lift one foot and close your eyes. Stop the clock when the foot touches down, the standing foot moves or the hands leave the hips. Best of 2, max 60 s.' },
    { key: 'sl-calf', name: 'Single-leg calf raises', measures: 'Ankle and calf endurance', kind: 'number', unit: 'reps', sides: true, exerciseId: 'ex_single-leg-calf-raise',
      how: 'On a step, one hand on a wall for balance only. Full range, about 1 rep every 2 s, until you can no longer reach full height.' },
    { key: 'side-plank', name: 'Side plank hold', measures: 'Lateral core endurance', kind: 'number', unit: 's', sides: true, exerciseId: 'ex_side-plank',
      how: 'Forearm side plank, feet stacked. Stop when the hips drop or you lose the straight line.' },
    { key: 'hip-aslr', name: 'Hip mobility: active straight-leg raise', measures: 'Hip flexion range with control', kind: 'number', unit: '°', sides: true, max: 120,
      how: 'Lie on your back, legs straight. Lift one straight leg as high as you can while the other leg stays flat and both knees stay straight. Measure the angle of the raised leg with a phone level on the shin (90° = vertical).' },
    { key: 'goblet-squat', name: 'Goblet squat: best set', measures: 'Lower-body strength', kind: 'load', unit: 'kg', exerciseId: 'ex_goblet-squat',
      how: 'Heaviest set of 5–8 good reps. Compared by estimated 1-rep max.' },
    { key: 'bulgarian-split-squat', name: 'Bulgarian split squat: best set', measures: 'Single-leg strength', kind: 'load', unit: 'kg', exerciseId: 'ex_bulgarian-split-squat',
      how: 'Total dumbbell weight for 5–8 good reps on your weaker leg. Compared by estimated 1-rep max.' },
    { key: 'rdl', name: 'Romanian deadlift: best set', measures: 'Posterior-chain strength', kind: 'load', unit: 'kg', exerciseId: 'ex_barbell-romanian-deadlift',
      how: 'Heaviest set of 5–8 reps with a flat back. Compared by estimated 1-rep max.' },
  ],
  schedule: [
    '4 sessions a week: 2 lower-body strength or power, 1 core, 1 mobility. Each session starts with its own warm-up.',
    'Keep at least 48 hours between the two leg sessions, and never do jumps on legs that are still sore.',
    'Match on Saturday? Legs on Monday (MD-5) and Wednesday (MD-3), core on Thursday (MD-2), mobility on Sunday (MD+1) or Friday (MD-1).',
    'No heavy legs or jumps the day before or after a match. On a two-match week, keep core and mobility and do one leg session.',
    'Team training counts as load: put the gym legs session on a light team day, not after the hardest one.',
    'Stop any set when form slips. Add weight only when every rep looks like the first.',
  ],
};
