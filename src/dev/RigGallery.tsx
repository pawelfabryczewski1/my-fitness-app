import { EXERCISE_RIG } from '../animation/rig/exerciseClips';
import { RigFigure } from '../animation/rig/RigFigure';
import { CLIPS } from '../animation/rig/clips';
import { solve } from '../animation/rig/rig';

/** Dev-only contact sheet of every exercise's key pose and start pose. Not shipped. */
export default function RigGallery() {
  const phase = Number(new URLSearchParams(location.search).get('f') ?? '1');
  const only = new URLSearchParams(location.search).get('only')?.split(',');
  const entries = Object.entries(EXERCISE_RIG).filter(([k]) => !only || only.includes(k));
  return (
    <div className="grid grid-cols-8 gap-1 bg-bg p-1">
      {entries.map(([slug, rig]) => {
        const clip = CLIPS[rig.clip];
        const frame = clip.frames[Math.min(phase, clip.frames.length - 1)];
        void solve(frame, clip.view);
        return (
          <div key={slug} className="rounded bg-surface p-0.5 text-[9px] text-muted">
            <RigFigure rig={{ ...rig }} label={slug} playing={false} showMotionHint={phase === 1} className="aspect-square w-full" />
            <div className="truncate">{slug}</div>
          </div>
        );
      })}
    </div>
  );
}
