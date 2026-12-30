import { use, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { PanesContext } from './panes';

/** A settings section that folds away. Remembers open/closed per section on this phone. On a PC it opens beside the list. */
export function Collapsible({ id, title, summary, defaultOpen = false, children }: { id: string; title: string; summary?: string; defaultOpen?: boolean; children: ReactNode }) {
  const key = `section-open:${id}`;
  const [open, setOpen] = useState(() => { const v = localStorage.getItem(key); return v === null ? defaultOpen : v === '1'; });
  const panes = use(PanesContext);
  const toggle = () => { setOpen(!open); localStorage.setItem(key, open ? '0' : '1'); };
  if (panes) {
    const here = panes.active === id;
    return (
      <>
        <button onClick={() => panes.show(id)} aria-current={here ? 'true' : undefined} className={`mb-1 flex min-h-14 w-[calc(100%-1rem)] items-center rounded-2xl px-4 py-2 text-left ${here ? 'bg-surface-2' : ''}`}>
          <span className="min-w-0">
            <span className={`block font-semibold ${here ? 'text-accent' : ''}`}>{title}</span>
            {summary && <span className="block truncate text-sm text-muted">{summary}</span>}
          </span>
        </button>
        {here && panes.host && createPortal(<section aria-label={title}><h2 className="px-4 pb-4 text-2xl font-bold">{title}</h2>{children}</section>, panes.host)}
      </>
    );
  }
  return (
    <section className="border-b border-line">
      <button onClick={toggle} aria-expanded={open} className="flex min-h-16 w-full items-center gap-3 px-4 text-left">
        <span className="flex-1">
          <span className="block text-lg font-semibold">{title}</span>
          {summary && !open && <span className="block text-sm text-muted">{summary}</span>}
        </span>
        <span className={`text-xl text-muted transition-transform ${open ? 'rotate-90' : ''}`} aria-hidden>›</span>
      </button>
      {open && <div className="pb-5">{children}</div>}
    </section>
  );
}
