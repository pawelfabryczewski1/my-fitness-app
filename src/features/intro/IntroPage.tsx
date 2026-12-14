import { useCallback, useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { LogoLockup } from '../../brand/Logo';
import { MARK_DOT, MARK_POINTS } from '../../brand/brand';
import { markIntroSeen, whenSplashDone } from '../../app/launch/prefs';
import { t } from '../../i18n/en';
import { INTRO_VIDEO, shouldTryVideo } from './introMedia';
import { closeIntro } from './introState';

const reducedMotion = () => typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const delay = (ms: number) => ({ '--d': `${ms}ms` }) as CSSProperties;

/** Soft accent glow behind everything (full screen). */
function Glow() {
  return (
    <div className="intro-drift absolute -inset-1/4 opacity-60" aria-hidden
      style={{ background: 'radial-gradient(40% 30% at 50% 30%, color-mix(in srgb, var(--color-accent) 38%, transparent), transparent 70%), radial-gradient(30% 24% at 78% 70%, color-mix(in srgb, var(--color-rest) 22%, transparent), transparent 70%)' }} />
  );
}

/** Abstract motion graphic: rings pulsing out like the interval clock, with the heartbeat mark inside. */
function MotionGraphic() {
  return (
    <svg className="aspect-square h-full max-h-[min(78vw,440px)] w-auto overflow-visible" viewBox="40 40 120 120" fill="none" aria-hidden>
      {[0, 0.6, 1.2, 1.8].map((d) => (
        <circle key={d} className="intro-ring" cx="100" cy="100" r="80" stroke="var(--color-accent)" strokeWidth="1.2" style={{ '--d': `${d}s` } as CSSProperties} />
      ))}
      <circle cx="100" cy="100" r="40" stroke="var(--color-line)" strokeWidth="5" />
      <circle cx="100" cy="100" r="40" stroke="var(--color-accent)" strokeWidth="5" strokeLinecap="round" strokeDasharray="251.3" strokeDashoffset="80" transform="rotate(-90 100 100)" />
      <g transform="translate(78 78) scale(.69)">
        <polyline className="intro-beat" points={MARK_POINTS} stroke="var(--color-text)" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" strokeDasharray="113 200" />
        <circle cx={MARK_DOT.cx} cy={MARK_DOT.cy} r={MARK_DOT.r} fill="var(--color-accent)" />
      </g>
    </svg>
  );
}

/** Muted looping clip, loaded only after the splash and only on a decent connection. */
function BackgroundVideo({ onPlaying }: { onPlaying: (on: boolean) => void }) {
  const [load, setLoad] = useState(false);
  const [playing, setPlaying] = useState(false);
  useEffect(() => {
    if (!shouldTryVideo(navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }, reducedMotion())) return;
    return whenSplashDone(() => {
      const idle = (window as Window & { requestIdleCallback?: (cb: () => void) => number }).requestIdleCallback;
      if (idle) idle(() => setLoad(true)); else setTimeout(() => setLoad(true), 200);
    });
  }, []);
  // React sets `muted` only as a property, but iPhone Safari checks the attribute before it allows
  // autoplay, so set both and start playback by hand. If autoplay is still refused (Low Power Mode),
  // the poster shows instead of a blank screen.
  const ref = useCallback((v: HTMLVideoElement | null) => {
    if (!v) return;
    v.muted = true;
    v.setAttribute('muted', '');
    void v.play().catch(() => undefined);
  }, []);
  if (!load || !INTRO_VIDEO) return null;
  const show = () => { setPlaying(true); onPlaying(true); };
  return (
    <video ref={ref} className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-700 ${playing ? 'opacity-100' : 'opacity-0'}`}
      autoPlay muted loop playsInline preload="auto" poster={INTRO_VIDEO.poster} aria-hidden
      onLoadedData={show} onPlaying={show} onError={() => { setPlaying(false); onPlaying(false); }}>
      {/* H.264 first: every browser plays it, while some iPhones pick WebM and then fail to decode it. */}
      <source src={INTRO_VIDEO.mp4} type="video/mp4" />
      <source src={INTRO_VIDEO.webm} type="video/webm" />
    </video>
  );
}

function Icon({ children }: { children: ReactNode }) {
  return (
    <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-accent/15 text-accent">
      <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>{children}</svg>
    </span>
  );
}
const ICONS = [
  // library: figure mid-lunge
  <Icon key="lib"><circle cx="13" cy="4" r="2" /><path d="M12 7l-2 6 4 2 1 6M10 13l-4 3v5M9 9l-3 2M13 8l4 2" /></Icon>,
  // build: stacked blocks
  <Icon key="build"><rect x="4" y="3" width="16" height="5" rx="1.5" /><rect x="4" y="10" width="16" height="5" rx="1.5" /><rect x="4" y="17" width="10" height="4" rx="1.5" /></Icon>,
  // player: interval ring with play
  <Icon key="play"><path d="M12 3a9 9 0 1 1-9 9" /><path d="M10 8.5v7l5.5-3.5z" fill="currentColor" /></Icon>,
];

export function IntroPage({ signedIn = true }: { signedIn?: boolean }) {
  const navigate = useNavigate();
  const [go, setGo] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [videoOn, setVideoOn] = useState(false);
  const dialogRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    markIntroSeen();
    return whenSplashDone(() => { setGo(true); dialogRef.current?.focus({ preventScroll: true }); });
  }, []);

  const close = (to?: string) => {
    if (leaving) return;
    setLeaving(true);
    if (to) navigate(to);
    setTimeout(closeIntro, reducedMotion() ? 0 : 200);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') close(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  return (
    <div ref={dialogRef} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="intro-title"
      className={`fixed inset-0 z-50 flex flex-col overflow-hidden bg-bg text-text outline-none ${go ? 'intro-go' : ''} ${leaving ? 'intro-out' : ''}`}>
      <Glow />
      <BackgroundVideo onPlaying={setVideoOn} />
      {/* Readability: dark at the bottom where the text sits. */}
      <div className="absolute inset-0" aria-hidden
        style={{ background: 'linear-gradient(to bottom, color-mix(in srgb, var(--color-bg) 35%, transparent) 0%, transparent 30%, color-mix(in srgb, var(--color-bg) 75%, transparent) 55%, var(--color-bg) 85%)' }} />

      <button onClick={() => close(signedIn ? undefined : '/sign-in')} aria-label={t.intro.close}
        className="absolute right-3 top-[max(env(safe-area-inset-top),12px)] z-10 flex size-14 items-center justify-center rounded-full bg-surface/70 text-text backdrop-blur focus-visible:outline-3 focus-visible:outline-accent">
        <svg viewBox="0 0 24 24" className="size-7" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden><path d="M6 6l12 12M18 6L6 18" /></svg>
      </button>

      {/* Takes the space left above the text, so the graphic never sits under it. */}
      <div className="relative flex min-h-0 flex-1 items-center justify-center px-6 pt-[max(env(safe-area-inset-top),64px)] pb-2">
        {/* Fallback whenever the clip is off, slow, offline or not cached. */}
        <div className={`h-full transition-opacity duration-700 ${videoOn ? 'opacity-0' : ''}`}><MotionGraphic /></div>
      </div>

      <div className="relative mx-auto flex w-full max-w-xl flex-col gap-5 px-6 pb-[max(env(safe-area-inset-bottom),24px)]">
        <div className="intro-in" style={delay(0)}><LogoLockup height={36} /></div>
        <h1 id="intro-title" className="intro-in font-display text-[clamp(2.1rem,9vw,3.4rem)] font-bold leading-[1.02] tracking-tight" style={delay(90)}>
          {t.intro.tagline}
        </h1>
        <ul className="flex flex-col gap-3">
          {t.intro.highlights.map((h, i) => (
            <li key={h.title} className="intro-in flex items-center gap-3" style={delay(220 + i * 90)}>
              {ICONS[i]}
              <div className="min-w-0">
                <div className="font-semibold leading-tight">{h.title}</div>
                <div className="text-sm text-muted">{h.text}</div>
              </div>
            </li>
          ))}
        </ul>
        <button onClick={() => close(signedIn ? '/workouts' : '/sign-in')}
          className="intro-in mt-2 min-h-14 w-full rounded-2xl bg-accent text-lg font-bold text-on-accent active:scale-[.98]" style={delay(520)}>
          {signedIn ? t.intro.start : t.intro.signIn}
        </button>
      </div>
    </div>
  );
}
