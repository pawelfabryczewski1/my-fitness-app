import { MEDIA_ADDRESS } from './mediaAddress';

const address = (import.meta.env?.VITE_MEDIA_ADDRESS as string | undefined) ?? MEDIA_ADDRESS;

/** Shipped files are served from here: the media store, or public/exercise-media/ under the app's base path. */
export const BUILTIN_MEDIA_BASE = address || `${import.meta.env?.BASE_URL ?? '/'}exercise-media/`;

/**
 * For the crossOrigin of an <img> or <video> (put it before src). A file from another address is only readable
 * when it is asked for this way; without it the phone can't keep a video for offline use or crop a picture.
 */
export const crossOriginFor = (url: string | null | undefined, store = address): 'anonymous' | undefined => (store && url?.startsWith(store) ? 'anonymous' : undefined);
