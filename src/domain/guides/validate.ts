// Checks the content of guides and release notes. `npm test` runs it over everything that ships, and the app runs it
// at start, so that one bad entry is left out instead of breaking the rest.
import type { Announcement, Area, Guide, Release } from './types';

export interface Registry {
  targets: ReadonlySet<string>; routes: ReadonlySet<string>; areas: readonly Area[]; copy: Readonly<Record<string, string>>; features: ReadonlySet<string>;
  /** Routes with one fixed address: only these can be a way in. */
  fixedRoutes: ReadonlySet<string>;
}
export interface Problem { id: string; what: string }

const twice = (ids: string[]) => [...new Set(ids.filter((x, i) => ids.indexOf(x) !== i))];
const isDay = (d: string) => /^\d{4}-\d{2}-\d{2}$/.test(d) && !Number.isNaN(Date.parse(d)) && new Date(`${d}T00:00:00Z`).toISOString().slice(0, 10) === d;
const isBuild = (n: number | undefined) => n === undefined || (Number.isInteger(n) && n > 0);

export function guideProblems(g: Guide, r: Registry): string[] {
  const out: string[] = [];
  const text = (key: string | undefined, where: string) => { if (key !== undefined && !r.copy[key]?.trim()) out.push(`no text for ${where}: ${key}`); };
  if (!Number.isInteger(g.revision) || g.revision < 1) out.push('revision must be a whole number from 1');
  if ((g.compatibleFrom ?? 1) > g.revision) out.push('compatibleFrom is above the revision');
  if (!r.areas.some((a) => a.key === g.area)) out.push(`unknown area ${g.area}`);
  if (!r.fixedRoutes.has(g.entry)) out.push(`entry ${g.entry} is not a fixed screen`);
  text(g.title, 'the title'); text(g.outcome, 'the outcome'); text(g.done, 'the end card');
  if (!g.steps.length) out.push('has no steps');
  if (g.steps[0] && g.steps[0].route !== g.entry) out.push('the first step is not on the entry screen');
  for (const id of twice(g.steps.map((s) => s.id))) out.push(`step ${id} is there twice`);
  g.steps.forEach((s, i) => {
    const at = `step ${s.id}`;
    const next = g.steps[i + 1];
    if (!r.routes.has(s.route)) out.push(`${at}: unknown route ${s.route}`);
    text(s.title, at); text(s.action, at); text(s.finish, at);
    if (!s.variants.length) out.push(`${at}: has no variant`);
    if (s.finish && next) out.push(`${at}: only the last step can have a finish label`);
    if (s.kind === 'try' && !s.advance) out.push(`${at}: nothing says when it is done`);
    if (s.kind === 'try' && !s.action) out.push(`${at}: has no button for people who can't tap the control`);
    if (s.advance?.on === 'route') {
      if (!r.routes.has(s.advance.route)) out.push(`${at}: unknown route ${s.advance.route}`);
      // A step may only lead forward, to the next step. That also rules out circles.
      if (next?.route !== s.advance.route) out.push(`${at}: leads to ${s.advance.route}, but the next step is elsewhere`);
    } else if (next && next.route !== s.route && !(r.fixedRoutes.has(next.route))) out.push(`${at}: the next step can't be reached`);
    s.variants.forEach((v, n) => {
      if (v.target && !r.targets.has(v.target)) out.push(`${at}: unknown target ${v.target}`);
      for (const k of v.reveal ?? []) if (!r.targets.has(k)) out.push(`${at}: unknown target ${k}`);
      if (v.reveal && !v.target) out.push(`${at}: reveals something but has no target`);
      text(v.body, at);
      if (!v.target && n < s.variants.length - 1) out.push(`${at}: the variants after the plain one are never used`);
      // Without the screen the step leads to, everything after it hangs in the air.
      const tries = (v.kind ?? s.kind) === 'try';
      if (!tries && s.advance?.on === 'route' && !v.ends && next) out.push(`${at}: "${v.body}" can't go on, so it has to end the guide`);
      if (tries && !v.target) out.push(`${at}: can't try a step without a target`);
    });
  });
  return out;
}

export function announcementProblems(n: Announcement, r: Registry, guides: Guide[], releases: Release[]): string[] {
  const out: string[] = [];
  for (const key of [n.title, n.body, n.details]) if (key !== undefined && !r.copy[key]?.trim()) out.push(`no text: ${key}`);
  if (!r.areas.some((a) => a.key === n.area)) out.push(`unknown area ${n.area}`);
  const release = releases.find((x) => x.key === n.release);
  if (!release) out.push(`unknown release ${n.release}`);
  if (n.requiresFeature && !r.features.has(n.requiresFeature)) out.push(`unknown feature ${n.requiresFeature}`);
  if (!isBuild(n.minBuild) || !isBuild(n.maxBuild)) out.push('builds are whole numbers from 1');
  if (n.minBuild !== undefined && n.maxBuild !== undefined && n.minBuild > n.maxBuild) out.push('minBuild is above maxBuild');
  if (release && n.maxBuild !== undefined && n.maxBuild < release.build) out.push('maxBuild is before its release');
  if (n.promoteUntil !== undefined && (!isDay(n.promoteUntil) || (release && n.promoteUntil < release.date))) out.push('promoteUntil is not a day after the release');
  const a = n.action;
  if (a && a.type !== 'start-guide' && a.type !== 'open') out.push('unknown action');
  if (a?.type === 'start-guide' && !guides.some((g) => g.id === a.guideId)) out.push(`unknown guide ${a.guideId}`);
  if (a?.type === 'open' && !r.fixedRoutes.has(a.route)) out.push(`${a.route} is not a screen that can be opened`);
  return out;
}

export function releaseProblems(releases: Release[], appBuild: number): Problem[] {
  return [
    ...twice(releases.map((x) => x.key)).map((id) => ({ id, what: 'release is there twice' })),
    ...releases.filter((x) => !isDay(x.date)).map((x) => ({ id: x.key, what: `${x.date} is not a day` })),
    ...releases.filter((x) => !isBuild(x.build) || x.build > appBuild).map((x) => ({ id: x.key, what: `build ${x.build} is not between 1 and this app's build ${appBuild}` })),
  ];
}

export interface Content { guides: Guide[]; announcements: Announcement[]; releases: Release[]; build: number }

export function problems(c: Content, r: Registry): Problem[] {
  return [
    ...twice(c.guides.map((g) => g.id)).map((id) => ({ id, what: 'guide is there twice' })),
    ...twice(c.announcements.map((n) => n.id)).map((id) => ({ id, what: 'update is there twice' })),
    ...releaseProblems(c.releases, c.build),
    ...c.guides.flatMap((g) => guideProblems(g, r).map((what) => ({ id: g.id, what }))),
    ...c.announcements.flatMap((n) => announcementProblems(n, r, c.guides, c.releases).map((what) => ({ id: n.id, what }))),
  ];
}

/** The content without the entries that have a problem. */
export function usable(c: Content, r: Registry): Content {
  const bad = new Set(problems(c, r).map((p) => p.id));
  return bad.size ? { ...c, guides: c.guides.filter((g) => !bad.has(g.id)), announcements: c.announcements.filter((n) => !bad.has(n.id)), releases: c.releases.filter((x) => !bad.has(x.key)) } : c;
}
