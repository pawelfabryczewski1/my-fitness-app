/**
 * Original stick-figure rig (DECISIONS D3). Pure TypeScript, no React.
 *
 * A pose is a handful of joint angles. Forward kinematics turns it into joint
 * positions, so bones keep their length while the figure moves. Clips are 2+
 * key poses played in a loop with easing.
 *
 * Angles are in degrees, absolute (not relative to the parent bone):
 *   0 = pointing straight down, 90 = forward (side view, facing right) or
 *   outward (front view), 180 = straight up, -90 = backward.
 * The torso angle is the lean of the spine: 0 = upright, 90 = leaning forward flat.
 */

export type View = 'side' | 'front';
export type Pt = [number, number];

export interface Pose {
  x: number; // pelvis x before pinning
  t: number; // torso lean
  h: number; // head tilt relative to torso
  a: [number, number, number, number]; // upper arm near, forearm near, upper arm far, forearm far
  l: [number, number, number, number]; // thigh near, shin near, thigh far, shin far
  /** Which point is pinned where. Default: lowest point of the body on the floor, pelvis at x. */
  pin?: PinSpec;
  lift?: number; // raise the whole body above the floor (jumps, standing on a box)
}

export type JointName = 'pelvis' | 'neck' | 'head' | 'handN' | 'handF' | 'footN' | 'footF' | 'kneeN' | 'kneeF' | 'elbowN' | 'elbowF';
export type PinSpec = { joint: JointName; at: Pt };

export interface Skeleton {
  pelvis: Pt; neck: Pt; head: Pt;
  shoulderN: Pt; shoulderF: Pt; elbowN: Pt; elbowF: Pt; handN: Pt; handF: Pt;
  hipN: Pt; hipF: Pt; kneeN: Pt; kneeF: Pt; footN: Pt; footF: Pt; toeN: Pt; toeF: Pt;
}

export const FLOOR = 92;
export const BAR_Y = 9;
export const L = { torso: 24, neck: 3, head: 5.5, ua: 13, fa: 12, th: 17, sh: 17, toe: 4.5 } as const;

const rad = (d: number) => (d * Math.PI) / 180;
const dir = (deg: number, mirror = false): Pt => [Math.sin(rad(deg)) * (mirror ? -1 : 1), Math.cos(rad(deg))];
const add = (p: Pt, d: Pt, k: number): Pt => [p[0] + d[0] * k, p[1] + d[1] * k];

/** Forward kinematics with the pelvis at (x, 0), before pinning. */
function fk(p: Pose, view: View): Skeleton {
  const pelvis: Pt = [p.x, 0];
  const up: Pt = [Math.sin(rad(p.t)), -Math.cos(rad(p.t))];
  const neck = add(pelvis, up, L.torso);
  const headDir: Pt = [Math.sin(rad(p.t + p.h)), -Math.cos(rad(p.t + p.h))];
  const head = add(neck, headDir, L.neck + L.head);
  const front = view === 'front';
  const perp: Pt = [Math.cos(rad(p.t)), Math.sin(rad(p.t))];
  const shoulderBase = add(neck, up, -2);
  const shoulderN = front ? add(shoulderBase, perp, 6) : shoulderBase;
  const shoulderF = front ? add(shoulderBase, perp, -6) : shoulderBase;
  const hipN = front ? add(pelvis, perp, 3.5) : pelvis;
  const hipF = front ? add(pelvis, perp, -3.5) : pelvis;
  const [uaN, faN, uaF, faF] = p.a;
  const [thN, shN, thF, shF] = p.l;
  const elbowN = add(shoulderN, dir(uaN), L.ua);
  const handN = add(elbowN, dir(faN), L.fa);
  const elbowF = add(shoulderF, dir(uaF, front), L.ua);
  const handF = add(elbowF, dir(faF, front), L.fa);
  const kneeN = add(hipN, dir(thN), L.th);
  const footN = add(kneeN, dir(shN), L.sh);
  const kneeF = add(hipF, dir(thF, front), L.th);
  const footF = add(kneeF, dir(shF, front), L.sh);
  const toeN = front ? footN : add(footN, dir(shN + 90), L.toe);
  const toeF = front ? footF : add(footF, dir(shF + 90), L.toe);
  return { pelvis, neck, head, shoulderN, shoulderF, elbowN, elbowF, handN, handF, hipN, hipF, kneeN, kneeF, footN, footF, toeN, toeF };
}

function translate(s: Skeleton, dx: number, dy: number): Skeleton {
  const out = {} as Skeleton;
  for (const k of Object.keys(s) as (keyof Skeleton)[]) out[k] = [s[k][0] + dx, s[k][1] + dy];
  return out;
}

/** Joint positions in the 100 × 100 viewBox. */
export function solve(p: Pose, view: View): Skeleton {
  const s = fk(p, view);
  const lowestOf = (k: Skeleton) => Math.max(k.footN[1], k.footF[1], k.toeN[1], k.toeF[1], k.kneeN[1], k.kneeF[1], k.handN[1], k.handF[1], k.pelvis[1] + 2, k.head[1] + L.head);
  if (p.pin) {
    const j = s[p.pin.joint];
    const pinned = translate(s, p.pin.at[0] - j[0], p.pin.at[1] - j[1] - (p.lift ?? 0));
    // Never sink through the floor, even if a pinned pose is slightly off.
    const below = lowestOf(pinned) - FLOOR;
    return below > 0.01 ? translate(pinned, 0, -below) : pinned;
  }
  return translate(s, 0, FLOOR - lowestOf(s) - (p.lift ?? 0));
}

// ---------- clips ----------
export interface Clip {
  view: View;
  frames: Pose[];
  /** Relative time spent moving into each frame (default 1 each). */
  weights?: number[];
  /** 'pingpong' goes 0→1→…→n→…→0; 'cycle' goes 0→…→n→0. */
  loop?: 'pingpong' | 'cycle';
  /** Seconds per full loop at speed 1. */
  period?: number;
  /** Which limbs get the accent colour. */
  accent?: 'arms' | 'legs' | 'body';
  /** Floor y override for clips on a raised surface drawn by props (unused when pinned). */
}

const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const ease = (k: number) => (1 - Math.cos(k * Math.PI)) / 2;

function lerpPose(a: Pose, b: Pose, k: number): Pose {
  const e = ease(k);
  const pin = a.pin && b.pin ? { joint: b.pin.joint, at: [lerp(a.pin.at[0], b.pin.at[0], e), lerp(a.pin.at[1], b.pin.at[1], e)] as Pt } : e < 0.5 ? a.pin : b.pin;
  return {
    x: lerp(a.x, b.x, e),
    t: lerp(a.t, b.t, e),
    h: lerp(a.h, b.h, e),
    a: a.a.map((v, i) => lerp(v, b.a[i], e)) as Pose['a'],
    l: a.l.map((v, i) => lerp(v, b.l[i], e)) as Pose['l'],
    lift: lerp(a.lift ?? 0, b.lift ?? 0, e),
    pin,
  };
}

/** Pose of a clip at `phase` in [0, 1). */
export function poseAt(clip: Clip, phase: number): Pose {
  const f = clip.frames;
  if (f.length === 1) return f[0];
  const seq = clip.loop === 'cycle' ? [...f, f[0]] : [...f, ...f.slice(0, -1).reverse()];
  const segs = seq.length - 1;
  const baseW = clip.weights ?? f.map(() => 1);
  const w: number[] = [];
  for (let i = 0; i < segs; i++) {
    // segment i moves into frame seq[i+1]
    const target = clip.loop === 'cycle' ? (i + 1) % f.length : i + 1 < f.length ? i + 1 : segs - i - 1;
    w.push(baseW[target] ?? 1);
  }
  const total = w.reduce((a, b) => a + b, 0);
  let x = (((phase % 1) + 1) % 1) * total;
  for (let i = 0; i < segs; i++) {
    if (x <= w[i]) return lerpPose(seq[i], seq[i + 1], w[i] ? x / w[i] : 1);
    x -= w[i];
  }
  return seq[seq.length - 1];
}

/** The frame with the most movement from frame 0, used for still images. */
export function keyFrame(clip: Clip): Pose {
  return clip.frames[Math.min(1, clip.frames.length - 1)];
}

/**
 * The three diagram steps of a clip: start (frame 0), peak (the key frame) and end.
 * Ping-pong clips return to their start; cycle clips end on their last frame.
 * The previous step is returned too, so a still can draw a ghost and an arrow from it.
 */
export function diagramPose(clip: Clip, step: 'start' | 'peak' | 'end'): { pose: Pose; from?: Pose } {
  const start = clip.frames[0];
  const peak = keyFrame(clip);
  if (step === 'start') return { pose: start };
  if (step === 'peak') return { pose: peak, from: start };
  const end = clip.loop === 'cycle' ? clip.frames[clip.frames.length - 1] : start;
  return { pose: end, from: end === peak ? start : peak };
}
