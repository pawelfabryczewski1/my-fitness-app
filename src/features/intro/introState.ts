import { useSyncExternalStore } from 'react';
import { launchHandle } from '../../app/launch/prefs';
import { replaySplash } from '../../app/launch/splashHtml';

/** Whether the intro overlay is open. Starts open when the boot script decided so. */
let open = typeof window !== 'undefined' && !!launchHandle()?.plan.intro;
const listeners = new Set<() => void>();
const set = (v: boolean) => { open = v; listeners.forEach((l) => l()); };

export const useIntroOpen = () =>
  useSyncExternalStore((l) => { listeners.add(l); return () => listeners.delete(l); }, () => open);

/** For code outside a component's render. */
export const introIsOpen = () => open;

export const closeIntro = () => set(false);

/** Settings → Replay intro: plays the splash again, then the intro. */
export function replayIntro(): void {
  set(true);
  replaySplash();
}
