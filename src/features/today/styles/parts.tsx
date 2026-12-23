import { useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { t } from '../../../i18n/en';
import { Icon } from '../../../ui/Icon';
import { DropDialog } from '../../player/ContinueCard';
import { ShareButton } from '../../tv/Mirroring';
import { FIGURES } from './figures';
import type { Hero, TodayView } from './view';
import type { Pose } from '../../../domain/today/today';

const ts = t.todayStyles;
export interface StyleProps { v: TodayView; onDrop: () => void }

/** Top of a style: its own title, the TV button and, on a phone, Settings. */
export function Top({ children }: { children: ReactNode }) {
  return (
    <header className="pt-safe relative z-10 flex shrink-0 items-center pr-1 pl-5 md:pr-5 [&_.text-muted]:text-current">
      <div className="flex min-h-12 min-w-0 flex-1 items-center gap-2">{children}</div>
      <ShareButton />
      <Link to="/settings" aria-label={t.tabs.settings} className="flex size-12 shrink-0 items-center justify-center rounded-xl md:hidden"><Icon name="settings" /></Link>
    </header>
  );
}

/** One person, without words: the title beside it says what it is about. Leaves nothing behind when it can't load. */
export function Person({ pose, className }: { pose: Pose; className: string }) {
  const [gone, setGone] = useState(false);
  return gone ? null : <img src={FIGURES[pose].src} alt="" draggable={false} decoding="async" onError={() => setGone(true)} className={`pointer-events-none select-none ${className}`} />;
}

/** The name of today's workout, leading to its page. */
export const HeroTitle = ({ hero }: { hero: Hero }) => (hero.about ? <Link to={hero.about} className="relative inline-block after:absolute after:-inset-1">{hero.title}</Link> : <>{hero.title}</>);

/** When or why, a warning if there is one, and what else belongs to today. */
export function HeroNotes({ v, onDrop, className = '', time = true }: StyleProps & { className?: string; time?: boolean }) {
  const [ask, setAsk] = useState(false);
  const { hero } = v;
  const facts = time ? [hero.minutes && t.calendar.min(hero.minutes), hero.exercises].filter(Boolean).join(', ') : '';
  const link = '-my-2 inline-flex min-h-11 items-center font-semibold underline underline-offset-4';
  return (
    <div className={className}>
      {facts && <p>{facts}</p>}
      {hero.note && <p>{hero.note}</p>}
      {hero.caution && <p><span className="font-semibold">{t.coach.reasons.caution}:</span> {hero.caution}</p>}
      {(hero.kind === 'resume' || v.more > 0) && (
        <p className="flex flex-wrap gap-x-4">
          {v.more > 0 && <Link to="/calendar" className={link}>{ts.more(v.more)}</Link>}
          {hero.kind === 'resume' && <button onClick={() => setAsk(true)} className={link}>{ts.discard}</button>}
        </p>
      )}
      {ask && <DropDialog onClose={() => setAsk(false)} onDrop={onDrop} />}
    </div>
  );
}

export const actionIcon = (h: Hero) => (h.kind === 'workout' || h.kind === 'resume' ? 'play' as const : h.kind === 'rest' ? 'moon' as const : h.kind === 'done' ? 'check' as const : 'search' as const);
/** What a screen reader hears on the button. */
export const actionLabel = (h: Hero) => (h.kind === 'workout' || h.kind === 'resume' ? `${h.action}: ${h.title}` : h.action);

/** The parts of the Standard page that need a screen of their own. */
export function moreLinks(v: TodayView): { to: string; name: string; text?: string }[] {
  return [
    { to: '/balance', name: ts.balance, text: v.balance === undefined ? undefined : ts.balanceScore(v.balance) },
    { to: '/muscles', name: ts.muscles },
    { to: '/coach', name: ts.coach },
    { to: '/workouts', name: ts.allWorkouts },
    ...(v.journey?.others ? [{ to: '/journeys', name: ts.moreJourneys(v.journey.others) }] : []),
  ];
}

/** Phone: one page that scrolls. Wide screens: today on the left, the rest on the right. */
export function Halves({ hero, children, className = '' }: { hero: ReactNode; children: ReactNode; className?: string }) {
  return (
    <div className="h-full overflow-y-auto overscroll-contain lg:grid lg:grid-cols-2 lg:overflow-hidden">
      {hero}
      <div className={`lg:h-full lg:overflow-y-auto ${className}`}>{children}</div>
    </div>
  );
}
export const HERO = 'relative flex min-h-full flex-col overflow-clip [container-type:inline-size] lg:min-h-0 lg:h-full lg:overflow-y-auto';
