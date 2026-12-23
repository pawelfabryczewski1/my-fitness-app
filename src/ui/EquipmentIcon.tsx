import type { ReactNode } from 'react';
import type { Equipment } from '../domain/types';

/** One simple line drawing per built-in piece of equipment, on the same grid as Icon. */
const DRAWINGS: Record<string, ReactNode> = {
  bodyweight: <><circle cx="12" cy="5" r="2.2" /><path d="M12 8.5V14M6.5 10.5h11M12 14l-3.5 6.5M12 14l3.5 6.5" /></>,
  dumbbell: <path d="M9 12h6M9 7v10M15 7v10M5.5 9.5v5M18.5 9.5v5" />,
  barbell: <path d="M1.5 12h21M6 6v12M18 6v12M9 8.5v7M15 8.5v7" />,
  plates: <><circle cx="12" cy="12" r="8.5" /><circle cx="12" cy="12" r="2" /></>,
  kettlebell: <><path d="M8.5 10.5C6 3 18 3 15.5 10.5" /><circle cx="12" cy="15" r="5.5" /></>,
  cable: <path d="M5 3v18M5 4.5h10v7M11 16.5l4-5 4 5z" />,
  machine: <path d="M5 20.5v-17h14v17M3.5 20.5h17M12 3.5V9M9 9h6M9 12.5h6M9 16h6" />,
  band: <><ellipse cx="12" cy="12" rx="9.5" ry="6" /><ellipse cx="12" cy="12" rx="6" ry="2.8" /></>,
  pullupBar: <><path d="M2.5 4.5h19M8 4.5v4l4 5 4-5v-4M12 13.5V21" /><circle cx="12" cy="8.5" r="1.8" /></>,
  bench: <path d="M3 12h13l4.5-6.5M6 12v7M14 12v7" />,
  box: <path d="m12 3.5 8 4.3v8.4l-8 4.3-8-4.3V7.8zM4 7.8l8 4.4 8-4.4M12 12.2v8.3" />,
  medball: <><circle cx="12" cy="12" r="8.5" /><path d="M4.5 8c5 3.5 10 3.5 15 0M4.5 16c5-3.5 10-3.5 15 0" /></>,
  ball: <><circle cx="12" cy="12" r="8.5" /><path d="M12 8.2l3.6 2.6-1.4 4.2H9.8l-1.4-4.2zM12 8.2V3.6M15.6 10.8l4.3-1.4M14.2 15l2.7 3.7M9.8 15l-2.7 3.7M8.4 10.8L4.1 9.4" /></>,
  trx: <path d="M12 2.5v4L7 16M12 6.5 17 16M4 20l3-4 3 4zM14 20l3-4 3 4z" />,
  stabilityBall: <><circle cx="12" cy="12" r="9" /><path d="M7 10.5A5.5 5.5 0 0 1 11.5 6.5" /></>,
  jumpRope: <path d="M5.5 3v6M18.5 3v6M5.5 9c0 15.5 13 15.5 13 0" />,
  abWheel: <><circle cx="12" cy="12" r="6.5" /><path d="M1.5 12H9M15 12h7.5" /></>,
  foamRoller: <><ellipse cx="6" cy="12" rx="2.5" ry="5" /><path d="M6 7h12M6 17h12M18 7a2.5 5 0 0 1 0 10" /></>,
  agilityLadder: <path d="M7 3v18M17 3v18M7 6.5h10M7 12h10M7 17.5h10" />,
  sliders: <><ellipse cx="7.5" cy="15.5" rx="5.5" ry="2.8" /><ellipse cx="16.5" cy="8.5" rx="5.5" ry="2.8" /></>,
  ankleWeights: <><rect x="3" y="8" width="18" height="8" rx="3" /><path d="M9 8v8M15 8v8" /></>,
  cardioMachine: <path d="M3 19.5h18M5 16h11l2.5-11.5H14.5" />,
};

/** Decorative: always put the name next to it or on the element around it. Equipment you added shows its short code. */
export function EquipmentIcon({ id, equipment, className = 'size-5' }: { id: string; equipment?: Equipment; className?: string }) {
  const drawing = DRAWINGS[id];
  if (!drawing) return <span aria-hidden className={`inline-flex items-center justify-center text-[11px] font-bold ${className}`}>{(equipment?.icon || equipment?.label || id).slice(0, 2).toUpperCase()}</span>;
  return <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden>{drawing}</svg>;
}
