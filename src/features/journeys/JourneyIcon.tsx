import type { ReactNode } from 'react';
import type { JourneyColor } from '../../domain/types';
import { t } from '../../i18n/en';
import { colorVar } from './parts';

/** Limbs of the little figures: thick round lines read as one flat shape. */
const Limbs = ({ d, w = 2.8, soft }: { d: string; w?: number; soft?: boolean }) => <path d={d} fill="none" stroke="currentColor" strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" opacity={soft ? SOFT : undefined} />;
/** The second tone: the same colour, lighter. */
const SOFT = 0.45;

/**
 * Flat drawings for the journey icons: one colour, solid shapes, 24 px grid.
 * Journeys keep storing the emoji (backups, own journeys and the editor rely on it); it is only the key here.
 */
const DRAWINGS: Record<string, { name: keyof typeof t.journeys.icons; drawing: ReactNode }> = {
  '🎯': { name: 'target', drawing: <><circle cx="12" cy="12" r="10" opacity={SOFT} /><path d="M12 5.2a6.8 6.8 0 1 0 0 13.6 6.8 6.8 0 0 0 0-13.6Zm0 4.2a2.6 2.6 0 1 1 0 5.2 2.6 2.6 0 0 1 0-5.2Z" fillRule="evenodd" /></> },
  '🔥': { name: 'flame', drawing: <><path d="M12.6 1.5c.6 4-5.9 6.4-7.6 11.2C3.4 17.6 6.8 22.5 12 22.5s8.8-4.4 7.7-9.3c-.5-2.3-1.7-3.9-2.8-5.1-.2 1.6-.8 2.7-1.9 3.3.5-3.8-.3-7.6-2.4-9.9Z" opacity={SOFT} /><path d="M12.2 11.5c.2 2.2-3.7 3.5-3.7 6.9a3.6 3.6 0 0 0 3.7 3.6c2.2 0 3.7-1.6 3.7-3.7 0-2.9-2.9-3.9-3.7-6.8Z" /></> },
  '💪': { name: 'arm', drawing: <><path d="M8.3 2.5h3.6a1.7 1.7 0 0 1 1.7 1.7v1.7a1.7 1.7 0 0 1-1.7 1.7h-1.2l-.5 4.9c1-1.7 2.6-2.7 4.6-2.7 4 0 6.7 3 6.7 6.6 0 3.3-2.7 5.1-6.7 5.1H6.3c-2.3 0-3.8-1.6-3.6-3.9L4.2 5.9c.2-2.1 1.7-3.4 4.1-3.4Z" /></> },
  '🏃': { name: 'runner', drawing: <><circle cx="15.3" cy="3.9" r="2.4" /><Limbs soft d="M13 8.8 8.2 8.5 6 12M11.3 14.3 8.8 17.8H4" /><Limbs d="M13 8.8l-1.7 5.5 3.9 2.6-.9 5" /><Limbs d="M13 8.8l3 3.2h3.7" w={2.5} /></> },
  '🧘': { name: 'meditation', drawing: <><circle cx="12" cy="4.3" r="2.6" /><path d="M12 8c2.5 0 3.7 1.4 3.7 3.5v5H8.3v-5C8.3 9.4 9.5 8 12 8Z" /><Limbs soft d="M8.5 10.3 4 15.5M15.5 10.3 20 15.5" w={2.5} /><Limbs d="M8.7 16.5 4 19.7h14.5M15.3 16.5l4.7 3.2" /></> },
  '🦵': { name: 'leg', drawing: <><Limbs d="M4.5 6.5 15.5 5" w={6.5} /><path d="M18.7 5.5c.3 3.7-1 5.7-1.7 8.3l-.6 4.2h-4.6c.1-3 .2-5.2 0-7.5l.6-5Z" /><path d="M11.8 18h4.6c.3 1 1.2 1.4 2.8 1.7 1.5.3 2.3 1.1 2.3 2.8h-9.7Z" opacity={SOFT} /></> },
  '⚡': { name: 'bolt', drawing: <path d="M14.2 1.5 4 13.7h6.3L8.8 22.5 20 9.7h-6.9z" strokeLinejoin="round" stroke="currentColor" strokeWidth="1" /> },
  '🏔️': { name: 'mountain', drawing: <><path d="M16.5 8 23 20.5h-9z" opacity={SOFT} stroke="currentColor" strokeWidth="1" strokeLinejoin="round" /><path d="m9.5 3 3.3 6.8-1.5 1.3-1.8-1.5-1.8 1.5-1.5-1.3Z" opacity={SOFT} /><path d="m5.3 11.7 2.4 2 1.8-1.5 1.8 1.5 2.4-2L18 20.5a.6.6 0 0 1-.5.9H1.5a.6.6 0 0 1-.5-.9Z" /></> },
  '🏋️': { name: 'lifter', drawing: <><path d="M1.5 2.5h2.6v7H1.5zM19.9 2.5h2.6v7h-2.6z" /><path d="M4 5.2h16v1.6H4z" opacity={SOFT} /><circle cx="12" cy="9.5" r="2.2" /><Limbs d="M6.5 7 8 12.5h8L17.5 7M10.5 13v3.5L8 21.5M13.5 13v3.5l2.5 5" w={2.5} /><path d="M9.3 12h5.4v5H9.3z" /></> },
  '🤸': { name: 'cartwheel', drawing: <><circle cx="12" cy="18" r="2.4" /><Limbs d="M12 13V10.5" w={4.2} /><Limbs d="M11 14 6.5 16.5 6 21.5M13 14l4.5 2.5.5 5" w={2.5} /><Limbs d="M11.5 10 3.5 3.5" /><Limbs soft d="M12.5 10 20.5 3.5" /></> },
  '🦋': { name: 'butterfly', drawing: <><path d="M11.3 11.5C10 6 6 3.5 3 4c-1.7.3-1.6 3-.8 5.2.8 2.4 3 3.8 9.1 3.3ZM12.7 11.5C14 6 18 3.5 21 4c1.7.3 1.6 3 .8 5.2-.8 2.4-3 3.8-9.1 3.3Z" /><path d="M11.3 13c-4.5-.3-7.5 1-7.3 3.8.2 2.5 2.5 3.9 4.3 3.2 2-.8 3-3.8 3-7ZM12.7 13c4.5-.3 7.5 1 7.3 3.8-.2 2.5-2.5 3.9-4.3 3.2-2-.8-3-3.8-3-7Z" opacity={SOFT} /><Limbs d="M12 9v8.5M12 8.5 10 5M12 8.5 14 5" w={1.5} /></> },
  '🌿': { name: 'leaf', drawing: <><path d="M20.5 3C10 3 4.5 7 4.5 13.2c0 4 2.8 6.3 6.3 6.3C17.5 19.5 20.8 13 20.5 3Z" opacity={SOFT} /><Limbs d="M3.5 21.5C6 16.5 9.5 12.5 15 9M8.8 14.2V10M12 11.3l-.2-3.3M8.8 14.2h5" w={1.8} /></> },
  '🧤': { name: 'glove', drawing: <><path d="M7 17V6.2a1.5 1.5 0 0 1 3 0V4a1.5 1.5 0 0 1 3 0v1a1.5 1.5 0 0 1 3 0v2a1.5 1.5 0 0 1 3 0v6.5L17.5 17Z" /><path d="M7.5 15.8 3.3 11.5a1.6 1.6 0 0 1 2.3-2.3L8.5 12Z" /><path d="M7 18.3h10.5v2.7a1 1 0 0 1-1 1H8a1 1 0 0 1-1-1Z" opacity={SOFT} /></> },
  '⚖️': { name: 'scales', drawing: <><Limbs d="M12 3v17M5 6.5h14M7.5 21h9" w={2.2} /><Limbs d="M5 6.5 2.5 13.5M5 6.5l2.5 7M19 6.5l-2.5 7M19 6.5l2.5 7" w={1.3} soft /><path d="M1 13.3h8a4 4 0 0 1-8 0ZM15 13.3h8a4 4 0 0 1-8 0Z" /></> },
  '⚽': { name: 'football', drawing: <><circle cx="12" cy="12" r="10" opacity={SOFT} /><path d="m12 7.6 4.2 3-1.6 5H9.4l-1.6-5ZM9 2.5h6l-3 2.3ZM21.9 10.5l-.6 5-2.6-3.3ZM2.1 10.5l.6 5 2.6-3.3ZM7.2 20.8l-2.7-2.3 4-.4ZM16.8 20.8l2.7-2.3-4-.4Z" /></> },
  '❤️': { name: 'heart', drawing: <path d="M12 21.3C5.5 16.5 1.8 13 1.8 8.5 1.8 5.3 4.2 3 7.1 3c2 0 3.8 1 4.9 2.8C13.1 4 14.9 3 16.9 3c2.9 0 5.3 2.3 5.3 5.5 0 4.5-3.7 8-10.2 12.8Z" /> },
  '🌳': { name: 'tree', drawing: <><path d="M10.5 13h3v9h-3z" /><path d="M12 1.5a5.2 5.2 0 0 1 5.1 4.2 4.9 4.9 0 0 1-.9 9.6H7.8a4.9 4.9 0 0 1-.9-9.6A5.2 5.2 0 0 1 12 1.5Z" opacity={SOFT} /><Limbs d="M12 16V9M12 13l3-2.5" w={1.8} /></> },
  '🛡️': { name: 'shield', drawing: <><path d="M12 1.5 20.5 4.5v7c0 5.2-3.5 9-8.5 11-5-2-8.5-5.8-8.5-11v-7Z" opacity={SOFT} /><path d="M12 1.5v21c-5-2-8.5-5.8-8.5-11v-7Z" /></> },
  '🧗': { name: 'climber', drawing: <><path d="M18.5 1.5H23v21h-7l1.5-6-1.5-5 2.5-4Z" opacity={SOFT} /><circle cx="9.5" cy="6.3" r="2.4" /><Limbs d="M8.8 11.3 8 15.5" w={4} /><Limbs d="M9.3 10.8 13.5 9l3-4.5M8.3 16l5-.5 1.7 4M7.8 16 6 21.5" w={2.5} /></> },
};

const drawingOf = (icon: string) => DRAWINGS[icon] ?? DRAWINGS[`${icon}\uFE0F`];

/** What the icon shows, for the icon pickers. */
export const journeyIconName = (icon: string) => { const d = drawingOf(icon); return d ? t.journeys.icons[d.name] : icon; };

/** Decorative: the journey's name always stands next to it. In the journey's colour, or without `color` in that of the text around it. */
export function JourneyIcon({ icon, color, className = 'size-6' }: { icon: string; color?: JourneyColor; className?: string }) {
  const d = drawingOf(icon);
  const style = color && { color: colorVar(color) };
  // An icon from outside the app's own set (an edited backup) still shows.
  if (!d) return <span aria-hidden className={`inline-flex shrink-0 items-center justify-center ${className}`} style={style}>{icon}</span>;
  return <svg viewBox="0 0 24 24" className={`inline-block shrink-0 ${className}`} style={style} fill="currentColor" aria-hidden>{d.drawing}</svg>;
}
