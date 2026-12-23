import type { Muscle } from '../domain/types';

type E = [number, number, number, number]; // cx, cy, rx, ry
const FRONT: Partial<Record<Muscle, E[]>> = {
  frontDelts: [[38, 52, 7, 7], [82, 52, 7, 7]],
  sideDelts: [[32, 55, 4, 7], [88, 55, 4, 7]],
  chest: [[50, 63, 10, 8], [70, 63, 10, 8]],
  biceps: [[30, 76, 5, 11], [90, 76, 5, 11]],
  forearms: [[26, 102, 4.5, 12], [94, 102, 4.5, 12]],
  abs: [[60, 90, 7, 17]],
  obliques: [[47, 92, 4, 12], [73, 92, 4, 12]],
  hipFlexors: [[52, 114, 5, 5], [68, 114, 5, 5]],
  quads: [[50, 142, 8, 20], [70, 142, 8, 20]],
  adductors: [[57, 132, 2.5, 11], [63, 132, 2.5, 11]],
  tibialis: [[48, 180, 3, 13], [72, 180, 3, 13]],
  transverse: [[60, 107, 11, 3.5]],
};
const BACK: Partial<Record<Muscle, E[]>> = {
  traps: [[60, 47, 12, 6]],
  rearDelts: [[38, 53, 7, 7], [82, 53, 7, 7]],
  upperBack: [[60, 62, 15, 7]],
  lats: [[47, 80, 7, 13], [73, 80, 7, 13]],
  triceps: [[30, 76, 5, 11], [90, 76, 5, 11]],
  forearms: [[26, 102, 4.5, 12], [94, 102, 4.5, 12]],
  lowerBack: [[60, 98, 6, 9]],
  glutes: [[51, 118, 9, 9], [69, 118, 9, 9]],
  abductors: [[42, 118, 2.5, 7], [78, 118, 2.5, 7]],
  hamstrings: [[50, 146, 7, 18], [70, 146, 7, 18]],
  calves: [[50, 182, 5, 12], [70, 182, 5, 12]],
};

function Figure({ map, intensity, label }: { map: Partial<Record<Muscle, E[]>>; intensity: Partial<Record<string, number>>; label: string }) {
  return (
    <svg viewBox="0 0 120 210" className="h-full" role="img" aria-label={label}>
      <g fill="var(--color-surface-2)">
        <circle cx="60" cy="26" r="11" />
        <rect x="42" y="42" width="36" height="72" rx="12" />
        <rect x="24" y="46" width="13" height="44" rx="6" />
        <rect x="83" y="46" width="13" height="44" rx="6" />
        <rect x="21" y="88" width="11" height="30" rx="5" />
        <rect x="88" y="88" width="11" height="30" rx="5" />
        <rect x="42" y="108" width="16" height="92" rx="7" />
        <rect x="62" y="108" width="16" height="92" rx="7" />
      </g>
      {Object.entries(map).map(([m, shapes]) => {
        const v = intensity[m] ?? 0;
        if (v <= 0) return null;
        return (
          <g key={m} fill="var(--color-accent)" fillOpacity={0.2 + v * 0.8}>
            {shapes!.map(([cx, cy, rx, ry], i) => <ellipse key={i} cx={cx} cy={cy} rx={rx} ry={ry} />)}
          </g>
        );
      })}
      <text x="60" y="208" textAnchor="middle" fontSize="9" fill="var(--color-muted)">{label}</text>
    </svg>
  );
}

export function BodyMap({ intensity, className = '' }: { intensity: Partial<Record<string, number>>; className?: string }) {
  return (
    <div className={`flex justify-center gap-4 ${className}`}>
      <Figure map={FRONT} intensity={intensity} label="Front" />
      <Figure map={BACK} intensity={intensity} label="Back" />
    </div>
  );
}
