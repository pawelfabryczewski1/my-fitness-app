/**
 * Background clip for the intro (files in public/intro/, licences in ASSETS.md).
 * Set to null to use only the animated graphic. The graphic is always drawn underneath,
 * so a missing, slow or uncached video never leaves a blank screen.
 */
export interface IntroVideo {
  webm: string;
  mp4: string;
  poster: string;
}

export const INTRO_VIDEO: IntroVideo | null = null;

type NetInfo = { saveData?: boolean; effectiveType?: string };

/** Only try the video on a decent connection, with motion allowed. */
export function shouldTryVideo(nav: { connection?: NetInfo }, reducedMotion: boolean): boolean {
  if (!INTRO_VIDEO || reducedMotion) return false;
  const c = nav.connection;
  if (c?.saveData) return false;
  if (c?.effectiveType && /(^|-)2g$|^3g$/.test(c.effectiveType)) return false;
  return true;
}
