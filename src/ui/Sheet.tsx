import type { ReactNode } from 'react';

/** Bottom sheet used for menus and pickers. Tap the backdrop to close. The footer stays in view while the rest scrolls. */
export function Sheet({ title, onClose, children, footer }: { title: string; onClose: () => void; children: ReactNode; footer?: ReactNode }) {
  return (
    <div className="fixed inset-0 z-50 flex flex-col justify-end bg-scrim/60" onClick={onClose} role="dialog" aria-modal="true" aria-label={title}>
      <div className="pb-safe mx-auto flex max-h-[calc(var(--page-h)*.85)] w-full max-w-2xl flex-col rounded-t-3xl bg-surface" onClick={(e) => e.stopPropagation()}>
        <div className="min-h-0 overflow-y-auto px-4 pt-3">
        <div className="mx-auto mb-3 h-1.5 w-12 rounded-full bg-line" />
        <h2 className="mb-3 text-lg font-semibold">{title}</h2>
        {children}
        </div>
        {footer && <div className="border-t border-line px-4 pt-3">{footer}</div>}
      </div>
    </div>
  );
}

export function SheetButton({ onClick, children, danger }: { onClick: () => void; children: ReactNode; danger?: boolean }) {
  return (
    <button onClick={onClick} className={`mb-2 flex min-h-14 w-full items-center rounded-2xl bg-surface-2 px-4 text-left text-[17px] font-medium ${danger ? 'text-danger' : ''}`}>
      {children}
    </button>
  );
}

export function ConfirmDialog({ title, body, confirmLabel, onConfirm, onCancel }: {
  title: string; body?: string; confirmLabel: string; onConfirm: () => void; onCancel: () => void;
}) {
  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-scrim/70 px-6" role="alertdialog" aria-modal="true" aria-label={title}>
      <div className="w-full max-w-sm rounded-3xl bg-surface p-5">
        <h2 className="text-xl font-bold">{title}</h2>
        {body && <p className="mt-2 text-muted">{body}</p>}
        <div className="mt-5 grid grid-cols-2 gap-3">
          <button onClick={onCancel} className="min-h-14 rounded-2xl bg-surface-2 font-semibold">Cancel</button>
          <button onClick={onConfirm} className="min-h-14 rounded-2xl bg-danger font-semibold text-on-danger">{confirmLabel}</button>
        </div>
      </div>
    </div>
  );
}
