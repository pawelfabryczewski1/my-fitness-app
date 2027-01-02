// Release notes for What's New, newest release first. How to add one: docs/GUIDES.md.
import type { Announcement, Release } from '../../domain/guides/types';
import type { CopyKey } from '../../i18n/guides.en';
import { loadLevelsOn, plannerOn, plannerV2On } from '../planner/flag';
import type { AreaKey, ScreenKey } from './registry';

/** Goes up by one with every release that has something to tell. */
export const APP_BUILD = 8;

export const RELEASES: Release[] = [
  { key: 'load-levels', date: '2027-01-02', build: 8 },
  { key: 'planner-week', date: '2027-01-02', build: 7 },
  { key: 'planner', date: '2026-12-31', build: 6 },
  { key: 'workout-library', date: '2026-12-31', build: 5 },
  { key: 'safer-coach', date: '2026-12-31', build: 4 },
  { key: 'pc-tv', date: '2026-12-30', build: 3 },
  { key: 'account-sync', date: '2026-12-29', build: 2 },
  { key: 'guided-tours', date: '2026-12-27', build: 1 },
];

export type AppAnnouncement = Announcement<ScreenKey, CopyKey, AreaKey>;
export const ANNOUNCEMENTS: AppAnnouncement[] = [
  {
    id: 'load-levels', release: 'load-levels', area: 'calendar', category: 'new', requiresFeature: 'loadLevels', promoteUntil: '2027-03-31',
    title: 'updates.load-levels.title', body: 'updates.load-levels.body', details: 'updates.load-levels.details',
    action: { type: 'open', route: 'calendar' },
  },
  {
    id: 'planner-week', release: 'planner-week', area: 'calendar', category: 'new', requiresFeature: 'plannerWeek', promoteUntil: '2027-03-31',
    title: 'updates.planner-week.title', body: 'updates.planner-week.body', details: 'updates.planner-week.details',
    action: { type: 'open', route: 'calendar' },
  },
  {
    id: 'planner', release: 'planner', area: 'calendar', category: 'new', requiresFeature: 'planner', promoteUntil: '2027-03-31',
    title: 'updates.planner.title', body: 'updates.planner.body', details: 'updates.planner.details',
    action: { type: 'open', route: 'calendar' },
  },
  {
    id: 'workout-library', release: 'workout-library', area: 'workouts', category: 'new', promoteUntil: '2027-03-31',
    title: 'updates.workout-library.title', body: 'updates.workout-library.body', details: 'updates.workout-library.details',
    action: { type: 'open', route: 'workouts' },
  },
  {
    id: 'safer-coach', release: 'safer-coach', area: 'coach', category: 'improved', promoteUntil: '2027-03-31',
    title: 'updates.safer-coach.title', body: 'updates.safer-coach.body', details: 'updates.safer-coach.details',
  },
  {
    id: 'pc-tv', release: 'pc-tv', area: 'workouts', category: 'new', promoteUntil: '2027-03-31',
    title: 'updates.pc-tv.title', body: 'updates.pc-tv.body', details: 'updates.pc-tv.details',
    action: { type: 'open', route: 'workouts' },
  },
  {
    id: 'account-sync', release: 'account-sync', area: 'settings', category: 'new', promoteUntil: '2027-03-31',
    title: 'updates.account-sync.title', body: 'updates.account-sync.body', details: 'updates.account-sync.details',
  },
  {
    id: 'guided-tours-launch', release: 'guided-tours', area: 'settings', category: 'new', requiresFeature: 'guidedTours', promoteUntil: '2027-03-31',
    title: 'updates.guided-tours.title', body: 'updates.guided-tours.body', details: 'updates.guided-tours.details',
    action: { type: 'start-guide', guideId: 'settings.choose-guides' },
  },
];

/** Parts of the app that can be switched off for everyone at build time. `VITE_GUIDES=off` takes guides and What's New out. */
export const FEATURES: Record<string, boolean> = {
  guidedTours: import.meta.env.VITE_GUIDES !== 'off',
  planner: plannerOn(),
  plannerWeek: plannerV2On(),
  loadLevels: loadLevelsOn(),
};
