import type { Difficulty, Exercise, ExerciseMode, Muscle } from '../../../domain/types';

/**
 * Seed exercises are written in a compact form so the list stays readable
 * and easy to grow to 500+. Each call to `e()` becomes one Exercise record.
 *
 *   e(name, aliases, categories, muscles, equipment, difficulty, mode, unilateral,
 *     steps, cues, mistakes)
 *
 * - aliases:    'kb squat;goblet'             (';' separated, may be '')
 * - categories: 'quads glutes|strength'       (body regions | types)
 * - muscles:    'quads glutes|adductors abs'  (primary | secondary)
 * - equipment:  'kettlebell bench'            (all required)
 * - difficulty: 'b' | 'i' | 'a'
 * - mode:       't40' (40 seconds) or 'r12' (12 reps)
 * - unilateral: 1 if the exercise is done per side
 * - steps, cues, mistakes: ';' separated sentences
 */
export type ExerciseSeed = Omit<Exercise, 'createdAt' | 'updatedAt' | 'isFavorite' | 'lastUsedAt'>;

const DIFF: Record<string, Difficulty> = { b: 'beginner', i: 'intermediate', a: 'advanced' };

export function slugify(name: string): string {
  return name
    .toLowerCase()
    .replace(/['’]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

const split = (s: string, sep: string | RegExp) =>
  s
    .split(sep)
    .map((x) => x.trim())
    .filter(Boolean);

export function e(
  name: string,
  aliases: string,
  categories: string,
  muscles: string,
  equipment: string,
  difficulty: 'b' | 'i' | 'a',
  mode: string,
  unilateral: 0 | 1,
  steps: string,
  cues: string,
  mistakes: string,
): ExerciseSeed {
  const [regions = '', types = ''] = categories.split('|');
  const [primary = '', secondary = ''] = muscles.split('|');
  const defaultMode: ExerciseMode = mode.startsWith('t') ? 'time' : 'reps';
  const amount = Number(mode.slice(1));
  const slug = slugify(name);
  return {
    id: `ex_${slug}`,
    name,
    aliases: split(aliases, ';'),
    categoryKeys: [...split(regions, /\s+/), ...split(types, /\s+/)],
    primaryMuscles: split(primary, /\s+/) as Muscle[],
    secondaryMuscles: split(secondary, /\s+/) as Muscle[],
    equipmentKeys: split(equipment, /\s+/),
    difficulty: DIFF[difficulty],
    defaultMode,
    defaultDurationSec: defaultMode === 'time' ? amount : undefined,
    defaultReps: defaultMode === 'reps' ? amount : undefined,
    isUnilateral: unilateral === 1,
    instructions: split(steps, ';'),
    formCues: split(cues, ';'),
    commonMistakes: split(mistakes, ';'),
    media: [{ kind: 'rig', animationId: slug }],
    isCustom: false,
  };
}
