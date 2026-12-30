import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { useSearchParams } from 'react-router-dom';
import { PanesContext } from '../../ui/panes';

/** Settings on a PC: the sections on the left, the chosen one on the right. The address remembers which. */
export function PcPanes({ first, label, children }: { first: string; label: string; children: ReactNode }) {
  const [params, setParams] = useSearchParams();
  const [host, setHost] = useState<HTMLElement | null>(null);
  const active = params.get('show') ?? first;
  useEffect(() => { host?.parentElement?.scrollTo(0, 0); }, [active, host]);
  const panes = useMemo(() => ({ active, host, show: (id: string) => setParams({ show: id }) }), [active, host, setParams]);
  return (
    <PanesContext value={panes}>
      <div className="grid h-full grid-cols-[clamp(300px,30%,400px)_minmax(0,1fr)]">
        <nav aria-label={label} className="min-h-0 border-r border-line pl-4">{children}</nav>
        <div className="min-h-0 overflow-y-auto px-8 pt-6 pb-10"><div ref={setHost} className="max-w-3xl" /></div>
      </div>
    </PanesContext>
  );
}
