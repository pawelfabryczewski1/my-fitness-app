import type { DiagramFrame, Exercise, ExerciseExplainer, ExplainerVideo } from '../types';

/**
 * Explainers ("i" info panel). Pure helpers, no React or Dexie.
 *
 * Where an explainer comes from:
 * - your own exercise: `exercise.explainer` (or its legacy steps/cues/mistakes);
 * - a built-in: the admin edit if there is one, else the seed extras merged with the
 *   exercise's own steps/cues/mistakes.
 */

export const MAX_VIDEOS = 3;
export const DEFAULT_CAPTIONS = ['Start position', 'Peak of the movement', 'Return'] as const;

/** Extra fields the seed adds on top of a built-in exercise's steps, cues and mistakes. */
export interface SeedExplainerExtras {
  summary?: string;
  /** Fix for each of the exercise's commonMistakes, same order. */
  fixes?: string[];
  breathing?: string;
  tempo?: string;
  safetyNote?: string;
  regressionId?: string;
  progressionId?: string;
  videos?: ExplainerVideo[];
}

export function fromLegacy(ex: Pick<Exercise, 'instructions' | 'formCues' | 'commonMistakes'>, extras: SeedExplainerExtras = {}, updatedBy = 'seed'): ExerciseExplainer {
  return {
    summary: extras.summary,
    steps: [...ex.instructions],
    cues: [...ex.formCues],
    mistakes: ex.commonMistakes.map((mistake, i) => ({ mistake, fix: extras.fixes?.[i] ?? '' })),
    breathing: extras.breathing,
    tempo: extras.tempo,
    safetyNote: extras.safetyNote,
    regressionId: extras.regressionId,
    progressionId: extras.progressionId,
    videos: extras.videos ?? [],
    updatedAt: 0,
    updatedBy,
  };
}

export function resolveExplainer(ex: Exercise, opts: { edit?: ExerciseExplainer; seed?: SeedExplainerExtras } = {}): ExerciseExplainer {
  if (ex.isCustom) return ex.explainer ?? fromLegacy(ex, {}, 'me');
  if (opts.edit) return opts.edit;
  return fromLegacy(ex, opts.seed ?? {});
}

/** Copies the explainer's text back into the older fields that export/import and the player cue line read. */
export function legacyFields(e: ExerciseExplainer): Pick<Exercise, 'instructions' | 'formCues' | 'commonMistakes'> {
  return { instructions: [...e.steps], formCues: [...e.cues], commonMistakes: e.mistakes.map((m) => m.mistake) };
}

/** After the exercise editor changed steps/cues/mistakes, carry them into the explainer, keeping known fixes. */
export function syncFromLegacy(ex: Exercise, now = Date.now()): ExerciseExplainer {
  const base = ex.explainer ?? fromLegacy(ex, {}, 'me');
  const fixes = new Map(base.mistakes.map((m) => [m.mistake.trim().toLowerCase(), m.fix]));
  return {
    ...base,
    steps: [...ex.instructions],
    cues: [...ex.formCues],
    mistakes: ex.commonMistakes.map((mistake) => ({ mistake, fix: fixes.get(mistake.trim().toLowerCase()) ?? '' })),
    updatedAt: now,
    updatedBy: 'me',
  };
}

// ---------- sections ----------
export type ExplainerTab = 'guide' | 'steps' | 'video';

export function hasGuide(e: ExerciseExplainer): boolean {
  return !!(e.summary || e.steps.length || e.cues.length || e.mistakes.length || e.breathing || e.tempo || e.safetyNote || e.regressionId || e.progressionId);
}
/** Every exercise has an animation (or a guessed one), so diagrams exist unless frames are uploads that went missing. */
export function hasSteps(e: ExerciseExplainer, canDrawRig: boolean): boolean {
  return canDrawRig || (e.diagramFrames?.some((f) => f.source.kind === 'upload') ?? false);
}
export function hasVideo(e: ExerciseExplainer): boolean {
  return e.videos.length > 0;
}
export function availableTabs(e: ExerciseExplainer, canDrawRig: boolean): ExplainerTab[] {
  const tabs: ExplainerTab[] = [];
  if (hasGuide(e)) tabs.push('guide');
  if (hasSteps(e, canDrawRig)) tabs.push('steps');
  if (hasVideo(e)) tabs.push('video');
  return tabs;
}

/** The three diagram frames, filling gaps with frames drawn from the animation. */
export function diagramFrames(e: ExerciseExplainer): DiagramFrame[] {
  const poses = ['start', 'peak', 'end'] as const;
  return poses.map((pose, i) => {
    const f = e.diagramFrames?.[i];
    return {
      source: f?.source ?? { kind: 'rig', pose },
      caption: f?.caption?.trim() || DEFAULT_CAPTIONS[i],
      alt: f?.alt,
      arrows: f?.arrows ?? true,
    };
  });
}

/** Recommended first, then alternatives; at most 3. */
export function orderedVideos(videos: ExplainerVideo[]): ExplainerVideo[] {
  return [...videos].sort((a, b) => Number(b.isRecommended) - Number(a.isRecommended)).slice(0, MAX_VIDEOS);
}

// ---------- YouTube ----------
const YT_ID = /^[A-Za-z0-9_-]{11}$/;

/** Parses any common YouTube link (watch, youtu.be, shorts, embed, live, nocookie, m.). Returns null when it is not one. */
export function parseYouTube(input: string): { youtubeId: string; startSec?: number } | null {
  let url: URL;
  try {
    url = new URL(input.trim().match(/^https?:\/\//i) ? input.trim() : `https://${input.trim()}`);
  } catch {
    return null;
  }
  const host = url.hostname.replace(/^(www|m|music)\./, '');
  let id: string | null = null;
  if (host === 'youtu.be') id = url.pathname.split('/')[1] ?? null;
  else if (host === 'youtube.com' || host === 'youtube-nocookie.com') {
    if (url.pathname === '/watch') id = url.searchParams.get('v');
    else {
      const m = url.pathname.match(/^\/(?:shorts|embed|live|v)\/([^/?#]+)/);
      id = m?.[1] ?? null;
    }
  }
  if (!id || !YT_ID.test(id)) return null;
  const t = url.searchParams.get('t') ?? url.searchParams.get('start');
  const startSec = t ? parseTimestamp(t) : undefined;
  return { youtubeId: id, ...(startSec ? { startSec } : {}) };
}

/** Accepts "95", "1:35", "1:02:05", "1m35s", "95s". */
export function parseTimestamp(s: string): number | undefined {
  const v = s.trim();
  if (!v) return undefined;
  if (/^\d+$/.test(v)) return Number(v);
  const hms = v.match(/^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s)?$/);
  if (hms && (hms[1] || hms[2] || hms[3])) return Number(hms[1] ?? 0) * 3600 + Number(hms[2] ?? 0) * 60 + Number(hms[3] ?? 0);
  const parts = v.split(':');
  if (parts.length < 2 || parts.length > 3 || parts.some((p) => !/^\d+$/.test(p))) return undefined;
  return parts.reduce((acc, p) => acc * 60 + Number(p), 0);
}

export function formatTimestamp(sec: number | undefined): string {
  if (sec === undefined) return '';
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = sec % 60;
  const ss = String(s).padStart(2, '0');
  return h ? `${h}:${String(m).padStart(2, '0')}:${ss}` : `${m}:${ss}`;
}

export interface VideoPick { name: string; youtubeId: string; startSec?: number; endSec?: number }

/**
 * Reads a list of reviewed videos, one per line: "Cat-Cow: <YouTube link> | 0:00 to 0:33".
 * "start" and "end" mean the whole video; lines ending in "find another" are skipped.
 */
export function parseVideoPicks(text: string): { picks: VideoPick[]; problems: string[] } {
  const picks: VideoPick[] = [];
  const problems: string[] = [];
  for (const line of text.split('\n').map((l) => l.trim())) {
    if (!line || !line.includes(': ') || /: find another$/i.test(line)) continue;
    const m = line.match(/^(.+?):\s+(\S+)\s*\|\s*(\S+)\s+to\s+(\S+)$/);
    const link = m && parseYouTube(m[2]);
    if (!m || !link) { problems.push(`Can't read: ${line}`); continue; }
    const startSec = m[3].toLowerCase() === 'start' ? 0 : parseTimestamp(m[3]);
    const endSec = m[4].toLowerCase() === 'end' ? undefined : parseTimestamp(m[4]);
    if (startSec === undefined || (endSec === undefined && m[4].toLowerCase() !== 'end')) { problems.push(`Can't read the times: ${line}`); continue; }
    if (picks.some((p) => p.name.toLowerCase() === m[1].toLowerCase())) { problems.push(`Twice in the list: ${m[1]}`); continue; }
    picks.push({ name: m[1], youtubeId: link.youtubeId, ...(startSec ? { startSec } : {}), ...(endSec !== undefined ? { endSec } : {}) });
  }
  return { picks, problems };
}

/** Privacy-enhanced embed; only loaded after the user taps play. */
export function embedUrl(v: Pick<ExplainerVideo, 'youtubeId' | 'startSec' | 'endSec'>): string {
  const p = new URLSearchParams({ autoplay: '1', playsinline: '1', rel: '0', modestbranding: '1', cc_load_policy: '1' });
  if (v.startSec) p.set('start', String(Math.floor(v.startSec)));
  if (v.endSec) p.set('end', String(Math.floor(v.endSec)));
  return `https://www.youtube-nocookie.com/embed/${v.youtubeId}?${p}`;
}

export function thumbnailUrl(youtubeId: string): string {
  return `https://i.ytimg.com/vi/${youtubeId}/hqdefault.jpg`;
}

export function watchUrl(v: Pick<ExplainerVideo, 'youtubeId' | 'startSec'>): string {
  return `https://www.youtube.com/watch?v=${v.youtubeId}${v.startSec ? `&t=${Math.floor(v.startSec)}s` : ''}`;
}

// ---------- validation (admin editor and your own exercises) ----------
export interface ExplainerProblem { field: string; message: string }

export function validateExplainer(e: ExerciseExplainer): ExplainerProblem[] {
  const out: ExplainerProblem[] = [];
  if (e.videos.length > MAX_VIDEOS) out.push({ field: 'videos', message: `At most ${MAX_VIDEOS} videos (one recommended and two alternatives).` });
  if (e.videos.length && e.videos.filter((v) => v.isRecommended).length !== 1) out.push({ field: 'videos', message: 'Mark exactly one video as recommended.' });
  for (const [i, v] of e.videos.entries()) {
    if (!YT_ID.test(v.youtubeId)) out.push({ field: `videos.${i}`, message: 'That is not a YouTube link.' });
    if (v.startSec !== undefined && v.endSec !== undefined && v.endSec <= v.startSec) out.push({ field: `videos.${i}`, message: '"End at" must be after "Start at".' });
  }
  if (e.tempo && !/^\d+(-\d+){1,3}$/.test(e.tempo.trim())) out.push({ field: 'tempo', message: 'Tempo looks like 3-1-1 (seconds down, pause, up).' });
  if (e.diagramFrames && e.diagramFrames.length !== 3) out.push({ field: 'diagramFrames', message: 'The diagram has exactly three steps.' });
  return out;
}

/** Recommended flag stays on exactly one video: the first one if none is marked. */
export function normaliseVideos(videos: ExplainerVideo[]): ExplainerVideo[] {
  const list = videos.slice(0, MAX_VIDEOS);
  const rec = list.findIndex((v) => v.isRecommended);
  return list.map((v, i) => ({ ...v, isRecommended: i === (rec < 0 ? 0 : rec) }));
}
