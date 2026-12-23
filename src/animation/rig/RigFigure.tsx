import { useEffect, useMemo, useRef, useState } from 'react';
import { CLIPS } from './clips';
import { renderProps } from './props';
import { diagramPose, keyFrame, poseAt, solve, type Clip, type Pose, type Pt, type Skeleton } from './rig';
import type { ExerciseRig } from './exerciseClips';

interface Props {
  rig: ExerciseRig;
  label: string;
  /** Animate (false = still key pose). */
  playing: boolean;
  /** Multiplier on the clip's own speed. */
  speed?: number;
  /** Override seconds per loop, e.g. to match the rep tempo. */
  periodSec?: number;
  /** Still image style: key pose + faint start pose + arrow showing the motion. */
  showMotionHint?: boolean;
  thick?: boolean;
  className?: string;
}

export function clipFor(rig: ExerciseRig): Clip {
  return CLIPS[rig.clip] ?? CLIPS.idle;
}

export function RigFigure({ rig, label, playing, speed = 1, periodSec, showMotionHint = false, thick = false, className = '' }: Props) {
  const clip = clipFor(rig);
  const still = useMemo(() => keyFrame(clip), [clip]);
  const [pose, setPose] = useState<Pose>(still);
  const phase = useRef(0);

  useEffect(() => {
    if (!playing) { setPose(still); return; }
    let raf = 0;
    let last = performance.now();
    const loopMs = ((periodSec ?? clip.period ?? 2) * 1000) / Math.max(0.1, speed);
    const tick = (now: number) => {
      phase.current = (phase.current + (now - last) / loopMs) % 1;
      last = now;
      setPose(poseAt(clip, phase.current));
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing, clip, still, speed, periodSec]);

  const s = solve(pose, clip.view);
  const ghost = showMotionHint && !playing ? solve(clip.frames[0], clip.view) : null;
  const props = renderProps(rig.props ?? [], s, clip.view, rig.clip);
  const w = thick ? 5.5 : 4.2;

  return (
    <svg viewBox="0 0 100 100" className={className} role="img" aria-label={`${label} demonstration`}>
      <Ground mat={clip.mat} />
      {props.back}
      {ghost && <Figure s={ghost} w={w} accent={clip.accent} ghost />}
      <Figure s={s} w={w} accent={clip.accent} />
      {props.front}
      {ghost && <MotionArrow from={ghost} to={s} />}
    </svg>
  );
}

/** One diagram step (start / peak / end) as a still, with a faint previous pose and an arrow. */
export function RigStill({ rig, step, label, arrows = true, className = '' }: { rig: ExerciseRig; step: 'start' | 'peak' | 'end'; label: string; arrows?: boolean; className?: string }) {
  const clip = clipFor(rig);
  const { pose, from } = diagramPose(clip, step);
  const s = solve(pose, clip.view);
  const ghost = arrows && from ? solve(from, clip.view) : null;
  const props = renderProps(rig.props ?? [], s, clip.view, rig.clip);
  return (
    <svg viewBox="0 0 100 100" className={className} role="img" aria-label={label}>
      <Ground mat={clip.mat} />
      {props.back}
      {ghost && <Figure s={ghost} w={4.2} accent={clip.accent} ghost />}
      <Figure s={s} w={4.2} accent={clip.accent} />
      {props.front}
      {ghost && <MotionArrow from={ghost} to={s} />}
    </svg>
  );
}

/** The floor line, or a mat for clips seen from above. */
function Ground({ mat = false }: { mat?: boolean }) {
  return mat
    ? <rect x="10" y="4" width="80" height="92" rx="5" fill="var(--color-surface-2)" stroke="var(--color-floor)" strokeWidth="1.5" />
    : <line x1="4" y1="94" x2="96" y2="94" stroke="var(--color-floor)" strokeWidth="1.5" strokeLinecap="round" />;
}

function Figure({ s, w, accent, ghost = false }: { s: Skeleton; w: number; accent?: Clip['accent']; ghost?: boolean }) {
  const col = (part: 'arms' | 'legs' | 'body') => (ghost ? 'var(--color-muted)' : accent && (accent === part || accent === 'body') && part !== 'body' ? 'var(--color-accent)' : 'var(--color-figure)');
  const seg = (a: Pt, b: Pt, key: string, stroke: string, op = 1) => <line key={key} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke={stroke} opacity={op} />;
  const far = 0.5;
  return (
    <g strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" fill="none" opacity={ghost ? 0.28 : 1}>
      {seg(s.shoulderF, s.elbowF, 'uaF', col('arms'), far)}
      {seg(s.elbowF, s.handF, 'faF', col('arms'), far)}
      {s.palmF && seg(s.handF, s.palmF, 'paF', col('arms'), far)}
      {seg(s.hipF, s.kneeF, 'thF', col('legs'), far)}
      {seg(s.kneeF, s.footF, 'shF', col('legs'), far)}
      {seg(s.footF, s.toeF, 'toF', col('legs'), far)}
      {seg(s.pelvis, s.neck, 'torso', ghost ? 'var(--color-muted)' : 'var(--color-figure)')}
      {seg(s.hipN, s.hipF, 'hips', ghost ? 'var(--color-muted)' : 'var(--color-figure)')}
      {seg(s.shoulderN, s.shoulderF, 'shoulders', ghost ? 'var(--color-muted)' : 'var(--color-figure)')}
      <circle cx={s.head[0]} cy={s.head[1]} r={5.5} fill={ghost ? 'var(--color-muted)' : 'var(--color-figure)'} stroke="none" />
      {seg(s.hipN, s.kneeN, 'thN', col('legs'))}
      {seg(s.kneeN, s.footN, 'shN', col('legs'))}
      {seg(s.footN, s.toeN, 'toN', col('legs'))}
      {seg(s.shoulderN, s.elbowN, 'uaN', col('arms'))}
      {seg(s.elbowN, s.handN, 'faN', col('arms'))}
      {s.palmN && seg(s.handN, s.palmN, 'paN', col('arms'))}
    </g>
  );
}

type Joint = Exclude<keyof Skeleton, 'palmN' | 'palmF' | 'grip'>;
const MOVERS: Joint[] = ['handN', 'handF', 'footN', 'footF', 'kneeN', 'kneeF', 'head', 'pelvis'];

/** Arrow on the joint that moves the most between the start and key pose. */
function MotionArrow({ from, to }: { from: Skeleton; to: Skeleton }) {
  let best: Joint = 'handN';
  let d = 0;
  for (const j of MOVERS) {
    const dj = Math.hypot(to[j][0] - from[j][0], to[j][1] - from[j][1]);
    if (dj > d) { d = dj; best = j; }
  }
  if (d < 4) return null;
  const [x1, y1] = from[best];
  const [x2, y2] = to[best];
  const ang = Math.atan2(y2 - y1, x2 - x1);
  const hx = x2 - Math.cos(ang) * 3;
  const hy = y2 - Math.sin(ang) * 3;
  const head = (da: number): Pt => [hx - Math.cos(ang + da) * 4, hy - Math.sin(ang + da) * 4];
  const [a, b] = [head(0.5), head(-0.5)];
  return (
    <g stroke="var(--color-ready)" strokeWidth={1.6} strokeLinecap="round" fill="none">
      <line x1={x1} y1={y1} x2={hx} y2={hy} strokeDasharray="2.5 2" />
      <polyline points={`${a[0]},${a[1]} ${hx},${hy} ${b[0]},${b[1]}`} />
    </g>
  );
}
