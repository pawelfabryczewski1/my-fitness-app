/**
 * Ships realistic exercise pictures and videos with the app (for everyone), next to the illustrated ones.
 *
 *   npm run media:realistic -- <folder> [--check] [--replace | --replace=<id>,<id>]
 *   npm run media:realistic -- --remove=<id>.png,<id>.mp4
 *   npm run media:realistic -- --list=<file.xlsx>
 *
 * Every file under <folder> is named with the exercise id: 90-90-hamstring-flush.png (or .jpg, .webp,
 * .mp4, .mov), with or without "ex_". Only an exact id matches; anything else is listed, not imported.
 * The script first prints what it found. New files are then compressed with ffmpeg into
 * public/exercise-media/realistic/ and recorded in src/data/seed/realisticMedia.ts. A file that would
 * replace a realistic one is only listed until --replace says so; files that were imported before are
 * skipped, so the same folder can be used for every batch. --check stops after the list.
 * Illustrated files are never touched. With a media store (src/data/mediaAddress.ts, D157) the files go there
 * instead of into public/; replaced and removed ones stay in the store, for phones with an older version. Needs ffmpeg and ffprobe on the PATH.
 */
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, relative } from 'node:path';
import { EXERCISE_SEEDS } from '../src/data/seed/exercises';
import { REALISTIC_EXERCISE_MEDIA } from '../src/data/seed/realisticMedia';
import { fingerprint, planImport, shippedFingerprint, type FileKind, type RealisticMediaEntry } from '../src/domain/media/exerciseMedia';
import { addSilence, listStore, mediaDir as base, saveIndex, storeAddress, storeReady, uploadFiles } from './media-store';
import { writeXlsx } from '../src/domain/table/xlsx';

/** GitHub Pages: a published site may be no larger than 1 GB. */
const SITE_LIMIT_MB = 1000;
/** Cloudflare R2: free up to 10 GB over all buckets, and the originals are in there too. */
const STORE_LIMIT_MB = 5000;

const args = process.argv.slice(2);
const option = (name: string) => args.find((a) => a === `--${name}` || a.startsWith(`--${name}=`));
const values = (name: string) => option(name)?.split('=')[1]?.split(',').map((s) => s.trim()).filter(Boolean) ?? [];
const folder = args.find((a) => !a.startsWith('--'));
const unknown = args.filter((a) => a.startsWith('--') && !/^--(check|replace|remove|list)(=|$)/.test(a));
if (unknown.length || (!folder && !values('remove').length && !values('list').length)) {
  throw new Error(`${unknown.length ? `unknown option ${unknown.join(' ')}\n` : ''}usage: npm run media:realistic -- <folder> [--check] [--replace[=id,id]] | --remove=<id>.png | --list=<file.xlsx>`);
}

const root = new URL('..', import.meta.url).pathname;
const manifestPath = join(root, 'src/data/seed/realisticMedia.ts');
const manifest: Record<string, RealisticMediaEntry> = structuredClone(REALISTIC_EXERCISE_MEDIA);
const slugOf = (id: string) => id.replace(/^ex_/, '');
const bare = (s: string) => s.toLowerCase().replace(/\.[^.]+$/, '').replace(/^ex_/, '');

function save() {
  const lines = Object.entries(manifest).filter(([, m]) => m.illustration || m.video).sort(([a], [b]) => (a < b ? -1 : 1)).map(([k, m]) => `  ${JSON.stringify(k)}: ${JSON.stringify(m)},\n`);
  const marker = 'export const REALISTIC_EXERCISE_MEDIA: Record<string, RealisticMediaEntry> = {';
  const src = readFileSync(manifestPath, 'utf8');
  writeFileSync(manifestPath, `${src.slice(0, src.indexOf(marker))}${marker}\n${lines.join('')}};\n`);
}
const drop = (...files: (string | undefined)[]) => { for (const f of files) if (f) rmSync(join(base, f), { force: true }); };
function removeKind(id: string, kind: FileKind) {
  const m = manifest[id];
  drop(m?.[kind]?.file, kind === 'illustration' ? m?.illustration?.thumb : undefined);
  if (m) delete m[kind];
}

const probe = (file: string) => {
  const j = JSON.parse(execFileSync('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height:format=duration', '-of', 'json', file], { encoding: 'utf8' })) as { streams: { width: number; height: number }[]; format?: { duration?: string } };
  return { w: j.streams[0].width, h: j.streams[0].height, ms: Math.round(Number(j.format?.duration ?? 0) * 1000) };
};
const ffmpeg = (a: string[]) => execFileSync('ffmpeg', ['-nostdin', '-v', 'error', '-y', ...a], { stdio: 'ignore' });
/** Longest edge at most n pixels, own shape, never enlarged. */
const fit = (n: number, even = false) => `scale='min(${n},iw)':'min(${n},ih)':force_original_aspect_ratio=decrease${even ? ':force_divisible_by=2' : ''}:flags=lanczos`;

async function convert(src: string, id: string, kind: FileKind, hash: string) {
  const slug = slugOf(id);
  const dir = `realistic/${slug}`;
  const tmp = mkdtempSync(join(tmpdir(), 'realistic-'));
  try {
    const out: [string, string][] = [];
    let entry: RealisticMediaEntry;
    if (kind === 'illustration') {
      const full = join(tmp, 'full.webp');
      const thumb = join(tmp, 'thumb.webp');
      // 1600 px: sharp on a phone held close and on a TV. 400 px: list rows on the sharpest screens.
      ffmpeg(['-i', src, '-frames:v', '1', '-vf', fit(1600), '-c:v', 'libwebp', '-quality', '80', full]);
      ffmpeg(['-i', src, '-frames:v', '1', '-vf', fit(400), '-c:v', 'libwebp', '-quality', '75', thumb]);
      const p = probe(full);
      entry = { illustration: { file: `${dir}/${slug}.${hash}.webp`, thumb: `${dir}/${slug}-thumb.${hash}.webp`, w: p.w, h: p.h } };
      out.push([full, entry.illustration!.file], [thumb, entry.illustration!.thumb]);
    } else {
      const video = join(tmp, 'video.mp4');
      // The bit rate has a ceiling, so 5 s stay under about 0.6 MB and all exercises fit on the site (D144).
      ffmpeg(['-i', src, '-map', '0:v:0', '-an', '-vf', fit(1080, true), '-c:v', 'libx264', '-profile:v', 'high', '-pix_fmt', 'yuv420p', '-crf', '26', '-maxrate', '900k', '-bufsize', '900k', '-preset', 'slow', '-movflags', '+faststart', video]);
      const p = probe(video);
      if (storeAddress) addSilence(video);
      entry = { video: { file: `${dir}/${slug}.${hash}.mp4`, w: p.w, h: p.h, ms: p.ms } };
      out.push([video, entry.video!.file]);
    }
    mkdirSync(join(base, dir), { recursive: true });
    for (const [from, to] of out) { writeFileSync(join(base, `${to}.tmp`), readFileSync(from)); renameSync(join(base, `${to}.tmp`), join(base, to)); }
    if (storeAddress) await uploadFiles(base, out.map(([, to]) => to));
    // Only once the new file is in place.
    removeKind(id, kind);
    manifest[id] = { ...manifest[id], ...entry };
    return entry;
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
}

function walk(dir: string): string[] {
  return readdirSync(dir).filter((n) => !n.startsWith('.')).sort().flatMap((n) => {
    const p = join(dir, n);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
}
const mb = (bytes: number) => Math.round(bytes / 1e5) / 10;

async function sizes() {
  const stored = storeAddress ? await listStore() : undefined;
  const sizeOf = (files: string[]) => files.reduce((n, f) => n + (stored ? stored[f] ?? 0 : statSync(join(base, f)).size), 0);
  const all = Object.values(manifest);
  const pics = all.flatMap((m) => (m.illustration ? [m.illustration.file, m.illustration.thumb] : []));
  const vids = all.flatMap((m) => (m.video ? [m.video.file] : []));
  const nPics = pics.length / 2;
  const total = EXERCISE_SEEDS.length;
  const site = stored ? sizeOf(Object.keys(stored)) : walk(join(root, 'public')).reduce((n, f) => n + statSync(f).size, 0);
  const now = sizeOf(pics) + sizeOf(vids);
  // Until there are real videos to measure, count each at the ceiling for 5 s.
  const perVideo = vids.length ? sizeOf(vids) / vids.length : 600_000;
  const perPicture = nPics ? sizeOf(pics) / nPics : 80_000;
  const all_ = site - now + total * (perPicture + perVideo);
  console.log(`\nRealistic: ${nPics} of ${total} exercises with a picture (${mb(sizeOf(pics))} MB), ${vids.length} with a video (${mb(sizeOf(vids))} MB).`);
  const limit = stored ? STORE_LIMIT_MB : SITE_LIMIT_MB;
  console.log(`${stored ? 'Files in the media store' : 'App files'} now ${mb(site)} MB. Estimate with every picture and video: ${mb(all_)} MB of ${limit} MB ${stored ? 'free' : 'allowed'}.`);
  if (site > limit * 0.8e6 || all_ > limit * 1e6) console.log('! Close to or over the limit: lower the video quality before adding more.');
}

async function importFolder(dir: string) {
  const paths = walk(dir);
  const plans = planImport(paths.map((p) => ({ fileName: relative(dir, p), size: statSync(p).size })), EXERCISE_SEEDS, 'realistic');
  const groups = { new: [] as string[], replaces: [] as string[], unchanged: [] as string[], duplicate: [] as string[], unmatched: [] as string[], unsupported: [] as string[] };
  const jobs: { src: string; name: string; id: string; kind: FileKind; hash: string }[] = [];
  const replaceAll = option('replace') === '--replace';
  const replaceIds = new Set(values('replace').map(bare));
  for (const [i, plan] of plans.entries()) {
    const name = plan.fileName;
    if (!plan.kind) { groups.unsupported.push(name); continue; }
    if (plan.match.status !== 'matched') { groups.unmatched.push(name); continue; }
    if (plan.duplicateOf) { groups.duplicate.push(`${name}  (same exercise as ${plan.duplicateOf}, which is used)`); continue; }
    const id = plan.match.exerciseId;
    const hash = await fingerprint(readFileSync(paths[i]));
    const old = manifest[id]?.[plan.kind]?.file;
    if (old && shippedFingerprint(old) === hash && (storeAddress || existsSync(join(base, old)))) { groups.unchanged.push(name); continue; }
    const ok = !old || replaceAll || replaceIds.has(slugOf(id));
    groups[old ? 'replaces' : 'new'].push(`${name}${old ? (ok ? '  (will be replaced)' : `  (kept as it is; add --replace=${slugOf(id)} to replace it)`) : ''}`);
    if (ok) jobs.push({ src: paths[i], name, id, kind: plan.kind, hash });
  }
  const titles: Record<keyof typeof groups, string> = {
    new: 'New', replaces: 'Already has a realistic file, and this one is different', unchanged: 'Already imported, no change', duplicate: 'Duplicates (skipped)',
    unmatched: 'No exercise with this ID (not imported)', unsupported: 'Not a picture or video (skipped)',
  };
  for (const k of Object.keys(groups) as (keyof typeof groups)[]) if (groups[k].length) console.log(`${titles[k]}: ${groups[k].length}\n${groups[k].map((x) => `  ${x}`).join('\n')}`);
  if (option('check')) { console.log('\nChecked only, nothing imported.'); return; }
  await storeReady();
  let done = 0;
  const failed: string[] = [];
  for (const j of jobs) {
    try {
      const e = await convert(j.src, j.id, j.kind, j.hash);
      done++;
      if (e.video && e.video.ms > 10_000) console.log(`! ${j.name}: ${Math.round(e.video.ms / 1000)} s long (about 5 s is recommended)`);
      // Kept up to date after each file, so a run that is stopped can simply be started again.
      save();
    } catch (e) { failed.push(`${j.name}: could not be read, converted or uploaded (${(e as Error).message.split('\n')[0]})`); }
  }
  console.log(`\nImported ${done}, failed ${failed.length}${failed.length ? `\n${failed.map((f) => `  ${f}`).join('\n')}` : ''}`);
  if (failed.length) process.exitCode = 1;
  if (storeAddress) await saveIndex();
  await sizes();
}

for (const f of values('remove')) {
  const id = Object.keys(manifest).find((k) => slugOf(k) === bare(f));
  const kind: FileKind | undefined = /\.(mp4|mov)$/i.test(f) ? 'video' : /\.(png|jpe?g|webp)$/i.test(f) ? 'illustration' : undefined;
  if (!id || !kind || !manifest[id][kind]) { console.log(`? ${f}: no realistic file to remove`); process.exitCode = 1; continue; }
  removeKind(id, kind);
  save();
  if (!storeAddress && !readdirSync(join(base, 'realistic', slugOf(id))).length) rmSync(join(base, 'realistic', slugOf(id)), { recursive: true });
  console.log(`Removed ${f}`);
}
if (folder) await importFolder(folder);
const [list] = values('list');
if (list) {
  const rows = [...EXERCISE_SEEDS].sort((a, b) => a.name.localeCompare(b.name)).map((e) => {
    const slug = slugOf(e.id);
    return [e.name, slug, `${slug}.png`, `${slug}.mp4`, manifest[e.id]?.illustration ? 'yes' : 'no', manifest[e.id]?.video ? 'yes' : 'no'];
  });
  writeFileSync(list, writeXlsx([{ name: 'Exercise IDs', widths: [44, 44, 48, 48, 18, 18], rows: [['Exercise', 'ID', 'Picture file name', 'Video file name', 'Realistic picture', 'Realistic video'], ...rows] }]));
  console.log(`${rows.length} exercises listed in ${list}`);
}
