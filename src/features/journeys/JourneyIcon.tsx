import type { ReactNode } from 'react';
import { t } from '../../i18n/en';

const Line = ({ d, w = 2.8 }: { d: string; w?: number }) => <path d={d} fill="none" stroke="currentColor" strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" />;
/** A gap in a shape: drawn in the colour behind it. */
const Cut = ({ d, w = 1.6, tile }: { d: string; w?: number; tile: string }) => <path d={d} fill="none" stroke={tile} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" />;
/** Filled, with slightly rounded corners. */
const Shape = ({ d }: { d: string }) => <path d={d} stroke="currentColor" strokeWidth="1" strokeLinejoin="round" />;

/**
 * Journey icons: one solid white shape each, drawn inside 3 to 21 of a 24 px grid.
 * Journeys keep storing an emoji (backups, own journeys and the editors rely on it); it is only the key here.
 */
const DRAWINGS: Record<string, { name: keyof typeof t.journeys.icons; draw: (tile: string) => ReactNode }> = {
  '🎯': { name: 'target', draw: () => <><circle cx="12" cy="12" r="7.7" fill="none" stroke="currentColor" strokeWidth={2.8} /><circle cx="12" cy="12" r="3" /></> },
  '🔀': { name: 'agility', draw: () => <Line d="M4.5 18.5 9.5 8l4.5 8L19 6.5M13.8 5.5 19.3 5.3 20 10.8" /> },
  '🔥': { name: 'flame', draw: (tile) => <><Shape d="M12.5 3c.5 3.5-5.7 6-6 11.3-.2 3.9 2.4 6.7 5.7 6.7s5.9-2.5 5.7-6.5c-.1-2.3-1-3.8-2.2-5-.2 1.3-.7 2.1-1.5 2.6.3-3.3-.2-6.7-1.7-9.1Z" /><path d="M12.2 13.8c.1 1.6-2.2 2.3-2.2 4.3a2.2 2.2 0 0 0 4.4 0c0-1.8-1.7-2.5-2.2-4.3Z" fill={tile} /></> },
  '💪': { name: 'arm', draw: () => <Shape d="M8.8 4h2.9a1.3 1.3 0 0 1 1.3 1.3v1.2a1.3 1.3 0 0 1-1.3 1.3h-1.2l-.4 4.7c.9-1.3 2.2-2 3.9-2 3.3 0 5.5 2.3 5.5 5.1s-2.2 4.2-5.5 4.2H7c-1.8 0-2.9-1.2-2.7-3L5.5 6.7C5.7 5 7 4 8.8 4Z" /> },
  '🏃': { name: 'runner', draw: () => <><circle cx="15.3" cy="4.7" r="2.2" /><Line d="M12.8 9.3 11.3 13.7l3.7 2.4-.8 4.6M11 14.2 8.7 17.3H5M12.8 9.3 8.7 9 7 12M12.9 9.3l2.7 2.9h3.2" w={2.5} /></> },
  '🧘': { name: 'meditation', draw: () => <><circle cx="12" cy="4.9" r="2.3" /><Line d="M12 10v4" w={4.4} /><Line d="M10.7 9.8 5.5 14.3M13.3 9.8l5.2 4.5" w={2.4} /><Line d="M9.8 15.3 5 18.3l9.5 1.9M14.2 15.3l4.8 3-4 .8" w={2.6} /></> },
  '🦵': { name: 'leg', draw: () => <Shape d="M6 4h7c.4 3.2 2.5 4.7 2.2 7.7-.2 2.2-1.4 3.3-1.5 5.1 1.2.9 4.8.6 4.8 3.7H9.3c0-3.5 1-5.8.5-8C9.2 9.3 6.3 8.2 6 4Z" /> },
  '⚡': { name: 'bolt', draw: () => <Shape d="M13.7 3.5 5.5 13.5h5.3L9.8 20.5 18.5 10.3h-5.7Z" /> },
  '🏔️': { name: 'mountain', draw: (tile) => <><Shape d="M9.5 5.5 3.5 18.5h17l-4.8-8.5-2.2 3.5Z" /><Cut d="M7 11.5l1.7 1.2 1.5-1.2 1.6 1.2" w={1.5} tile={tile} /></> },
  '🏋️': { name: 'dumbbell', draw: () => <><Line d="M8 12h8" w={2.8} /><Line d="M7.5 7v10M16.5 7v10" w={3.2} /><Line d="M3.9 9.8v4.4M20.1 9.8v4.4" w={2.6} /></> },
  '🤸': { name: 'split', draw: () => <><circle cx="12" cy="6.5" r="2.3" /><Line d="M12 11.5V15.5" w={4.2} /><Line d="M3.8 18.7h16.4" w={2.8} /><Line d="M10.9 11.3 6.5 5M13.1 11.3 17.5 5" w={2.4} /></> },
  '🦋': { name: 'butterfly', draw: () => <Shape d="M11 11.5C10 7.5 7 5 4.5 5.5c-1.5.3-1.3 6.2 2.3 7-1.9 1-2 5.8.7 6.2 2 .2 3.3-2.5 3.5-5.2ZM13 11.5c1-4 4-6.5 6.5-6 1.5.3 1.3 6.2-2.3 7 1.9 1 2 5.8-.7 6.2-2 .2-3.3-2.5-3.5-5.2Z" /> },
  '🌿': { name: 'leaf', draw: (tile) => <><Shape d="M19.5 4.5C10.5 4.5 5.5 8 5.5 13.5c0 3.3 2.3 5.3 5.3 5.3 5.7 0 8.9-5.8 8.7-14.3Z" /><Cut d="M8 16.5 14.5 10" tile={tile} /><Line d="M4.5 20 7 17.5" w={2.5} /></> },
  '🧤': { name: 'glove', draw: () => <><Shape d="M8 14.5V7.3a1.2 1.2 0 0 1 2.5-.5V5a1.2 1.2 0 0 1 2.5 0v.6a1.2 1.2 0 0 1 2.5 0v1.5a1.2 1.2 0 0 1 2.5 0v5.4l-1 2Z" /><Line d="M8.5 13.3 5.8 10.5" w={2.8} /><Shape d="M8.3 18h8.5v2H8.3Z" /></> },
  '⚖️': { name: 'balance', draw: () => <><circle cx="12" cy="4.9" r="2.2" /><Line d="M12 9.8V20.3M4.5 9.5h15M12 14.5l5.2 1.2-1 4" w={2.5} /></> },
  '⚽': { name: 'football', draw: (tile) => <><circle cx="12" cy="12" r="9" /><path d="m12 8.2 3.7 2.7-1.4 4.3H9.7l-1.4-4.3Z" fill={tile} /><Cut d="M12 8V3.5M15.9 10.8l4.3-1.4M14.4 15.3l2.6 3.5M9.6 15.3 7 18.8M8.1 10.8 3.8 9.4" w={1.5} tile={tile} /></> },
  '❤️': { name: 'heart', draw: () => <Shape d="M12 20C6.5 16 3.5 13 3.5 9.2 3.5 6.6 5.5 4.7 7.9 4.7c1.7 0 3.2.9 4.1 2.4.9-1.5 2.4-2.4 4.1-2.4 2.4 0 4.4 1.9 4.4 4.5C20.5 13 17.5 16 12 20Z" /> },
  '🌳': { name: 'tree', draw: () => <><Shape d="M12 3.5 6.5 10.5h2.7L5 16.5h14l-4.2-6h2.7Z" /><Line d="M12 17v3.5" w={2.8} /></> },
  '🛡️': { name: 'shield', draw: (tile) => <><Shape d="M12 3.5 19 6v5.5c0 4.3-2.9 7.4-7 9-4.1-1.6-7-4.7-7-9V6Z" /><Cut d="m8.8 11.8 2.3 2.3 4.1-4.3" w={2} tile={tile} /></> },
  '🧗': { name: 'pullup', draw: () => <><Line d="M3.5 4h17" w={2.5} /><circle cx="12" cy="8.6" r="2.1" /><Line d="M7 4.5 8.5 11.5 12 13l3.5-1.5L17 4.5" w={2.4} /><Line d="M12 13.5v3" w={4} /><Line d="M11 17v3.5M13 17v3.5" w={2.2} /></> },
};

const drawingOf = (icon: string) => DRAWINGS[icon] ?? DRAWINGS[`${icon}\uFE0F`];

/** What the icon shows, for the icon pickers. */
export const journeyIconName = (icon: string) => { const d = drawingOf(icon); return d ? t.journeys.icons[d.name] : icon; };

/** Only the white shape, for inside another drawing that is filled with `tint`. An icon from outside the app's own set (an edited backup) still shows. */
export function JourneyGlyph({ icon, tint }: { icon: string; tint: string }) {
  const d = drawingOf(icon);
  return <g fill="currentColor" color="#ffffff">{d ? d.draw(tint) : <text x="12" y="18" textAnchor="middle" fontSize="16">{icon}</text>}</g>;
}

/** The icon on its rounded tile. Decorative: the journey's name always stands next to it. `tint` comes from journeyTint. */
export function JourneyIcon({ icon, tint, className = 'size-6' }: { icon: string; tint: string; className?: string }) {
  return (
    <svg viewBox="-4 -4 32 32" className={`inline-block shrink-0 ${className}`} aria-hidden>
      <rect x="-4" y="-4" width="32" height="32" rx="8.3" fill={tint} />
      <JourneyGlyph icon={icon} tint={tint} />
    </svg>
  );
}
