import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useShortcuts } from '../../ui/shortcuts';
import { ShortcutsSheet } from './ShortcutsSheet';
import { pcUi } from './pcUi';

const searchField = () => [...document.querySelectorAll<HTMLInputElement>('main input[type="search"]')].find((x) => x.getClientRects().length > 0);

/** What a PC adds to every screen: search with /, the list of shortcuts with ?, and a name for each button that is only a sign. */
export function PcHost({ inWorkout, canSearch }: { inWorkout: boolean; canSearch: boolean }) {
  const navigate = useNavigate();
  const [seek, setSeek] = useState(false);
  const list = pcUi((s) => s.shortcuts);

  useShortcuts({
    '?': () => pcUi.setState({ shortcuts: true }),
    ...(!inWorkout && { '/': () => {
      const field = searchField();
      if (field) { field.focus(); field.select(); } else if (canSearch) { setSeek(true); navigate('/library'); }
    } }),
  });
  // Search was asked for on a screen without one: the field is there a moment later.
  useEffect(() => {
    if (!seek) return;
    let tries = 0;
    const id = window.setInterval(() => {
      const field = searchField();
      field?.focus();
      if (field || ++tries > 20) setSeek(false);
    }, 50);
    return () => window.clearInterval(id);
  }, [seek]);

  useEffect(() => {
    const over = (e: PointerEvent) => {
      const at = (e.target as Element | null)?.closest?.<HTMLElement>('button[aria-label], a[aria-label]');
      if (!at || (at.title && at.dataset.tip === undefined)) return;
      // Only where the words are not on the button already.
      if ((at.textContent ?? '').trim().length > 2) return;
      at.dataset.tip = '';
      at.title = at.getAttribute('aria-label') ?? '';
    };
    // Esc in a search field empties it (the browser does that) and, when empty, gives the keyboard back to the page.
    const esc = (e: KeyboardEvent) => {
      const at = document.activeElement;
      if (e.key === 'Escape' && !e.defaultPrevented && at instanceof HTMLInputElement && at.type === 'search' && !at.value) at.blur();
    };
    document.addEventListener('pointerover', over);
    window.addEventListener('keydown', esc);
    return () => { document.removeEventListener('pointerover', over); window.removeEventListener('keydown', esc); };
  }, []);

  return list ? <ShortcutsSheet onClose={() => pcUi.setState({ shortcuts: false })} /> : null;
}
