import { Component, lazy, Suspense, useEffect, useState, type ReactNode } from 'react';
import { useLocation } from 'react-router-dom';
import { isMissingFile } from '../../app/launch/rescue';
import { t } from '../../i18n/en';
import { toast } from '../../state/toastStore';
import { usePlannerUI } from './plannerUI';

export const plannerHost = () => import('./PlannerHost');

/** A window that breaks, or whose file didn't come, closes with a message. The next tap tries again. */
class Gate extends Component<{ children: ReactNode; onFail: () => void }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch(e: unknown) {
    console.error('planner', e);
    const missing = isMissingFile(e);
    const reload = () => { if (!missing || !window.levelappRescue?.(true)) window.location.reload(); };
    toast(missing ? t.planner.notLoaded : t.planner.windowBroke, { tone: 'error', action: { label: t.ui.reload, run: reload } });
    this.props.onFail();
  }
  render() { return this.state.failed ? null : this.props.children; }
}

/** Mounted once in App. Before, one failed load left every button of the planner without effect until the app was closed (D181). */
export function PlannerGate() {
  const sheet = usePlannerUI((s) => s.sheet);
  const docked = usePlannerUI((s) => s.docked);
  const close = usePlannerUI((s) => s.close);
  const path = useLocation().pathname;
  const [tries, setTries] = useState(() => ({ n: 0, Host: lazy(plannerHost) }));
  useEffect(() => close, [path, close]);
  if (!sheet || (docked && sheet.is === 'pick')) return null;
  const { n, Host } = tries;
  return (
    <Gate key={n} onFail={() => { close(); setTries({ n: n + 1, Host: lazy(plannerHost) }); }}>
      <Suspense fallback={<div onClick={close} className="loading-in fixed inset-0 z-50 flex items-end justify-center bg-scrim/60 desk:items-center"><p role="status" className="pb-safe w-full max-w-2xl rounded-t-3xl bg-surface p-6 text-center text-muted desk:rounded-3xl">{t.ui.loading}</p></div>}>
        <Host sheet={sheet} onClose={close} />
      </Suspense>
    </Gate>
  );
}
