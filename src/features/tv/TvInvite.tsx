import { useNavigate } from 'react-router-dom';
import { idleScene } from '../../domain/tv/scene';
import { t } from '../../i18n/en';
import { useToast } from '../../state/toastStore';
import { closeTvInvite } from '../../tv/invite';
import { phoneLink, useTvLink } from '../../tv/link/phone';
import { Sheet } from '../../ui/Sheet';

/** Safari on an iPhone or iPad. The app on the Home Screen keeps its own data, so a scan lands in the wrong place. */
const inSafari = () => /iPhone|iPad|iPod/.test(navigator.userAgent) && !(navigator as Navigator & { standalone?: boolean }).standalone;
const quiet = idleScene({ sound: false, countdownBeeps: 0 });

/** Shown before the sign-in as well: that is what Safari opens with when the app is on the Home Screen. */
export function SafariHint({ code }: { code: string }) {
  const show = useToast((s) => s.show);
  if (!inSafari()) return null;
  const copy = async () => { try { await navigator.clipboard.writeText(code); show(t.tvLink.codeCopied); } catch { /* the code stays on the screen */ } };
  return (
    <div className="mb-4 rounded-2xl bg-surface-2 p-4 text-[15px]">
      <p>{t.tvLink.inviteSafari} <b className="whitespace-nowrap">{code.slice(0, 3)} {code.slice(3)}</b></p>
      <button onClick={() => void copy()} className="mt-1 min-h-11 font-semibold text-accent">{t.tvLink.copyCode}</button>
    </div>
  );
}

/** After scanning the TV's QR code. It asks first: a link alone never connects anything. */
export function TvInvite({ code }: { code: string }) {
  const { status, slow } = useTvLink();
  const navigate = useNavigate();
  const on = status === 'on';
  const busy = status === 'connecting';
  /** The workout connects again by itself; until then nothing is kept open. */
  const leave = () => { if (on || status === 'lost') phoneLink.release(quiet); else if (status !== 'off') phoneLink.disconnect(); closeTvInvite(); };
  return (
    <Sheet title={on ? t.tvLink.connected : t.tvLink.inviteTitle} onClose={leave}>
      {on ? (
        <>
          <p role="status" className="-mt-1 mb-4 font-semibold text-done">{t.tvLink.inviteNext}</p>
          <button onClick={() => { leave(); navigate('/workouts'); }} className="min-h-14 w-full rounded-2xl bg-accent text-lg font-bold text-on-accent">{t.tvLink.inviteWorkouts}</button>
        </>
      ) : (
        <>
          <p className="-mt-1 text-muted">{t.tvLink.inviteBody}</p>
          <p className="my-3 text-center text-4xl font-black tracking-[.12em]" aria-label={[...code].join(' ')}>{code.slice(0, 3)} {code.slice(3)}</p>
          <SafariHint code={code} />
          <div role="status" aria-live="polite" className="min-h-6">{busy && <p className={slow ? 'font-semibold text-ready' : 'text-muted'}>{slow ? t.tvLink.slow(code) : t.tvLink.looking}</p>}</div>
          <button disabled={busy} onClick={() => { phoneLink.connect(code); phoneLink.show(quiet); }} className="mt-2 min-h-14 w-full rounded-2xl bg-accent text-lg font-bold text-on-accent disabled:opacity-40">{t.tvLink.connect}</button>
        </>
      )}
      <button onClick={leave} className="mt-2 mb-3 min-h-12 w-full rounded-xl font-semibold text-accent">{on ? t.tv.close : t.tvLink.inviteLater}</button>
    </Sheet>
  );
}
