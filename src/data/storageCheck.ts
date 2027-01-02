// An iPhone can drop the app's connection to its own saved data while the app is in the background (WebKit bug 277615).
// Every read and save then fails, or never answers, until the connection is opened again or the page is loaded again.
import Dexie, { RangeSet } from 'dexie';
import { create } from 'zustand';
import { t } from '../i18n/en';
import { toast } from '../state/toastStore';
import { db } from './db';

/** True while the saved data can't be reached: App then shows a notice with Reload. */
export const useStorageLost = create<{ lost: boolean }>()(() => ({ lost: false }));

const NO_ANSWER = 6_000;
const read = () => db.transaction('r', db.settings, () => db.settings.count());
let checking: Promise<'ok' | 'reopened' | 'lost'> | undefined;

/** Reads something small, and opens the connection again when that fails. One that only takes long is never closed: a save may be under way. */
export function checkStorage(): Promise<'ok' | 'reopened' | 'lost'> {
  return (checking ??= look().finally(() => { checking = undefined; }));
}
async function look() {
  const slow = setTimeout(() => useStorageLost.setState({ lost: true }), NO_ANSWER);
  try {
    let was: 'ok' | 'reopened' = 'ok';
    try { await read(); } catch {
      db.close({ disableAutoOpen: false });
      await db.open();
      await read();
      // Screens read again what they could not get.
      Dexie.on('storagemutated').fire({ all: new RangeSet(-Infinity, [[]]) } as never);
      was = 'reopened';
    }
    useStorageLost.setState({ lost: false });
    return was;
  } catch (e) {
    console.error('storage', e);
    useStorageLost.setState({ lost: true });
    return 'lost' as const;
  } finally { clearTimeout(slow); }
}

export const isStorageError = (e: unknown) => {
  const { name = '', message = '' } = (e ?? {}) as Error;
  return ['UnknownError', 'DatabaseClosedError', 'InvalidStateError'].includes(name) || /indexed ?(db|database)|database (connection is closing|has been closed)/i.test(message);
};

export function startStorageCheck() {
  const back = () => { if (document.visibilityState === 'visible') void checkStorage(); };
  document.addEventListener('visibilitychange', back);
  // A save nobody was waiting for.
  window.addEventListener('unhandledrejection', (e) => {
    if (isStorageError(e.reason)) void checkStorage().then((now) => { if (now !== 'lost') toast(t.ui.notSaved, { tone: 'error' }); });
  });
}
