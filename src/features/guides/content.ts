// The content the app really uses: what ships, without anything that fails the check. A bad entry is left out and the
// app goes on. Also the one place for the clock and the build, so tests and `npm run dev` can set them.
import { isAppleDevice } from '../../tv/airplay';
import { problems, usable, type Content, type Registry } from '../../domain/guides/validate';
import type { UpdateContext } from '../../domain/guides/updates';
import type { Permission } from '../../access/permissions';
import { t } from '../../i18n/en';
import { GUIDES, type AppGuide } from './guides';
import { AREAS, mayOpen, SCREENS, screen, TARGETS } from './registry';
import { ANNOUNCEMENTS, APP_BUILD, FEATURES, RELEASES } from './releases';

export const registry: Registry = {
  targets: new Set(Object.keys(TARGETS)), routes: new Set(Object.keys(SCREENS)), areas: AREAS, copy: t.guides.copy, features: new Set(Object.keys(FEATURES)),
  fixedRoutes: new Set(Object.keys(SCREENS).filter((k) => screen(k).path)),
};
export const shipped: Content = { guides: GUIDES, announcements: ANNOUNCEMENTS, releases: RELEASES, build: APP_BUILD };

export const env = { now: () => Date.now(), content: usable(shipped, registry), features: { ...FEATURES } };
if (import.meta.env.DEV) for (const p of problems(shipped, registry)) console.error(`guides: ${p.id}: ${p.what}`);

export const guidesOn = () => env.features.guidedTours;
export const guideOf = (id: string) => env.content.guides.find((g) => g.id === id && !g.disabled) as AppGuide | undefined;
/** Guides this person can follow, in the order of the areas. */
export function guidesFor(can: (p: Permission) => boolean): AppGuide[] {
  const order = AREAS.map((a) => a.key as string);
  return (env.content.guides as AppGuide[]).filter((g) => !g.disabled && mayOpen(g.area, can)).sort((a, b) => order.indexOf(a.area) - order.indexOf(b.area) || (a.order ?? 9) - (b.order ?? 9));
}

const localDay = (ms: number) => { const d = new Date(ms); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
export const updateContext = (can: (p: Permission) => boolean): UpdateContext => ({
  releases: env.content.releases, today: localDay(env.now()), build: env.content.build, platform: isAppleDevice() ? 'apple' : 'other',
  feature: (k) => !!env.features[k], area: (k) => mayOpen(k, can),
});
