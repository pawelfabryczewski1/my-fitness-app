import { useLiveQuery } from 'dexie-react-hooks';
import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { ExerciseAnimation } from '../../animation/ExerciseAnimation';
import { db } from '../../data/db';
import { useExerciseVisuals, usePictureStyle } from '../../data/exerciseMedia';
import { useSettings } from '../../data/hooks';
import { crossOriginFor } from '../../data/mediaBase';
import { chooseVisual, sourceKey, withoutFailed, type ExerciseVisuals, type MediaSourceRef, type PictureStyle, type VisualKind, type VisualRef } from '../../domain/media/exerciseMedia';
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
  /** A certain picture style instead of the one in the settings (media library). */
  pictureStyle?: PictureStyle;
  /** Small picture in a list: loads the small file. */
  small?: boolean;
  /** Tells the parent which kind is on screen (after fallbacks). */
  onShown?: (kind: VisualKind) => void;
}

const NONE: ReadonlySet<string> = new Set();

/** The kind the user's settings choose for these visuals. Shared by the player, prefetch and the detail page. */
export function useChosenKind(visuals: ExerciseVisuals | undefined, forced?: VisualKind): VisualKind {
  const settings = useSettings();
  return chooseVisual(visuals, forced ?? settings?.exerciseMedia ?? 'auto', settings?.mediaPriority);
}

/**
 * One media area for every exercise: demo video, anatomical illustration or the original
 * animation, following the user's choice with automatic fallback. A file that fails to load
 * (offline, deleted) falls back to the illustrated one of the same kind, then to the next kind,
 * so the area is never empty. Realistic files keep their own shape: `--media-ratio` tells the
 * surrounding box, and `data-tall` marks an upright one so a screen can give it more height.
 */
export function ExerciseVisual({ exercise, kind, paused = false, still = false, speed, periodSec, videoPaused = false, replay = 0, className = '', pictureStyle, small, onShown }: Props) {
  const all = useExerciseVisuals(exercise.id, pictureStyle);
  // Files that failed to load, per exercise (a new exercise starts with a clean slate).
  const [failedFor, setFailedFor] = useState<{ id: string; files: Set<string> }>({ id: exercise.id, files: new Set() });
  const failed = failedFor.id === exercise.id ? failedFor.files : NONE;
  const visuals = useMemo(() => all && withoutFailed(all, failed), [all, failed]);
  const shown = useChosenKind(visuals, kind);
  useEffect(() => { if (visuals) onShown?.(shown); }, [shown, visuals, onShown]);
  const fail = (r: VisualRef) => setFailedFor((f) => ({ id: exercise.id, files: new Set(f.id === exercise.id ? f.files : []).add(sourceKey(r.src)) }));

  if (visuals === undefined) return <div className={className} />;
  if (shown === 'video' && visuals.video) {
    const r = visuals.video;
    return <LoopVideo key={exercise.id} ref_={r} label={exercise.name} paused={paused || videoPaused} still={still} replay={replay} className={className} onError={() => fail(r)} />;
  }
  if (shown === 'illustration' && visuals.illustration) {
    const r = visuals.illustration;
    return <Illustration ref_={r} small={small} label={exercise.name} className={className} onError={() => fail(r)} />;
  }
  return <ExerciseAnimation key={replay} exercise={exercise} paused={paused} still={still} speed={speed} periodSec={periodSec} className={className} />;
}

/**
 * An exercise in a list (library, workout builder). The realistic picture when that style is chosen and the
 * exercise has one, otherwise the drawing as before. An upright picture gets a taller box from the list
 * (`has-[[data-tall]]`) and a wide one a wider box (`has-[[data-wide]]`), so all positions stay recognisable.
 */
export function ExerciseThumb({ exercise, className = '' }: Pick<Props, 'exercise' | 'className'>) {
  return usePictureStyle() === 'realistic' ? <RealisticThumb key={exercise.id} exercise={exercise} className={className} /> : <ExerciseAnimation exercise={exercise} size="thumb" className={className} />;
}

function RealisticThumb({ exercise, className }: Required<Pick<Props, 'exercise' | 'className'>>) {
  const visuals = useExerciseVisuals(exercise.id, 'realistic');
  const kind = useChosenKind(visuals);
  const [failed, setFailed] = useState(false);
  if (!visuals) return <div className={className} />;
  const r = visuals.illustration;
  if (r?.style === 'realistic' && kind !== 'animation' && !failed) return <Illustration ref_={r} small label={exercise.name} className={className} onError={() => setFailed(true)} />;
  return <ExerciseAnimation exercise={exercise} size="thumb" className={className} />;
}

/** URL for a shipped file, or an object URL for an upload on this device (revoked on unmount). */
export function useSourceUrl(src: MediaSourceRef): string | undefined | null {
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

/** The box takes the space it is given; the file sits inside it in its own shape, so rounded corners follow the picture. */
function Fitted({ ratio, realistic, className, children }: { ratio: number; realistic: boolean; className: string; children: ReactNode }) {
  const own = realistic ? { '--media-ratio': String(ratio) } as CSSProperties : undefined;
  return (
    <div data-tall={realistic && ratio < 1 ? '' : undefined} data-wide={realistic && ratio > 1.2 ? '' : undefined} className={`flex items-center justify-center ${className} ${realistic ? '!bg-transparent' : ''}`} style={{ containerType: 'size', ...own }}>
      <div className="relative" style={{ width: `min(100cqw, calc(100cqh * ${ratio}))`, aspectRatio: String(ratio) }}>{children}</div>
    </div>
  );
}

function Illustration({ ref_, small, label, className, onError }: { ref_: VisualRef; small?: boolean; label: string; className: string; onError: () => void }) {
  const url = useSourceUrl((small && ref_.thumb) || ref_.src);
  const [ratioOf, setRatio] = useState<number>();
  useEffect(() => { if (url === null) onError(); }, [url, onError]);
  if (!url) return <div className={className} />;
  if (ref_.style === 'realistic') {
    const ratio = ratioOf ?? (ref_.width && ref_.height ? ref_.width / ref_.height : 4 / 5);
    return (
      <Fitted ratio={ratio} realistic className={className}>
        <img crossOrigin={crossOriginFor(url)} src={url} alt={small ? '' : t.media.realisticAlt(label)} decoding="async" onError={onError}
          onLoad={(e) => { const i = e.currentTarget; if (i.naturalWidth && i.naturalHeight) setRatio(i.naturalWidth / i.naturalHeight); }}
          className="size-full rounded-[var(--visual-radius,0.75rem)] object-contain" />
      </Fitted>
    );
  }
  // object-contain: the whole picture (both positions) stays visible, never cropped or stretched.
  return <img crossOrigin={crossOriginFor(url)} src={url} alt={t.media.illustrationAlt(label)} width={ref_.width} height={ref_.height} decoding="async" onError={onError}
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
    <Fitted ratio={ratio} realistic={ref_.style === 'realistic'} className={className}>
      <video ref={el} crossOrigin={crossOriginFor(url)} src={`${url}#t=0.001`} muted loop playsInline autoPlay={!stopped} preload="auto" disablePictureInPicture disableRemotePlayback
        aria-label={t.media.videoAlt(label)} onError={onError}
        onLoadedMetadata={(e) => { const v = e.currentTarget; if (v.videoWidth && v.videoHeight) setRatio(v.videoWidth / v.videoHeight); }}
        className="size-full rounded-[var(--visual-radius,0.75rem)] bg-white object-contain" />
    </Fitted>
  );
}

const prefetched = new Set<string>();

/** Warms the next exercise's shipped file so it starts without waiting (cached by the service worker). */
export function prefetchVisual(ref: VisualRef | undefined) {
  if (!ref || ref.src.kind !== 'builtin' || prefetched.has(ref.src.url)) return;
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return;
  const url = ref.src.url;
  prefetched.add(url);
  if (/\.(webp|png|jpe?g)$/i.test(url)) { const img = new Image(); img.decoding = 'async'; img.crossOrigin = crossOriginFor(url) ?? null; img.src = url; return; }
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
