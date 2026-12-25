import { MUSCLES, type CategoryGroup } from '../../domain/types';
import { MUSCLE_LABELS } from '../../ui/labels';
import { categoryKey } from '../../domain/categories';

export interface CategorySeed {
  group: CategoryGroup;
  key: string;
  label: string;
}

export const BODY_REGIONS: CategorySeed[] = [
  { group: 'bodyRegion', key: 'chest', label: 'Chest' },
  { group: 'bodyRegion', key: 'back', label: 'Back' },
  { group: 'bodyRegion', key: 'shoulders', label: 'Shoulders' },
  { group: 'bodyRegion', key: 'biceps', label: 'Biceps' },
  { group: 'bodyRegion', key: 'triceps', label: 'Triceps' },
  { group: 'bodyRegion', key: 'forearms', label: 'Forearms' },
  { group: 'bodyRegion', key: 'core', label: 'Core / Abs' },
  { group: 'bodyRegion', key: 'glutes', label: 'Glutes' },
  { group: 'bodyRegion', key: 'quads', label: 'Quads' },
  { group: 'bodyRegion', key: 'hamstrings', label: 'Hamstrings' },
  { group: 'bodyRegion', key: 'calves', label: 'Calves' },
  { group: 'bodyRegion', key: 'fullBody', label: 'Full Body' },
];

export const TYPES: CategorySeed[] = [
  { group: 'type', key: 'strength', label: 'Strength' },
  { group: 'type', key: 'hypertrophy', label: 'Hypertrophy' },
  { group: 'type', key: 'cardio', label: 'Cardio / Conditioning' },
  { group: 'type', key: 'running', label: 'Walking & running' },
  { group: 'type', key: 'hiit', label: 'HIIT' },
  { group: 'type', key: 'pushups', label: 'Push-ups' },
  { group: 'type', key: 'crunches', label: 'Crunches' },
  { group: 'type', key: 'lunges', label: 'Lunges' },
  { group: 'type', key: 'situps', label: 'Sit-ups' },
  { group: 'type', key: 'planks', label: 'Planks' },
  { group: 'type', key: 'holds', label: 'Holds' },
  { group: 'type', key: 'squats', label: 'Squats' },
  { group: 'type', key: 'jumps', label: 'Jumps' },
  { group: 'type', key: 'cardioMoves', label: 'Cardio moves' },
  { group: 'type', key: 'abs', label: 'Abs' },
  { group: 'type', key: 'isometric', label: 'Isometric' },
  { group: 'type', key: 'explosiveHiit', label: 'Explosive HIIT' },
  { group: 'type', key: 'transitions', label: 'Cardio transitions' },
  { group: 'type', key: 'bands', label: 'Resistance bands' },
  { group: 'type', key: 'dumbbells', label: 'Dumbbells' },
  { group: 'type', key: 'kettlebells', label: 'Kettlebells' },
  { group: 'type', key: 'splits', label: 'Split prep' },
  { group: 'type', key: 'stretches', label: 'Stretches' },
  { group: 'type', key: 'trxMoves', label: 'TRX / suspension' },
  { group: 'type', key: 'gymBall', label: 'Gym ball' },
  { group: 'type', key: 'foamRoll', label: 'Foam rolling' },
  { group: 'type', key: 'fastFeet', label: 'Fast feet' },
  { group: 'type', key: 'ladder', label: 'Agility ladder' },
  { group: 'type', key: 'mobilitySets', label: 'Mobility sets' },
  { group: 'type', key: 'plyometric', label: 'Plyometric' },
  { group: 'type', key: 'mobility', label: 'Mobility / Stretching' },
  { group: 'type', key: 'warmup', label: 'Warm-up' },
  { group: 'type', key: 'cooldown', label: 'Cool-down' },
];

const MUSCLE_SEEDS: CategorySeed[] = MUSCLES.map((m) => ({ group: 'muscle', key: categoryKey('muscle', m), label: MUSCLE_LABELS[m] }));

export const CATEGORY_SEEDS: CategorySeed[] = [...BODY_REGIONS, ...TYPES, ...MUSCLE_SEEDS];

export interface EquipmentSeed {
  key: string;
  label: string;
  icon: string;
}

// Pawel's gym: everything on by default; editable in Settings.
export const EQUIPMENT_SEEDS: EquipmentSeed[] = [
  { key: 'bodyweight', label: 'Bodyweight', icon: 'BW' },
  { key: 'dumbbell', label: 'Dumbbell', icon: 'DB' },
  { key: 'barbell', label: 'Barbell', icon: 'BB' },
  { key: 'plates', label: 'Weight plates', icon: 'PL' },
  { key: 'kettlebell', label: 'Kettlebell', icon: 'KB' },
  { key: 'cable', label: 'Cable', icon: 'CB' },
  { key: 'machine', label: 'Machine', icon: 'MC' },
  { key: 'band', label: 'Resistance band', icon: 'RB' },
  { key: 'pullupBar', label: 'Pull-up bar', icon: 'PB' },
  { key: 'bench', label: 'Bench', icon: 'BN' },
  { key: 'box', label: 'Box', icon: 'BX' },
  { key: 'medball', label: 'Medicine ball', icon: 'MB' },
  { key: 'ball', label: 'Ball', icon: 'BA' },
  { key: 'trx', label: 'TRX', icon: 'TX' },
  { key: 'stabilityBall', label: 'Stability ball', icon: 'SB' },
  { key: 'jumpRope', label: 'Jump rope', icon: 'JR' },
  { key: 'abWheel', label: 'Ab wheel', icon: 'AW' },
  { key: 'foamRoller', label: 'Foam roller', icon: 'FR' },
  { key: 'agilityLadder', label: 'Agility ladder', icon: 'AL' },
  { key: 'sliders', label: 'Sliders / towel', icon: 'SL' },
  { key: 'ankleWeights', label: 'Ankle weights', icon: 'AN' },
  { key: 'cardioMachine', label: 'Rower / Bike / Treadmill', icon: 'CM' },
];
