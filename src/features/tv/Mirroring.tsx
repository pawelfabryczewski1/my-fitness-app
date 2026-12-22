import { useEffect, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { useLocation } from 'react-router-dom';
import { useWakeLock } from '../../cues/useWakeLock';
import { t } from '../../i18n/en';
import { isAppleDevice } from '../../tv/airplay';
import { useMirroring } from '../../tv/mirroring';
import { Icon } from '../../ui/Icon';
import { ShareViaAirPlay } from './ShareViaAirPlay';

/** Opens "Share via AirPlay" from the main screens. Hidden where there is no Screen Mirroring. */
export function ShareButton({ className = '' }: { className?: string }) {
  const [open, setOpen] = useState(false);
  if (!isAppleDevice()) return null;
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} aria-label={t.tv.shareTitle} className={`flex size-12 shrink-0 items-center justify-center rounded-xl text-muted ${className}`}><Icon name="airplay" /></button>
      {open && createPortal(<ShareViaAirPlay onClose={() => setOpen(false)} />, document.body)}
    </>
  );
}

/** The switch for the mirroring helper, with what it does and what it can't know. */
export function MirroringSwitch() {
  const { on, set } = useMirroring();
  return (
    <label className="flex min-h-14 items-center gap-3 rounded-2xl bg-surface-2 px-4 py-3">
      <span className="min-w-0 flex-1"><span className="block font-semibold">{t.tv.helper}</span><span className="block text-[15px] text-muted">{t.tv.helperHelp}</span></span>
      <input type="checkbox" checked={on} onChange={(e) => set(e.target.checked)} className="size-7 shrink-0 accent-[var(--color-accent)]" />
    </label>
  );
}

/** Mounted once in the app: applies the helper everywhere, and says how to stop outside workouts. */
export function MirroringHelper({ inWorkout }: { inWorkout: boolean }) {
  const { on, set } = useMirroring();
  const [open, setOpen] = useState(false);
  useWakeLock(on);
  useEffect(() => {
    document.documentElement.toggleAttribute('data-mirroring', on);
    return () => document.documentElement.removeAttribute('data-mirroring');
  }, [on]);
  if (!on || inWorkout) return null;
  return (
    <div className="pt-safe shrink-0 border-b border-line bg-surface">
      <div className="flex items-center gap-1 pl-[max(1rem,env(safe-area-inset-left))] pr-[max(0.5rem,env(safe-area-inset-right))]">
        <span className="min-w-0 flex-1 truncate text-[15px] font-semibold">{t.tv.helperOn}</span>
        <button onClick={() => setOpen(true)} className="min-h-11 shrink-0 px-2 text-[15px] font-semibold text-accent">{t.tv.disconnectTitle}</button>
        <button onClick={() => set(false)} aria-label={t.tv.helperOff} className="size-11 shrink-0 text-lg text-muted">✕</button>
      </div>
      {open && createPortal(<ShareViaAirPlay at="disconnect" onClose={() => setOpen(false)} />, document.body)}
    </div>
  );
}

/** Covers a screen full of personal details while mirroring, until it is asked for. Every screen asks again. */
export function PrivateScreen({ children }: { children: ReactNode }) {
  const on = useMirroring((s) => s.on);
  const path = useLocation().pathname;
  const [shown, setShown] = useState<string>();
  if (!on || shown === path) return children;
  return (
    <div className="flex h-full flex-col items-center justify-center gap-3 px-6 text-center">
      <Icon name="lock" className="size-10 text-muted" />
      <h1 className="text-2xl font-bold">{t.tv.privateTitle}</h1>
      <p className="max-w-sm text-muted">{t.tv.privateBody}</p>
      <button onClick={() => setShown(path)} className="mt-2 min-h-12 rounded-xl bg-surface-2 px-6 font-semibold">{t.tv.privateShow}</button>
    </div>
  );
}
