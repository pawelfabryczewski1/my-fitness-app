// Which release notes a person sees, and which are marked as new. Pure functions; see tests/guides.test.ts.
import type { Announcement, Platform, Release, UpdateMemory } from './types';

export interface UpdateContext {
  releases: Release[];
  /** Today, YYYY-MM-DD, on this phone. */
  today: string;
  build: number;
  platform: Platform;
  feature: (key: string) => boolean;
  /** May this person open the area it is about? */
  area: (key: string) => boolean;
}

/** The one place where builds are compared. Builds are whole numbers that only go up. */
export const compareBuilds = (a: number, b: number) => Math.sign(a - b);

const releaseOf = (n: Announcement, c: UpdateContext) => c.releases.find((r) => r.key === n.release);

export function eligible(n: Announcement, c: UpdateContext): boolean {
  const r = releaseOf(n, c);
  if (!r || n.withdrawn || r.date > c.today || compareBuilds(r.build, c.build) > 0) return false;
  if (n.minBuild !== undefined && compareBuilds(c.build, n.minBuild) < 0) return false;
  if (n.maxBuild !== undefined && compareBuilds(c.build, n.maxBuild) > 0) return false;
  if (n.platforms && !n.platforms.includes(c.platform)) return false;
  return (!n.requiresFeature || c.feature(n.requiresFeature)) && c.area(n.area);
}

/** Newest first; inside one release the order of the catalog. */
export function visibleUpdates(all: Announcement[], c: UpdateContext): Announcement[] {
  const date = (n: Announcement) => releaseOf(n, c)!.date;
  return all.filter((n) => eligible(n, c)).sort((a, b) => date(b).localeCompare(date(a)) || compareBuilds(releaseOf(b, c)!.build, releaseOf(a, c)!.build));
}

const promoted = (n: Announcement, c: UpdateContext) => !n.promoteUntil || n.promoteUntil >= c.today;

/**
 * Takes in what has become visible since last time. The first time: quiet history on a new installation, and only the
 * latest release marked as new for someone who already used the app. Later, whatever appears is new, also when a
 * feature is switched on for this person long after its release, as long as it is still promoted.
 */
export function takeIn(m: UpdateMemory, list: Announcement[], c: UpdateContext, fresh: boolean): UpdateMemory {
  const first = m.build === undefined;
  const unseen = list.filter((n) => !m.known[n.id]);
  if (!unseen.length && m.build === c.build) return m;
  const latest = list[0]?.release;
  const known = { ...m.known };
  for (const n of unseen) known[n.id] = promoted(n, c) && (first ? !fresh && n.release === latest : true) ? 'new' : 'quiet';
  return { ...m, build: c.build, known };
}

export const isUnread = (n: Announcement, m: UpdateMemory, c: UpdateContext) => m.known[n.id] === 'new' && !m.read[n.id] && promoted(n, c);
export const markRead = (m: UpdateMemory, ids: string[], now: number): UpdateMemory => ({ ...m, read: { ...Object.fromEntries(ids.map((id) => [id, now])), ...m.read } });
