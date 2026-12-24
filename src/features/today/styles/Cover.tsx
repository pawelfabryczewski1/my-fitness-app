import { Link } from 'react-router-dom';
import { LogoMark } from '../../../brand/Logo';
import { headlineSize } from '../../../domain/today/today';
import { t } from '../../../i18n/en';
import { Icon } from '../../../ui/Icon';
import { PAINT } from './looks';
import { actionIcon, actionLabel, Halves, HERO, HeroNotes, HeroTitle, moreLinks, Person, Top, type StyleProps } from './parts';
import type { Day } from './view';

const ts = t.todayStyles;
const [ground, ink] = PAINT.studio;
const h2 = 'font-display text-[28px] leading-tight font-bold tracking-[-0.03em]';

function DayDot({ d }: { d: Day }) {
  const done = d.status === 'done';
  const look = d.today ? 'bg-[#f0501a] text-[#0e0f11]' : done ? 'bg-text text-bg' : d.status === 'planned' || d.status === 'partly' ? 'border-[1.5px] border-text' : 'text-muted';
  return (
    <li className="flex flex-col items-center gap-2">
      <span className="text-[13px] text-muted">{d.label}</span>
      <span className={`flex size-[42px] items-center justify-center rounded-full font-semibold tabular-nums ${look}`}>{done ? <Icon name="check" className="size-5" /> : d.num}</span>
      <span className="sr-only">{ts.status[d.status]}</span>
    </li>
  );
}

/** A magazine cover: the day behind the person, the workout in front, one button. */
export function Cover({ v, onDrop }: StyleProps) {
  const { hero, journey } = v;
  return (
    <Halves className="bg-bg" hero={
      <section className={HERO} style={{ background: ground, color: ink }}>
        <Top><LogoMark size={30} /><span className="flex-1 font-display text-[19px] font-bold tracking-[-0.03em]">LevelApp</span><span className="text-[15px] font-medium">{v.date}</span></Top>
        <div className="relative min-h-[230px] flex-1">
          <p aria-hidden className="absolute -left-[2cqw] top-0 font-display leading-[0.9] font-bold tracking-[-0.075em] whitespace-nowrap text-white" style={{ fontSize: 'min(53cqw, 300px)' }}>{v.short}</p>
          {hero.pose !== 'run' && <span aria-hidden className="absolute inset-x-[12%] -bottom-1 h-3 rounded-full bg-black/25 blur-md" />}
          <Person key={hero.pose} pose={hero.pose} className="absolute inset-x-0 top-8 bottom-0 mx-auto h-[calc(100%-2rem)] w-[92%] object-contain object-bottom" />
        </div>
        <div className="relative space-y-3 px-5 py-4">
          <h1 className="font-display leading-[0.95] font-bold tracking-[-0.045em] break-words" style={{ fontSize: `min(${headlineSize(hero.title, 0.12) * 100}cqw, 52px)` }}><HeroTitle hero={hero} /></h1>
          <HeroNotes v={v} onDrop={onDrop} className="text-[15px] leading-snug" />
        </div>
        <Link to={hero.to} aria-label={actionLabel(hero)} className="sticky bottom-3 z-20 mx-5 mb-5 flex min-h-14 items-center justify-between bg-[#0e0f11] px-5 text-lg font-semibold text-white">{hero.action}<Icon name={actionIcon(hero)} /></Link>
      </section>
    }>
      <div className="space-y-9 px-5 pt-8 pb-10">
        <section className="space-y-4">
          <Link to="/calendar" className="flex min-h-11 items-center justify-between"><h2 className={h2}>{ts.week}</h2><Icon name="calendar" /></Link>
          <ul className="flex justify-between">{v.week.map((d) => <DayDot key={d.date} d={d} />)}</ul>
          <p className="text-muted">{ts.weekLine(v.done, v.minutes, v.streak)}</p>
        </section>
        <Link to={journey?.to ?? '/journeys'} className="relative -mx-5 block h-[300px] overflow-hidden" style={{ background: ground, color: ink }}>
          <span className="relative z-10 block max-w-[60%] p-5"><span className="block font-display text-[25px] leading-none font-bold tracking-[-0.035em]">{journey?.name ?? ts.noJourney}</span><span className="mt-1.5 block text-[15px]">{journey?.line ?? ts.noJourneyText}</span></span>
          <Person pose={v.journeyPose} className="absolute right-3 bottom-3 h-[68%] w-[92%] object-contain object-right-bottom" />
          {journey && <span aria-hidden className="absolute inset-x-0 bottom-0 h-[5px] bg-white"><span className="block h-full bg-[#f0501a]" style={{ width: `${journey.pct * 100}%` }} /></span>}
        </Link>
        {v.quest && (
          <Link to={v.quest.to} className="block">
            <span className="block text-[15px] text-muted">{v.quest.kind}</span>
            <span className={`block ${h2}`}>{v.quest.name}</span>
            <span aria-hidden className="mt-3 block h-[5px] bg-line"><span className="block h-full bg-[#f0501a]" style={{ width: `${v.quest.pct * 100}%` }} /></span>
            <span className="mt-2 block text-muted">{v.quest.line}</span>
          </Link>
        )}
        <section className="space-y-4">
          <h2 className={h2}>{ts.short}</h2>
          {v.quick.length === 0 && <p className="text-muted">{ts.noShort}</p>}
          <ul className="grid grid-cols-2 gap-3">
            {v.quick.slice(0, 2).map((q) => (
              <li key={q.id}>
                <Link to={q.to} aria-label={`${ts.start}: ${q.name}`} className="block">
                  <span className="relative block h-[200px] overflow-hidden" style={{ background: ground }}><Person pose={q.pose} className="absolute inset-x-2 top-4 bottom-3 mx-auto h-[calc(100%-1.75rem)] w-[calc(100%-1rem)] object-contain object-bottom" /></span>
                  <span className="mt-2.5 block text-[17px] leading-tight font-semibold">{q.name}</span>
                  <span className="mt-0.5 block text-[15px] text-muted">{t.calendar.min(q.min)}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
        <ul className="border-t border-text">
          {moreLinks(v).map((m) => <li key={m.to}><Link to={m.to} className="flex min-h-14 items-center gap-3 border-b border-line text-[17px] font-semibold"><span className="flex-1">{m.name}</span><span className="font-normal text-muted">{m.text}</span><span aria-hidden>›</span></Link></li>)}
        </ul>
      </div>
    </Halves>
  );
}
