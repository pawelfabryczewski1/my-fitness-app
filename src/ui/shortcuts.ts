import { useEffect, useRef } from 'react';

/** What a key stands for: the character, or the key's name. Letters never depend on Shift or Caps Lock. */
export type ShortcutKey = 'Space' | 'Enter' | 'ArrowLeft' | 'ArrowRight' | '+' | '-' | '/' | '?' | 'r' | 'f';
export type Shortcuts = Partial<Record<ShortcutKey, () => void>>;

/** The parts of a key press that count, so the rules can be tested without a browser. */
export interface KeyPress {
  key: string;
  ctrlKey?: boolean;
  metaKey?: boolean;
  altKey?: boolean;
  repeat?: boolean;
  isComposing?: boolean;
  defaultPrevented?: boolean;
}
/** Where the focus is: in a field, on a control that Space or Enter already presses, or neither. */
export type Focus = 'field' | 'control' | 'page';

const SAME: Record<string, ShortcutKey> = { ' ': 'Space', '=': '+', _: '-', '−': '-' };
const KEYS = ['Space', 'Enter', 'ArrowLeft', 'ArrowRight', '+', '-', '/', '?', 'r', 'f'];

/** The shortcut a key press asks for, if it asks for one at all. */
export function shortcutOf(e: KeyPress, focus: Focus, dialogOpen: boolean): ShortcutKey | undefined {
  if (dialogOpen || focus === 'field' || e.defaultPrevented || e.isComposing || e.ctrlKey || e.metaKey || e.altKey) return undefined;
  const key = SAME[e.key] ?? (e.key.length === 1 ? e.key.toLowerCase() : e.key);
  if (!KEYS.includes(key)) return undefined;
  // A focused button is pressed by the browser itself: one press must never do two things.
  if (focus === 'control' && (key === 'Space' || key === 'Enter')) return undefined;
  // A key held down only repeats where many small steps make sense.
  if (e.repeat && key !== '+' && key !== '-') return undefined;
  return key as ShortcutKey;
}

export function focusOf(at: Element | null): Focus {
  if (!at || at === document.body) return 'page';
  if (at.closest('textarea, select, [contenteditable=""], [contenteditable="true"]')) return 'field';
  const input = at.closest('input');
  if (input) return /^(checkbox|radio|button|submit|reset)$/.test(input.type) ? 'control' : 'field';
  // Sliders, tabs and lists use the arrow keys themselves.
  if (at.closest('[role="slider"], [role="listbox"]')) return 'field';
  return at.closest('button, a[href], summary, [role="button"], [role="switch"], [role="tab"]') ? 'control' : 'page';
}
export const dialogOpen = () => !!document.querySelector('[aria-modal="true"]');

/** Listens while `on`. Later listeners don't get a key an earlier one used. */
export function useShortcuts(shortcuts: Shortcuts, on = true) {
  const now = useRef(shortcuts);
  useEffect(() => { now.current = shortcuts; });
  useEffect(() => {
    if (!on) return;
    const press = (e: KeyboardEvent) => {
      const key = shortcutOf(e, focusOf(document.activeElement), dialogOpen());
      const run = key && now.current[key];
      if (!run) return;
      e.preventDefault();
      run();
    };
    window.addEventListener('keydown', press);
    return () => window.removeEventListener('keydown', press);
  }, [on]);
}
