import type { ExerciseSeed } from '../exercises';
import { EQUIPMENT_SEEDS } from '../taxonomy';
import { MUSCLE_LABELS } from '../../../ui/labels';
import type { Muscle } from '../../../domain/types';
import { familyOf } from './families';
import { SUMMARIES } from './summaries';

/**
 * Summary for a built-in exercise: the hand-written one from summaries.ts, or one
 * composed from the exercise's own data (movement family, kit, muscles, types).
 */
const NOUN: Record<string, string> = {
  foamRoll: 'foam-rolling drill', stretch: 'stretch', plank: 'plank hold', hold: 'isometric hold',
  ladder: 'footwork drill', plyo: 'plyometric move', swing: 'explosive hip-power lift', antiRotation: 'anti-rotation core exercise',
  hinge: 'hip-hinge exercise', squat: 'leg exercise', overhead: 'overhead press', raise: 'isolation exercise',
  push: 'pushing exercise', pull: 'pulling exercise', core: 'core exercise', calf: 'calf exercise',
  cardio: 'cardio move', mobility: 'mobility drill', joint: 'mobility drill', legCurl: 'hamstring exercise', arm: 'arm exercise',
};
const KIT: Record<string, string> = Object.fromEntries(EQUIPMENT_SEEDS.map((e) => [e.key, e.label.toLowerCase()]));
const muscle = (m: string) => (MUSCLE_LABELS[m as Muscle] ?? m).toLowerCase();

function list(xs: string[]): string {
  if (xs.length <= 1) return xs.join('');
  return `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`;
}

const article = (w: string) => (/^[aeiou]/i.test(w) ? 'An' : 'A');

export function composeSummary(s: ExerciseSeed): string {
  const fam = familyOf(s) ?? 'other';
  const noun = NOUN[fam] ?? 'exercise';
  // Kit only for loaded strength work ("A kettlebell leg exercise"); stretches, drills and holds just say what they are.
  const kit = s.equipmentKeys.filter((k) => k !== 'bodyweight').map((k) => KIT[k] ?? k);
  const named = kit.find((k) => s.name.toLowerCase().includes(k.split(' ')[0])) ?? kit[0];
  const loaded = ['hinge', 'squat', 'overhead', 'raise', 'push', 'pull', 'core', 'calf', 'swing', 'antiRotation', 'legCurl', 'arm'].includes(fam);
  const how = loaded ? (named ?? 'bodyweight') : '';
  const primary = s.primaryMuscles.map(muscle);
  const secondary = s.secondaryMuscles.map(muscle).filter((m) => !primary.includes(m));
  const target = fam === 'stretch' || fam === 'foamRoll' || fam === 'mobility' || fam === 'joint'
    ? `that loosens your ${list(primary)}`
    : fam === 'cardio' || fam === 'ladder'
      ? `that raises your heart rate and works your ${list(primary)}`
      : `that works your ${list(primary)}`;
  const head = how ? `${how} ${noun}` : noun;
  const first = `${article(head)} ${head} ${primary.length ? target : 'for the whole body'}${secondary.length ? `, with help from your ${list(secondary.slice(0, 3))}` : ''}.`;
  const has = (k: string) => s.categoryKeys.includes(k);
  const extra = [
    s.isUnilateral ? 'Done one side at a time, so it also evens out left-right differences.' : '',
    has('explosiveHiit') || (has('hiit') && fam === 'plyo') ? 'Builds power and conditioning in HIIT circuits.' : '',
    has('warmup') && !has('cooldown') ? 'Works well in a warm-up.' : '',
    has('cooldown') && !has('warmup') ? 'Works well to cool down.' : '',
    s.difficulty === 'advanced' ? 'An advanced move: master the easier version first.' : '',
  ].filter(Boolean);
  return [first, extra[0]].filter(Boolean).join(' ');
}

export function summaryFor(s: ExerciseSeed): string {
  return SUMMARIES[s.id] ?? composeSummary(s);
}
