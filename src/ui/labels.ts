import type { Muscle } from '../domain/types';

const MUSCLE_LABELS: Record<Muscle, string> = {
  chest: 'Chest', upperBack: 'Upper back', lats: 'Lats', traps: 'Traps', frontDelts: 'Front delts',
  sideDelts: 'Side delts', rearDelts: 'Rear delts', biceps: 'Biceps', triceps: 'Triceps', forearms: 'Forearms',
  abs: 'Abs', obliques: 'Obliques', lowerBack: 'Lower back', glutes: 'Glutes', quads: 'Quads',
  hamstrings: 'Hamstrings', adductors: 'Adductors', abductors: 'Abductors', calves: 'Calves', hipFlexors: 'Hip flexors',
};
export const muscleLabel = (m: Muscle) => MUSCLE_LABELS[m] ?? m;
