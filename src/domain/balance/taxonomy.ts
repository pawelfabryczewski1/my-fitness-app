// The six training dimensions and what belongs to them. Every exercise gets one main dimension and any number of
// others it also trains, worked out from its own types, body regions, equipment and name. Nothing is stored, so new
// exercises (yours too) are classified the moment they exist, and a changed rule applies everywhere at once.
import type { Exercise } from '../types';

export const DIMENSIONS = ['strength', 'mobility', 'speed', 'balance', 'flexibility', 'cardio'] as const;
export type Dimension = (typeof DIMENSIONS)[number];

export const AREAS_OF = {
  strength: ['maxStrength', 'enduranceStrength', 'lowerStrength', 'upperStrength', 'coreStrength', 'functionalStrength'],
  mobility: ['hipMobility', 'ankleMobility', 'shoulderMobility', 'thoracicMobility', 'dynamicMobility', 'jointRange'],
  speed: ['acceleration', 'maxSpeed', 'fastFeet', 'reaction', 'changeOfDirection', 'agility'],
  balance: ['staticBalance', 'dynamicBalance', 'singleLeg', 'coordination', 'stability'],
  flexibility: ['staticStretch', 'dynamicStretch', 'activeFlexibility', 'passiveFlexibility', 'splitsTraining'],
  cardio: ['aerobic', 'anaerobic', 'intervals', 'highIntensity', 'continuous'],
} as const satisfies Record<Dimension, readonly string[]>;
export type TrainingArea = (typeof AREAS_OF)[Dimension][number];

const DIMENSION_OF = new Map<TrainingArea, Dimension>(DIMENSIONS.flatMap((d) => AREAS_OF[d].map((a) => [a as TrainingArea, d] as const)));
export const dimensionOf = (a: TrainingArea): Dimension => DIMENSION_OF.get(a)!;

export interface Classification {
  /** The one dimension it trains first and foremost. */
  main: Dimension;
  /** Other dimensions it also trains. */
  also: Dimension[];
  /** What it is mainly for, all within `main`; the clearest first. */
  primary: TrainingArea[];
  /** What it trains besides, in any dimension. */
  secondary: TrainingArea[];
}
export type Classifiable = Pick<Exercise, 'name' | 'categoryKeys' | 'equipmentKeys'> & Partial<Pick<Exercise, 'isUnilateral'>>;

// ---------- the rules ----------
/** What a type says about the dimension. An exercise's types are in order of importance, so the first one listed here decides. */
const BY_TYPE: Record<string, Dimension> = {
  strength: 'strength', hypertrophy: 'strength', isometric: 'strength', holds: 'strength', abs: 'strength', planks: 'strength', crunches: 'strength', situps: 'strength',
  squats: 'strength', lunges: 'strength', pushups: 'strength', bands: 'strength', dumbbells: 'strength', kettlebells: 'strength', trxMoves: 'strength', gymBall: 'strength',
  mobility: 'mobility', mobilitySets: 'mobility', foamRoll: 'mobility', stretches: 'flexibility', splits: 'flexibility',
  cardio: 'cardio', cardioMoves: 'cardio', hiit: 'cardio', explosiveHiit: 'cardio', transitions: 'cardio', plyometric: 'speed', jumps: 'speed', fastFeet: 'speed', ladder: 'speed',
};
/** Weaker hints, used only when nothing above says more. */
const FALLBACK: Record<string, Dimension> = { warmup: 'mobility', cooldown: 'flexibility' };

const LOWER = ['quads', 'glutes', 'hamstrings', 'calves'];
const UPPER = ['chest', 'back', 'shoulders', 'biceps', 'triceps', 'forearms'];

const BALANCE = /\bbalance\b|hip airplane|tree pose|half.moon|crow pose|crane pose|freestanding handstand|standing split hold|knee raise hold|stick landing|leg stick|drop landing|snap.down/;
const FOOTWORK = /shuttle|shuffle|carioca|sprint(?!er)|\bdrill\b|build.up run|direction change|footwork|\bdash\b|side dive|(low|high) ball|reaction/;
const STEADY = /steady|\bjog|march|treadmill|running in place|\bwalk\b|\b(tempo|free) run\b/;
const STRETCH = /stretch|\bfold\b|\bpnf\b|\bpose\b|pancake|straddle|toe touch|hamstring glide|half split|legs up the wall/;
const JOINT_WORK = /circle|\bcars\b|rotation|opener|cat.cow|angels|thread the needle|windmill|t.spine|squeeze|scorpion|swings?\b|overhead reach|hip lift|knee reach|extension to twist|neck tilt|breathing|puppy/;
const ONE_LEG = /single.leg|one.leg|pistol|split squat|step.up|curtsy|skater/;
const STEADYING = /bird dog|renegade|turkish|windmill|overhead walk|stir the pot|gym ball (plank|push|rollout|overhead)|shoulder tap|half kneeling pallof|handstand|suitcase|landmine|body saw/;

const plain = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

/** Works for any exercise: with nothing to go on it counts as strength, the widest group. */
export function classify(e: Classifiable): Classification {
  const name = plain(e.name);
  const tags = e.categoryKeys;
  const has = (...keys: string[]) => keys.some((k) => tags.includes(k));
  const typed = tags.find((k) => BY_TYPE[k]);
  const hint = typed ? BY_TYPE[typed] : FALLBACK[tags.find((k) => FALLBACK[k]) ?? ''];
  const barbell = e.equipmentKeys.includes('barbell');
  const machine = e.equipmentKeys.includes('cardioMachine');
  const cardio = has('cardio', 'hiit', 'cardioMoves');
  const jumpy = has('plyometric', 'jumps');
  const resisted = has('strength', 'hypertrophy');
  const upperBody = tags.some((k) => UPPER.includes(k)) && !tags.some((k) => LOWER.includes(k) || k === 'fullBody');

  const main: Dimension = /\bsit up\b/.test(name) ? 'strength' : BALANCE.test(name) ? 'balance'
    : has('fastFeet', 'ladder') || (FOOTWORK.test(name) && !machine && !resisted && !has('transitions', 'explosiveHiit', 'jumps')) ? 'speed'
      : hint === 'mobility' || hint === 'flexibility' ? stretchOrJoint(name, has)
        : jumpy && !has('cardio', 'explosiveHiit') && hint !== 'strength' ? (upperBody || has('core') && !has(...LOWER) ? 'strength' : 'speed')
          : jumpy && has('cardio', 'explosiveHiit') && hint !== 'strength' ? 'cardio'
            : hint ?? 'strength';

  const areas = new Set<TrainingArea>();
  // The body part comes first in each dimension: it is what the exercise is picked for.
  if (main === 'strength' || resisted || (has('squats', 'lunges', 'pushups', 'planks') && main === 'cardio') || (main === 'cardio' && has('core') && !jumpy) || (main === 'speed' && jumpy)) strengthAreas(areas, name, tags, has, barbell, main);
  if (main === 'mobility' || (has('mobility') && main !== 'flexibility' && main !== 'balance') || (main === 'flexibility' && (JOINT_WORK.test(name) || /greatest/.test(name)))) mobilityAreas(areas, name, has, main);
  if (main === 'speed' || jumpy) speedAreas(areas, name, has, main);
  if (main === 'balance' || ONE_LEG.test(name) || STEADYING.test(name) || /ladder/.test(name)) balanceAreas(areas, name);
  if (main === 'flexibility' || (has('stretches', 'splits') && main !== 'cardio')) flexibilityAreas(areas, name, has);
  if (main === 'cardio' || (cardio && (main === 'speed' || main === 'strength') && has('cardio'))) cardioAreas(areas, name, has, machine);

  const all = [...areas];
  const own = all.filter((a) => dimensionOf(a) === main);
  const kind = own.find((a) => a === 'maxStrength') ?? own.find((a) => a === 'enduranceStrength');
  const primary = main === 'strength' ? [own[0], ...(kind && kind !== own[0] ? [kind] : [])] : own.slice(0, 2);
  const secondary = all.filter((a) => !primary.includes(a));
  return { main, also: DIMENSIONS.filter((d) => d !== main && secondary.some((a) => dimensionOf(a) === d)), primary, secondary };
}

type Has = (...keys: string[]) => boolean;

/** Holding or easing into a stretch is flexibility; moving a joint through its range is mobility. */
function stretchOrJoint(name: string, has: Has): Dimension {
  if (has('foamRoll')) return 'mobility';
  if (/stretch|\bpnf\b/.test(name)) return 'flexibility';
  if (JOINT_WORK.test(name)) return 'mobility';
  return STRETCH.test(name) || has('stretches', 'splits') ? 'flexibility' : 'mobility';
}

function strengthAreas(out: Set<TrainingArea>, name: string, tags: string[], has: Has, barbell: boolean, main: Dimension) {
  const region = tags.find((k) => k === 'core' || k === 'fullBody' || LOWER.includes(k) || UPPER.includes(k));
  const of = (k: string): TrainingArea => (k === 'core' ? 'coreStrength' : k === 'fullBody' ? 'functionalStrength' : LOWER.includes(k) ? 'lowerStrength' : 'upperStrength');
  out.add(region ? of(region) : 'functionalStrength');
  if (main !== 'strength') return;
  for (const k of tags) if (k === 'core' || k === 'fullBody' || LOWER.includes(k) || UPPER.includes(k)) out.add(of(k));
  if ((barbell && has('strength')) || /^weighted (pull|chest dip)|one arm push|pistol|muscle up/.test(name)) out.add('maxStrength');
  if (has('holds', 'isometric', 'planks', 'pushups', 'crunches', 'situps', 'abs') || /pulse|\bhold\b/.test(name)) out.add('enduranceStrength');
  if (/carry|get up|swing|thruster|clean|snatch|crawl|walk/.test(name)) out.add('functionalStrength');
}

function mobilityAreas(out: Set<TrainingArea>, name: string, has: Has, main: Dimension) {
  if (/ankle|calf|deep squat/.test(name) || (has('calves') && !has('hamstrings'))) out.add('ankleMobility');
  if (/t spine|cat cow|open book|thread|spinal|thoracic|twist|scorpion|back roll|breathing/.test(name)) out.add('thoracicMobility');
  if (/shoulder|\barms?\b|wrist|scapular|angels|dislocate|halo|neck|overhead reach|dead hang|feet supported hang/.test(name) || has('shoulders', 'forearms')) out.add('shoulderMobility');
  if (/hip|90 90|adductor|cossack|frog|clam|butterfly|shin box|pelvic|leg swing|lunge|squat|straddle|figure|greatest/.test(name) || has('glutes', 'quads', 'hamstrings')) out.add('hipMobility');
  if (![...out].some((a) => dimensionOf(a) === 'mobility') && has('back', 'chest')) out.add('thoracicMobility');
  if (main !== 'mobility') return;
  if (has('warmup') || /swing|flow|dynamic|\bpass\b|pulse/.test(name)) out.add('dynamicMobility');
  out.add('jointRange');
}

function speedAreas(out: Set<TrainingArea>, name: string, has: Has, main: Dimension) {
  if (/\brope\b/.test(name)) out.add('fastFeet');
  if (/react|mirror|split step|partner|depth|drop|\bball\b.*(catch|scoop)|(low|high) ball|side dive/.test(name) && !has('pushups')) out.add('reaction');
  if (/lateral|side|direction|turn|cones?\b|shuttle|box drill|carioca|crossover|zigzag|slalom|skater|180|360|rotational|shuffle|heisman/.test(name)) out.add('changeOfDirection');
  if (has('ladder')) out.add('agility');
  if (has('fastFeet') || /pogo|line hops|boxer|quick feet/.test(name)) out.add('fastFeet');
  if (/sprint|max speed|straight leg bounds/.test(name)) out.add('maxSpeed');
  // A jack, a skip or a plank with a hop in it is not explosive work.
  if (main === 'cardio' && /jack|rope|skip|criss|plank|crawl|crab|pike|wall tap|kick through|high knees/.test(name)) return;
  if (![...out].some((a) => dimensionOf(a) === 'speed') || /broad|bound|sprint|build up/.test(name)) out.add('acceleration');
}

function balanceAreas(out: Set<TrainingArea>, name: string) {
  if (/landing|stick|\bbounds\b|lateral bound|hop|airplane|with reach|drop/.test(name)) out.add('dynamicBalance');
  else if (BALANCE.test(name)) out.add('staticBalance');
  if (/ladder/.test(name)) out.add('coordination');
  if (/single leg|one leg|pistol|split squat|step up|curtsy|tree|half moon|airplane|standing split|knee raise hold|skater/.test(name)) out.add('singleLeg');
  if (STEADYING.test(name)) out.add(/bird dog|turkish|shoulder tap/.test(name) ? 'coordination' : 'stability');
  if (![...out].some((a) => dimensionOf(a) === 'balance')) out.add('stability');
}

function flexibilityAreas(out: Set<TrainingArea>, name: string, has: Has) {
  if (has('splits')) out.add('splitsTraining');
  if (/dynamic|swing|pulse|kicks|flow|glide|inchworm|circle|greatest/.test(name)) out.add('dynamicStretch');
  if (/active|\bpnf\b|lift|good morning|compression|slides?\b|lowering|reach/.test(name)) out.add('activeFlexibility');
  if (/partner|\bwall\b|reclined|elevated|supported|legs up/.test(name)) out.add('passiveFlexibility');
  if (!['dynamicStretch', 'activeFlexibility'].some((a) => out.has(a as TrainingArea))) out.add('staticStretch');
}

function cardioAreas(out: Set<TrainingArea>, name: string, has: Has, machine: boolean) {
  if (STEADY.test(name)) { out.add('continuous'); out.add('aerobic'); return; }
  if (/interval|sprint(?!er)|shuttle|speed run/.test(name)) { out.add('intervals'); out.add('anaerobic'); return; }
  if (has('explosiveHiit') || (has('plyometric') && has('hiit'))) { out.add('highIntensity'); out.add('anaerobic'); return; }
  if (has('warmup') || machine || !has('hiit')) { out.add('aerobic'); if (machine) out.add('continuous'); return; }
  out.add('highIntensity');
  out.add('aerobic');
}
