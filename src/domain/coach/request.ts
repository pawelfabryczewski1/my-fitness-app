// Reads a workout described in plain words ("20-minute hip mobility session"). Keyword rules, no AI:
// what was understood is shown next to the workout, so a wrong reading is easy to see and change.
import { NO_CARE, readAreas, readsPregnancy, readsWarning, type Care } from './safety';
import type { CoachGoal, CoachLevel } from './types';

export type Theme = 'strength' | 'mobility' | 'plyometric' | 'agility' | 'conditioning' | 'warmup' | 'recovery';
export const THEMES: Theme[] = ['strength', 'mobility', 'plyometric', 'agility', 'conditioning', 'recovery', 'warmup'];
/** Areas you can ask for: the muscle groups of the workout filters, plus the upper body as a whole. */
export const AREAS = ['upper', 'legs', 'abs', 'glutes', 'hips', 'adductors', 'hamstrings', 'quads', 'calves', 'back', 'shoulders', 'chest', 'arms'] as const;
export type Area = (typeof AREAS)[number];

export interface WorkoutRequest {
  theme?: Theme;
  /** Empty = full body. */
  areas: Area[];
  /** Picked on the muscle map, instead of areas: exercises must have one of these as a main muscle. */
  muscles?: { keys: string[]; names: string[] };
  minutes?: number;
  level?: CoachLevel;
  /** Equipment asked for by name. */
  gear: string[];
  noGear: boolean;
  /** Equipment to leave out. */
  without: string[];
  /** Words an exercise name should contain, e.g. "swing". */
  words: string[];
  /** Words an exercise name must not contain. */
  avoid: string[];
  noJumps: boolean;
  sport?: string;
  /** Pain or an injury was mentioned. */
  pain: boolean;
  /** Areas to leave out, e.g. "not legs". */
  avoidAreas: Area[];
  /** Body areas described as hurt, e.g. "bad knee". */
  care: Care;
  /** Chest pain, dizziness or fainting was mentioned. */
  warning: boolean;
  pregnant: boolean;
}

export const emptyRequest = (o: Partial<WorkoutRequest> = {}): WorkoutRequest =>
  ({ areas: [], gear: [], noGear: false, without: [], words: [], avoid: [], noJumps: false, pain: false, avoidAreas: [], care: NO_CARE, warning: false, pregnant: false, ...o });

export const MIN_MINUTES = 5;
export const MAX_MINUTES = 120;

const GEAR: [string, RegExp][] = [
  ['agilityLadder', /\b(?:agility |speed )?ladders?\b/],
  ['kettlebell', /\bkettle ?bells?\b|\bkbs?\b/],
  ['dumbbell', /\bdumb ?bells?\b|\bdbs?\b/],
  ['barbell', /\bbar ?bells?\b/],
  ['trx', /\btrx\b|\bsuspension (?:trainer|straps?)\b/],
  ['foamRoller', /\bfoam[- ]?roll(?:er|ers|ing)?\b/],
  ['jumpRope', /\b(?:jump|skipping)[- ]?ropes?\b/],
  ['pullupBar', /\bpull-?up bars?\b/],
  ['medball', /\bmed(?:icine)?[- ]?balls?\b/],
  ['stabilityBall', /\b(?:stability|swiss|gym|exercise)[- ]?balls?\b/],
  ['abWheel', /\bab[- ]?wheel\b/],
  ['ankleWeights', /\bankle weights?\b/],
  ['cardioMachine', /\b(?:rower|rowing machine|treadmill|exercise bike|stationary bike)\b/],
  ['sliders', /\bsliders?\b/],
  ['band', /\b(?:resistance |mini )?bands?\b/],
  ['cable', /\bcables?\b/],
  ['machine', /\bmachines?\b/],
  ['bench', /\bbench(?:es)?\b(?! press)/],
  ['box', /\b(?:plyo )?box(?:es)?\b/],
];

// In order of priority: "fast-feet mobility" is rare, "explosive leg strength" means power first.
const THEME_WORDS: [Theme, RegExp][] = [
  ['recovery', /\brecover\w*\b|\brest day\b|\bcool[- ]?downs?\b|\brelax\w*\b|\bunwind\b|\bsore\w*\b/],
  ['mobility', /\bmobil\w*\b|\bstretch\w*\b|\bflexib\w*\b|\bloosen\w*\b|\brange of motion\b|\bthe splits\b/],
  ['agility', /\bfast[- ]?feet\b|\bquick[- ]?feet\b|\bagil\w*\b|\bfootwork\b|\bspeed\b/],
  ['plyometric', /\bplyo\w*\b|\bjump\w*\b|\bexplosive\w*\b|\bpower\b|\bbound(?:s|ing)\b|\bhops?\b|\bhopping\b/],
  ['conditioning', /\bcardio\b|\bhiit\b|\bconditioning\b|\bendurance\b|\bstamina\b|\bintervals?\b|\bfat[- ]?(?:burn\w*|loss)\b|\bsweat\w*\b/],
  ['warmup', /\bwarm(?:ing)?[- ]?ups?\b/],
  ['strength', /\bstrength\w*\b|\bstrong\w*\b|\bmuscles?\b|\bhypertrophy\b|\blift(?:ing)?\b|\bweights?\b|\btone\b/],
];

const AREA_WORDS: [Area | 'fullBody', RegExp][] = [
  ['fullBody', /\b(?:full|whole|total)[- ]?body\b/],
  ['upper', /\bupper[- ]?body\b/],
  ['legs', /\blower[- ]?body\b|\blegs?\b|\bthighs?\b|\bknees?\b/],
  ['adductors', /\badductors?\b|\binner[- ]?thighs?\b|\bgroin\b/],
  ['hips', /\bhips?\b|\bhip[- ]?flexors?\b/],
  ['glutes', /\bglutes?\b|\bbutt\b|\bbooty\b/],
  ['hamstrings', /\bhamstrings?\b/],
  ['quads', /\bquads?\b|\bquadriceps\b/],
  ['calves', /\bcal(?:f|ves)\b|\bankles?\b/],
  ['abs', /\babs?\b|\bcore\b|\bsix[- ]?pack\b|\bobliques?\b/],
  ['back', /\bback\b(?!\s+to\b)|\blats?\b|\bspine\b|\bposture\b/],
  ['shoulders', /\bshoulders?\b|\bdelts?\b/],
  ['chest', /\bchest\b|\bpecs?\b/],
  ['arms', /\barms?\b|\bbiceps?\b|\btriceps?\b|\bforearms?\b/],
];

const LEVEL_WORDS: [CoachLevel, RegExp][] = [
  ['advanced', /\b(?:advanced|expert|elite)\b/],
  ['intermediate', /\bintermediate\b/],
  ['beginner', /\b(?:beginners?|beginner-friendly|novice|starter|easy|gentle)\b/],
];

const SPORTS: [string, RegExp][] = [
  ['Goalkeeper', /\bgoal ?-?keep(?:er|ers|ing)\b|\bgoalies?\b|\bkeepers?\b/],
  ['Football', /\bfootball(?:ers?)?\b|\bsoccer\b/],
  ['Running', /\brunners?\b|\bfor running\b/],
  ['Basketball', /\bbasketball\b/],
  ['Tennis', /\btennis\b/],
];

const STOP = new Set(('a an the and or for with without of to in on at my me i we you your is it that this please create make build give want need would like some using use only just do '
  + 'workout workouts session sessions training train routine program programme plan exercise exercises minute minutes min mins hour hours half quick short long good great new best today '
  + 'tomorrow tonight morning evening before after focus focused focusing work working body player players match game improve improving better get help level day week home gym from more less very really can should have has into over under').split(' '));

const singular = (w: string) => (w.length > 4 && w.endsWith('s') && !w.endsWith('ss') ? w.slice(0, -1) : w);

export function parseRequest(text: string): WorkoutRequest {
  const r = emptyRequest();
  let s = ` ${text.toLowerCase().replace(/[‐-―]/g, '-').replace(/[’`]/g, "'")} `;
  /** Finds and cuts out a phrase, so one word is never read twice. */
  const take = (re: RegExp) => { const m = re.exec(s); if (m) s = s.replace(m[0], ' '); return m; };

  r.warning = readsWarning(text);
  r.pregnant = readsPregnancy(text);
  r.care = { areas: readAreas(text), noJumps: false };
  while (take(/\bpain[- ]?free\b|\b(?:no|without)(?: any)? pain\b|\b(?:injury prevention|prevent(?:ing)? injur\w*|avoid(?:ing)? injur\w*)\b/));
  while (take(/\b(?:pain\w*|hurts?|hurting|injur\w*|sprain\w*|aching)\b/)) r.pain = true;

  let m = take(/(\d{1,3})\s*-?\s*(?:min(?:ute)?s?\b|')/);
  if (m) r.minutes = Number(m[1]);
  else if ((m = take(/\b(\d(?:[.,]5)?)\s*-?\s*(?:h|hours?|hrs?)\b/))) r.minutes = Number(m[1].replace(',', '.')) * 60;
  else if (take(/\bhalf an?[- ]hour\b/)) r.minutes = 30;
  else if (take(/\b(?:an|one)[- ]hour\b/)) r.minutes = 60;
  if (r.minutes !== undefined) r.minutes = Math.min(MAX_MINUTES, Math.max(MIN_MINUTES, Math.round(r.minutes)));

  if (take(/\b(?:without|with no|no|zero)\s+(?:any\s+)?(?:equipment|gear|kit|weights)\b/) || take(/\bbody[- ]?weight(?: only)?\b/) || take(/\bequipment[- ]free\b/)) r.noGear = true;
  if (take(/\blow[- ]?impact\b/)) r.noJumps = true;
  // "Not legs", "everything except abs": an area to leave out, before single words are read.
  for (const [area, re] of AREA_WORDS) {
    if (area !== 'fullBody' && take(new RegExp(`\\b(?:not|no|without|avoid(?:ing)?|except(?: for)?|skip(?:ping)?|but)\\s+(?:(?:the|my|any|for)\\s+)?(?:${re.source})(?!\\s+(?:pain|raise|press|curl|day))`))) r.avoidAreas.push(area);
  }
  for (let n; (n = take(/\b(?:without|avoid(?:ing)?|no|except|skip(?:ping)?(?!\s?rope))\s+(?:any\s+|the\s+|an?\s+|my\s+)?([a-z]+(?:[- ][a-z]+)?)/));) {
    const gear = GEAR.find(([, re]) => re.test(n[1]));
    if (gear) r.without.push(gear[0]);
    else if (/\bjump|\bplyo|\bhop/.test(n[1])) r.noJumps = true;
    else { const w = singular(n[1].split(/[- ]/)[0]); if (!STOP.has(w)) r.avoid.push(w); }
  }
  for (const [key, re] of GEAR) if (take(re)) r.gear.push(key);
  for (const [level, re] of LEVEL_WORDS) if (take(re)) { r.level = level; break; }
  for (const [sport, re] of SPORTS) if (take(re)) { r.sport = sport; break; }
  for (const [theme, re] of THEME_WORDS) while (take(re)) r.theme ??= theme;
  let full = false;
  for (const [area, re] of AREA_WORDS) while (take(re)) { if (area === 'fullBody') full = true; else if (!r.areas.includes(area)) r.areas.push(area); }
  if (full) r.areas = [];
  // "leg workout for the quads": the smaller area is what was meant.
  if (r.areas.length > 1) r.areas = r.areas.filter((a) => !(a === 'legs' && r.areas.some((x) => ['quads', 'hamstrings', 'calves', 'glutes', 'adductors'].includes(x))));

  if (!r.theme) r.theme = r.gear.includes('agilityLadder') ? 'agility' : r.gear.includes('foamRoller') ? 'recovery' : r.gear.some((g) => g === 'jumpRope' || g === 'cardioMachine') ? 'conditioning' : undefined;
  r.words = [...new Set(s.split(/[^a-z]+/).map(singular).filter((w) => w.length > 3 && !STOP.has(w)))];
  return r;
}

/** Whether anything in the text told what kind of workout it should be. */
export const isUnderstood = (r: WorkoutRequest) => !!(r.theme || r.areas.length || r.avoidAreas.length || r.gear.length || r.sport || r.pain || r.warning || r.pregnant || r.care.areas.length);

export const themeForGoal = (g: CoachGoal): Theme => (g === 'mobility' ? 'mobility' : g === 'fatLoss' || g === 'endurance' ? 'conditioning' : 'strength');
