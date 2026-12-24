import { useRef, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { headlineSize } from '../../../domain/today/today';
import { t } from '../../../i18n/en';
import { Icon, type IconName } from '../../../ui/Icon';
import { FIGURES } from './figures';
import { PAINT } from './looks';
import { actionIcon, actionLabel, HeroNotes, HeroTitle, moreLinks, Person, Top, type StyleProps } from './parts';
import type { Pose } from '../../../domain/today/today';

const ts = t.todayStyles;
const ALL_TABS = ['train', 'journey', 'quest', 'week', 'quick', 'more'] as const;
type Paint = readonly [string, string];

function Card({ paint, label, children }: { paint: Paint; label: string; children: ReactNode }) {
  return (
    <li aria-label={label} className="relative flex h-full w-[min(82cqw,340px)] shrink-0 snap-center flex-col justify-end rounded-[36px] p-5 [container-type:inline-size] lg:w-[320px]" style={{ background: paint[0], color: paint[1] }}>
      {children}
    </li>
  );
}
/** Takes the room the words leave, and stands a little out of the card. */
const Out = ({ pose }: { pose: Pose }) => (
  <div className="relative -mx-3 min-h-0 flex-1"><Person key={pose} pose={pose} className={`absolute inset-x-0 mx-auto object-contain object-bottom ${FIGURES[pose].standing ? '-top-14 h-[calc(100%+2.75rem)] w-full' : '-top-12 h-[calc(100%+2.25rem)] w-full'}`} /></div>
);
const Title = ({ text, as: As = 'h2', children }: { text: string; as?: 'h1' | 'h2'; children?: ReactNode }) => (
  <As className="px-1 font-display leading-[0.96] font-bold tracking-[-0.045em] break-words" style={{ fontSize: `min(${headlineSize(text, 0.135) * 100}cqw, 42px)` }}>{children ?? text}</As>
);
const Action = ({ to, icon, children, invert, label }: { to: string; icon: IconName; children: ReactNode; invert?: boolean; label?: string }) => (
  <Link to={to} aria-label={label} className={`mt-4 flex min-h-[60px] shrink-0 items-center justify-center gap-2.5 rounded-full px-4 text-center text-lg leading-tight font-semibold ${invert ? 'bg-[#0e0f11] text-white' : 'bg-white text-[#0e0f11]'}`}><Icon name={icon} />{children}</Link>
);

/** One thing at a time: bright cards you swipe through, with their names on top. */
export function Deck({ v, onDrop }: StyleProps) {
  const { hero, journey, quest } = v;
  const TABS = ALL_TABS.filter((k) => k !== 'quest' || quest);
  const track = useRef<HTMLUListElement>(null);
  const [at, setAt] = useState(0);
  const cards = () => [...(track.current?.children ?? [])] as HTMLElement[];
  const middle = (e: HTMLElement) => e.offsetLeft + e.offsetWidth / 2;
  const go = (n: number) => { const el = track.current, card = cards()[n]; if (el && card) el.scrollTo({ left: middle(card) - el.clientWidth / 2, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); setAt(n); };
  const seen = () => {
    const el = track.current;
    if (!el) return;
    const end = el.scrollWidth - el.clientWidth;
    // At either end the last card may not reach the middle.
    const x = el.scrollLeft <= 2 ? 0 : el.scrollLeft >= end - 2 ? el.scrollWidth : el.scrollLeft + el.clientWidth / 2;
    const all = cards().map((c) => Math.abs(middle(c) - x));
    setAt(all.indexOf(Math.min(...all)));
  };
  const quick = v.quick[Math.min(1, v.quick.length - 1)];
  const rest = v.quick.filter((q) => q !== quick);
  const days = v.week.filter((d) => d.items.length > 0 || d.today);
  return (
    <div className="flex h-full flex-col overflow-y-auto bg-bg [container-type:inline-size]">
      <Top><span className="font-display text-[26px] font-bold tracking-[-0.04em]">{v.weekday}</span></Top>
      <div role="group" aria-label={ts.cards} className="flex shrink-0 overflow-x-auto px-2.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {TABS.map((k, n) => <button key={k} onClick={() => go(n)} aria-pressed={at === n} className={`min-h-11 shrink-0 px-[clamp(4px,2cqw,10px)] max-[359px]:px-[3px] max-[359px]:text-[15px] font-semibold ${at === n ? 'text-text' : 'text-muted'}`}>{ts.tabs[k]}</button>)}
      </div>
      <ul ref={track} onScroll={seen} tabIndex={-1} className="flex min-h-[420px] max-h-[860px] flex-1 snap-x snap-mandatory gap-3 overflow-x-auto overflow-y-hidden px-6 pt-14 pb-5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        <Card paint={PAINT.blue} label={ts.tabs.train}>
          <Out pose={hero.pose} />
          <Title as="h1" text={hero.title}><HeroTitle hero={hero} /></Title>
          <HeroNotes v={v} onDrop={onDrop} className="mt-2 px-1 leading-snug" />
          <Action to={hero.to} icon={actionIcon(hero)} label={actionLabel(hero)}>{hero.action}</Action>
        </Card>
        <Card paint={PAINT.ember} label={ts.tabs.journey}>
          <Out pose={v.journeyPose} />
          {journey && <span aria-hidden className="mx-1 mb-4 block h-2.5 shrink-0 overflow-hidden rounded-full bg-black/20"><span className="block h-full rounded-full bg-[#0e0f11]" style={{ width: `${journey.pct * 100}%` }} /></span>}
          <Title text={journey?.name ?? ts.noJourney} />
          <p className="mt-2 px-1 leading-snug">{journey?.line ?? ts.noJourneyText}{journey?.next && <><br />{ts.journeyNext(journey.next.name)}</>}</p>
          <Action to={journey?.to ?? '/journeys'} icon="target" invert>{journey ? ts.journeyOpen : t.today.chooseJourney}</Action>
        </Card>
        {quest && (
          <Card paint={PAINT.paper} label={ts.tabs.quest}>
            <div className="flex flex-1 flex-col justify-center px-1">
              <span aria-hidden className="font-display text-[88px] leading-none font-bold tracking-[-0.06em]">{Math.floor(quest.pct * 100)}%</span>
              <span aria-hidden className="mt-4 block h-2.5 overflow-hidden rounded-full bg-black/15"><span className="block h-full rounded-full bg-[#f0501a]" style={{ width: `${quest.pct * 100}%` }} /></span>
            </div>
            <p className="px-1 font-semibold">{quest.kind}</p>
            <Title text={quest.name} />
            <p className="mt-2 px-1 leading-snug">{quest.line}</p>
            <Action to={quest.to} icon="target" invert>{t.quests.open}</Action>
          </Card>
        )}
        <Card paint={PAINT.night} label={ts.tabs.week}>
          <div className="flex min-h-0 flex-1 flex-col">
            <Title text={ts.weekLeft(v.done, v.left)} />
            <p className="mt-2 px-1 text-[#c9c9cc]">{ts.weekStats(v.minutes, v.streak)}</p>
            <ul className="-mx-2 mt-4 min-h-0 flex-1 space-y-1 overflow-y-auto">
              {days.flatMap((d) => (d.items.length ? d.items : [undefined]).map((x, n) => {
                const inside = <><span className="w-9 shrink-0 text-[15px] font-semibold">{n === 0 && d.label}</span><span className="min-w-0 flex-1 leading-tight">{x?.name ?? t.calendar.dayStatus[d.status]}</span>{x && (x.done ? <><Icon name="check" className="size-5 shrink-0" /><span className="sr-only">{ts.status.done}</span></> : <span className="shrink-0 text-sm">{d.date < v.week.find((w) => w.today)!.date ? ts.status.missed : t.calendar.min(x.min)}</span>)}</>;
                const look = `flex min-h-12 items-center gap-2 rounded-2xl px-3 py-1.5 ${d.today ? 'bg-[#f0501a] text-[#0e0f11]' : ''}`;
                return <li key={x?.key ?? d.date}>{x ? <Link to={x.to} className={look}>{inside}</Link> : <span className={look}>{inside}</span>}</li>;
              }))}
            </ul>
          </div>
          <Action to="/calendar" icon="calendar">{ts.calendar}</Action>
        </Card>
        <Card paint={PAINT.sun} label={ts.tabs.quick}>
          <Out pose={quick?.pose ?? 'reach'} />
          <Title text={quick ? ts.shortCard(quick.min) : ts.short} />
          <p className="mt-2 px-1 leading-snug">{quick?.name ?? ts.noShort}</p>
          {rest.length > 0 && <ul className="mt-1 px-1">{rest.map((q) => <li key={q.id}><Link to={q.to} aria-label={`${ts.start}: ${q.name}, ${t.calendar.min(q.min)}`} className="flex min-h-11 items-center justify-between gap-2 border-t border-black/20"><span className="min-w-0 truncate">{q.name}</span><span className="shrink-0 font-semibold">{t.calendar.min(q.min)}</span></Link></li>)}</ul>}
          <Action to={quick?.to ?? '/workouts'} icon={quick ? 'play' : 'search'} invert label={quick && `${ts.start}: ${quick.name}`}>{quick ? ts.start : ts.choose}</Action>
        </Card>
        <Card paint={PAINT.lilac} label={ts.tabs.more}>
          <div className="flex-1"><Title text={ts.insights} /></div>
          <ul className="px-1">{moreLinks(v).map((m) => <li key={m.to}><Link to={m.to} className="flex min-h-[60px] items-center justify-between gap-2 border-t border-black/25 text-[17px] font-semibold"><span>{m.name}</span><span className="shrink-0">{m.text ?? '›'}</span></Link></li>)}</ul>
        </Card>
      </ul>
    </div>
  );
}
