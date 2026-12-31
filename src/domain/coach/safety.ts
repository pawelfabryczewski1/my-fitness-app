// What the person told the app about their health, and what follows from it. One place, used by the coach,
// the quick workout, every suggestion and the start screen, so they can't disagree (D171).
// The rules leave out rather too much than too little. They are not medical advice.
import type { Circuit, Exercise } from '../types';
import type { CoachProfile } from './types';

export const BODY_AREAS = ['knee', 'ankle', 'hip', 'lowerBack', 'neck', 'shoulder', 'elbow', 'wrist'] as const;
export type BodyArea = (typeof BODY_AREAS)[number];

/** What to go easy on. */
export interface Care { areas: BodyArea[]; noJumps: boolean }
export const NO_CARE: Care = { areas: [], noJumps: false };
export const hasCare = (c: Care) => c.noJumps || c.areas.length > 0;

// ---------- reading words ----------

const WARNING = String.raw`(?:chest|heart)[- ]?(?:pains?|pressure|tightness)|tight(?:ness in (?:my|the))? chest|(?:pains?|pressure|tightness) in (?:my |the )?(?:chest|heart)|(?:chest|heart) (?:hurts?|is hurting|aches?|feels tight)|dizz(?:y|iness)|light[- ]?headed(?:ness)?|faint(?:s|ed|ing)?|(?:passed|passing|blacked|blacking) out`;
const DENIED = new RegExp(String.raw`\b(?:no|not|without|never(?: had| have| feel| felt)?|don'?t (?:have|get|feel))(?: any)? (?:${WARNING})\b(?:(?:,| or| and|, or)? (?:${WARNING})\b)*`, 'g');
const WARNED = new RegExp(String.raw`\b(?:${WARNING})\b`);
const plain = (text: string) => text.toLowerCase().replace(/[’`]/g, "'").replace(/\s+/g, ' ');

/** Chest pain, dizziness or fainting is mentioned, and not denied: see a doctor before training. */
export const readsWarning = (text: string | undefined) => !!text && WARNED.test(plain(text).replace(DENIED, ' '));

const AREA: Record<BodyArea, string> = {
  knee: 'knees?', ankle: 'ankles?|achilles|foot|feet|heel', hip: 'hips?|groin', lowerBack: '(?:lower |low )?back|spine|disc|disk', neck: 'neck',
  shoulder: 'shoulders?|rotator cuffs?', elbow: 'elbows?', wrist: 'wrists?|hands?',
};
/** Conditions that name their own place. */
const NAMED: Partial<Record<BodyArea, RegExp>> = {
  knee: /\b(?:acl|pcl|mcl|menisc\w*|patell\w*|jumper'?s knee|runner'?s knee)\b/,
  ankle: /\b(?:achilles|plantar\w*|shin splints?)\b/,
  hip: /\b(?:hip replacement|labral tear)\b/,
  lowerBack: /\b(?:herniat\w*|slipped dis[ck]|sciatica|lumbago)\b/,
  shoulder: /\b(?:rotator cuff|frozen shoulder)\b/,
  elbow: /\b(?:tennis elbow|golfer'?s elbow)\b/,
  wrist: /\b(?:carpal\w*)\b/,
};
const TROUBLE = String.raw`(?:bad|sore|injur\w*|hurt\w*|pain\w*|aching|aches?|torn|sprain\w*|strain\w*|broken|fractur\w*|dislocat\w*|swollen|stiff|weak|problems?|issues?|trouble|surgery|operated|operation|replacement|tend[oi]n\w*|arthritis|bursitis)`;
const near = (area: string) => new RegExp(String.raw`\b${TROUBLE}\b(?:(?! but | and )[^.,;]){0,18}\b(?:${area})\b|\b(?:${area})\b(?:(?! but | and )[^.,;]){0,14}\b${TROUBLE}\b`);
const TROUBLED = Object.fromEntries(BODY_AREAS.map((a) => [a, near(AREA[a])])) as Record<BodyArea, RegExp>;
/** "Pain-free", "to prevent injuries": not a complaint. */
const FINE = /\bpain[- ]?free\b|\b(?:no|without)(?: any)? (?:\w+ )?(?:pain|injur\w*|problems?|issues?)\b|\b(?:injury prevention|(?:prevent|avoid)(?:ing)? (?:\w+ )?(?:injur\w*|pain))\b/g;

/** Body areas that words describe as hurt. In a list of injuries (`all`) naming the place is enough. */
export function readAreas(text: string | undefined, all = false): BodyArea[] {
  if (!text) return [];
  const s = plain(text).replace(FINE, ' ');
  return BODY_AREAS.filter((a) => NAMED[a]?.test(s) || TROUBLED[a].test(s) || (all && new RegExp(String.raw`\b(?:${AREA[a]})\b`).test(s)));
}
export const readsNoJumps = (text: string | undefined) => !!text && /\b(?:no|not|without|avoid(?:ing)?|can'?t|cannot|don'?t)\b[^.,;]{0,12}\b(?:jump\w*|plyo\w*|hop\w*|high[- ]impact)|\blow[- ]impact\b/.test(plain(text));

/** Pregnancy or a recent birth is mentioned. */
export const readsPregnancy = (text: string | undefined) => !!text && /\b(?:pregnan\w*|post-?partum|expecting a baby|trimester)\b/.test(plain(text).replace(/\bnot pregnant\b/g, ' '));

// ---------- the profile ----------

/** Chest pain, dizziness or fainting is ticked in the safety questions, or written with the injuries. */
export const needsDoctor = (p: CoachProfile | undefined) => !!p && ((p.screen?.flags ?? []).includes('chestPain') || readsWarning(p.injuries));

/** What was tapped counts; until something is, the words are read. */
export const careOf = (p: CoachProfile | undefined): Care => ({ areas: p?.careAreas ?? readAreas(p?.injuries, true), noJumps: p?.noJumps ?? readsNoJumps(p?.injuries) });

export const addCare = (a: Care, b: Care): Care => ({ areas: BODY_AREAS.filter((x) => a.areas.includes(x) || b.areas.includes(x)), noJumps: a.noJumps || b.noJumps });

// ---------- exercises ----------

const has = (e: Exercise, ...keys: string[]) => keys.some((k) => e.categoryKeys.includes(k));
const trains = (e: Exercise, ...keys: string[]) => e.primaryMuscles.some((m) => keys.includes(m));

/** Both feet leave the floor, or it is meant to land hard. */
export const isImpact = (e: Exercise) => has(e, 'plyometric', 'jumps', 'explosiveHiit', 'running')
  || /\bjump|\bhops?\b|\bhopping|\bbound|skater|\bjacks?\b|burpee|pogo|\bleap|snap-down|\blanding|depth drop|sprint|\brun\b|running|\bjog|\bskips?\b|skipping|double unders?|high knees|butt[- ]kick/i.test(e.name);

/** Sounds like a jump or is filed with them, but every step is soft. */
const SOFT = /^(?:step jack|easy walk|reclined bound angle pose|sprinter sit-up|split squat front-foot lift|medicine ball chest pass|medicine ball glute bridge drive|bike sprint)$/i;

/**
 * One foot stays on the ground and nothing is stamped or thrown down: also leaves out quick feet, ladder drills and
 * squat thrusts, which `isImpact` (no jumps) allows. For the Low impact filter; the coach keeps to `isImpact`.
 */
export const isLowImpact = (e: Exercise) => SOFT.test(e.name) || (!isImpact(e) && !has(e, 'ladder', 'fastFeet')
  && !/sprawl|^squat thrust|devil press|man maker|carioca|box drill|shuffle|shuttle|fast feet|quick feet|max-speed/i.test(e.name));

/** Rules per area: it loads the joint, bends it far under load, or rests the body on it. */
const LOADS: Record<BodyArea, (e: Exercise, name: string) => boolean> = {
  knee: (e, n) => isImpact(e) || has(e, 'squats', 'lunges', 'ladder', 'fastFeet')
    || /squat|lunge|step-?up|step-?down|step-?over|pistol|wall sit|leg press|leg extension|kneel|knee drop|cossack|duck walk|horse stance|thruster|wall ball|clean|snatch|get-?up|couch|hero pose|quad stretch|nordic|sissy|box|sled|mountain climber|curtsy|sit-to-stand|stand-up|frog|90[/-]90|pigeon|child's pose|w-sit|lotus|shin box|crawl|deep/.test(n),
  ankle: (e, n) => isImpact(e) || has(e, 'lunges', 'ladder', 'fastFeet') || trains(e, 'calves', 'tibialis')
    || /pistol|single-leg|calf|ankle|tiptoe|toe walk|heel walk|step-?up|balance|deep squat|cossack|curtsy|duck walk|clean|snatch|sled/.test(n),
  hip: (e, n) => isImpact(e) || has(e, 'lunges', 'splits', 'squats') || trains(e, 'adductors', 'hipFlexors')
    || /squat|lunge|split|pigeon|frog|straddle|pancake|deadlift|\brdl\b|swing|good morning|hip|leg raise|knee raise|copenhagen|cossack|90[/-]90|step-?up|clean|snatch|kick|figure-?(?:4|four)|butterfly|sit-?up|v-?up/.test(n),
  lowerBack: (e, n) => isImpact(e) || has(e, 'situps', 'crunches') || trains(e, 'lowerBack')
    || /deadlift|\brdl\b|good morning|swing|jefferson|bent-?over|\brows?\b|gorilla|clean|snatch|jerk|twist|chop|windmill|side bend|sit-?up|crunch|v-?up|toe touch|superman|back extension|hyperextension|cobra|bridge pose|wheel pose|leg raise|leg lift|hollow|rollout|ab wheel|squat|sled|carry|overhead|get-?up|forward fold|pancake|roll-?(?:up|down)|flutter|scissor/.test(n),
  neck: (e, n) => isImpact(e) || has(e, 'situps', 'crunches') || trains(e, 'traps')
    || /neck|headstand|handstand|shoulder ?stand|plow|plough|sit-?up|crunch|shrug|upright row|overhead|shoulder press|military|jerk|snatch|clean|back squat|v-?up|bicycle/.test(n),
  shoulder: (e, n) => has(e, 'pushups') || (trains(e, 'frontDelts', 'sideDelts', 'rearDelts', 'chest') && !has(e, 'stretches'))
    || /push-?up|press\b(?!.*leg)|dip\b|dips\b|pull-?up|chin-?up|pull-?down|overhead|handstand|snatch|clean|jerk|get-?up|burpee|crawl|plank|down(?:ward)? dog|swing|\bfly|raise.*(?:front|lateral)|(?:front|lateral|y|t|w)[- ]raise|upright row|throw|slam|hang\b|hanging|muscle-?up|crow|bear|inchworm|mountain climber|battle rope|wall ball|thruster|skin the cat|side dive|bridge pose|wheel pose|table ?top/.test(n) && !/leg press/.test(n),
  elbow: (e, n) => has(e, 'pushups') || trains(e, 'biceps', 'triceps', 'forearms')
    || /push-?up|bench press|floor press|chest press|shoulder press|overhead press|push press|military|dips?\b|pull-?up|chin-?up|pull-?down|curl(?! up)|extension.*tricep|kickback|\brows?\b|plank|crawl|burpee|clean|snatch|jerk|throw|slam|handstand|muscle-?up|carry|hang\b|bear|crow|inchworm|mountain climber/.test(n),
  wrist: (e, n) => has(e, 'pushups') || trains(e, 'forearms')
    || /push-?up|burpee|handstand|crawl|\bbear\b|crow|plank|down(?:ward)? dog|inchworm|mountain climber|clean|snatch|jerk|front rack|curl(?! up)|bench press|dips?\b|wrist|kettlebell|swing|table ?top|bridge pose|wheel pose|cobra|up(?:ward)?[- ]dog|cat-cow|bird dog|all fours|quadruped/.test(n),
};

/** Whether an exercise works against what the person has to go easy on. */
export function clashes(e: Exercise, c: Care): boolean {
  if (c.noJumps && isImpact(e)) return true;
  // Curls for the legs and planks on the forearms spare the arms and wrists. (No lookbehind: older iPhones can't read it.)
  const n = e.name.toLowerCase();
  const arms = n.replace(/(?:hamstring|leg|jefferson|ball) curl/g, ' ');
  const hands = arms.replace(/(?:forearm|side) plank/g, ' ');
  return c.areas.some((a) => LOADS[a](e, a === 'elbow' ? arms : a === 'wrist' ? hands : n));
}

/** The exercises of a workout that work against it, each once. */
export function clashesIn(c: Circuit | undefined, exMap: Map<string, Exercise>, care: Care): Exercise[] {
  if (!c || !hasCare(care)) return [];
  const ids = [...new Set(c.blocks.flatMap((b) => b.exercises.map((x) => x.exerciseId)))];
  return ids.map((id) => exMap.get(id)).filter((e): e is Exercise => !!e && clashes(e, care));
}
