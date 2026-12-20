import { useLiveQuery } from 'dexie-react-hooks';
import { useEffect, useRef, useState, type PointerEvent as RPointerEvent } from 'react';
import { rigFor } from '../../animation/ExerciseAnimation';
import { RigStill } from '../../animation/rig/RigFigure';
import { db } from '../../data/db';
import { useExercise } from '../../data/hooks';
import { diagramFrames, embedUrl, formatTimestamp, orderedVideos, thumbnailUrl, watchUrl } from '../../domain/explainer/explainer';
import type { DiagramFrame, Exercise, ExerciseExplainer, ExplainerVideo } from '../../domain/types';
import { t } from '../../i18n/en';
import { BodyMap } from '../../ui/BodyMap';
import { muscleLabel } from '../../ui/labels';
import { useOnline } from '../../ui/useOnline';

const H = 'mb-2 text-[13px] font-bold uppercase tracking-wider text-muted';
const STEP_KEYS = ['start', 'peak', 'end'] as const;

// ---------- Guide ----------
export function Cues({ cues, big = false }: { cues: string[]; big?: boolean }) {
  if (!cues.length) return null;
  return (
    <section>
      {!big && <h3 className={H}>{t.explainer.formCues}</h3>}
      <ul className={big ? 'space-y-2 text-[clamp(22px,6.5vw,30px)] font-bold leading-tight' : 'space-y-1.5 text-[17px] font-semibold'}>
        {cues.map((c, i) => <li key={i}><span aria-hidden className="mr-2 text-done">✓</span>{c}</li>)}
      </ul>
    </section>
  );
}

export function BreathTempo({ e, big = false }: { e: ExerciseExplainer; big?: boolean }) {
  if (!e.breathing && !e.tempo) return null;
  return (
    <div className="grid grid-cols-2 gap-2">
      {e.breathing && (
        <div className={`rounded-xl bg-surface-2 px-3 py-2 ${e.tempo ? '' : 'col-span-2'}`}>
          <div className="text-xs text-muted">{t.explainer.breathing}</div>
          <div className={big ? 'text-lg' : ''}>{e.breathing}</div>
        </div>
      )}
      {e.tempo && (
        <div className={`rounded-xl bg-surface-2 px-3 py-2 ${e.breathing ? '' : 'col-span-2'}`}>
          <div className="text-xs text-muted">{t.explainer.tempo}</div>
          <div className="font-display text-2xl font-bold">{e.tempo}</div>
          <div className="text-xs text-muted">{t.explainer.tempoHelp}</div>
        </div>
      )}
    </div>
  );
}

function Dosage({ d }: { d: NonNullable<ExerciseExplainer['dosage']> }) {
  return (
    <section>
      <h3 className={H}>{t.explainer.dosage}</h3>
      <dl className="grid grid-cols-3 gap-2">
        {([[t.explainer.sets, d.sets], [t.explainer.reps, d.reps], [t.explainer.rest, d.rest]] as const).map(([k, v]) => (
          <div key={k} className="rounded-xl bg-surface-2 px-3 py-2"><dt className="text-xs text-muted">{k}</dt><dd className="font-semibold">{v}</dd></div>
        ))}
      </dl>
    </section>
  );
}

function LinkCard({ id, label, onOpen }: { id: string; label: string; onOpen: (id: string) => void }) {
  const ex = useExercise(id);
  if (!ex || ex.deletedAt) return null;
  return (
    <button onClick={() => onOpen(id)} className="min-h-14 rounded-xl bg-surface-2 px-3 py-2 text-left">
      <div className="text-xs text-muted">{label}</div>
      <div className="font-semibold text-accent">{ex.name} ›</div>
    </button>
  );
}

export function GuideSection({ ex, e, onOpen, skipCues = false }: { ex: Exercise; e: ExerciseExplainer; onOpen: (id: string) => void; skipCues?: boolean }) {
  const intensity = Object.fromEntries([...ex.secondaryMuscles.map((m) => [m, 0.35]), ...ex.primaryMuscles.map((m) => [m, 1])]);
  return (
    <div className="space-y-5 text-[16px] leading-snug">
      {e.summary && <p className="text-[17px]">{e.summary}</p>}
      {e.objective && <p className="rounded-xl bg-surface-2 px-3 py-2"><b>{t.explainer.objective}:</b> {e.objective}</p>}
      {!skipCues && <Cues cues={e.cues} />}
      {e.dosage && <Dosage d={e.dosage} />}
      {e.startPosition && (
        <section>
          <h3 className={H}>{t.explainer.startPosition}</h3>
          <p>{e.startPosition}</p>
        </section>
      )}
      {e.steps.length > 0 && (
        <section>
          <h3 className={H}>{t.explainer.howTo}</h3>
          <ol className="list-decimal space-y-1.5 pl-6">{e.steps.map((s, i) => <li key={i}>{s}</li>)}</ol>
        </section>
      )}
      {e.mistakes.length > 0 && (
        <section>
          <h3 className={H}>{t.explainer.mistakes}</h3>
          <ul className="space-y-2">
            {e.mistakes.map((m, i) => (
              <li key={i} className="rounded-xl bg-surface-2 px-3 py-2">
                <div><span aria-hidden className="mr-1.5 text-danger">✕</span>{m.mistake}</div>
                {m.fix && <div className="text-muted">{t.explainer.fix}: {m.fix}</div>}
              </li>
            ))}
          </ul>
        </section>
      )}
      <BreathTempo e={e} />
      {(ex.primaryMuscles.length > 0 || ex.secondaryMuscles.length > 0) && (
        <section>
          <h3 className={H}>{t.explainer.muscles}</h3>
          <div className="flex items-center gap-3">
            <BodyMap intensity={intensity} className="h-36 shrink-0" />
            <div className="space-y-1 text-[15px]">
              {ex.primaryMuscles.length > 0 && <div><span className="text-muted">{t.explainer.primary}: </span>{ex.primaryMuscles.map(muscleLabel).join(', ')}</div>}
              {ex.secondaryMuscles.length > 0 && <div><span className="text-muted">{t.explainer.secondary}: </span>{ex.secondaryMuscles.map(muscleLabel).join(', ')}</div>}
            </div>
          </div>
        </section>
      )}
      {(e.regressionId || e.progressionId) && (
        <div className="grid grid-cols-2 gap-2">
          {e.regressionId && <LinkCard id={e.regressionId} label={t.explainer.easier} onOpen={onOpen} />}
          {e.progressionId && <LinkCard id={e.progressionId} label={t.explainer.harder} onOpen={onOpen} />}
        </div>
      )}
      {e.safetyNote && (
        <div className="rounded-xl border border-ready px-3 py-2"><b className="text-ready">{t.explainer.safety}</b> · {e.safetyNote}</div>
      )}
    </div>
  );
}

// ---------- Steps (3-step diagram) ----------
function UploadImage({ assetId, alt, className }: { assetId: string; alt: string; className: string }) {
  const asset = useLiveQuery(() => db.media.get(assetId), [assetId]);
  const [url, setUrl] = useState<string>();
  useEffect(() => {
    if (!asset?.blob) return;
    const u = URL.createObjectURL(asset.blob);
    setUrl(u);
    return () => URL.revokeObjectURL(u);
  }, [asset]);
  return url ? <img src={url} alt={alt} loading="lazy" className={`${className} object-contain`} /> : <div className={className} />;
}

export function FramePicture({ ex, frame, i, className }: { ex: Exercise; frame: DiagramFrame; i: number; className: string }) {
  const alt = frame.alt?.trim() || t.explainer.defaultAlt(ex.name, frame.caption);
  if (frame.source.kind === 'upload') return <UploadImage assetId={frame.source.assetId} alt={alt} className={className} />;
  return <RigStill rig={rigFor(ex)} step={frame.source.pose ?? STEP_KEYS[i]} arrows={frame.arrows !== false} label={alt} className={className} />;
}

export function StepsSection({ ex, e, compact = false }: { ex: Exercise; e: ExerciseExplainer; compact?: boolean }) {
  const frames = diagramFrames(e);
  const [zoom, setZoom] = useState<number | null>(null);
  return (
    <div>
      {!compact && <p className="mb-3 text-sm text-muted">{t.explainer.stepsHelp}</p>}
      <ol className={compact ? 'grid grid-cols-3 gap-2' : 'grid grid-cols-1 gap-2 min-[480px]:grid-cols-3'}>
        {frames.map((f, i) => (
          <li key={i}>
            <button onClick={() => setZoom(i)} className={`flex w-full items-center gap-3 rounded-2xl bg-surface-2 p-2 text-left ${compact ? 'flex-col gap-1' : 'min-[480px]:flex-col min-[480px]:gap-1'}`}>
              <FramePicture ex={ex} frame={f} i={i} className={compact ? 'aspect-square w-full' : 'aspect-square w-32 shrink-0 min-[480px]:w-full'} />
              <span className={compact ? 'text-center text-sm font-semibold' : 'min-[480px]:text-center'}>
                <span className="block text-xs font-bold uppercase tracking-wider text-accent">{i + 1}</span>
                {!compact && <span className="font-semibold">{f.caption}</span>}
                {compact && <span>{f.caption.split(' ')[0]}</span>}
              </span>
            </button>
          </li>
        ))}
      </ol>
      {zoom !== null && <StepZoom ex={ex} frames={frames} index={zoom} onIndex={setZoom} onClose={() => setZoom(null)} />}
    </div>
  );
}

function StepZoom({ ex, frames, index, onIndex, onClose }: { ex: Exercise; frames: DiagramFrame[]; index: number; onIndex: (i: number) => void; onClose: () => void }) {
  const startX = useRef<number | null>(null);
  const go = (d: number) => onIndex(Math.min(2, Math.max(0, index + d)));
  useEffect(() => {
    const key = (ev: KeyboardEvent) => {
      if (ev.key === 'ArrowRight') { ev.stopPropagation(); go(1); }
      if (ev.key === 'ArrowLeft') { ev.stopPropagation(); go(-1); }
      if (ev.key === 'Escape') { ev.stopPropagation(); onClose(); }
    };
    window.addEventListener('keydown', key, true);
    return () => window.removeEventListener('keydown', key, true);
  });
  const down = (ev: RPointerEvent) => { startX.current = ev.clientX; };
  const up = (ev: RPointerEvent) => {
    if (startX.current === null) return;
    const dx = ev.clientX - startX.current;
    startX.current = null;
    if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1);
  };
  const f = frames[index];
  return (
    <div className="fixed inset-0 z-[70] flex flex-col bg-bg" role="dialog" aria-modal="true" aria-label={t.explainer.stepN(index + 1)}>
      <div className="pt-safe flex items-center justify-between px-3">
        <span className="px-2 font-semibold text-muted">{t.explainer.stepN(index + 1)}</span>
        <button onClick={onClose} aria-label={t.explainer.close} className="size-14 text-2xl">✕</button>
      </div>
      <div className="flex min-h-0 flex-1 touch-pan-y items-center justify-center px-4" onPointerDown={down} onPointerUp={up}>
        <FramePicture ex={ex} frame={f} i={index} className="aspect-square max-h-full w-full max-w-[560px]" />
      </div>
      <p className="px-6 text-center text-2xl font-bold">{f.caption}</p>
      <div className="pb-safe flex items-center justify-center gap-3 px-4 pt-3">
        <button onClick={() => go(-1)} disabled={index === 0} aria-label={t.explainer.prevStep} className="min-h-14 flex-1 rounded-2xl bg-surface-2 text-xl disabled:opacity-40">‹</button>
        <div className="flex gap-2" aria-hidden>{[0, 1, 2].map((i) => <span key={i} className={`size-2.5 rounded-full ${i === index ? 'bg-accent' : 'bg-line'}`} />)}</div>
        <button onClick={() => go(1)} disabled={index === 2} aria-label={t.explainer.nextStep} className="min-h-14 flex-1 rounded-2xl bg-surface-2 text-xl disabled:opacity-40">›</button>
      </div>
    </div>
  );
}

// ---------- Video ----------
/** Lazy YouTube thumbnail; hides itself if it can't load (the play button stays). */
export function Thumb({ id, className }: { id: string; className: string }) {
  const [failed, setFailed] = useState(false);
  if (failed) return null;
  return <img src={thumbnailUrl(id)} alt="" loading="lazy" decoding="async" onError={() => setFailed(true)} className={className} />;
}

function VideoPlayer({ v, big }: { v: ExplainerVideo; big?: boolean }) {
  const online = useOnline();
  const [playing, setPlaying] = useState(false);
  const clip = v.startSec || v.endSec ? t.explainer.clip(formatTimestamp(v.startSec), formatTimestamp(v.endSec)) : '';
  return (
    <div className="space-y-2">
      <div className="relative aspect-video overflow-hidden rounded-2xl bg-surface-2">
        {playing && online ? (
          <iframe src={embedUrl(v)} title={v.title} className="absolute inset-0 size-full" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" />
        ) : (
          <>
            {online && <Thumb id={v.youtubeId} className="absolute inset-0 size-full object-cover" />}
            <div className="absolute inset-0 flex items-center justify-center">
              {online ? (
                <button onClick={() => setPlaying(true)} aria-label={t.explainer.play(v.title)} className={`${big ? 'h-16 w-24 text-3xl' : 'h-12 w-[68px] text-2xl'} rounded-2xl bg-accent text-on-accent shadow-lg`}>▶</button>
              ) : (
                <span className="rounded-full bg-bg/90 px-4 py-2 font-semibold">{t.explainer.offline}</span>
              )}
            </div>
            {clip && <span className="absolute bottom-2 left-2 rounded-md bg-bg/90 px-2 py-0.5 text-xs tabular-nums">{clip}</span>}
          </>
        )}
      </div>
      <div>
        <div className="text-[17px] font-semibold">{v.title}</div>
        <div className="text-sm text-muted">
          {v.channel} · {t.explainer.onYouTube}{v.isRecommended ? ` · ${t.explainer.recommended}` : ''}
          {online && <> · <a href={watchUrl(v)} target="_blank" rel="noopener noreferrer" className="text-accent underline">{t.explainer.watchOnYouTube}</a></>}
        </div>
      </div>
    </div>
  );
}

export function VideoSection({ e }: { e: ExerciseExplainer }) {
  const videos = orderedVideos(e.videos);
  const [current, setCurrent] = useState(0);
  const online = useOnline();
  if (!videos.length) return null;
  const v = videos[Math.min(current, videos.length - 1)];
  return (
    <div className="space-y-4">
      <VideoPlayer key={v.youtubeId + current} v={v} />
      <p className="text-sm text-muted">{t.explainer.privacy}</p>
      {videos.length > 1 && (
        <section>
          <h3 className={H}>{current === 0 ? t.explainer.alternatives : t.explainer.tabs.video}</h3>
          <ul className="space-y-2">
            {videos.map((x, i) => i === current ? null : (
              <li key={x.youtubeId + i}>
                <button onClick={() => setCurrent(i)} className="flex w-full items-center gap-3 text-left">
                  <span className="relative aspect-video w-28 shrink-0 overflow-hidden rounded-lg bg-surface-2">
                    {online && <Thumb id={x.youtubeId} className="size-full object-cover" />}
                  </span>
                  <span className="min-w-0">
                    <span className="block font-semibold">{x.title}</span>
                    <span className="block text-sm text-muted">{x.channel}{x.isRecommended ? ` · ${t.explainer.recommended}` : ''}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
