import { useEffect, useMemo, useState } from 'react';
import { rigFor } from '../../animation/ExerciseAnimation';
import { visualsFor } from '../../data/exerciseMedia';
import { currentExplainer } from '../../data/explainers';
import { db } from '../../data/db';
import type { PlayerState } from '../../domain/clock/playerClock';
import { chooseVisual, DEFAULT_PICTURE_STYLE, shippedOnly, type ExerciseVisuals } from '../../domain/media/exerciseMedia';
import type { TvMedia } from '../../domain/tv/protocol';
import { idleScene, readyScene, workoutScene, type TvLibrary, type TvWords } from '../../domain/tv/scene';
import type { Circuit, Exercise, Settings, Timeline } from '../../domain/types';
import { t } from '../../i18n/en';
import { phoneLink, useTvLink } from '../../tv/link/phone';
import { muscleLabel } from '../../ui/labels';

const words: TvWords = { reps: t.player.reps, seconds: (n) => (n >= 180 && n % 60 === 0 ? `${n / 60} min` : `${n} s`), set: t.tvLink.set };

/** What can be sent: files that ship with the app. Your own uploads stay on the phone. */
function mediaOf(ex: Exercise, v: ExerciseVisuals, s: Settings): TvMedia {
  const shipped = shippedOnly(v);
  const url = (k: 'video' | 'illustration') => { const src = shipped[k]?.src; return src?.kind === 'builtin' ? new URL(src.url, location.href).href : undefined; };
  const video = url('video');
  const picture = url('illustration');
  const kind = chooseVisual(shipped, s.exerciseMedia, s.mediaPriority);
  return { kind: kind === 'illustration' ? 'picture' : kind === 'animation' ? 'drawing' : 'video', video, picture, rig: rigFor(ex) };
}

/** Invisible: while a workout is open, keeps the TV screen connected and tells it every change. */
export function TvLinkFeed({ circuit, timeline, state, minutes, exMap, settings }: { circuit: Circuit; timeline: Timeline; state: PlayerState | null; minutes: number; exMap: Map<string, Exercise>; settings: Settings }) {
  const linked = useTvLink((s) => s.status !== 'off');
  const [lib, setLib] = useState<TvLibrary>();
  const ids = useMemo(() => [...new Set(circuit.blocks.flatMap((b) => b.exercises.map((x) => x.exerciseId)))].join(' '), [circuit]);
  const { exerciseMedia, mediaPriority, pictureStyle = DEFAULT_PICTURE_STYLE } = settings;

  // All exercises at once, so a change on the phone reaches the TV without waiting for anything.
  useEffect(() => {
    if (!linked) return;
    let left = false;
    void Promise.all(ids.split(' ').filter(Boolean).map(async (id) => {
      const ex = exMap.get(id);
      if (!ex) return null;
      const [link, how] = await Promise.all([db.exerciseMedia.get(id), currentExplainer(ex)]);
      const media = mediaOf(ex, visualsFor(id, link, pictureStyle), { exerciseMedia, mediaPriority } as Settings);
      return [id, { name: ex.name, muscles: ex.primaryMuscles.slice(0, 3).map(muscleLabel), steps: how.steps.slice(0, 3), media, ...(ex.speedKmh && { speedKmh: ex.speedKmh }) }] as const;
    })).then((all) => { if (!left) setLib(new Map(all.filter((x) => x !== null))); }).catch(() => { if (!left) setLib(new Map()); });
    return () => { left = true; };
  }, [linked, ids, exMap, exerciseMedia, mediaPriority, pictureStyle]);

  const { tvDisplay, sound, countdownBeeps } = settings;
  useEffect(() => {
    if (!linked || !lib) return;
    const s = { tvDisplay, sound, countdownBeeps };
    phoneLink.show(state ? workoutScene(circuit, timeline, state, lib, words, s) : readyScene(circuit, timeline, minutes, lib, words, s));
  }, [linked, lib, circuit, timeline, state, minutes, tvDisplay, sound, countdownBeeps]);

  useEffect(() => {
    phoneLink.resume();
    const wake = () => { if (document.visibilityState === 'visible') phoneLink.wake(); };
    document.addEventListener('visibilitychange', wake);
    window.addEventListener('online', wake);
    return () => {
      document.removeEventListener('visibilitychange', wake);
      window.removeEventListener('online', wake);
      phoneLink.release(idleScene({ sound: false, countdownBeeps: 0 }));
    };
  }, []);
  return null;
}
