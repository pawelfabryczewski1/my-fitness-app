import { useEffect } from 'react';
import { t } from '../../i18n/en';

/** Screen Mirroring belongs to iPhone's Control Center: an app can only explain it, not start it. */
export function ShareViaAirPlay({ onClose, onBigScreen }: { onClose: () => void; onBigScreen?: () => void }) {
  useEffect(() => {
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-50 flex flex-col justify-end bg-scrim/60 min-[600px]:justify-center min-[600px]:p-4" onClick={onClose} role="dialog" aria-modal="true" aria-label={t.tv.shareTitle}>
      <div className="pb-safe mx-auto flex max-h-[92dvh] w-full max-w-md flex-col overflow-hidden rounded-t-3xl bg-surface min-[600px]:max-h-full min-[600px]:rounded-3xl sideways:max-w-3xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex shrink-0 items-center justify-between gap-2 py-2 pr-2 pl-5">
          <h2 className="font-display text-2xl">{t.tv.shareTitle}</h2>
          <button onClick={onClose} aria-label={t.tv.close} className="size-12 shrink-0 rounded-full bg-surface-2 text-lg">✕</button>
        </div>
        <div className="min-h-0 overflow-y-auto px-5 pb-4 sideways:grid sideways:grid-cols-2 sideways:gap-5">
          <div className="rounded-2xl bg-bg px-4 pt-4 sideways:self-start"><ControlCenter /></div>
          <div>
            <ol className="mt-4 space-y-3 sideways:mt-0">
              {t.tv.steps.map((s, i) => (
                <li key={s} className="flex gap-3">
                  <span aria-hidden className="flex size-7 shrink-0 items-center justify-center rounded-full bg-accent text-[15px] font-bold text-on-accent">{i + 1}</span>
                  <span className="pt-0.5 text-[17px] leading-snug">{s}</span>
                </li>
              ))}
            </ol>
            <p className="mt-3 text-[15px] text-muted">{t.tv.homeButton} {t.tv.stop}</p>
            <details className="mt-3 rounded-2xl bg-surface-2 px-4">
              <summary className="flex min-h-12 cursor-pointer items-center font-semibold">{t.tv.helpTitle}</summary>
              <ul className="list-disc space-y-1.5 pb-3 pl-5">{t.tv.help.map((h) => <li key={h}>{h}</li>)}</ul>
            </details>
            {onBigScreen && <button onClick={onBigScreen} className="mt-3 min-h-14 w-full rounded-2xl bg-accent px-4 text-lg font-bold text-on-accent">{t.tv.bigOpen}</button>}
          </div>
        </div>
      </div>
    </div>
  );
}

/** Upper half of an iPhone with Control Center open; the two things to do are in the accent colour. */
function ControlCenter() {
  const tile = 'var(--color-surface-2)';
  const ink = 'var(--color-muted)';
  return (
    <svg viewBox="0 0 280 206" className="mx-auto block max-h-[34dvh] w-full sideways:max-h-none" role="img" aria-label={t.tv.picture}>
      <path d="M40 206V34a26 26 0 0 1 26-26h148a26 26 0 0 1 26 26v172" fill="var(--color-surface)" stroke="var(--color-line)" strokeWidth="5" />
      <rect x="115" y="17" width="50" height="14" rx="7" fill="var(--color-line)" />
      {/* tiles */}
      <g fill={tile}>
        <rect x="56" y="50" width="78" height="78" rx="18" />
        <rect x="142" y="50" width="58" height="78" rx="18" />
        <rect x="56" y="136" width="35" height="35" rx="12" /><rect x="99" y="136" width="35" height="35" rx="12" />
        <rect x="56" y="179" width="35" height="27" rx="12" /><rect x="99" y="179" width="35" height="27" rx="12" />
        <rect x="190" y="179" width="34" height="27" rx="12" /><rect x="142" y="179" width="40" height="27" rx="12" />
      </g>
      <g fill="var(--color-line)">
        <circle cx="77" cy="71" r="12" /><circle cx="113" cy="71" r="12" /><circle cx="77" cy="107" r="12" /><circle cx="113" cy="107" r="12" />
      </g>
      <path d="M153 78h36M153 90h24" stroke={ink} strokeWidth="4" strokeLinecap="round" />
      <path d="m166 104 10 6-10 6z" fill={ink} />
      <circle cx="73.500" cy="153.500" r="7" fill="none" stroke={ink} strokeWidth="3" /><path d="M110 153.500h13" stroke={ink} strokeWidth="3" strokeLinecap="round" />
      {/* Screen Mirroring */}
      <rect x="142" y="136" width="82" height="35" rx="12" fill="var(--color-accent)" />
      <g fill="none" stroke="var(--color-on-accent)" strokeWidth="2.200" strokeLinejoin="round">
        <rect x="150" y="146" width="15" height="11" rx="2.500" /><rect x="156" y="151" width="15" height="11" rx="2.500" fill="var(--color-accent)" />
      </g>
      <text x="177" y="151" fontSize="9.500" fontWeight="700" fill="var(--color-on-accent)">Screen</text>
      <text x="177" y="163" fontSize="9.500" fontWeight="700" fill="var(--color-on-accent)">Mirroring</text>
      {/* swipe */}
      <circle cx="222" cy="24" r="9" fill="var(--color-accent)" opacity=".3" /><circle cx="222" cy="24" r="4.500" fill="var(--color-accent)" />
      <path d="M222 34v60m-9-9 9 10 9-10" fill="none" stroke="var(--color-accent)" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
      <g fontSize="13" fontWeight="800" textAnchor="middle">
        <circle cx="258" cy="26" r="11" fill="var(--color-accent)" /><text x="258" y="30.500" fill="var(--color-on-accent)">1</text>
        <path d="M228 153.500h19" stroke="var(--color-accent)" strokeWidth="3" />
        <circle cx="258" cy="153.500" r="11" fill="var(--color-accent)" /><text x="258" y="158" fill="var(--color-on-accent)">2</text>
      </g>
    </svg>
  );
}
