import { useSyncExternalStore } from 'react';

const follow = (changed: () => void) => {
  document.addEventListener('fullscreenchange', changed);
  return () => document.removeEventListener('fullscreenchange', changed);
};
export const useFullScreen = () => useSyncExternalStore(follow, () => !!document.fullscreenElement, () => false);

/** Turns full screen on or off. False when the browser refuses. */
export async function toggleFullScreen(): Promise<boolean> {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen({ navigationUI: 'hide' });
    return true;
  } catch { return false; }
}
export const leaveFullScreen = () => { if (document.fullscreenElement) void document.exitFullscreen().catch(() => undefined); };
