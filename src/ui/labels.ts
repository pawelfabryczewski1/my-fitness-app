import type { Muscle, MuscleKey } from '../domain/types';

export const MUSCLE_LABELS: Record<Muscle, string> = {
  chest: 'Chest', upperBack: 'Upper back', lats: 'Lats', traps: 'Traps', frontDelts: 'Front delts',
  sideDelts: 'Side delts', rearDelts: 'Rear delts', biceps: 'Biceps', triceps: 'Triceps', forearms: 'Forearms',
  abs: 'Abs', obliques: 'Obliques', lowerBack: 'Lower back', glutes: 'Glutes', quads: 'Quads',
  hamstrings: 'Hamstrings', adductors: 'Adductors', abductors: 'Abductors', calves: 'Calves', hipFlexors: 'Hip flexors',
  transverse: 'Transverse abdominis', tibialis: 'Tibialis anterior',
};
let custom = new Map<string, string>();
/** Labels you renamed or added in Settings win over the built-in ones. */
export const setMuscleLabels = (m: Map<string, string>) => { custom = m; };
export const muscleLabel = (m: MuscleKey) => custom.get(m) ?? MUSCLE_LABELS[m as Muscle] ?? m;
