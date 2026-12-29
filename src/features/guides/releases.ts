// Release notes for What's New, newest release first. How to add one: docs/GUIDES.md.
import type { Announcement, Release } from '../../domain/guides/types';
import type { CopyKey } from '../../i18n/guides.en';
import type { AreaKey, ScreenKey } from './registry';

/** Goes up by one with every release that has something to tell. */
export const APP_BUILD = 2;

export const RELEASES: Release[] = [
  { key: 'account-sync', date: '2026-12-29', build: 2 },
  { key: 'guided-tours', date: '2026-12-27', build: 1 },
];

export type AppAnnouncement = Announcement<ScreenKey, CopyKey, AreaKey>;
export const ANNOUNCEMENTS: AppAnnouncement[] = [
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
};
