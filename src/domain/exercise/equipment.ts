import type { Equipment, Settings } from '../types';

/** Whether somebody said what they have. Unticking or adding an item in an older version counts as well. */
export const equipmentAsked = (list: Equipment[], s: Pick<Settings, 'equipmentAsked'> | undefined) =>
  !!s?.equipmentAsked || list.some((e) => !e.deletedAt && (e.isCustom || !e.available));

/** What a workout picked by the app may use. A new app has every item ticked, which says nothing: then only the body. */
export function equipmentFor(list: Equipment[], s: Pick<Settings, 'equipmentAsked'> | undefined): Set<string> {
  return new Set(['bodyweight', ...(equipmentAsked(list, s) ? list.filter((e) => e.available && !e.deletedAt).map((e) => e.key) : [])]);
}
