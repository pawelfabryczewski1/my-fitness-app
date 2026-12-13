import type { Exercise } from '../domain/types';

// Minimal stick-figure rig used as a placeholder until M4's full rig.
// Coordinates are in a 100 x 100 box; the floor is at y = 92.
export type Pt = [number, number];
export interface Pose {
  head: Pt;
  neck: Pt;
  hip: Pt;
  lElbow: Pt;
  lHand: Pt;
  rElbow: Pt;
  rHand: Pt;
  lKnee: Pt;
  lFoot: Pt;
  rKnee: Pt;
  rFoot: Pt;
}
export type Pattern = 'squat' | 'press' | 'curl' | 'jack' | 'hinge' | 'pushup' | 'plank' | 'stretch';

const stand: Pose = {
  head: [50, 14], neck: [50, 22], hip: [50, 52],
  lElbow: [43, 37], lHand: [42, 52], rElbow: [57, 37], rHand: [58, 52],
  lKnee: [46, 72], lFoot: [45, 92], rKnee: [54, 72], rFoot: [55, 92],
};
const side: Pose = {
  head: [50, 14], neck: [50, 22], hip: [50, 52],
  lElbow: [50, 37], lHand: [50, 52], rElbow: [50, 37], rHand: [50, 52],
  lKnee: [50, 72], lFoot: [50, 92], rKnee: [50, 72], rFoot: [50, 92],
};
const pushTop: Pose = {
  head: [22, 58], neck: [28, 62], hip: [55, 70],
  lElbow: [29, 72], lHand: [30, 82], rElbow: [29, 72], rHand: [30, 82],
  lKnee: [70, 76], lFoot: [86, 82], rKnee: [70, 76], rFoot: [86, 82],
};
const pushBottom: Pose = {
  head: [22, 72], neck: [28, 75], hip: [55, 78],
  lElbow: [38, 76], lHand: [30, 82], rElbow: [38, 76], rHand: [30, 82],
  lKnee: [70, 80], lFoot: [86, 82], rKnee: [70, 80], rFoot: [86, 82],
};

export const PATTERNS: Record<Pattern, [Pose, Pose]> = {
  squat: [
    stand,
    { ...stand, head: [50, 34], neck: [50, 42], hip: [50, 68], lElbow: [42, 46], lHand: [44, 48], rElbow: [58, 46], rHand: [56, 48], lKnee: [36, 74], rKnee: [64, 74] },
  ],
  press: [
    { ...stand, lElbow: [38, 32], lHand: [40, 22], rElbow: [62, 32], rHand: [60, 22] },
    { ...stand, lElbow: [42, 10], lHand: [44, 2], rElbow: [58, 10], rHand: [56, 2] },
  ],
  curl: [stand, { ...stand, lHand: [40, 26], rHand: [60, 26] }],
  jack: [
    stand,
    { ...stand, lElbow: [36, 14], lHand: [40, 4], rElbow: [64, 14], rHand: [60, 4], lKnee: [40, 72], lFoot: [32, 92], rKnee: [60, 72], rFoot: [68, 92] },
  ],
  hinge: [
    side,
    { ...side, head: [23, 30], neck: [30, 34], hip: [56, 52], lElbow: [31, 47], lHand: [32, 60], rElbow: [31, 47], rHand: [32, 60], lKnee: [52, 72], rKnee: [52, 72] },
  ],
  pushup: [pushTop, pushBottom],
  plank: [pushBottom, { ...pushBottom, hip: [55, 76] }],
  stretch: [
    { ...stand, lElbow: [42, 10], lHand: [46, 2], rElbow: [58, 10], rHand: [54, 2] },
    { ...stand, head: [56, 15], neck: [54, 23], lElbow: [50, 10], lHand: [58, 3], rElbow: [64, 12], rHand: [66, 4] },
  ],
};

export function patternFor(ex: Pick<Exercise, 'name' | 'categoryKeys'>): Pattern {
  const n = ex.name.toLowerCase();
  const c = new Set(ex.categoryKeys);
  if (/push-up|pushup|dip|chest press|bench press|close-grip/.test(n)) return 'pushup';
  if (/plank|mountain|bear crawl|climber|pike|tuck/.test(n)) return 'plank';
  if (/curl/.test(n) && !/leg curl|nordic|hamstring/.test(n)) return 'curl';
  if (/press|raise|thruster|handstand/.test(n)) return 'press';
  if (/row|deadlift|rdl|swing|good morning|hinge|pull-through|extension|hip thrust|bridge/.test(n)) return 'hinge';
  if (c.has('cardio') || c.has('plyometric')) return 'jack';
  if (c.has('mobility') || c.has('cooldown')) return 'stretch';
  if (c.has('core')) return 'plank';
  if (c.has('back') || c.has('hamstrings')) return 'hinge';
  if (c.has('biceps') || c.has('forearms')) return 'curl';
  if (c.has('shoulders') || c.has('triceps') || c.has('chest')) return 'press';
  return 'squat';
}

const lerp = (a: Pt, b: Pt, t: number): Pt => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

export function interpolate(a: Pose, b: Pose, t: number): Pose {
  const out = {} as Pose;
  for (const k of Object.keys(a) as (keyof Pose)[]) out[k] = lerp(a[k], b[k], t);
  return out;
}

/** 0 -> 1 -> 0 over one loop with smooth easing. */
export const pingPong = (phase: number) => (1 - Math.cos(phase * 2 * Math.PI)) / 2;
