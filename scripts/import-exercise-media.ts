/**
 * Ships exercise illustrations and demo videos with the app (for everyone).
 *
 *   npm run media:import -- <folder> [--force] [--map File_Name.png=ex_some-id ...]
 *
 * Reads every file under <folder> (sub-folders too) named Exercise_Name_Illustration.png/.jpg
 * or Exercise_Name_Demo.mp4, matches it to a built-in exercise (id, then name, then alias),
 * compresses it with ffmpeg into public/exercise-media/<slug>/ and records it in
 * src/data/seed/exerciseMedia.ts. Unmatched and ambiguous files are listed, never guessed;
 * use --map to assign them by hand. Needs ffmpeg and ffprobe on the PATH.
 */
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { EXERCISE_SEEDS } from '../src/data/seed/exercises';
import { BUILTIN_EXERCISE_MEDIA } from '../src/data/seed/exerciseMedia';
import { planImport, summarize, type BuiltinMediaEntry, type ImportOutcome } from '../src/domain/media/exerciseMedia';

const args = process.argv.slice(2);
const folder = args.find((a) => !a.startsWith('--') && !a.includes('='));
if (!folder) throw new Error('usage: npm run media:import -- <folder> [--force] [--map File.png=ex_id]');
const force = args.includes('--force');
const manual = new Map(args.filter((a) => a.includes('=') && !a.startsWith('--')).map((a) => a.split('=') as [string, string]));

const root = new URL('..', import.meta.url).pathname;
const outRoot = join(root, 'public/exercise-media');
const ids = new Set(EXERCISE_SEEDS.map((e) => e.id));

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((n) => {
    const p = join(dir, n);
    if (n.startsWith('.') || n === 'renderer' || n === 'node_modules') return [];
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
}

const paths = walk(folder).filter((p) => /\.(png|jpe?g|webp|mp4|m4v|mov|webm)$/i.test(p));
const plans = planImport(paths.map((p) => ({ fileName: relative(folder, p), size: statSync(p).size })), EXERCISE_SEEDS);
const manifest: Record<string, BuiltinMediaEntry> = structuredClone(BUILTIN_EXERCISE_MEDIA);

const probe = (file: string) => {
  const out = execFileSync('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height:format=duration', '-of', 'json', file], { encoding: 'utf8' });
  const j = JSON.parse(out) as { streams: { width: number; height: number }[]; format?: { duration?: string } };
  return { w: j.streams[0].width, h: j.streams[0].height, ms: Math.round(Number(j.format?.duration ?? 0) * 1000) };
};
const ffmpeg = (a: string[]) => execFileSync('ffmpeg', ['-v', 'error', '-y', ...a], { stdio: 'inherit' });
const fresh = (src: string, out: string) => !force && existsSync(out) && statSync(out).mtimeMs >= statSync(src).mtimeMs;

const outcomes: { outcome: ImportOutcome; autoMatched: boolean }[] = [];
const report: string[] = [];
plans.forEach((plan, i) => {
  const src = paths[i];
  const forced = manual.get(plan.fileName) ?? manual.get(plan.fileName.split('/').pop()!);
  const exerciseId = forced ?? (plan.match.status === 'matched' ? plan.match.exerciseId : undefined);
  const autoMatched = !forced && plan.match.status === 'matched';
  if (!plan.kind) { outcomes.push({ outcome: 'unmatched', autoMatched: false }); report.push(`? ${plan.fileName}: not an illustration or demo file`); return; }
  if (plan.duplicateOf) { outcomes.push({ outcome: 'duplicate', autoMatched }); report.push(`= ${plan.fileName}: duplicate of ${plan.duplicateOf}`); return; }
  if (!exerciseId || !ids.has(exerciseId)) {
    outcomes.push({ outcome: 'unmatched', autoMatched: false });
    report.push(plan.match.status === 'ambiguous'
      ? `? ${plan.fileName}: ambiguous (${plan.match.candidates.join(', ')}), add --map "${plan.fileName.split('/').pop()}=<id>"`
      : `? ${plan.fileName}: no exercise found${forced ? ` (${forced} is not a built-in id)` : ''}`);
    return;
  }
  const slug = exerciseId.replace(/^ex_/, '');
  const dir = join(outRoot, slug);
  mkdirSync(dir, { recursive: true });
  try {
    const entry = (manifest[exerciseId] ??= {});
    if (plan.kind === 'illustration') {
      const out = join(dir, `${slug}-illustration.webp`);
      // 1920 px on the long edge keeps every detail on a phone or laptop at ~30–60 kB.
      if (!fresh(src, out)) ffmpeg(['-i', src, '-vf', "scale='if(gt(iw,ih),min(1920,iw),-2)':'if(gt(iw,ih),-2,min(1920,ih))'", '-c:v', 'libwebp', '-quality', '80', out]);
      const p = probe(out);
      entry.illustration = { file: `${slug}/${slug}-illustration.webp`, w: p.w, h: p.h };
    } else {
      const out = join(dir, `${slug}-demo.mp4`);
      // 720p H.264 without sound, moov atom first so playback starts at once; loops cleanly.
      if (!fresh(src, out)) ffmpeg(['-i', src, '-an', '-vf', "scale='if(gt(iw,ih),min(1280,iw),-2)':'if(gt(iw,ih),-2,min(1280,ih))'", '-c:v', 'libx264', '-profile:v', 'main', '-pix_fmt', 'yuv420p', '-crf', '26', '-preset', 'slow', '-movflags', '+faststart', out]);
      const p = probe(out);
      entry.video = { file: `${slug}/${slug}-demo.mp4`, w: p.w, h: p.h, ms: p.ms };
      if (p.ms > 10_000) report.push(`! ${plan.fileName}: ${Math.round(p.ms / 1000)} s long (about 5 s is recommended)`);
    }
    outcomes.push({ outcome: 'imported', autoMatched });
  } catch (e) {
    outcomes.push({ outcome: 'failed', autoMatched });
    report.push(`✗ ${plan.fileName}: ${(e as Error).message}`);
  }
});

const sorted = Object.fromEntries(Object.entries(manifest).sort(([a], [b]) => a.localeCompare(b)));
const path = join(root, 'src/data/seed/exerciseMedia.ts');
const src = readFileSync(path, 'utf8').replace(/export const BUILTIN_EXERCISE_MEDIA: Record<string, BuiltinMediaEntry> = [\s\S]*$/, `export const BUILTIN_EXERCISE_MEDIA: Record<string, BuiltinMediaEntry> = {\n${Object.entries(sorted).map(([k, v]) => `  ${JSON.stringify(k)}: ${JSON.stringify(v)},`).join('\n')}\n};\n`);
writeFileSync(path, src);

const s = summarize(outcomes);
for (const line of report) console.log(line);
console.log(`\nImported ${s.imported} · matched automatically ${s.matched} · unmatched ${s.unmatched} · duplicates ${s.duplicates} · failed ${s.failed}`);
console.log(`${Object.keys(sorted).length} exercises have shipped media.`);
