import { readRun } from '../../domain/running/stopwatch';
import { updateReady } from '../../app/updates';
import type { Busy } from '../../domain/guides/policy';

/** The workout player (also its overview) and Free Run: nothing of a guide may ever appear there. */
export const isPlayer = (path: string) => /\/play\/?$/.test(path) || /^\/run\/?$/.test(path);
export const modalOpen = () => !!document.querySelector('[aria-modal="true"]');

function typing(): boolean {
  const el = document.activeElement;
  if (el instanceof HTMLTextAreaElement || el instanceof HTMLSelectElement) return true;
  if (el instanceof HTMLInputElement) return !['checkbox', 'radio', 'button', 'submit', 'range'].includes(el.type);
  return el instanceof HTMLElement && el.isContentEditable;
}

/** What the person is in the middle of, most important first. */
export function busyNow(path: string, introOpen: boolean): Busy | undefined {
  if (isPlayer(path)) return 'workout';
  // A run goes on while other screens are open.
  if (readRun()?.since !== undefined) return 'run';
  if (introOpen) return 'intro';
  if (modalOpen()) return 'dialog';
  if (typing()) return 'typing';
  return updateReady() ? 'update' : undefined;
}
