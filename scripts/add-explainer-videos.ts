/**
 * Adds reviewed YouTube videos to the built-in explainers, from a list of picks:
 *
 *   Cat-Cow: https://youtu.be/1Y0YjXS9sKI | 0:00 to 0:33
 *   Hip Circles: https://youtu.be/D_kQzMB_HkY | start to end      (whole video)
 *   Leg Swings: find another                                      (skipped)
 *
 *   npm run explainers:videos -- docs/video-picks/batch-1.txt
 *
 * Title and channel come from YouTube, which also tells whether a video may be embedded.
 * The pick becomes the recommended video; one that was recommended before is replaced.
 * Nothing is written when any line has a problem. The explainer's `updatedAt` stays, so a
 * text edit made on a phone is not hidden by an added video.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { EXERCISE_SEEDS } from '../src/data/seed/exercises';
import { SHIPPED_EDITS } from '../src/data/seed/explainers/shippedEdits';
import { parseVideoPicks, validateExplainer } from '../src/domain/explainer/explainer';
import type { ExplainerVideo } from '../src/domain/types';

const file = process.argv[2];
if (!file) throw new Error('usage: npm run explainers:videos -- <picks file>');

const idByName = new Map(EXERCISE_SEEDS.map((s) => [s.name.toLowerCase(), s.id]));
const edits = new Map(SHIPPED_EDITS.map((e) => [e.id, e]));
const { picks, problems } = parseVideoPicks(readFileSync(file, 'utf8'));

for (const p of picks) {
  const id = idByName.get(p.name.toLowerCase());
  const edit = id ? edits.get(id) : undefined;
  if (!edit) { problems.push(`${p.name}: not a built-in exercise with an explainer`); continue; }
  const url = `https://www.youtube.com/watch?v=${p.youtubeId}`;
  const res = await fetch(`https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(url)}`);
  if (!res.ok) { problems.push(`${p.name}: YouTube answered ${res.status} (removed, private or not embeddable)`); continue; }
  const info = (await res.json()) as { title: string; author_name: string };
  const video: ExplainerVideo = {
    youtubeId: p.youtubeId,
    url,
    title: info.title.replace(/\s+/g, ' ').trim(),
    channel: info.author_name.trim(),
    ...(p.startSec ? { startSec: p.startSec } : {}),
    ...(p.endSec !== undefined ? { endSec: p.endSec } : {}),
    isRecommended: true,
  };
  const others = edit.explainer.videos.filter((v) => !v.isRecommended && v.youtubeId !== video.youtubeId);
  const explainer = { ...edit.explainer, videos: [video, ...others] };
  for (const x of validateExplainer(explainer)) problems.push(`${p.name}: ${x.message}`);
  edits.set(edit.id, { ...edit, explainer });
  console.log(`${p.name}: ${video.title} (${video.channel})`);
}
if (problems.length) {
  console.error(`Nothing written:\n${problems.join('\n')}`);
  process.exit(1);
}

const path = new URL('../src/data/seed/explainers/shippedEdits.ts', import.meta.url);
const list = [...edits.values()].sort((a, b) => a.id.localeCompare(b.id));
writeFileSync(path, readFileSync(path, 'utf8').replace(/export const SHIPPED_EDITS: ExplainerEdit\[\] = [\s\S]*$/, () => `export const SHIPPED_EDITS: ExplainerEdit[] = ${JSON.stringify(list, null, 2)};\n`));
console.log(`${picks.length} video(s) added`);
