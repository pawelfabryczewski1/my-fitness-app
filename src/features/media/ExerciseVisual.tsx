import { useLiveQuery } from 'dexie-react-hooks';
import { useEffect, useRef, useState } from 'react';
import { ExerciseAnimation } from '../../animation/ExerciseAnimation';
import { db } from '../../data/db';
import { useExerciseVisuals } from '../../data/exerciseMedia';
import { useSettings } from '../../data/hooks';
import { availableKinds, pickVisual, type ExerciseVisuals, type MediaSourceRef, type VisualKind, type VisualRef } from '../../domain/media/exerciseMedia';
import { t } from '../../i18n/en';
import { useTv } from '../../tv/airplay';

type AnimProps = Parameters<typeof ExerciseAnimation>[0];

interface Props {
  exercise: AnimProps['exercise'] & { id: string };
  /** Show this kind if the exercise has it (detail tabs). Otherwise the user's preference decides. */
  kind?: VisualKind;
  /** Workout or page paused: videos and animations stop. */
  paused?: boolean;
  /** "Still picture" setting: first frame of a video, key pose of an animation. */
  still?: boolean;
  speed?: number;
  periodSec?: number;
  /** Stops the demo video alone (the player's ⋯ menu); an animation or picture is not affected. */
  videoPaused?: boolean;
  /** A higher number plays the demonstration again from the start. */
  replay?: number;
  className?: string;
  /** Tells the parent which kind is on screen (after fallbacks). */
  onShown?: (kind: VisualKind) => void;
}

const NONE: ReadonlySet<VisualKind> = new Set();

/** The kind the user's settings choose for these visuals. Shared by the player, prefetch and the detail page. */
export function useChosenKind(visuals: ExerciseVisuals | undefined, failed?: ReadonlySet<VisualKind>, forced?: VisualKind): VisualKind {
  const settings = useSettings();
  const available = availableKinds(visuals, failed);
  return pickVisual(forced ?? settings?.exerciseMedia ?? 'auto', available, settings?.mediaPriority, visuals?.preferred);
}

/**
 * One media area for every exercise: demo video, anatomical illustration or the original
 * animation, following the user's choice with automatic fallback. A file that fails to load
 * (offline, deleted) falls back to the next kind, so the area is never empty.
 */
export function ExerciseVisual({ exercise, kind, paused = false, still = false, speed, periodSec, videoPaused = false, replay = 0, className = '', onShown }: Props) {
  const visuals = useExerciseVisuals(exercise.id);
  // Files that failed to load, per exercise (a new exercise starts with a clean slate).
  const [failedFor, setFailedFor] = useState<{ id: string; kinds: Set<VisualKind> }>({ id: exercise.id, kinds: new Set() });
  const failed = failedFor.id === exercise.id ? failedFor.kinds : NONE;
  const shown = useChosenKind(visuals, failed, kind);
  useEffect(() => { if (visuals) onShown?.(shown); }, [shown, visuals, onShown]);
  const fail = (k: VisualKind) => setFailedFor((f) => ({ id: exercise.id, kinds: new Set(f.id === exercise.id ? f.kinds : []).add(k) }));

  if (visuals === undefined) return <div className={className} />;
  if (shown === 'video' && visuals.video) {
    return <LoopVideo key={exercise.id} ref_={visuals.video} label={exercise.name} paused={paused || videoPaused} still={still} replay={replay} className={className} onError={() => fail('video')} />;
  }
  if (shown === 'illustration' && visuals.illustration) {
    return <Illustration ref_={visuals.illustration} label={exercise.name} className={className} onError={() => fail('illustration')} />;
  }
  return <ExerciseAnimation key={replay} exercise={exercise} paused={paused} still={still} speed={speed} periodSec={periodSec} className={className} />;
}

/** URL for a shipped file, or an object URL for an upload on this device (revoked on unmount). */
function useSourceUrl(src: MediaSourceRef): string | undefined | null {
  const assetId = src.kind === 'asset' ? src.assetId : undefined;
  const asset = useLiveQuery(async () => (assetId ? ((await db.media.get(assetId)) ?? null) : undefined), [assetId]);
  const [url, setUrl] = useState<string>();
  useEffect(() => {
    if (!asset?.blob) return;
    const u = URL.createObjectURL(asset.blob);
    setUrl(u);
    return () => URL.revokeObjectURL(u);
  }, [asset]);
  if (src.kind === 'builtin') return src.url;
  if (asset === null) return null; // upload is gone
  return url;
}

function Illustration({ ref_, label, className, onError }: { ref_: VisualRef; label: string; className: string; onError: () => void }) {
  const url = useSourceUrl(ref_.src);
  useEffect(() => { if (url === null) onError(); }, [url, onError]);
  if (!url) return <div className={className} />;
  // object-contain: the whole picture (both positions) stays visible, never cropped or stretched.
  return <img src={url} alt={t.media.illustrationAlt(label)} width={ref_.width} height={ref_.height} decoding="async" onError={onError}
    className={`${className} rounded-[var(--visual-radius,0.75rem)] object-contain`} />;
}

/** Where a video was when its layout went away. The next layout (portrait or landscape) carries on from there. */
let lastSpot: { src: string; time: number; at: number } | undefined;
const SPOT_MS = 2000;

function LoopVideo({ ref_, label, paused, still, replay, className, onError }: { ref_: VisualRef; label: string; paused: boolean; still: boolean; replay: number; className: string; onError: () => void }) {
  const url = useSourceUrl(ref_.src);
  const el = useRef<HTMLVideoElement>(null);
  const [ratioOf, setRatio] = useState<number>();
  const stopped = paused || still;
  // A TV connecting or leaving can stop the phone's own video: start it again.
  const tv = useTv((s) => s.status);
  useEffect(() => { if (url === null) onError(); }, [url, onError]);
  // The <video> asks for byte ranges, which the cache can't store; one full fetch keeps it for offline use.
  useEffect(() => prefetchVisual(ref_), [ref_]);
  useEffect(() => {
    const v = el.current;
    if (!v) return;
    if (stopped) v.pause();
    else {
      let left = false;
      let retry: (() => void) | undefined;
      // Low power mode can refuse autoplay: then it starts at the next tap anywhere.
      void v.play().catch((e: unknown) => {
        if (left || !(e instanceof DOMException) || e.name !== 'NotAllowedError') return;
        retry = () => void v.play().catch(() => undefined);
        document.addEventListener('click', retry, { once: true });
      });
      return () => { left = true; if (retry) document.removeEventListener('click', retry); };
    }
  }, [stopped, url, tv]);
  // Pause when this video leaves the screen (next exercise): the element unmounts, which stops it.
  useEffect(() => {
    const v = el.current;
    const src = url?.startsWith('blob:') ? undefined : url;
    if (v && src && lastSpot?.src === src && Date.now() - lastSpot.at < SPOT_MS) v.currentTime = lastSpot.time;
    return () => {
      if (v && src) lastSpot = { src, time: v.currentTime, at: Date.now() };
      v?.pause();
    };
  }, [url]);
  useEffect(() => { if (replay && el.current) el.current.currentTime = 0; }, [replay]);
  if (!url) return <div className={className} />;
  const ratio = ratioOf ?? (ref_.width && ref_.height ? ref_.width / ref_.height : 16 / 9);
  return (
    // The outer box takes the space it is given; the inner box is the video's own size inside it
    // (contain), so the rounded corners follow the picture on phones and wide screens alike.
    <div className={`flex items-center justify-center ${className}`} style={{ containerType: 'size' }}>
      <div className="relative" style={{ width: `min(100cqw, calc(100cqh * ${ratio}))`, aspectRatio: String(ratio) }}>
        <video ref={el} src={`${url}#t=0.001`} muted loop playsInline autoPlay={!stopped} preload="auto" disablePictureInPicture disableRemotePlayback
          aria-label={t.media.videoAlt(label)} onError={onError}
          onLoadedMetadata={(e) => { const v = e.currentTarget; if (v.videoWidth && v.videoHeight) setRatio(v.videoWidth / v.videoHeight); }}
          className="size-full rounded-[var(--visual-radius,0.75rem)] bg-white object-contain" />
      </div>
    </div>
  );
}

const prefetched = new Set<string>();

/** Warms the next exercise's shipped file so it starts without waiting (cached by the service worker). */
export function prefetchVisual(ref: VisualRef | undefined) {
  if (!ref || ref.src.kind !== 'builtin' || prefetched.has(ref.src.url)) return;
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return;
  const url = ref.src.url;
  prefetched.add(url);
  if (/\.(webp|png|jpe?g)$/i.test(url)) { const img = new Image(); img.decoding = 'async'; img.src = url; return; }
  void fetch(url).then((r) => r.blob()).catch(() => prefetched.delete(url));
}

/** Invisible: preloads what the player will show for this exercise next. */
export function PrefetchExerciseVisual({ exerciseId }: { exerciseId: string | undefined }) {
  const visuals = useExerciseVisuals(exerciseId);
  const kind = useChosenKind(visuals);
  useEffect(() => {
    if (!visuals) return;
    if (kind === 'video') prefetchVisual(visuals.video);
    if (kind === 'illustration') prefetchVisual(visuals.illustration);
  }, [visuals, kind]);
  return null;
}
