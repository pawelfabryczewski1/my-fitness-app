import type { ReactNode } from 'react';
import { usePc } from '../app/pc';
import { useDialog } from './useDialog';

/** A dialog that fills a phone's screen; on a PC a window in the middle, closed by a click beside it. */
export function ScreenDialog({ label, onClose, children }: { label: string; onClose: () => void; children: ReactNode }) {
  const ref = useDialog(onClose);
  const pc = usePc();
  if (!pc) return <div ref={ref} tabIndex={-1} className="fixed inset-0 z-50 flex flex-col bg-bg" role="dialog" aria-modal="true" aria-label={label}>{children}</div>;
  return (
    <div ref={ref} tabIndex={-1} className="fixed inset-0 z-50 flex items-center justify-center bg-scrim/60 p-8" onClick={onClose} role="dialog" aria-modal="true" aria-label={label}>
      <div className="flex h-full max-h-[860px] w-full max-w-3xl flex-col overflow-hidden rounded-3xl bg-bg" onClick={(e) => e.stopPropagation()}>{children}</div>
    </div>
  );
}
