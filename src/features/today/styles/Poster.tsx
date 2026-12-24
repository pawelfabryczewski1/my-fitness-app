import { Link } from 'react-router-dom';
import { LogoMark } from '../../../brand/Logo';
import { headlineSize } from '../../../domain/today/today';
import { t } from '../../../i18n/en';
import { FIGURES } from './figures';
import { PAINT } from './looks';
import { actionLabel, Halves, HERO, HeroNotes, HeroTitle, moreLinks, Person, Top, type StyleProps } from './parts';

const ts = t.todayStyles;
const [ember, ink] = PAINT.ember;
const big = 'font-display text-[44px] leading-[0.94] font-bold tracking-[-0.05em]';
const Arrow = () => <svg viewBox="0 0 24 24" aria-hidden className="size-9 shrink-0" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14M13 6l6 6-6 6" /></svg>;
const Row = ({ to, name, text, label }: { to: string; name: string; text?: string; label?: string }) => (
  <li><Link to={to} aria-label={label} className="flex min-h-[72px] items-center justify-between gap-3 border-t-2 border-current py-2 font-display text-[22px] leading-tight font-bold tracking-[-0.03em]"><span className="min-w-0">{name}</span><span className="shrink-0">{text ?? '›'}</span></Link></li>
);

/** A poster: letters as large as the screen allows and flat blocks of colour. */
export function Poster({ v, onDrop }: StyleProps) {
  const { hero, journey } = v;
  const { standing } = FIGURES[hero.pose];
  const top = Math.max(10, ...v.week.map((d) => d.minutes));
  return (
    <Halves hero={
      <section className={HERO} style={{ background: ember, color: ink }}>
        <Top><span className="flex [--color-accent:#fff]"><LogoMark size={32} /></span><span className="min-w-0 flex-1 truncate font-semibold">{v.weekday} {v.date}</span></Top>
        <h1 className="relative z-10 px-4 pt-2 font-display leading-[0.86] font-bold tracking-[-0.065em] break-words" style={{ fontSize: `min(${headlineSize(hero.title, 0.22) * 92}cqw, 124px)` }}><HeroTitle hero={hero} /></h1>
        <div className="relative min-h-[250px] flex-1">
          <Person key={hero.pose} pose={hero.pose} className={standing ? 'absolute top-3 right-0 h-[125%] w-[72%] object-contain object-top-right' : 'absolute right-2 bottom-3 h-[calc(100%-5rem)] w-[92%] object-contain object-right-bottom'} />
          <div className={`absolute left-5 z-10 max-w-[62%] text-[17px] leading-snug font-semibold ${standing ? 'bottom-4 max-w-[36%]' : 'top-3'}`}>
            {!!hero.minutes && <p><span className="block font-display text-[64px] leading-[0.95] tracking-[-0.05em]">{hero.minutes}</span>{hero.minutes === 1 ? ts.minute : ts.minutes}</p>}
            {hero.exercises && <p>{hero.exercises}</p>}
          </div>
        </div>
        <HeroNotes v={v} onDrop={onDrop} time={false} className="relative z-10 bg-[#0e0f11] px-5 pt-4 text-[15px] text-[#f4f4f2]" />
        <Link to={hero.to} aria-label={actionLabel(hero)} className="sticky bottom-0 z-20 flex min-h-20 bg-[#0e0f11] text-[#f4f4f2] items-center justify-between gap-3 px-5 font-display text-[30px] leading-none font-bold tracking-[-0.04em]">{hero.kind === 'workout' || hero.kind === 'resume' ? hero.short : hero.action}<Arrow /></Link>
      </section>
    }>
      <Link to="/calendar" className="block border-t border-line bg-bg px-5 pt-8 pb-7 lg:border-t-0">
        <h2 className={big}>{ts.weekMinutes(v.minutes)}</h2>
        <ul className="mt-4 flex gap-1.5">
          {v.week.map((d) => (
            <li key={d.date} className="flex h-[190px] flex-1 flex-col justify-end gap-2 text-sm text-muted">
              <span aria-hidden className="tabular-nums">{d.minutes || ''}</span>
              <span aria-hidden className="block min-h-1" style={{ height: `${(d.minutes / top) * 135}px`, background: d.today ? ember : d.status === 'done' || d.status === 'partly' ? '#f4f4f2' : '#4a4c54' }} />
              <span className={d.today ? 'font-semibold text-accent' : ''}>{d.label}<span className="sr-only">: {ts.status[d.status]}{d.minutes ? `, ${d.minutes} ${ts.minutes}` : ''}</span></span>
            </li>
          ))}
        </ul>
      </Link>
      <Link to={journey?.to ?? '/journeys'} className="relative block h-[270px] overflow-hidden" style={{ background: PAINT.paper[0], color: PAINT.paper[1] }}>
        {journey && (
          <span className="absolute top-6 left-5 font-display text-[112px] leading-[0.86] font-bold tracking-[-0.07em]">
            {journey.week ?? Math.round(journey.pct * 100)}<span className="text-[46px] tracking-[-0.04em]"> {journey.weeks && journey.week ? `/${journey.weeks}` : '%'}</span>
          </span>
        )}
        <Person pose={v.journeyPose} className={FIGURES[v.journeyPose].standing ? 'absolute top-3 right-4 h-[115%] w-[40%] object-contain object-top-right' : 'absolute right-3 bottom-2 h-[56%] w-[52%] object-contain object-right-bottom'} />
        <span className="absolute bottom-6 left-5 max-w-[56%]"><span className="block font-display text-2xl leading-none font-bold tracking-[-0.035em]">{journey?.name ?? ts.noJourney}</span><span className="mt-1.5 block text-[15px]">{journey?.line ?? ts.noJourneyText}</span></span>
      </Link>
      {v.quest && (
        <Link to={v.quest.to} className="block px-5 pt-7 pb-8" style={{ background: PAINT.sun[0], color: PAINT.sun[1] }}>
          <span className="block font-semibold">{v.quest.kind}</span>
          <span className={`mt-1 block break-words ${big}`}>{v.quest.name}</span>
          <span aria-hidden className="mt-5 block h-4 bg-black/20"><span className="block h-full bg-[#0e0f11]" style={{ width: `${v.quest.pct * 100}%` }} /></span>
          <span className="mt-2 block font-semibold">{v.quest.line}</span>
        </Link>
      )}
      <section className="px-5 pt-7 pb-8" style={{ background: ember, color: ink }}>
        <h2 className={`${big} mb-5`}>{ts.short}</h2>
        {v.quick.length === 0 ? <p className="font-semibold">{ts.noShort}</p> : <ul>{v.quick.map((q) => <Row key={q.id} to={q.to} name={q.name} text={t.calendar.min(q.min)} label={`${ts.start}: ${q.name}, ${t.calendar.min(q.min)}`} />)}</ul>}
      </section>
      <section className="bg-bg px-5 pt-7 pb-10 text-text">
        <h2 className={`${big} mb-5`}>{ts.insights}</h2>
        <ul>{moreLinks(v).map((m) => <Row key={m.to} to={m.to} name={m.name} text={m.text} />)}</ul>
      </section>
    </Halves>
  );
}
