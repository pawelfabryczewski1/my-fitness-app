// Only in `npm run dev`: `guides` in the browser's console, to preview guides and simulate builds and dates without
// touching the real content. See docs/GUIDES.md.
import { usable } from '../domain/guides/validate';
import { ANNOUNCEMENTS, APP_BUILD, RELEASES } from '../features/guides/releases';
import { env, guideOf, registry, shipped } from '../features/guides/content';
import type { AppGuide } from '../features/guides/guides';
import { invite, newSession, openTour, refreshUpdates, useGuides, want } from '../features/guides/store';

const real = Date.now;
const helper = {
  /** Pretend it is another day or later; no argument: now again. */
  at: (when?: string | number) => { const shift = when === undefined ? 0 : (typeof when === 'number' ? when : Date.parse(when)) - real(); env.now = () => real() + shift; refreshUpdates(); },
  later: (days: number) => helper.at(env.now() + days * 86_400_000),
  /** Pretend another build runs, with test releases and notes next to the real ones. */
  build: (build = APP_BUILD, extra: { guides?: unknown[]; releases?: unknown[]; announcements?: unknown[] } = {}) => {
    env.content = usable({ guides: [...shipped.guides, ...(extra.guides ?? [])] as never, releases: [...(extra.releases ?? []), ...RELEASES] as never, announcements: [...(extra.announcements ?? []), ...ANNOUNCEMENTS] as never, build }, registry);
    refreshUpdates();
  },
  newSession,
  /** Opens any step directly, e.g. guides.show('challenges.decide', 0). */
  show: (id: string, index = 0) => openTour(guideOf(id)!, 'help', { index, moving: false }),
  invite: (id: string) => invite(guideOf(id)!),
  want: (id: string) => want({ guide: guideOf(id) as AppGuide, source: 'help' }),
  /** Forgets this account's guide settings, progress and read notes; nothing else. */
  reset: () => { for (const k of Object.keys(localStorage)) if (k.startsWith('levelapp-guides:')) localStorage.removeItem(k); window.location.reload(); },
  state: () => useGuides.getState(),
};
(window as unknown as { guides: typeof helper }).guides = helper;
