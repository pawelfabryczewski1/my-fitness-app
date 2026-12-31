// Turns a workouts file (format of LevelApp-workouts.json, D175) into src/data/seed/workoutLibrary.json.
//   npm run workouts:import -- <file.json> [--check]
// Refuses the whole file when anything in it doesn't fit the app: unknown exercises, wrong names or lengths, double names.
import { readFileSync, writeFileSync } from 'node:fs';
import { EXERCISE_SEEDS } from '../src/data/seed/exercises';
import { ALL_PRESETS } from '../src/data/seed/presetCircuits';
import { circuitFromLibrary, type WorkoutLibrary } from '../src/domain/templates/library';
import { summarizeCircuit } from '../src/domain/summary/summary';
import type { Difficulty, Exercise } from '../src/domain/types';

interface Station { order: number; position: number; exerciseId: string; name: string; startSec: number; workSec: number; sideSwitchSec: number | null; restAfterSec: number; coaching: string }
interface Source {
  id: string; name: string; level: string; folder: string; tags: string[]; setup: string[]; description: string; effort: string;
  durationSec: number; prepareSec: number; finishSec: number; circuits: { number: number; stations: Station[] }[];
}

const OUT = new URL('../src/data/seed/workoutLibrary.json', import.meta.url);
/** Notes to the person making the app, in words for the person training. */
const REWORDED: Record<string, string> = {
  'Stand with one foot on the bench. Follow the written steps and hide the seated illustration.': 'Stand with one foot on the bench. Follow the written steps.',
};

const args = process.argv.slice(2);
const file = args.find((a) => !a.startsWith('--'));
if (!file) throw new Error('Which file? npm run workouts:import -- <file.json> [--check]');
const { workouts } = JSON.parse(readFileSync(file, 'utf8')) as { workouts: Source[] };

const exercises = new Map(EXERCISE_SEEDS.map((e) => [e.id, e as Exercise]));
const problems: string[] = [];
const taken = new Set(ALL_PRESETS.map((p) => p.name.toLowerCase()));
const ids = new Set<string>();
const lib: WorkoutLibrary = { notes: [], efforts: [], setups: [], folders: [], workouts: [] };
/** Position of a text in a list, added when new. */
const at = (list: string[], text: string) => { const i = list.indexOf(text); return i >= 0 ? i : list.push(text) - 1; };

for (const w of workouts) {
  const bad = (text: string) => problems.push(`${w.name}: ${text}`);
  if (!/^[a-z0-9-]+$/.test(w.id) || ids.has(w.id)) bad(`id ${w.id} is not usable or used twice`);
  if (taken.has(w.name.toLowerCase())) bad('there is a workout with this name already');
  ids.add(w.id);
  taken.add(w.name.toLowerCase());
  const level = w.level.toLowerCase() as Difficulty;
  if (!['beginner', 'intermediate', 'advanced'].includes(level)) bad(`level ${w.level}`);
  let clock = w.prepareSec;
  w.circuits.forEach((c, ci) => c.stations.forEach((s, si) => {
    const e = exercises.get(`ex_${s.exerciseId}`);
    if (!e) return bad(`unknown exercise ${s.exerciseId}`);
    if (e.name !== s.name) bad(`${s.exerciseId} is called ${e.name}, not ${s.name}`);
    if (s.workSec !== 40 || s.sideSwitchSec !== (e.isUnilateral ? 20 : null)) bad(`${s.name}: work time or sides`);
    if (s.startSec !== clock) bad(`${s.name} starts at ${s.startSec}, not ${clock}`);
    const last = si === c.stations.length - 1;
    if (s.restAfterSec !== (!last ? 20 : ci < w.circuits.length - 1 ? 120 : 0)) bad(`${s.name}: rest ${s.restAfterSec}`);
    clock += s.workSec + s.restAfterSec;
  }));
  if (w.prepareSec !== 30 || clock + w.finishSec !== w.durationSec) bad(`length ${clock + w.finishSec}, not ${w.durationSec}`);

  lib.workouts.push({
    id: w.id, name: w.name, level, folder: at(lib.folders, w.folder), tags: w.tags, text: w.description.trim(), effort: at(lib.efforts, w.effort.trim()),
    ...(w.setup.length && { setup: w.setup.map((x) => at(lib.setups, x)) }), finish: w.finishSec,
    circuits: w.circuits.map((c) => c.stations.map((s) => (s.coaching ? [s.exerciseId, at(lib.notes, REWORDED[s.coaching] ?? s.coaching)] : s.exerciseId))),
  });
  const total = problems.length ? w.durationSec : summarizeCircuit(circuitFromLibrary(lib, lib.workouts.at(-1)!, (id) => exercises.get(id)), (id) => exercises.get(id)).totalSec;
  if (total !== w.durationSec) bad(`${total} s in the app, ${w.durationSec} s in the file`);
}

if (problems.length) { console.error(problems.join('\n')); process.exit(1); }
console.log(`${workouts.length} workouts fit.`);
if (!args.includes('--check')) {
  const { workouts: list, ...texts } = lib;
  // One line per workout, so a change to one is one line in the history.
  writeFileSync(OUT, `{${JSON.stringify(texts).slice(1, -1)},\n"workouts":[\n${list.map((x) => JSON.stringify(x)).join(',\n')}\n]}\n`);
  console.log(`Written to ${OUT.pathname}. New workouts reach people only after raising LIBRARY_KEY in src/data/seed/workoutLibrary.ts.`);
}
