/**
 * The media store (Cloudflare R2, D157): uploads exercise pictures and videos and checks that they are there.
 *
 *   npm run media:upload -- <folder>   upload everything in <folder> under the same paths
 *   npm run media:check                every file the app lists is in the store (no keys needed; used when publishing)
 *
 * The import commands use it by themselves once src/data/mediaAddress.ts has an address. Uploading needs
 * R2_ACCOUNT_ID, R2_ACCESS_KEY_ID and R2_SECRET_ACCESS_KEY as environment variables; they never go in the code.
 * A file that is already in the store is never overwritten: phones keep files for months, so a changed file
 * needs a new name (its fingerprint is part of it).
 */
import { execFileSync } from 'node:child_process';
import { readdirSync, readFileSync, renameSync } from 'node:fs';
import { extname, join, relative } from 'node:path';
import { pathToFileURL } from 'node:url';
import { AwsClient } from 'aws4fetch';
import { MEDIA_ADDRESS } from '../src/data/mediaAddress';
import { BUILTIN_EXERCISE_MEDIA } from '../src/data/seed/exerciseMedia';
import { REALISTIC_EXERCISE_MEDIA } from '../src/data/seed/realisticMedia';

export const storeAddress = process.env.VITE_MEDIA_ADDRESS ?? MEDIA_ADDRESS;
const root = new URL('..', import.meta.url).pathname;
/** Where the import commands write: a scratch folder that is uploaded, or the app's own folder without a store. */
export const mediaDir = join(root, storeAddress ? '.media' : 'public/exercise-media');

/** The list of everything in the store (path → bytes), itself in the store so that it can be read without keys. */
const INDEX = 'index.json';
export type StoreIndex = Record<string, number>;
const TYPES: Record<string, string> = { '.webp': 'image/webp', '.mp4': 'video/mp4', '.json': 'application/json' };

function connect() {
  const { R2_ACCOUNT_ID: account, R2_ACCESS_KEY_ID: accessKeyId, R2_SECRET_ACCESS_KEY: secretAccessKey } = process.env;
  if (!account || !accessKeyId || !secretAccessKey) throw new Error('Uploading needs R2_ACCOUNT_ID, R2_ACCESS_KEY_ID and R2_SECRET_ACCESS_KEY (README, "Exercise media").');
  const client = new AwsClient({ accessKeyId, secretAccessKey, service: 's3', region: 'auto' });
  const endpoint = process.env.R2_ENDPOINT ?? `https://${account}.r2.cloudflarestorage.com`;
  return { client, bucket: `${endpoint}/${process.env.R2_BUCKET ?? 'levelapp-media'}` };
}

async function put(key: string, body: Uint8Array<ArrayBuffer>, overwrite = false): Promise<'uploaded' | 'there'> {
  const { client, bucket } = connect();
  const type = TYPES[extname(key)];
  if (!type) throw new Error(`${key}: only .webp and .mp4 files go in the store`);
  const res = await client.fetch(`${bucket}/${key.split('/').map(encodeURIComponent).join('/')}`, {
    method: 'PUT', body,
    headers: { 'content-type': type, 'cache-control': overwrite ? 'no-cache' : 'public, max-age=31536000, immutable', ...(!overwrite && { 'if-none-match': '*' }) },
  });
  if (res.status === 412) return 'there';
  if (!res.ok) throw new Error(`${key}: upload refused (${res.status}) ${(await res.text()).slice(0, 300)}`);
  return 'uploaded';
}

/** What is really in the bucket, asked from the bucket itself. */
export async function listStore(): Promise<StoreIndex> {
  const { client, bucket } = connect();
  const out: StoreIndex = {};
  let next: string | undefined;
  do {
    const res = await client.fetch(`${bucket}?list-type=2${next ? `&continuation-token=${encodeURIComponent(next)}` : ''}`);
    const xml = await res.text();
    if (!res.ok) throw new Error(`The store can't be listed (${res.status}) ${xml.slice(0, 300)}`);
    for (const [, item] of xml.matchAll(/<Contents>([\s\S]*?)<\/Contents>/g)) {
      const key = item.match(/<Key>(.*?)<\/Key>/)![1];
      if (key !== INDEX) out[key] = Number(item.match(/<Size>(\d+)<\/Size>/)![1]);
    }
    next = xml.match(/<NextContinuationToken>(.*?)<\/NextContinuationToken>/)?.[1];
  } while (next);
  return out;
}

/** Stops an import before any work when the keys are missing or wrong. */
export const storeReady = async () => { if (storeAddress) await listStore(); };

/** Uploads these paths of a folder. Without a store there is nothing to do: the files are already in the app. */
export async function uploadFiles(dir: string, files: string[]): Promise<number> {
  let sent = 0;
  const left = [...files];
  await Promise.all(Array.from({ length: 8 }, async () => {
    for (let f = left.shift(); f; f = left.shift()) if (await put(f, new Uint8Array(readFileSync(join(dir, f)))) === 'uploaded') sent++;
  }));
  return sent;
}

export async function saveIndex(): Promise<StoreIndex> {
  const index = await listStore();
  await put(INDEX, new TextEncoder().encode(JSON.stringify(Object.fromEntries(Object.entries(index).sort(([a], [b]) => (a < b ? -1 : 1))))), true);
  return index;
}

/** Every file the app may ask for. */
export const listedFiles = () => [
  ...Object.values(BUILTIN_EXERCISE_MEDIA).flatMap((m) => [m.illustration?.file, m.video?.file]),
  ...Object.values(REALISTIC_EXERCISE_MEDIA).flatMap((m) => [m.illustration?.file, m.illustration?.thumb, m.video?.file]),
].filter((f) => f !== undefined);

/**
 * A silent sound track for a demo video; the picture is copied, not encoded again. iPhone sends a video without
 * sound to a TV as sound only (D136). Files in the app's own folder get theirs when the app is published
 * (scripts/tv-sound.sh), files for the store before they are uploaded.
 */
export function addSilence(file: string) {
  const out = `${file}.sound.mp4`;
  execFileSync('ffmpeg', ['-nostdin', '-v', 'error', '-y', '-i', file, '-f', 'lavfi', '-i', 'anullsrc=r=44100:cl=mono', '-map', '0:v:0', '-map', '1:a', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '8k', '-shortest', '-movflags', '+faststart', out], { stdio: 'ignore' });
  renameSync(out, file);
}

async function check() {
  if (!storeAddress) { console.log('No media store: the files are in the app itself.'); return; }
  const res = await fetch(`${storeAddress}${INDEX}`, { cache: 'no-store' });
  if (!res.ok) throw new Error(`The media store does not answer: ${storeAddress}${INDEX} (${res.status})`);
  const index = await res.json() as StoreIndex;
  const files = listedFiles();
  const missing = files.filter((f) => !index[f]);
  if (missing.length) throw new Error(`${missing.length} of ${files.length} files are not in the media store:\n${missing.slice(0, 20).map((f) => `  ${f}`).join('\n')}`);
  console.log(`All ${files.length} pictures and videos are in the media store.`);
}

async function upload(folder: string) {
  const files = readdirSync(folder, { recursive: true, withFileTypes: true }).filter((d) => d.isFile() && !d.name.startsWith('.')).map((d) => relative(folder, join(d.parentPath, d.name)));
  const have = await listStore();
  const todo = files.filter((f) => !(f in have));
  const sent = await uploadFiles(folder, todo);
  const index = await saveIndex();
  console.log(`Uploaded ${sent}, already there ${files.length - sent}. The store has ${Object.keys(index).length} files, ${Math.round(Object.values(index).reduce((a, b) => a + b, 0) / 1e6)} MB.`);
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const [command, folder] = process.argv.slice(2);
  if (command === 'check') await check();
  else if (command === 'upload' && folder) await upload(folder);
  else throw new Error('usage: npm run media:upload -- <folder> | npm run media:check');
}
