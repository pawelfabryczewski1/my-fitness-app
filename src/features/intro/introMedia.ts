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

const base = import.meta.env.BASE_URL;

/** Mixkit clip 52088 (battle ropes), gym logos blurred; see ASSETS.md. */
export const INTRO_VIDEO: IntroVideo | null = {
  webm: `${base}intro/intro-720.webm`,
  mp4: `${base}intro/intro-720.mp4`,
  poster: `${base}intro/intro-poster.jpg`,
};

type NetInfo = { saveData?: boolean; effectiveType?: string };

/** Only try the video on a decent connection, with motion allowed. */
export function shouldTryVideo(nav: { connection?: NetInfo }, reducedMotion: boolean): boolean {
  if (!INTRO_VIDEO || reducedMotion) return false;
  const c = nav.connection;
  if (c?.saveData) return false;
  if (c?.effectiveType && /(^|-)2g$|^3g$/.test(c.effectiveType)) return false;
  return true;
}
