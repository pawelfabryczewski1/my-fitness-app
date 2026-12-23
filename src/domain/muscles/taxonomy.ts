// The muscle groups of the training map. Exercises store fine muscle keys (types.ts MUSCLES); a group holds one or
// more of them. To add a group: a key in MUSCLES, an entry here, and a shape in features/muscles/bodyShapes.ts
// (without a shape it still works everywhere else and shows in the list).
import { categoryValue } from '../categories';
import type { Category, Exercise, MuscleKey } from '../types';

export type MuscleRegion = 'upper' | 'core' | 'lower' | 'other';
export type BodyView = 'front' | 'back';
export interface MuscleGroupDef {
  key: string;
  name: string;
  /** Everyday or anatomical name beside it, also found by search. */
  aka: string;
  region: MuscleRegion;
  muscles: MuscleKey[];
  description: string;
  /** What it does in the body. */
  action: string;
  /** Where it is drawn, the clearest view first. */
  views: BodyView[];
  /** Has a left and a right side that can be trained one at a time. */
  sided: boolean;
}

const g = (key: string, name: string, aka: string, region: MuscleRegion, views: BodyView[], description: string, action: string, muscles: MuscleKey[] = [key], sided = true): MuscleGroupDef =>
  ({ key, name, aka, region, views, description, action, muscles, sided });

export const MUSCLE_MAP: MuscleGroupDef[] = [
  g('chest', 'Chest', 'Pectorals', 'upper', ['front'], 'The large muscles across the front of the ribcage.', 'Bring the arms forward and across the body, as in a push or a hug.'),
  g('shoulders', 'Shoulders', 'Deltoids', 'upper', ['front', 'back'], 'The cap of the shoulder, with a front, a side and a rear part.', 'Lift the arm forwards, sideways and backwards.', ['frontDelts', 'sideDelts', 'rearDelts']),
  g('biceps', 'Biceps', 'Front of the upper arm', 'upper', ['front'], 'The two-headed muscle on the front of the upper arm.', 'Bends the elbow and turns the palm up.'),
  g('triceps', 'Triceps', 'Back of the upper arm', 'upper', ['back', 'front'], 'The three-headed muscle that makes up most of the upper arm.', 'Straightens the elbow; its long head also helps to pull the arm back.'),
  g('forearms', 'Forearms', 'Wrist and finger muscles', 'upper', ['front', 'back'], 'Many thin muscles between the elbow and the hand.', 'Close the hand, hold on to things, and bend and extend the wrist.'),
  g('upperBack', 'Upper back', 'Rhomboids and shoulder-blade muscles', 'upper', ['back'], 'The muscles around and between the shoulder blades.', 'Draw the shoulder blades back and steady them when you row or pull.'),
  g('traps', 'Trapezius', 'Traps', 'upper', ['back', 'front'], 'A wide diamond from the neck to the middle of the back.', 'Lifts, draws back and turns the shoulder blades, and supports the neck.'),
  g('lats', 'Latissimus dorsi', 'Lats', 'upper', ['back'], 'The broad muscles down the sides of the back.', 'Pull the arms down and back, as in a pull-up.'),
  g('abs', 'Rectus abdominis', 'Abs, six-pack', 'core', ['front'], 'The long muscle down the front of the belly.', 'Bends the trunk forward and stops the lower back from arching.', ['abs'], false),
  g('obliques', 'Obliques', 'Side abs', 'core', ['front', 'back'], 'Two layers of muscle on each side of the waist.', 'Turn and bend the trunk sideways, and resist being turned.'),
  g('transverse', 'Transverse abdominis', 'Deep abs, TVA', 'core', ['front'], 'The deepest belly muscle. It wraps around the waist like a belt, under the abs and obliques.', 'Draws the belly in and helps to keep the trunk steady.', ['transverse'], false),
  g('lowerBack', 'Lower back', 'Erector spinae', 'core', ['back'], 'The muscles on both sides of the lower spine.', 'Straighten the back and keep it steady when you bend and lift.'),
  g('glutes', 'Glutes', 'Gluteus maximus', 'lower', ['back'], 'The buttocks, the largest muscles of the body.', 'Drive the hips forward: standing up, climbing, running and jumping.'),
  g('hipFlexors', 'Hip flexors', 'Iliopsoas and sartorius', 'lower', ['front'], 'The muscles across the front of the hip.', 'Lift the knee towards the chest.'),
  g('adductors', 'Adductors', 'Inner thighs', 'lower', ['front', 'back'], 'The muscles on the inside of the thigh.', 'Pull the legs together and steady the hips on one leg.'),
  g('abductors', 'Abductors', 'Outer hips, gluteus medius', 'lower', ['back', 'front'], 'The muscles on the outside of the hip.', 'Move the leg out to the side and keep the pelvis level when you walk or run.'),
  g('quads', 'Quadriceps', 'Quads', 'lower', ['front', 'back'], 'The four muscles on the front of the thigh.', 'Straighten the knee; one of them also lifts the thigh.'),
  g('hamstrings', 'Hamstrings', 'Back of the thighs', 'lower', ['back'], 'The three muscles on the back of the thigh.', 'Bend the knee and drive the hip back.'),
  g('calves', 'Calves', 'Gastrocnemius and soleus', 'lower', ['back', 'front'], 'The muscles on the back of the lower leg.', 'Push the foot down: walking, running and jumping.'),
  g('tibialis', 'Tibialis anterior', 'Shins', 'lower', ['front'], 'The muscle along the shin.', 'Lifts the foot towards the shin and controls it as it lands.'),
];

export const REGIONS: MuscleRegion[] = ['upper', 'core', 'lower', 'other'];

/** The map's groups, then muscles added in Settings. Those have no place on the drawing. */
export function muscleGroups(categories: Category[] = []): MuscleGroupDef[] {
  const known = new Set(MUSCLE_MAP.flatMap((x) => x.muscles));
  const own = categories.filter((c) => c.group === 'muscle' && c.isCustom && !c.deletedAt && !known.has(categoryValue(c)));
  return [...MUSCLE_MAP, ...own.map((c) => g(categoryValue(c), c.label, '', 'other', [], '', '', [categoryValue(c)], false))];
}

export type Role = 'primary' | 'secondary';
/** A set counts in full for the main muscles of its exercise and half for muscles that help. */
export const WEIGHT: Record<Role, number> = { primary: 1, secondary: 0.5 };
/** Primary wins when an exercise trains one part of a group mainly and another part a little. */
export function roleOf(e: Pick<Exercise, 'primaryMuscles' | 'secondaryMuscles'>, group: MuscleGroupDef): Role | undefined {
  if (e.primaryMuscles.some((m) => group.muscles.includes(m))) return 'primary';
  return e.secondaryMuscles.some((m) => group.muscles.includes(m)) ? 'secondary' : undefined;
}

const MOBILITY = ['mobility', 'stretches', 'foamRoll', 'cooldown', 'splits'];
const TRAINING = ['strength', 'hypertrophy', 'isometric', 'abs', 'cardio', 'hiit', 'plyometric', 'jumps'];
/** Stretches, foam rolling and mobility drills: they reach a muscle without training it. Read from the exercise's own types. */
export const isMobility = (e: Pick<Exercise, 'categoryKeys'>) =>
  e.categoryKeys.some((k) => MOBILITY.includes(k)) && !e.categoryKeys.some((k) => TRAINING.includes(k));

const plain = (s: string) => s.toLowerCase().replace(/[^a-z0-9 ]/g, ' ');
/** Every word must start a word of the name, the other name or the description. */
export function findGroups(groups: MuscleGroupDef[], query: string): MuscleGroupDef[] {
  const words = plain(query).split(' ').filter(Boolean);
  if (!words.length) return groups;
  const hit = (text: string) => { const have = plain(text).split(' '); return words.every((w) => have.some((h) => h.startsWith(w))); };
  const byName = groups.filter((x) => hit(`${x.name} ${x.aka}`));
  return byName.length ? byName : groups.filter((x) => hit(`${x.name} ${x.aka} ${x.description}`));
}
