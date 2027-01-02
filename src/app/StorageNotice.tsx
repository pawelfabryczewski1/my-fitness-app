import { useStorageLost } from '../data/storageCheck';
import { t } from '../i18n/en';

/** Over everything, open windows too: without the saved data no button can do its work. */
export function StorageNotice() {
  if (!useStorageLost((s) => s.lost)) return null;
  return (
    <div role="alert" className="fixed inset-x-3 top-[calc(.75rem+env(safe-area-inset-top))] z-[70] mx-auto flex max-w-md items-center gap-3 rounded-2xl border border-line bg-surface-2 py-2 pr-2 pl-4 shadow-2xl">
      <p className="min-w-0 flex-1 text-[15px]"><b className="block">{t.ui.storageLost}</b>{t.ui.storageLostText}</p>
      <button type="button" onClick={() => window.location.reload()} className="min-h-12 shrink-0 rounded-xl bg-accent px-4 font-bold text-on-accent">{t.ui.reload}</button>
    </div>
  );
}
