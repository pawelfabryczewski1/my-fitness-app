import type { MouseEvent } from 'react';
import { t } from '../../i18n/en';
import { openExplainer } from './explainerStore';
import { tour } from '../../ui/tour';

/** The "i" that opens an exercise's explainer. */
export function InfoButton({ exerciseId, name, onOpen, className = '' }: {
  exerciseId: string; name: string; onOpen?: () => void; className?: string;
}) {
  const click = (e: MouseEvent) => {
    // Rows are links or buttons themselves: the "i" must not also open them.
    e.preventDefault();
    e.stopPropagation();
    if (onOpen) onOpen();
    else openExplainer(exerciseId);
  };
  return (
    <button type="button" {...tour('exercise.info')} onClick={click} aria-label={t.explainer.info(name)} className={`flex shrink-0 items-center justify-center size-12 ${className}`}>
      <span aria-hidden className="flex size-8 items-center justify-center rounded-full border-2 border-accent font-serif text-lg font-bold italic text-accent">i</span>
    </button>
  );
}
