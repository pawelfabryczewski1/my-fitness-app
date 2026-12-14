import type { MouseEvent } from 'react';
import { t } from '../../i18n/en';
import { openExplainer } from './explainerStore';

/** The "i" that opens an exercise's explainer. `lg` = 56 px for the workout player. */
export function InfoButton({ exerciseId, name, size = 'md', onOpen, className = '' }: {
  exerciseId: string; name: string; size?: 'md' | 'lg'; onOpen?: () => void; className?: string;
}) {
  const click = (e: MouseEvent) => {
    // Rows are links or buttons themselves: the "i" must not also open them.
    e.preventDefault();
    e.stopPropagation();
    if (onOpen) onOpen();
    else openExplainer(exerciseId);
  };
  const box = size === 'lg' ? 'size-14' : 'size-12';
  const ring = size === 'lg' ? 'size-11 text-2xl' : 'size-8 text-lg';
  return (
    <button type="button" onClick={click} aria-label={t.explainer.info(name)} className={`flex shrink-0 items-center justify-center ${box} ${className}`}>
      <span aria-hidden className={`flex items-center justify-center rounded-full border-2 border-accent font-serif font-bold italic text-accent ${ring}`}>i</span>
    </button>
  );
}
