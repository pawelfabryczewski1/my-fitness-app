import { Link } from 'react-router-dom';
import { BEAT, beatPaths, beatX, headlineSize } from '../../../domain/today/today';
import { t } from '../../../i18n/en';
import { Icon } from '../../../ui/Icon';
import { actionIcon, actionLabel, Halves, HERO, HeroNotes, HeroTitle, moreLinks, Top, type StyleProps } from './parts';
import type { JourneyInfo } from './view';

const ts = t.todayStyles;
const h2 = 'font-display text-[30px] leading-[1.02] font-bold tracking-[-0.04em]';
const pct = (n: number, of: number) => `${(n / of) * 100}%`;

/** The way to the journey's end, travelled part drawn, today as the dot. */
function JourneyLine({ j }: { j: JourneyInfo }) {
  const x = 40 + j.pct * 250;
  const y = 122 - j.pct * 90;
  const at = (f: number) => `${6 + (x - 6) * f} ${126 + (y - 126) * f}`;
  return (
    <svg viewBox="0 0 350 150" fill="none" aria-hidden className="mt-3 w-full max-w-[460px]">
      <path d={`M${x} ${y} L338 20`} stroke="#6b6e76" strokeWidth="3.5" strokeLinecap="round" strokeDasharray="1 9" />
      {/* Too early for a beat: just the way so far. */}
      <path d={j.pct < 0.2 ? `M${at(0)} L${at(1)}` : `M${at(0)} L${at(0.25)} l${x * 0.05} -16 l${x * 0.06} 24 l${x * 0.05} -16 L${at(0.6)} l${x * 0.05} -16 l${x * 0.06} 22 L${at(1)}`} stroke="#f4f4f2" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx={x} cy={y} r="9" fill="#f0501a" />
      <circle cx="338" cy="20" r="8" stroke="#b4b5ba" strokeWidth="2.5" />
    </svg>
  );
}

/** No pictures: the days are the logo's heartbeat and today is its dot, which starts the workout. */
export function Heartbeat({ v, onDrop }: StyleProps) {
  const { hero, journey, around } = v;
  const { past, future } = beatPaths(around);
  const chart = ts.beatChart(around.map((d) => ts.beatDay(d.label, ts.status[d.status], d.minutes)).join(' '));
  const beat = hero.kind === 'done' || hero.kind === 'rest' ? hero.kind : 'next';
  return (
    <Halves className="bg-bg lg:border-l lg:border-line" hero={
      <section className={`${HERO} bg-bg`}>
        <Top><span className="font-display text-xl font-bold tracking-[-0.03em]">{v.weekday}</span></Top>
        <p className="px-5 pt-1 font-display text-[33px] leading-[1.06] font-bold tracking-[-0.04em] text-balance">{ts.beats(v.done, beat)}</p>
        <div className="flex flex-1 items-center py-3">
          <div className="relative mx-auto w-full max-w-[520px]">
            <svg role="img" aria-label={chart} viewBox={`0 0 ${BEAT.width} ${BEAT.height}`} fill="none" className="block w-full overflow-visible">
              <path d={around.map((_, n) => (n === 3 ? '' : `M${beatX(n)} 30V266`)).join('')} stroke="#24262c" />
              <path d={future} stroke="#6b6e76" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" strokeDasharray="1 9" />
              <path d={past} pathLength={1} stroke="#f4f4f2" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" strokeDasharray="1 1" className="beat-draw" />
              <circle cx={BEAT.x} cy={BEAT.y} r={BEAT.r + 14} stroke="#f0501a" strokeOpacity=".45" strokeWidth="1.5" className="beat-ring" />
              <g fill="var(--color-muted)" fontSize="14" textAnchor="middle">{around.map((d, n) => n !== 3 && <text key={d.date} x={beatX(n)} y="290">{d.label}</text>)}</g>
            </svg>
            <Link to={hero.to} aria-label={actionLabel(hero)} className="absolute flex aspect-square -translate-x-1/2 -translate-y-1/2 flex-col items-center justify-center rounded-full bg-[#f0501a] px-3 text-center text-[17px] leading-tight font-bold text-[#0e0f11]"
              style={{ left: pct(BEAT.x, BEAT.width), top: pct(BEAT.y, BEAT.height), width: pct(BEAT.r * 2, BEAT.width) }}>
              <Icon name={actionIcon(hero)} className={hero.kind === 'workout' ? 'size-12' : 'mb-1 size-8'} />{hero.short}
            </Link>
          </div>
        </div>
        <div className="space-y-2 px-5 pb-6">
          <h1 className="font-display leading-[0.98] font-bold tracking-[-0.05em] break-words" style={{ fontSize: `min(${headlineSize(hero.title, 0.115) * 100}cqw, 56px)` }}><HeroTitle hero={hero} /></h1>
          <HeroNotes v={v} onDrop={onDrop} className="text-[17px] text-muted" />
        </div>
      </section>
    }>
      <div className="space-y-9 px-5 pt-7 pb-10">
        <Link to={journey?.to ?? '/journeys'} className="block">
          <span className={`block ${h2}`}>{journey?.name ?? ts.noJourney}</span>
          {journey && <JourneyLine j={journey} />}
          <span className="mt-1 block font-semibold">{journey?.line ?? ts.noJourneyText}</span>
          {journey?.next && <span className="block text-muted">{ts.journeyNext(journey.next.name)}</span>}
        </Link>
        {v.quest && (
          <Link to={v.quest.to} className="block">
            <span className="block text-muted">{v.quest.kind}</span>
            <span className={`block ${h2}`}>{v.quest.name}</span>
            <span aria-hidden className="mt-4 block h-1.5 rounded-full bg-line"><span className="block h-full rounded-full bg-[#f0501a]" style={{ width: `${v.quest.pct * 100}%` }} /></span>
            <span className="mt-2 block font-semibold">{v.quest.line}</span>
          </Link>
        )}
        <Link to="/history" className="flex border-y border-line py-5">
          <span className="flex-1"><span className="block font-display text-[46px] leading-none font-bold tracking-[-0.05em]">{v.minutes}</span><span className="text-[15px] text-muted">{ts.activeMinutes}</span></span>
          <span className="flex-1 border-l border-line pl-5"><span className="block font-display text-[46px] leading-none font-bold tracking-[-0.05em]">{v.streak}</span><span className="text-[15px] text-muted">{ts.weeksInRow(v.streak)}</span></span>
        </Link>
        <section>
          <h2 className={h2}>{ts.shorter}</h2>
          {v.quick.length === 0 && <p className="mt-2 text-muted">{ts.noShort}</p>}
          <ul className="mt-2">
            {v.quick.map((q) => (
              <li key={q.id}><Link to={q.to} aria-label={`${ts.start}: ${q.name}, ${t.calendar.min(q.min)}`} className="flex min-h-16 items-center gap-3"><span className="w-[76px] shrink-0 font-display text-[22px] font-bold tracking-[-0.03em] text-accent">{t.calendar.min(q.min)}</span><span className="min-w-0 flex-1 text-lg font-medium">{q.name}</span><Icon name="play" className="size-6 text-muted" /></Link></li>
            ))}
          </ul>
        </section>
        <ul className="border-t border-line">
          {moreLinks(v).map((m) => <li key={m.to}><Link to={m.to} className="flex min-h-14 items-center gap-3 border-b border-line text-[17px]"><span className="flex-1 font-medium">{m.name}</span><span className="text-muted">{m.text}</span><span aria-hidden className="text-muted">›</span></Link></li>)}
        </ul>
      </div>
    </Halves>
  );
}
