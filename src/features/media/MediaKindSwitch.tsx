import { useExerciseVisuals } from '../../data/exerciseMedia';
import { settingsRepo } from '../../data/repositories';
import { availableKinds, type VisualKind } from '../../domain/media/exerciseMedia';
import { t } from '../../i18n/en';

export const KIND_ICON: Record<VisualKind, string> = { video: '▶', illustration: '◧', animation: '◌' };

/**
 * Small chip in the corner of the workout picture: tap to move to the next kind this exercise has.
 * It changes the saved preference only, so sets, reps, timers and progress carry on untouched.
 */
export function MediaKindSwitch({ exerciseId, shown, className = '' }: { exerciseId: string; shown: VisualKind; className?: string }) {
  const visuals = useExerciseVisuals(exerciseId);
  const kinds = availableKinds(visuals);
  if (kinds.length < 2) return null;
  const next = kinds[(kinds.indexOf(shown) + 1) % kinds.length];
  return (
    <button
      onClick={(e) => { e.stopPropagation(); void settingsRepo.update({ exerciseMedia: next }); }}
      aria-label={t.media.switchShown(t.media.kind[shown])}
      className={`flex min-h-11 items-center gap-1.5 rounded-full bg-surface-2/90 px-3 text-sm font-semibold backdrop-blur ${className}`}
    >
      <span aria-hidden>{KIND_ICON[shown]}</span>
      {t.media.kindShort[shown]}
      <span aria-hidden className="text-muted">⇄</span>
    </button>
  );
}
