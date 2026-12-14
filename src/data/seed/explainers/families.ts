import type { ExerciseSeed } from '../exercises';

/**
 * Breathing, tempo and safety notes by movement family. Each exercise gets the
 * first family that matches its name or types; per-exercise overrides live in
 * OVERRIDES at the bottom. Tempo = seconds lowering-pause-lifting.
 */
export interface FamilyDefaults { breathing?: string; tempo?: string; safetyNote?: string }

interface Family extends FamilyDefaults {
  id: string;
  match: (name: string, cats: Set<string>) => boolean;
}

const esc = (w: string) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
/** Whole-word match, plurals allowed ("row" matches "rows", not "rowing"). */
const has = (name: string, ...words: string[]) => words.some((w) => new RegExp(`(^|[^a-z])${esc(w)}(e?s)?($|[^a-z])`).test(name));

const FAMILIES: Family[] = [
  { id: 'foamRoll', match: (n, c) => c.has('foamRoll') || has(n, 'foam roll', 'roller'),
    breathing: 'Breathe slowly and let the muscle soften on each breath out.',
    safetyNote: 'Roll muscle, not bone or joints, and skip any spot that hurts sharply.' },
  { id: 'joint', match: (n) => has(n, 'circle', 'circles', 'jefferson curl', 'cars'),
    breathing: 'Breathe slowly and move with your breath.',
    safetyNote: 'Move slowly within a comfortable range; it should never pinch.' },
  { id: 'stretch', match: (n, c) => c.has('stretches') || c.has('splits') || has(n, 'stretch', 'split hold', 'pancake', 'pigeon', 'fold'),
    breathing: 'Slow breaths through the nose; relax a little deeper on each breath out.',
    safetyNote: 'Ease in to a mild stretch. Never push into pain or bounce.' },
  { id: 'plank', match: (n, c) => c.has('planks') || has(n, 'plank', 'hollow', 'dead hang', 'l-sit', 'bear hold'),
    breathing: 'Keep breathing steadily behind a braced middle. Do not hold your breath.',
    safetyNote: 'If your lower back aches, rest or drop to an easier version.' },
  { id: 'hold', match: (n, c) => c.has('isometric') || c.has('holds') || has(n, 'hold', 'wall sit', 'carry', 'pinch'),
    breathing: 'Breathe steadily through the whole hold. Do not hold your breath.',
    safetyNote: 'Stop if a joint, not the muscle, starts to hurt.' },
  { id: 'ladder', match: (_n, c) => c.has('ladder') || c.has('fastFeet'),
    breathing: 'Short, rhythmic breaths; stay light and relaxed.',
    safetyNote: 'Clear space and a non-slip floor. Speed comes after clean footwork.' },
  { id: 'plyo', match: (n, c) => c.has('plyometric') || c.has('jumps') || c.has('explosiveHiit') || has(n, 'jump', 'hop', 'bound', 'burpee', 'skater'),
    breathing: 'Breathe out on each effort and keep a steady rhythm.',
    safetyNote: 'Land softly on bent knees. Skip jumps if your knees, ankles or back hurt.' },
  { id: 'swing', match: (n) => has(n, 'swing', 'clean', 'snatch', 'jerk', 'thruster'),
    breathing: 'Sharp breath out at the top of each rep; breathe in as the weight drops.',
    safetyNote: 'Power comes from the hips. Keep your back neutral and stop when form slips.' },
  { id: 'hinge', match: (n, c) => has(n, 'deadlift', 'rdl', 'good morning', 'hinge', 'hip thrust', 'bridge', 'back extension', 'superman', 'hip raise', 'toe reach') || (c.has('hamstrings') && c.has('strength') && !has(n, 'curl')),
    breathing: 'Breathe in and brace before you lower; breathe out as you drive up.', tempo: '3-1-1',
    safetyNote: 'Keep a neutral spine. Stop if your lower back, not your hips, does the work.' },
  { id: 'antiRotation', match: (n) => has(n, 'pallof', 'woodchop', 'woodchopper', 'chop', 'bird dog', 'dead bug'),
    breathing: 'Breathe out as you move, in as you return; keep your middle braced.', tempo: '2-1-2',
    safetyNote: 'Keep your hips and ribs still; the trunk resists the movement.' },
  { id: 'squat', match: (n, c) => c.has('squats') || c.has('lunges') || has(n, 'squat', 'lunge', 'step-up', 'step up', 'pistol', 'wall sit', 'leg press', 'sit-to-stand'),
    breathing: 'Breathe in on the way down, out as you stand up.', tempo: '3-1-1',
    safetyNote: 'Knee pain? Shorten the range and go lighter.' },
  { id: 'overhead', match: (n) => !has(n, 'triceps', 'extension') && has(n, 'overhead', 'shoulder press', 'military', 'push press', 'arnold', 'handstand', 'pike push'),
    breathing: 'Breathe in at the bottom, out as you press up.', tempo: '2-0-1',
    safetyNote: 'Shoulder pain? Reduce the range or the weight; keep your ribs down.' },
  { id: 'raise', match: (n) => has(n, 'lateral raise', 'front raise', 'scaption raise', 'y raise', 'abduction', 'fire hydrant', 'donkey kick', 'leg extension', 'glute kickback', 'kickback', 'rear delt fly', 'reverse fly', 'clamshell'),
    breathing: 'Breathe out as you lift, in as you lower.', tempo: '2-1-2',
    safetyNote: 'Use a light load; the target muscle should do the work, not momentum.' },
  { id: 'push', match: (n, c) => !has(n, 'sit-up', 'crunch') && (c.has('pushups') || has(n, 'push-up', 'push up', 'press', 'dip', 'fly', 'flye', 'skull crusher', 'pushdown', 'triceps extension') || c.has('chest') || c.has('triceps')),
    breathing: 'Breathe in as you lower, out as you push away.', tempo: '2-1-1',
    safetyNote: 'Shoulder or elbow pain? Shorten the range or use an easier version.' },
  { id: 'legCurl', match: (n) => has(n, 'leg curl', 'hamstring curl', 'nordic curl', 'razor curl'),
    breathing: 'Breathe out as you curl, in as you lower.', tempo: '2-1-3',
    safetyNote: 'Lower slowly; hamstrings cramp easily, so stop and stretch if they do.' },
  { id: 'arm', match: (n, c) => has(n, 'curl', 'wrist curl') && (c.has('biceps') || c.has('forearms')),
    breathing: 'Breathe out as you curl, in as you lower.', tempo: '2-1-2',
    safetyNote: 'Keep your elbows still and use a weight you can lower slowly.' },
  { id: 'pull', match: (n, c) => has(n, 'row', 'pull', 'chin', 'curl', 'face pull', 'lat ', 'shrug') || c.has('back') || c.has('biceps'),
    breathing: 'Breathe out as you pull, in as you return.', tempo: '2-1-2',
    safetyNote: 'Keep your shoulders away from your ears; control the way back.' },
  { id: 'core', match: (n, c) => c.has('crunches') || c.has('situps') || c.has('abs') || c.has('core') || has(n, 'crunch', 'sit-up', 'sit up', 'leg raise', 'twist', 'v-up', 'dead bug', 'bird dog'),
    breathing: 'Breathe out as you curl or brace, in as you return.', tempo: '2-1-2',
    safetyNote: 'Keep your neck relaxed and your lower back controlled; stop if it hurts.' },
  { id: 'calf', match: (n, c) => c.has('calves') || has(n, 'calf', 'heel raise'),
    breathing: 'Breathe out as you rise, in as you lower.', tempo: '2-1-2' },
  { id: 'cardio', match: (_n, c) => c.has('cardio') || c.has('cardioMoves') || c.has('hiit') || c.has('transitions'),
    breathing: 'Find a steady breathing rhythm; slow down if you cannot talk at all.',
    safetyNote: 'Stay light on your feet and drop the pace if form breaks.' },
  { id: 'mobility', match: (_n, c) => c.has('mobility') || c.has('warmup') || c.has('mobilitySets'),
    breathing: 'Breathe freely and move with your breath.',
    safetyNote: 'Move within a comfortable range and grow it gradually.' },
];

/** Per-exercise tweaks where the family default would read wrong. */
const OVERRIDES: Record<string, FamilyDefaults> = {
  'ex_kettlebell-swing': { tempo: undefined },
  'ex_nordic-curl': { safetyNote: 'Very hard on the hamstrings: start with a few slow reps and lots of rest.' },
  'ex_turkish-get-up': { breathing: 'Breathe steadily; pause and breathe at each position.', tempo: undefined, safetyNote: 'Keep your eyes on the weight and your arm locked; start light.' },
  'ex_dumbbell-jefferson-curl': { safetyNote: 'Start with no or very light weight and move slowly; skip it with a back injury.' },
};

export function familyOf(s: Pick<ExerciseSeed, 'name' | 'categoryKeys'>): string | undefined {
  const name = s.name.toLowerCase();
  const cats = new Set(s.categoryKeys);
  return FAMILIES.find((f) => f.match(name, cats))?.id;
}

export function familyDefaults(s: Pick<ExerciseSeed, 'id' | 'name' | 'categoryKeys' | 'defaultMode'>): FamilyDefaults {
  const id = familyOf(s);
  const f = FAMILIES.find((x) => x.id === id);
  const base: FamilyDefaults = f ? { breathing: f.breathing, tempo: f.tempo, safetyNote: f.safetyNote } : {};
  // Tempo only means something for controlled rep work.
  if (s.defaultMode === 'time') base.tempo = undefined;
  return { ...base, ...OVERRIDES[s.id] };
}
