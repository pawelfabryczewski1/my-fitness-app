// Puts reviewed effort scores (export of LevelApp-Effort-Review.html) into the app, and says how much of the catalogue is covered.
//   npm run effort:import -- <file.json> [--check]     check a file, or write it
//   npm run effort:import -- --audit                   only the coverage
import { readFileSync, writeFileSync } from 'node:fs';
import { EXERCISE_SEEDS } from '../src/data/seed/exercises';
import { ALL_PRESETS } from '../src/data/seed/presetCircuits';
import library from '../src/data/seed/workoutLibrary.json';
import { applyReview, type RatingsFile } from '../src/domain/planner/reviewImport';

const OUT = new URL('../src/data/seed/effort/effortRatings.json', import.meta.url);
const args = process.argv.slice(2);
const path = args.find((a) => !a.startsWith('--'));
const ids = new Set(EXERCISE_SEEDS.map((e) => e.id.replace(/^ex_/, '')));
const audit = (f: RatingsFile) => {
  const provisional = new Set(Object.values(f.provisional).flat());
  const missing = [...ids].filter((id) => !provisional.has(id) && f.reviewed[id] === undefined);
  const gone = [...new Set([...provisional, ...Object.keys(f.reviewed)])].filter((id) => !ids.has(id));
  console.log(`${ids.size} exercises: ${Object.keys(f.reviewed).length} reviewed, ${[...ids].filter((id) => provisional.has(id) && f.reviewed[id] === undefined).length} provisional, ${missing.length} without a score${missing.length ? ` (${missing.join(', ')})` : ''}. Scores without an exercise: ${gone.length}${gone.length ? ` (${gone.join(', ')})` : ''}.`);
  console.log(`${ALL_PRESETS.length + library.workouts.length} workouts ship with the app, ${Object.keys(f.workouts).length} have a reviewed score of their own.`);
};
const have = JSON.parse(readFileSync(OUT, 'utf8')) as RatingsFile;
if (!path) { if (!args.includes('--audit')) throw new Error('Which file? npm run effort:import -- <file.json> [--check], or --audit'); audit(have); } else {
  const r = applyReview(have, JSON.parse(readFileSync(path, 'utf8')), ids);
  if (r.problems.length) { console.error(`Nothing was changed. ${r.problems.length} problems:\n${r.problems.slice(0, 30).join('\n')}`); process.exit(1); }
  if (!args.includes('--check')) writeFileSync(OUT, JSON.stringify(r.file));
  console.log(`${r.reviewed} reviewed, ${r.held.length} on hold${args.includes('--check') ? ' (checked only, nothing written)' : ''}.`);
  audit(r.file);
}
