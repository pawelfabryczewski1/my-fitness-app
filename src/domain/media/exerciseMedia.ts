// Exercise visuals: which picture to show (animation, demo video or illustration) and how
// imported files are matched to exercises. Pure TypeScript, no React or Dexie. See DECISIONS.md D98–D103.

/** The three kinds of exercise visual. "animation" is the original rig (or your own upload on a custom exercise). */
export type VisualKind = 'animation' | 'video' | 'illustration';
/** What the user wants to see. "auto" = best available, following the priority list. */
export type MediaPreference = VisualKind | 'auto';

/** The two sets of pictures and videos: the drawn ones, and photo-like ones added next to them (D144). */
export type PictureStyle = 'illustrated' | 'realistic';
/** Shown until someone picks a style in the settings (D166). */
export const DEFAULT_PICTURE_STYLE: PictureStyle = 'realistic';
/** The kinds that come as files. The animation is drawn by the app and belongs to neither set. */
export type FileKind = 'video' | 'illustration';

export const VISUAL_KINDS: VisualKind[] = ['video', 'illustration', 'animation'];
export const DEFAULT_PRIORITY: VisualKind[] = ['video', 'illustration', 'animation'];

/** Where a video or illustration comes from: shipped with the app, or uploaded on this device. */
export type MediaSourceRef = { kind: 'builtin'; url: string } | { kind: 'asset'; assetId: string };

export interface VisualRef {
  src: MediaSourceRef;
  width?: number;
  height?: number;
  durationMs?: number;
  /** Set on files of the realistic set; the illustrated set has no mark. */
  style?: 'realistic';
  /** Small version for lists. */
  thumb?: MediaSourceRef;
  /** The illustrated file of the same kind, for when this one can't be loaded or sent to a TV. */
  fallback?: VisualRef;
}

/** The new media of one exercise. The animation is always available, so it is not listed. */
export interface ExerciseVisuals {
  video?: VisualRef;
  illustration?: VisualRef;
  /** Default presentation for this exercise, used when the preference is "auto". */
  preferred?: VisualKind;
}

/** Shipped media for one built-in exercise (src/data/seed/exerciseMedia.ts). Files live in the media store (src/data/mediaAddress.ts). */
export interface BuiltinMediaEntry {
  illustration?: { file: string; w: number; h: number };
  video?: { file: string; w: number; h: number; ms: number };
}

/**
 * Shipped realistic media (src/data/seed/realisticMedia.ts), files in realistic/ in the media store.
 * File names carry the fingerprint of the original, so a replaced picture has a new address and
 * a phone never keeps showing the old one from its cache.
 */
export interface RealisticMediaEntry {
  illustration?: { file: string; thumb: string; w: number; h: number };
  video?: { file: string; w: number; h: number; ms: number };
}

/** Device record (DB table exerciseMedia), keyed by exercise id. Never copies the exercise. */
export interface ExerciseMediaLink {
  id: string; // exercise id
  illustrationAssetId?: string;
  videoAssetId?: string;
  /** Shipped media hidden on this device by the admin ("Remove" on a built-in file). */
  hiddenBuiltin?: FileKind[];
  /** The realistic set, kept apart so that neither set can overwrite the other. */
  realisticIllustrationAssetId?: string;
  realisticThumbAssetId?: string;
  realisticVideoAssetId?: string;
  hiddenRealistic?: FileKind[];
  preferred?: VisualKind;
  createdAt: number;
  updatedAt: number;
}

/** Makes a priority list complete and free of repeats, keeping the given order first. */
export function normalizePriority(p: readonly VisualKind[] | undefined): VisualKind[] {
  const out: VisualKind[] = [];
  for (const k of [...(p ?? []), ...DEFAULT_PRIORITY]) if (VISUAL_KINDS.includes(k) && !out.includes(k)) out.push(k);
  return out;
}

export function availableKinds(v: ExerciseVisuals | undefined, failed: ReadonlySet<VisualKind> = new Set()): VisualKind[] {
  const out: VisualKind[] = [];
  if (v?.video && !failed.has('video')) out.push('video');
  if (v?.illustration && !failed.has('illustration')) out.push('illustration');
  out.push('animation');
  return out;
}

/**
 * The visual to show. A chosen kind wins when the exercise has it; otherwise (and in auto)
 * the exercise's own preferred kind, then the priority list. The animation is always there,
 * so the media area is never empty.
 */
export function pickVisual(pref: MediaPreference | undefined, available: readonly VisualKind[], priority?: readonly VisualKind[], exercisePreferred?: VisualKind): VisualKind {
  const has = (k: VisualKind | undefined): k is VisualKind => !!k && available.includes(k);
  if (pref && pref !== 'auto' && has(pref)) return pref;
  if ((!pref || pref === 'auto') && has(exercisePreferred)) return exercisePreferred;
  return normalizePriority(priority).find(has) ?? 'animation';
}

/**
 * The visual to show for these files. In the realistic set, Automatic prefers a realistic file over an
 * illustrated one of another kind; the animation keeps the place the priority list gives it.
 */
export function chooseVisual(v: ExerciseVisuals | undefined, pref: MediaPreference | undefined, priority?: readonly VisualKind[]): VisualKind {
  const available = availableKinds(v);
  const plain = pickVisual(pref, available, priority, v?.preferred);
  if (plain === 'animation' || plain === pref || v?.[plain]?.style === 'realistic') return plain;
  const order = normalizePriority(priority);
  const beforeAnimation = order.slice(0, order.indexOf('animation'));
  return beforeAnimation.find((k) => k !== 'animation' && v?.[k]?.style === 'realistic') ?? plain;
}

/** Identifies a file, to remember that it failed to load. */
export const sourceKey = (src: MediaSourceRef) => (src.kind === 'builtin' ? src.url : src.assetId);

/** Leaves out files that failed to load: the illustrated file of the same kind takes over, if there is one. */
export function withoutFailed(v: ExerciseVisuals, failed: ReadonlySet<string>): ExerciseVisuals {
  if (!failed.size) return v;
  const usable = (r: VisualRef | undefined): VisualRef | undefined => (r && failed.has(sourceKey(r.src)) ? usable(r.fallback) : r);
  return { ...v, video: usable(v.video), illustration: usable(v.illustration) };
}

/** What a TV can fetch by itself: files that ship with the app. An upload gives way to the shipped illustrated file. */
export function shippedOnly(v: ExerciseVisuals): ExerciseVisuals {
  const shipped = (r: VisualRef | undefined): VisualRef | undefined => (!r || r.src.kind === 'builtin' ? r : shipped(r.fallback));
  return { ...v, video: shipped(v.video), illustration: shipped(v.illustration) };
}

/** Puts the realistic files, where there are any, in front of the illustrated ones. Decided per kind. */
export function withRealistic(illustrated: ExerciseVisuals, builtin: RealisticMediaEntry | undefined, link: ExerciseMediaLink | undefined, baseUrl: string): ExerciseVisuals {
  const hidden = new Set(link?.hiddenRealistic ?? []);
  const out: ExerciseVisuals = { ...illustrated };
  const url = (file: string): MediaSourceRef => ({ kind: 'builtin', url: baseUrl + file });
  const asset = (assetId: string): MediaSourceRef => ({ kind: 'asset', assetId });
  const put = (kind: FileKind, ref: VisualRef) => { out[kind] = { ...ref, style: 'realistic', ...(illustrated[kind] && { fallback: illustrated[kind] }) }; };
  const v = builtin?.video;
  if (link?.realisticVideoAssetId) put('video', { src: asset(link.realisticVideoAssetId) });
  else if (v && !hidden.has('video')) put('video', { src: url(v.file), width: v.w, height: v.h, durationMs: v.ms });
  const i = builtin?.illustration;
  if (link?.realisticIllustrationAssetId) put('illustration', { src: asset(link.realisticIllustrationAssetId), ...(link.realisticThumbAssetId && { thumb: asset(link.realisticThumbAssetId) }) });
  else if (i && !hidden.has('illustration')) put('illustration', { src: url(i.file), thumb: url(i.thumb), width: i.w, height: i.h });
  return out;
}

/** Only the realistic files, without the illustrated ones standing in: for counting and managing them. */
export function realisticOnly(v: ExerciseVisuals | undefined): ExerciseVisuals {
  const own = (r: VisualRef | undefined) => (r?.style === 'realistic' ? r : undefined);
  return { video: own(v?.video), illustration: own(v?.illustration), preferred: v?.preferred };
}

/** Merges shipped media with this device's uploads: an upload replaces the shipped file of the same kind. */
export function mergeVisuals(builtin: BuiltinMediaEntry | undefined, link: ExerciseMediaLink | undefined, baseUrl: string): ExerciseVisuals {
  const hidden = new Set(link?.hiddenBuiltin ?? []);
  const out: ExerciseVisuals = {};
  if (link?.videoAssetId) out.video = { src: { kind: 'asset', assetId: link.videoAssetId } };
  else if (builtin?.video && !hidden.has('video')) out.video = { src: { kind: 'builtin', url: baseUrl + builtin.video.file }, width: builtin.video.w, height: builtin.video.h, durationMs: builtin.video.ms };
  if (link?.illustrationAssetId) out.illustration = { src: { kind: 'asset', assetId: link.illustrationAssetId } };
  else if (builtin?.illustration && !hidden.has('illustration')) out.illustration = { src: { kind: 'builtin', url: baseUrl + builtin.illustration.file }, width: builtin.illustration.w, height: builtin.illustration.h };
  if (link?.preferred) out.preferred = link.preferred;
  return out;
}

// ---------- file names and matching ----------

/** "90/90 Hip Switch" → "90-90-hip-switch". Same rule as the seed's `ex_<slug>` ids. */
export function slugify(s: string): string {
  return s.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/['’]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
}

const IMAGE_EXT = /\.(png|jpe?g|webp)$/i;
const VIDEO_EXT = /\.(mp4|m4v|mov|webm)$/i;

export interface ParsedMediaName {
  /** File name without the kind suffix and extension, e.g. "Barbell_Cossack_Squat". */
  base: string;
  kind: 'video' | 'illustration' | null;
}

/**
 * Reads the naming convention Exercise_Name_Illustration.png / Exercise_Name_Demo.mp4.
 * Without a suffix the extension decides (image = illustration, video = demo).
 */
export function parseMediaFileName(fileName: string): ParsedMediaName {
  const name = fileName.split(/[\\/]/).pop() ?? fileName;
  const ext = name.match(/\.[^.]+$/)?.[0] ?? '';
  const stem = name.slice(0, name.length - ext.length);
  const byExt = IMAGE_EXT.test(name) ? 'illustration' : VIDEO_EXT.test(name) ? 'video' : null;
  const m = stem.match(/^(.*?)[\s_-]+(illustration|illus|image|demo|video)$/i);
  if (!byExt) return { base: m ? m[1] : stem, kind: null };
  // The extension must agree with the suffix (a PNG called _Demo is still an image).
  return { base: m ? m[1] : stem, kind: byExt };
}

export interface MatchableExercise {
  id: string;
  name: string;
  aliases: string[];
  deletedAt?: number;
}

export type MatchResult =
  | { status: 'matched'; exerciseId: string; by: 'id' | 'name' | 'alias' }
  | { status: 'ambiguous'; candidates: string[] }
  | { status: 'unmatched' };

export interface ExerciseIndex {
  byId: Map<string, string>;
  byName: Map<string, string[]>;
  byAlias: Map<string, string[]>;
}

export function buildExerciseIndex(exercises: readonly MatchableExercise[]): ExerciseIndex {
  const byId = new Map<string, string>();
  const byName = new Map<string, string[]>();
  const byAlias = new Map<string, string[]>();
  const add = (m: Map<string, string[]>, k: string, id: string) => { if (!k) return; const l = m.get(k) ?? []; if (!l.includes(id)) l.push(id); m.set(k, l); };
  for (const e of exercises) {
    if (e.deletedAt) continue;
    byId.set(slugify(e.id.replace(/^ex_/, '')), e.id);
    byId.set(slugify(e.id), e.id);
    add(byName, slugify(e.name), e.id);
    for (const a of e.aliases) add(byAlias, slugify(a), e.id);
  }
  return { byId, byName, byAlias };
}

/** Exercise id first (stable), then exact name, then alias. Several hits = ambiguous, never a silent guess. */
export function matchExercise(base: string, index: ExerciseIndex): MatchResult {
  const slug = slugify(base);
  if (!slug) return { status: 'unmatched' };
  const id = index.byId.get(slug);
  if (id) return { status: 'matched', exerciseId: id, by: 'id' };
  const names = index.byName.get(slug) ?? [];
  if (names.length === 1) return { status: 'matched', exerciseId: names[0], by: 'name' };
  if (names.length > 1) return { status: 'ambiguous', candidates: names };
  const aliases = index.byAlias.get(slug) ?? [];
  if (aliases.length === 1) return { status: 'matched', exerciseId: aliases[0], by: 'alias' };
  if (aliases.length > 1) return { status: 'ambiguous', candidates: aliases };
  return { status: 'unmatched' };
}

/**
 * Realistic files are named with the exercise id: "90-90-hamstring-flush.png", with or without "ex_".
 * Only upper and lower case may differ; a similar name is never taken for a match.
 */
export function matchExactId(fileName: string, exercises: readonly MatchableExercise[]): MatchResult {
  const key = (s: string) => s.toLowerCase().replace(/^ex_/, '');
  const stem = key((fileName.split(/[\\/]/).pop() ?? fileName).replace(/\.[^.]+$/, ''));
  const found = stem ? exercises.filter((e) => !e.deletedAt && key(e.id) === stem) : [];
  return found.length === 1 ? { status: 'matched', exerciseId: found[0].id, by: 'id' } : { status: 'unmatched' };
}

/** Short fingerprint of a file's content: the same file gives the same one on a phone and in the import script. */
export async function fingerprint(bytes: BufferSource): Promise<string> {
  const d = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
  return [...d.slice(0, 6)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

/** A new realistic file, one that would replace another, or the very same file again. */
export type RealisticState = 'new' | 'replaces' | 'unchanged';
export const shippedFingerprint = (file: string | undefined) => file?.match(/\.([0-9a-f]{12})\.\w+$/)?.[1];

export interface ImportCandidate {
  fileName: string;
  size: number;
}

export interface PlannedImport {
  fileName: string;
  kind: 'video' | 'illustration' | null;
  match: MatchResult;
  /** Same exercise and kind already used by an earlier file in this batch, or the very same file twice. */
  duplicateOf?: string;
}

/** Plans a bulk import: kind and exercise for each file, with duplicates flagged. Nothing is assigned here. */
export function planImport(files: readonly ImportCandidate[], exercises: readonly MatchableExercise[], style: PictureStyle = 'illustrated'): PlannedImport[] {
  const index = buildExerciseIndex(exercises);
  const seenFiles = new Map<string, string>();
  const seenTargets = new Map<string, string>();
  return files.map((f) => {
    const parsed = parseMediaFileName(f.fileName);
    const match = parsed.kind ? (style === 'realistic' ? matchExactId(f.fileName, exercises) : matchExercise(parsed.base, index)) : ({ status: 'unmatched' } as const);
    const plan: PlannedImport = { fileName: f.fileName, kind: parsed.kind, match };
    const fileKey = `${f.fileName.toLowerCase()}|${f.size}`;
    if (seenFiles.has(fileKey)) plan.duplicateOf = seenFiles.get(fileKey);
    else seenFiles.set(fileKey, f.fileName);
    if (!plan.duplicateOf && match.status === 'matched' && parsed.kind) {
      const key = `${match.exerciseId}|${parsed.kind}`;
      if (seenTargets.has(key)) plan.duplicateOf = seenTargets.get(key);
      else seenTargets.set(key, f.fileName);
    }
    return plan;
  });
}

export interface ImportSummary {
  imported: number;
  matched: number;
  unmatched: number;
  duplicates: number;
  failed: number;
}

export type ImportOutcome = 'imported' | 'unmatched' | 'duplicate' | 'failed' | 'skipped';

export function summarize(outcomes: readonly { outcome: ImportOutcome; autoMatched: boolean }[]): ImportSummary {
  const s: ImportSummary = { imported: 0, matched: 0, unmatched: 0, duplicates: 0, failed: 0 };
  for (const o of outcomes) {
    if (o.outcome === 'imported') s.imported++;
    if (o.autoMatched) s.matched++;
    if (o.outcome === 'unmatched') s.unmatched++;
    if (o.outcome === 'duplicate') s.duplicates++;
    if (o.outcome === 'failed') s.failed++;
  }
  return s;
}

/** Fits a w×h box into a max edge, keeping the aspect ratio (never upscales). */
export function fitWithin(w: number, h: number, maxEdge: number): { w: number; h: number } {
  const k = Math.min(1, maxEdge / Math.max(w, h));
  return { w: Math.round(w * k), h: Math.round(h * k) };
}
