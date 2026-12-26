import { useState } from 'react';
import { rigFor } from '../../animation/ExerciseAnimation';
import { CLIPS } from '../../animation/rig/clips';
import { useEquipment, useSettings } from '../../data/hooks';
import { useLastPerformanceMap } from '../../data/lastPerformance';
import { availableTabs } from '../../domain/explainer/explainer';
import { formatLast } from '../../domain/history/stats';
import type { Exercise, ExerciseExplainer, Settings } from '../../domain/types';
import { t } from '../../i18n/en';
import { ExerciseVisual } from '../media/ExerciseVisual';
import { Fact, Heading, LevelLinks, Muscles, StepsSection, VideoSection } from './sections';

interface Props {
  ex: Exercise;
  e: ExerciseExplainer;
  /** The "workout picture" setting when opened during a workout. */
  picture: NonNullable<Settings['workoutPicture']>;
  notes?: string;
  onOpen: (id: string) => void;
}

/**
 * Opens with how to do the exercise: the picture, the starting position, every step, the breathing and the YouTube video.
 * Then mistakes, form tips and safety; everything else is folded under More details.
 */
export function HowToGuide({ ex, e, picture, notes, onOpen }: Props) {
  const settings = useSettings();
  const parts = availableTabs(e, !!CLIPS[rigFor(ex).clip]);
  return (
    <div className="space-y-5 text-lg leading-[1.3] sideways:max-[899px]:[&>section]:flow-root">
      {picture !== 'none' && (
        <ExerciseVisual exercise={ex} still={picture === 'still'} speed={settings?.animationSpeed ?? 1}
          className="mx-auto aspect-[var(--media-ratio,16/9)] w-full max-w-[min(100%,46dvh)] sideways:max-[899px]:float-left sideways:max-[899px]:mr-5 sideways:max-[899px]:max-w-[45%]" />
      )}
      {!parts.length && <p className="text-muted">{t.explainer.empty}</p>}
      {(e.startPosition || e.steps.length > 0) && (
        <section className="-mt-3 sideways:max-[899px]:mt-0">
          <h3 className="mb-1 text-lg font-bold">{t.explainer.howTo}</h3>
          {e.startPosition && <p className="mb-1.5"><b>{t.explainer.startPosition}:</b> {e.startPosition}</p>}
          <ol className="space-y-1.5">
            {e.steps.map((s, i) => (
              <li key={i} className="flex gap-2.5"><span aria-hidden className="w-4 shrink-0 text-right font-bold text-accent tabular-nums">{i + 1}</span><span>{s}</span></li>
            ))}
          </ol>
        </section>
      )}
      {e.breathing && <p data-part="breathing" className="-mt-3"><b>{t.explainer.breathing}:</b> {e.breathing}</p>}
      {parts.includes('video') && (
        <section>
          <Heading>{t.explainer.video}</Heading>
          <div className="sideways:max-[899px]:max-w-[90dvh]"><VideoSection e={e} /></div>
        </section>
      )}
      {e.mistakes.length > 0 && (
        <section>
          <Heading>{t.explainer.mistakes}</Heading>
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
      {e.cues.length > 0 && (
        <section>
          <Heading>{t.explainer.remember}</Heading>
          <ul className="space-y-1.5">
            {e.cues.map((c, i) => <li key={i}><span aria-hidden className="mr-2 text-done">✓</span>{c}</li>)}
          </ul>
        </section>
      )}
      {e.safetyNote && <p className="rounded-xl border border-ready px-3 py-2"><b className="text-ready">{t.explainer.safety}:</b> {e.safetyNote}</p>}
      <MoreDetails ex={ex} e={e} notes={notes} drawings={parts.includes('steps')} onOpen={onOpen} />
    </div>
  );
}

function MoreDetails({ ex, e, notes, drawings, onOpen }: Pick<Props, 'ex' | 'e' | 'notes' | 'onOpen'> & { drawings: boolean }) {
  const [open, setOpen] = useState(false);
  const equipment = useEquipment();
  const last = formatLast(useLastPerformanceMap().get(ex.id));
  const gear = ex.equipmentKeys.filter((k) => k !== 'bodyweight').map((k) => equipment?.find((x) => x.key === k)?.label ?? k).join(', ');
  return (
    <div>
      <button onClick={() => setOpen((o) => !o)} aria-expanded={open} className="flex min-h-14 w-full items-center justify-between rounded-2xl bg-surface-2 px-4 text-left font-semibold">
        <span>{t.explainer.moreDetails}</span><span aria-hidden>{open ? '▴' : '▾'}</span>
      </button>
      {open && (
        <div className="mt-5 space-y-5">
          {(e.tempo || last || gear) && <dl className="grid grid-cols-2 gap-2">
            {e.tempo && <Fact label={t.explainer.tempo} help={t.explainer.tempoHelp}>{e.tempo}</Fact>}
            {last && <Fact label={t.explainer.lastTime}>{last}</Fact>}
            {gear && <Fact label={t.explainer.equipment}>{gear}</Fact>}
          </dl>}
          {notes && <p data-private><b>{t.explainer.notes}:</b> {notes}</p>}
          {e.summary && <p>{e.summary}</p>}
          {e.objective && <p><b>{t.explainer.objective}:</b> {e.objective}</p>}
          {drawings && <StepsSection ex={ex} e={e} />}
          {e.dosage && (
            <section>
              <Heading>{t.explainer.dosage}</Heading>
              <dl className="grid grid-cols-3 gap-2">
                <Fact label={t.explainer.sets}>{e.dosage.sets}</Fact>
                <Fact label={t.explainer.reps}>{e.dosage.reps}</Fact>
                <Fact label={t.explainer.rest}>{e.dosage.rest}</Fact>
              </dl>
            </section>
          )}
          <Muscles ex={ex} />
          <LevelLinks e={e} onOpen={onOpen} />
        </div>
      )}
    </div>
  );
}
