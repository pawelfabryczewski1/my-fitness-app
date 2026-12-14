/**
 * Makes admin explainer edits part of the built-in library for everyone.
 * Export them on the phone (Settings → Admin → Export explainer edits), then:
 *
 *   npm run explainers:ship -- path/to/levelapp-explainer-edits.json
 *
 * Edits merge into src/data/seed/explainers/shippedEdits.ts (newer edit per exercise wins).
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { SHIPPED_EDITS } from '../src/data/seed/explainers/shippedEdits';
import { EXERCISE_SEEDS } from '../src/data/seed/exercises';
import { isExplainerEditsFile } from '../src/data/explainerFiles';
import { validateExplainer } from '../src/domain/explainer/explainer';

const file = process.argv[2];
if (!file) throw new Error('usage: npm run explainers:ship -- <exported file>');
const data: unknown = JSON.parse(readFileSync(file, 'utf8'));
if (!isExplainerEditsFile(data)) throw new Error('not an explainer edits file');
const ids = new Set(EXERCISE_SEEDS.map((s) => s.id));
const merged = new Map(SHIPPED_EDITS.map((e) => [e.id, e]));
let n = 0;
for (const e of data.edits) {
  if (!ids.has(e.id)) { console.warn(`skipped ${e.id}: not a built-in exercise`); continue; }
  const problems = validateExplainer(e.explainer);
  if (problems.length) { console.warn(`skipped ${e.id}: ${problems.map((p) => p.message).join(' ')}`); continue; }
  const prev = merged.get(e.id);
  if (prev && prev.explainer.updatedAt >= e.explainer.updatedAt) continue;
  merged.set(e.id, e);
  n++;
}
const list = [...merged.values()].sort((a, b) => a.id.localeCompare(b.id));
const path = new URL('../src/data/seed/explainers/shippedEdits.ts', import.meta.url);
const src = readFileSync(path, 'utf8').replace(/export const SHIPPED_EDITS: ExplainerEdit\[\] = [\s\S]*$/, `export const SHIPPED_EDITS: ExplainerEdit[] = ${JSON.stringify(list, null, 2)};\n`);
writeFileSync(path, src);
console.log(`${n} explainer edit(s) shipped, ${list.length} in total`);
