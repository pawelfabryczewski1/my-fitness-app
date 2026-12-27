import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { DEFAULT_ROLE_PERMISSIONS, type Permission } from '../src/access/permissions';
import { visiblePillars } from '../src/app/nav';
import { invitation, mayInvite, POLICY, stopsManual, type InviteContext } from '../src/domain/guides/policy';
import * as P from '../src/domain/guides/progress';
import { DEFAULT_PREFS, NO_ACTIVITY, NO_UPDATES, type Announcement, type Guide, type Release } from '../src/domain/guides/types';
import { compareBuilds, eligible, isUnread, markRead, takeIn, visibleUpdates, type UpdateContext } from '../src/domain/guides/updates';
import { announcementProblems, guideProblems, problems, usable, type Registry } from '../src/domain/guides/validate';
import { registry, shipped } from '../src/features/guides/content';
import { GUIDES } from '../src/features/guides/guides';
import { place } from '../src/features/guides/place';
import { AREAS, areasOn, mayOpen, onScreen, SAFE, SCREENS, screen, TARGETS } from '../src/features/guides/registry';

const guide = (patch: Partial<Guide> = {}): Guide => ({
  id: 'g', revision: 2, area: 'a', kind: 'introduction', entry: 'home', title: 'x', outcome: 'x',
  steps: [{ id: 's1', route: 'home', kind: 'explain', title: 'x', variants: [{ target: 't', body: 'x' }] }, { id: 's2', route: 'home', kind: 'explain', title: 'x', variants: [{ body: 'x' }] }], ...patch,
});
const NOW = 1_000_000_000_000;

describe('guide progress', () => {
  const g = guide();
  it('goes from new to paused to completed, and a paused replay stays completed underneath', () => {
    let a = P.started(NO_ACTIVITY, 'g', 1);
    expect(P.statusOf(g, a)).toBe('new');
    a = P.pausedAt(a, g, 's2', '/x', 2);
    expect(P.statusOf(g, a)).toBe('paused');
    expect(P.resumeAt(g, a)).toEqual({ index: 1, path: '/x' });
    a = P.completed(a, g, 3);
    expect(P.statusOf(g, a)).toBe('completed');
    a = P.pausedAt(a, g, 's1', undefined, 4);
    expect(P.statusOf(g, a)).toBe('paused');
    expect(P.statusOf(g, P.startOver(a, 'g'))).toBe('completed');
  });
  it('resumes by step id; a changed flow or a missing step starts over and says so', () => {
    const a = P.pausedAt(NO_ACTIVITY, guide({ revision: 1 }), 's2', undefined, 1);
    expect(P.resumeAt(guide({ steps: [guide().steps[1], guide().steps[0]] }), a).index).toBe(0);
    expect(P.resumeAt(guide({ compatibleFrom: 2 }), a)).toEqual({ index: 0, note: 'changed' });
    expect(P.resumeAt(guide({ steps: [guide().steps[0]] }), a)).toEqual({ index: 0, note: 'changed' });
  });
  it('reset forgets only the guides you name', () => {
    const a = P.dismissed(P.started(P.started(NO_ACTIVITY, 'g', 1), 'h', 1), g);
    const r = P.reset(a, ['g']);
    expect([P.hasActivity(r, 'g'), P.hasActivity(r, 'h')]).toEqual([false, true]);
  });
});

describe('suggestions', () => {
  const intro = guide({ id: 'intro' });
  const preview = guide({ id: 'preview', kind: 'feature-preview' });
  const note: Announcement = { id: 'n', release: 'r', area: 'a', category: 'new', title: 'x', body: 'x', action: { type: 'start-guide', guideId: 'preview' } };
  const on: InviteContext = { prefs: { suggest: true, areas: ['a'], badges: true, previews: false }, activity: NO_ACTIVITY, guides: [intro, preview], areas: ['a'], fresh: [note], shownThisSession: 0, now: NOW };

  it('are off until you turn them on, and only in areas you chose', () => {
    expect(DEFAULT_PREFS).toEqual({ suggest: false, areas: [], badges: true, previews: false });
    expect(invitation({ ...on, prefs: DEFAULT_PREFS })).toBeUndefined();
    expect(invitation({ ...on, prefs: { ...on.prefs, areas: ['b'] } })).toBeUndefined();
    expect(invitation({ ...on, prefs: { ...on.prefs, suggest: false, previews: true } })).toBeUndefined();
    expect(invitation(on)?.id).toBe('intro');
  });
  it('prefer a preview of something new, when previews are on', () => {
    expect(invitation({ ...on, prefs: { ...on.prefs, previews: true } })?.id).toBe('preview');
    expect(invitation({ ...on, prefs: { ...on.prefs, previews: true }, fresh: [] })?.id).toBe('intro');
  });
  it('come once a session and never while you are doing something', () => {
    expect(invitation({ ...on, shownThisSession: 1 })).toBeUndefined();
    for (const busy of ['workout', 'run', 'intro', 'dialog', 'typing', 'update'] as const) expect(invitation({ ...on, busy })).toBeUndefined();
    expect([stopsManual('workout'), stopsManual('run'), stopsManual('dialog'), stopsManual(undefined)]).toEqual([true, true, false, false]);
  });
  it('Later waits seven days; a dismissed, paused or finished guide is quiet until its next revision', () => {
    const later = P.snoozed(NO_ACTIVITY, 'intro', NOW + POLICY.snoozeMs);
    expect(mayInvite(intro, later, NOW + POLICY.snoozeMs - 1)).toBe(false);
    expect(mayInvite(intro, later, NOW + POLICY.snoozeMs)).toBe(true);
    const next = { ...intro, revision: 3 };
    for (const a of [P.dismissed(NO_ACTIVITY, intro), P.pausedAt(NO_ACTIVITY, intro, 's1', undefined, 1), P.completed(NO_ACTIVITY, intro, 1)]) {
      expect(mayInvite(intro, a, NOW)).toBe(false);
      expect(mayInvite(next, a, NOW)).toBe(true);
    }
    expect(mayInvite({ ...intro, manualOnly: true }, NO_ACTIVITY, NOW)).toBe(false);
    expect(mayInvite({ ...intro, disabled: true }, NO_ACTIVITY, NOW)).toBe(false);
  });
});

describe('What’s New', () => {
  const releases: Release[] = [{ key: 'old', date: '2026-01-01', build: 1 }, { key: 'new', date: '2026-02-01', build: 2 }, { key: 'future', date: '2026-03-01', build: 3 }];
  const n = (id: string, release: string, patch: Partial<Announcement> = {}): Announcement => ({ id, release, area: 'a', category: 'new', title: 'x', body: 'x', ...patch });
  const c: UpdateContext = { releases, today: '2026-02-10', build: 2, platform: 'other', feature: () => true, area: () => true };
  const all = [n('o', 'old'), n('n1', 'new'), n('n2', 'new'), n('f', 'future')];

  it('compares builds as numbers', () => { expect([compareBuilds(9, 10), compareBuilds(10, 9), compareBuilds(3, 3)]).toEqual([-1, 1, 0]); });
  it('shows newest first, and nothing from later, elsewhere, switched off or withdrawn', () => {
    expect(visibleUpdates(all, c).map((x) => x.id)).toEqual(['n1', 'n2', 'o']);
    expect(eligible(n('x', 'new'), { ...c, today: '2026-01-31' })).toBe(false);
    expect(eligible(n('x', 'new', { platforms: ['apple'] }), c)).toBe(false);
    expect(eligible(n('x', 'old', { maxBuild: 1 }), c)).toBe(false);
    expect(eligible(n('x', 'old', { minBuild: 3 }), c)).toBe(false);
    expect(eligible(n('x', 'new', { withdrawn: true }), c)).toBe(false);
    expect(eligible(n('x', 'new', { requiresFeature: 'q' }), { ...c, feature: () => false })).toBe(false);
    expect(eligible(n('x', 'new'), { ...c, area: () => false })).toBe(false);
    expect(eligible(n('x', 'new', { retired: true }), c)).toBe(true);
  });
  it('a new installation starts quiet; someone who used the app sees only the latest release as new', () => {
    const list = visibleUpdates(all, c);
    const fresh = takeIn(NO_UPDATES, list, c, true);
    expect(list.filter((x) => isUnread(x, fresh, c))).toEqual([]);
    const known = takeIn(NO_UPDATES, list, c, false);
    expect(list.filter((x) => isUnread(x, known, c)).map((x) => x.id)).toEqual(['n1', 'n2']);
    const read = markRead(known, ['n1'], 5);
    expect(list.filter((x) => isUnread(x, read, c)).map((x) => x.id)).toEqual(['n2']);
    const later = { ...c, build: 3, today: '2026-03-02' };
    const next = takeIn(read, visibleUpdates(all, later), later, false);
    expect(visibleUpdates(all, later).filter((x) => isUnread(x, next, later)).map((x) => x.id)).toEqual(['f', 'n2']);
  });
  it('a feature switched on late is new then, unless its promotion is over', () => {
    const m = takeIn(NO_UPDATES, [], c, false);
    const x = n('x', 'old');
    expect(isUnread(x, takeIn(m, [x], c, false), c)).toBe(true);
    const y = n('y', 'old', { promoteUntil: '2026-02-01' });
    expect(isUnread(y, takeIn(m, [y], c, false), c)).toBe(false);
  });
});

describe('content check', () => {
  const r: Registry = { targets: new Set(['t']), routes: new Set(['home', 'item']), fixedRoutes: new Set(['home']), areas: [{ key: 'a', route: 'home', needs: null, suggest: true }], copy: { x: 'Text' }, features: new Set() };
  const step = guide().steps[0];
  it('accepts a sound guide', () => { expect(guideProblems(guide(), r)).toEqual([]); });
  it.each([
    ['unknown target', { steps: [{ ...step, variants: [{ target: 'nope', body: 'x' }] }] }, /unknown target/],
    ['no text', { title: 'nope' }, /no text/],
    ['the same step twice', { steps: [step, step] }, /twice/],
    ['no steps', { steps: [] }, /no steps/],
    ['revision', { revision: 0 }, /revision/],
    ['a try step without an end', { steps: [{ ...step, kind: 'try' as const }] }, /nothing says/],
    ['a step that leads nowhere', { steps: [{ ...step, kind: 'try' as const, action: 'x', advance: { on: 'route' as const, route: 'item' } }, guide().steps[1]] }, /next step is elsewhere/],
    ['an unreachable step', { steps: [step, { ...step, id: 'z', route: 'item' }] }, /can't be reached/],
    ['entry', { entry: 'item' }, /not a fixed screen/],
  ])('refuses %s', (_, patch, says) => { expect(guideProblems(guide(patch), r).join()).toMatch(says); });
  it('refuses a bad release note', () => {
    const releases = [{ key: 'r', date: '2026-01-01', build: 1 }];
    const bad = (patch: object) => announcementProblems({ id: 'n', release: 'r', area: 'a', category: 'new', title: 'x', body: 'x', ...patch } as Announcement, r, [guide()], releases).join();
    expect(bad({})).toBe('');
    expect(bad({ action: { type: 'start-guide', guideId: 'nope' } })).toMatch(/unknown guide/);
    expect(bad({ action: { type: 'url', to: 'https://example.com' } })).toMatch(/unknown action/);
    expect(bad({ release: 'nope' })).toMatch(/unknown release/);
    expect(bad({ minBuild: 3, maxBuild: 2 })).toMatch(/above/);
    expect(bad({ promoteUntil: '2026-02-30' })).toMatch(/promoteUntil/);
  });
  it('leaves out only the entry that is wrong', () => {
    const c = usable({ guides: [guide(), guide({ id: 'bad', title: 'nope' })], announcements: [], releases: [], build: 1 }, r);
    expect(c.guides.map((g) => g.id)).toEqual(['g']);
  });
});

describe('the guides that ship', () => {
  const source = (dir: string): string => readdirSync(dir, { withFileTypes: true }).map((f) => (f.isDirectory() ? source(join(dir, f.name)) : /\.tsx$/.test(f.name) ? readFileSync(join(dir, f.name), 'utf8') : '')).join('\n');
  const code = source('src');
  /** Keys that are put together in the code. */
  const joined: Record<string, string> = { 'quests.tab-': 'quests.tab-${x}', 'quests.challenge-offer': 'quests.${def.kind}-offer', 'quests.quest-offer': 'quests.${def.kind}-offer', 'quests.challenge-mine': 'quests.${def.kind}-mine', 'quests.quest-mine': 'quests.${def.kind}-mine' };

  it('have no problems', () => { expect(problems(shipped, registry)).toEqual([]); });
  it('point only at controls that are in the app, and every named control is used', () => {
    const used = new Set(GUIDES.flatMap((g) => g.steps.flatMap((s) => s.variants.flatMap((v) => [...(v.target ? [v.target] : []), ...(v.reveal ?? [])]))));
    for (const key of Object.keys(TARGETS)) {
      const other = joined[key] ?? (key.startsWith('quests.tab-') ? joined['quests.tab-'] : undefined);
      expect(code.includes(`tour('${key}')`) || (!!other && code.includes(`tour(\`${other}\`)`)), key).toBe(true);
      expect(used.has(key as never), `${key} is in no guide`).toBe(true);
    }
  });
  it('press only controls that are safe', () => {
    for (const g of GUIDES) for (const s of g.steps) for (const v of s.variants) {
      if ((v.kind ?? s.kind) === 'try') expect(SAFE.has(v.target!), `${g.id} ${s.id}`).toBe(true);
      for (const k of v.reveal ?? []) expect(SAFE.has(k), k).toBe(true);
    }
    for (const k of ['workout.start', 'workout.save', 'journey.start', 'journey.next', 'quest.join', 'calendar.add'] as const) expect(SAFE.has(k)).toBe(false);
  });
  it('cover every section of the app, for everyone who may open it', () => {
    for (const role of Object.keys(DEFAULT_ROLE_PERMISSIONS)) {
      const can = (p: Permission) => (DEFAULT_ROLE_PERMISSIONS[role] as readonly Permission[]).includes(p);
      for (const { to } of visiblePillars(can).flatMap((p) => p.sections)) {
        const areas = areasOn(to);
        expect(areas.length, to).toBeGreaterThan(0);
        for (const a of areas) { expect(mayOpen(a, can), `${role} ${a}`).toBe(true); expect(GUIDES.some((g) => g.area === a && g.kind === 'introduction'), a).toBe(true); }
      }
    }
  });
  it('stay short, and say one to two sentences a step', () => {
    for (const g of GUIDES) expect(g.steps.length, g.id).toBeLessThanOrEqual(5);
    for (const a of AREAS) expect(onScreen(a.route, screen(a.route).path!)).toBe(true);
    for (const text of Object.values(registry.copy)) { expect(text).not.toMatch(/—|→/); expect(text.length, text).toBeLessThan(260); }
  });
  it('tell screens apart from the forms next to them', () => {
    expect(onScreen('challenge', '/challenges/new')).toBe(false);
    expect(onScreen('journey', '/journeys/guided/def_x')).toBe(true);
    expect(onScreen('journey', '/journeys/x/edit')).toBe(false);
    expect(onScreen('workout', '/circuits/x/play')).toBe(false);
    expect(Object.keys(SCREENS)).toContain('guides');
  });
});

describe('where the words go', () => {
  const view = { top: 40, left: 0, right: 390, bottom: 800 };
  const at = (top: number, bottom: number) => ({ top, bottom, left: 20, right: 200 });
  it('below, else above, else a sheet; always inside the screen', () => {
    expect(place(view, at(100, 160), 200).side).toBe('below');
    expect(place(view, at(600, 700), 200).side).toBe('above');
    expect(place(view, at(60, 780), 200).side).toBe('sheet');
    expect(place(view, undefined, 200).side).toBe('sheet');
    for (const width of [320, 390, 1200]) { const p = place({ ...view, right: width }, { top: 100, bottom: 160, left: width - 60, right: width }, 200); expect(p.left).toBeGreaterThanOrEqual(0); expect(p.left + p.width).toBeLessThanOrEqual(width); }
  });
});
