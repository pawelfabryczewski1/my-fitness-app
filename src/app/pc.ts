import { useSyncExternalStore } from 'react';

/**
 * What counts as a PC (D169): room for a second panel, and a mouse or trackpad. The one place that says so, together
 * with the `pc:` variant in index.css (tests/pc.test.ts keeps the two the same). Phones and tablets without a trackpad
 * never match, whatever their size, so nothing behind it can change them.
 */
export const PC_QUERY = '(min-width: 1024px) and (min-height: 600px) and (hover: hover) and (pointer: fine)';

const query = () => (typeof matchMedia === 'undefined' ? undefined : matchMedia(PC_QUERY));
export const isPc = () => !!query()?.matches;

const follow = (changed: () => void) => {
  const q = query();
  q?.addEventListener('change', changed);
  return () => q?.removeEventListener('change', changed);
};
/** Follows the window: made smaller, the app goes back to the layout it already had. */
export const usePc = () => useSyncExternalStore(follow, isPc, () => false);
