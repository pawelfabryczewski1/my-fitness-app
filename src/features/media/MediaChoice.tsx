import { useExerciseVisuals } from '../../data/exerciseMedia';
import { settingsRepo } from '../../data/repositories';
import { availableKinds, type VisualKind } from '../../domain/media/exerciseMedia';
import { t } from '../../i18n/en';
import { KIND_ICON } from './kindIcon';

/**
 * Picture choices in the workout's ⋯ menu: the kinds this exercise has, and a pause for the demo video alone.
 * The kind changes the saved preference only, so sets, reps, timers and progress carry on untouched.
 */
export function MediaChoice({ exerciseId, shown, still, videoPaused, onVideoPaused }: {
  exerciseId: string; shown: VisualKind; still: boolean; videoPaused: boolean; onVideoPaused: (v: boolean) => void;
}) {
  const kinds = availableKinds(useExerciseVisuals(exerciseId));
  const canPause = shown === 'video' && !still;
  if (kinds.length < 2 && !canPause) return null;
  return (
    <div className="mb-3 space-y-2">
      {kinds.length > 1 && (
        <div className="flex gap-2" role="group" aria-label={t.media.prefTitle}>
          {kinds.map((k) => (
            <button key={k} onClick={() => void settingsRepo.update({ exerciseMedia: k })} aria-pressed={k === shown}
              className={`min-h-14 min-w-0 flex-1 rounded-2xl px-1 font-semibold ${k === shown ? 'bg-accent text-on-accent' : 'bg-surface-2'}`}>
              <span aria-hidden>{KIND_ICON[k]}</span> {t.media.kindShort[k]}
            </button>
          ))}
        </div>
      )}
      {canPause && (
        <button onClick={() => onVideoPaused(!videoPaused)} className="min-h-14 w-full rounded-2xl bg-surface-2 px-4 text-left text-[17px] font-medium">
          <span aria-hidden>{videoPaused ? '▶' : '❚❚'}</span> {videoPaused ? t.media.playVideo : t.media.pauseVideo}
        </button>
      )}
    </div>
  );
}
