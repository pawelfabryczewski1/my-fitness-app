import { useEffect, useMemo, useRef, useState } from 'react';
import type { Exercise } from '../domain/types';
import { PATTERNS, interpolate, patternFor, pingPong, type Pose } from './placeholderRig';

interface Props {
  exercise: Pick<Exercise, 'name' | 'categoryKeys' | 'media'>;
  paused?: boolean;
  speed?: number; // 1 = one loop per 2 s
  size?: 'thumb' | 'large';
  className?: string;
}

const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/**
 * Picks the best playable source for an exercise. In M1 every exercise uses the
 * placeholder stick figure; M4 adds the full rig, uploads, Lottie and images.
 */
export function ExerciseAnimation({ exercise, paused = false, speed = 1, size = 'large', className = '' }: Props) {
  const [a, b] = PATTERNS[useMemo(() => patternFor(exercise), [exercise])];
  const animate = size === 'large' && !paused && !prefersReducedMotion();
  const [pose, setPose] = useState<Pose>(size === 'thumb' ? b : a);
  const phaseRef = useRef(0);

  useEffect(() => {
    if (!animate) {
      if (size === 'thumb' || prefersReducedMotion()) setPose(b);
      return;
    }
    let raf = 0;
    let last = performance.now();
    const loopMs = 2000 / speed;
    const tick = (now: number) => {
      phaseRef.current = (phaseRef.current + (now - last) / loopMs) % 1;
      last = now;
      setPose(interpolate(a, b, pingPong(phaseRef.current)));
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [animate, a, b, speed, size]);

  const line = (p: [number, number], q: [number, number], key: string, accent = false) => (
    <line key={key} x1={p[0]} y1={p[1]} x2={q[0]} y2={q[1]} stroke={accent ? 'var(--color-accent)' : 'var(--color-figure)'} />
  );
  return (
    <svg viewBox="0 0 100 100" className={className} role="img" aria-label={`${exercise.name} demonstration`}>
      <line x1="8" y1="93" x2="92" y2="93" stroke="var(--color-floor)" strokeWidth="1.5" strokeLinecap="round" />
      <g strokeWidth={size === 'thumb' ? 6 : 4.5} strokeLinecap="round" fill="none">
        {line(pose.neck, pose.hip, 'torso')}
        {line(pose.hip, pose.lKnee, 'lt')}
        {line(pose.lKnee, pose.lFoot, 'ls')}
        {line(pose.hip, pose.rKnee, 'rt')}
        {line(pose.rKnee, pose.rFoot, 'rs')}
        {line(pose.neck, pose.lElbow, 'lu', true)}
        {line(pose.lElbow, pose.lHand, 'lf', true)}
        {line(pose.neck, pose.rElbow, 'ru', true)}
        {line(pose.rElbow, pose.rHand, 'rf', true)}
      </g>
      <circle cx={pose.head[0]} cy={pose.head[1]} r="6" fill="var(--color-figure)" />
    </svg>
  );
}
