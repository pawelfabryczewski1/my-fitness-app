import type { Muscle } from '../../../domain/types';
import type { ExerciseSeed } from './build';

/**
 * Two muscles the library had no entry for until seed v29. They are added only where there is a stated reason,
 * never by guessing from an exercise's name:
 *
 * Transverse abdominis: positions in which its activity or thickening was measured, and direct variants of them.
 * - main: dead bug (thickest of five trunk exercises on ultrasound, PMC10443248) and the plank with opposite arm
 *   and leg lifted (highest of eleven exercises with wire electrodes, Okubo et al. 2010, PMID 21041966);
 * - also works: front plank, side plank and the four-point arm and leg lift, from the same two studies.
 * Tibialis anterior: it lifts the foot, so it is a main muscle of the ankle circles; on one leg it is one of the
 * ankle muscles that keep you upright, so it also works there. The library has no loaded exercise for it yet.
 */
const ids = (s: string) => s.split(/\s+/).filter(Boolean).map((x) => `ex_${x}`);
const ADDED: { muscle: Muscle; main: string[]; also: string[] }[] = [
  {
    muscle: 'transverse',
    main: ids('dead-bug dead-bug-hold banded-dead-bug superman-plank-hold'),
    also: ids(`plank high-plank knee-plank kneeling-high-plank rkc-plank weighted-plank extended-plank single-leg-plank plank-with-leg-raise plank-with-arm-raise
      plank-reach-out plank-shoulder-tap trx-plank gym-ball-plank-hold side-plank knee-side-plank star-side-plank side-plank-with-hip-dips side-plank-with-leg-raise
      side-plank-clamshell trx-side-plank banded-side-plank-row copenhagen-plank bird-dog bird-dog-to-knee-reach`),
  },
  {
    muscle: 'tibialis',
    main: ids('ankle-circles ankle-cars'),
    also: ids('single-leg-balance-hold single-leg-balance-eyes-closed single-leg-balance-with-reach wall-supported-single-leg-balance'),
  },
];
export const DEEP_MUSCLE_IDS = ADDED.flatMap((a) => [...a.main, ...a.also]);

export const withDeepMuscles = (e: ExerciseSeed): ExerciseSeed =>
  ADDED.reduce((x, a) => (a.main.includes(x.id) ? { ...x, primaryMuscles: [...x.primaryMuscles, a.muscle] } : a.also.includes(x.id) ? { ...x, secondaryMuscles: [...x.secondaryMuscles, a.muscle] } : x), e);
