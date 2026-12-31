// The four pillars of the app and the screens inside each. Every screen keeps its own address,
// so reminders, calendar links and bookmarks still work. Pure functions; see tests/nav.test.ts.
import { TAB_PERMISSION, type Permission } from '../access/permissions';
import { plannerOn } from '../features/planner/flag';
import type { IconName } from '../ui/Icon';
import { t } from '../i18n/en';

export type PillarKey = 'today' | 'train' | 'progress' | 'coach';
export interface Section { to: string; label: string }
export interface Pillar { key: PillarKey; label: string; icon: IconName; sections: Section[] }

/** The planner stands next to the workouts it plans; without it the calendar keeps its old place. */
const planner = plannerOn();
const PILLARS: Pillar[] = [
  { key: 'today', label: t.nav.today, icon: 'today', sections: [{ to: '/today', label: t.nav.today }] },
  { key: 'train', label: t.nav.train, icon: 'train', sections: [{ to: '/workouts', label: t.tabs.workouts }, ...(planner ? [{ to: '/calendar', label: t.tabs.planner }] : []), { to: '/library', label: t.tabs.library }, { to: '/muscles', label: t.tabs.muscles }] },
  { key: 'progress', label: t.nav.progress, icon: 'progress', sections: [{ to: '/journeys', label: t.tabs.journeys }, { to: '/challenges', label: t.tabs.challenges }, ...(planner ? [] : [{ to: '/calendar', label: t.tabs.calendar }]), { to: '/history', label: t.tabs.history }, { to: '/stats', label: t.tabs.stats }, { to: '/balance', label: t.tabs.balance }] },
  { key: 'coach', label: t.nav.coach, icon: 'coach', sections: [{ to: '/coach', label: t.nav.coach }] },
];

/** Pillars with only the screens this person may open; a pillar with none is left out. */
export function visiblePillars(can: (p: Permission) => boolean): Pillar[] {
  const allowed = (to: string) => { const need = TAB_PERMISSION[to]; return !need || can(need); };
  return PILLARS.map((p) => ({ ...p, sections: p.sections.filter((s) => allowed(s.to)) })).filter((p) => p.sections.length > 0);
}

/** Which pillar a screen belongs to, details included (a workout is Train, a finished workout is Progress). */
export function pillarOf(path: string): PillarKey | undefined {
  const root = `/${path.split('/')[1] ?? ''}`;
  if (root === '/circuits') return 'train';
  return PILLARS.find((p) => p.sections.some((s) => s.to === root))?.key;
}

/** What the browser tab and a screen reader call this screen: its section, or the area it belongs to. */
export function screenTitle(path: string): string {
  const root = `/${path.split('/')[1] ?? ''}`;
  if (root === '/circuits') return t.tabs.workouts;
  if (root === '/run') return t.running.title;
  if (root === '/settings' || root === '/account' || root === '/admin') return t.tabs.settings;
  return PILLARS.flatMap((p) => p.sections).find((s) => s.to === root)?.label ?? t.nav.today;
}

/** The pillar whose top-level screen this is (these show the section bar); undefined on detail screens. */
export function sectionRoot(path: string, pillars: Pillar[]): Pillar | undefined {
  const clean = path.replace(/\/+$/, '');
  return pillars.find((p) => p.sections.some((s) => s.to === clean));
}
