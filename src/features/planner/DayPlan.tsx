import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { isRestDay } from '../../domain/calendar/day';
import { unplannedSessions } from '../../domain/calendar/schedule';
import { dateIn, minutesOf, plusDays, zonedToUtc } from '../../domain/calendar/time';
import { freeGaps, windowsFor, type Gap } from '../../domain/planner/availability';
import { levelOf, progressOf, sumOf, type Progress } from '../../domain/planner/levels';
import { holds, type PlanItem } from '../../domain/planner/plan';
import { planStats } from '../../domain/planner/stats';
import { t } from '../../i18n/en';
import { planLen } from '../../i18n/planner.en';
import { Icon } from '../../ui/Icon';
import { fmtDay } from '../calendar/calendarUI';
import { RestToggle } from '../calendar/DayOverview';
import { UnplannedCard } from '../calendar/parts';
import { LevelBars, levelText, resultText } from './Levels';
import { loadText } from './LoadSheet';
import { lookOf } from './look';
import { GroupCard, grouped, useCompact } from './groups';
import { PlanCard, spoken } from './PlanCard';
import { clock, openPlanner, type Plan } from './plannerUI';

const tp = t.planner;
const tv = t.planner.v2.levels;
const MODE_KEY = 'planner-day-mode';
export const sessionsOn = (plan: Plan, date: string) => unplannedSessions(plan.data.sessions, plan.data.schedule).filter((s) => dateIn(s.startedAt, plan.ctx.timeZone) === date);
/** Only what is still to come is worth planning. */
export const gapsOn = (plan: Plan, date: string) => (date < plan.data.today ? [] : freeGaps(date, plan.items(date, date), plan.ctx.cal.planner, plan.ctx.timeZone, plan.ctx.now));

function GapRow({ g, date }: { g: Gap; date: string }) {
  return (
    <button type="button" onClick={() => openPlanner({ is: 'pick', date, time: g.from })} aria-label={`${tp.freeTime} ${tp.until(g.from, g.to)}, ${planLen((g.end - g.start) / 1000)}. ${tp.findFits}`}
      className="flex min-h-12 w-full items-center gap-3 rounded-xl border border-dashed border-line px-3 py-1.5 text-left">
      <span aria-hidden className="text-xl leading-none text-accent">+</span>
      <span className="min-w-0 flex-1"><span className="block text-[15px] font-semibold tabular-nums">{g.from}–{g.to} <span className="font-normal text-muted">· {tp.free(planLen((g.end - g.start) / 1000))}</span></span><span className="block text-[13px] text-muted">{tp.findFits}</span></span>
    </button>
  );
}

/** One day: what is planned, in order, with the free time between it, or the same on a scale of hours. */
export function DayPlan({ plan, date, show, onOpen, heading = true, stacked }: { plan: Plan; date: string; show: (i: PlanItem) => boolean; onOpen: (i: PlanItem) => void; heading?: boolean; /** Beside a month: no room for two columns. */ stacked?: boolean }) {
  const navigate = useNavigate();
  const [scale, setScale] = useState(() => localStorage.getItem(MODE_KEY) === 'scale');
  const { data, ctx } = plan;
  const all = plan.items(date, date);
  const items = all.filter(show);
  const stats = planStats(plan.counted(date, date), date, date, ctx.timeZone);
  const load = ctx.levels && progressOf(plan.counted(date, date), date, date, ctx.timeZone, data.today, ctx.now);
  const gaps = gapsOn(plan, date);
  const rest = isRestDay(date, data.cal, data.schedule.filter((e) => e.date === date));
  const done = sessionsOn(plan, date);
  const loose = items.filter((i) => i.start === undefined);
  const compact = useCompact();
  const timed = grouped(items.filter((i) => i.start !== undefined), all, compact);
  const inGroup = new Set(timed.flatMap((x) => (Array.isArray(x) ? [x] : [])));
  // The few minutes inside a group are no free time to plan in.
  const inside = (g: Gap) => [...inGroup].some((x) => g.start >= x[0].end! && g.end <= x.at(-1)!.start!);
  const rows = [...timed.map((i) => ({ at: (Array.isArray(i) ? i[0] : i).start!, i })), ...(rest ? [] : gaps.filter((g) => !inside(g)).map((g) => ({ at: g.start, g })))].sort((a, b) => a.at - b.at);
  const mode = (on: boolean) => { setScale(on); localStorage.setItem(MODE_KEY, on ? 'scale' : 'list'); };
  const today = date === data.today;

  return (
    <section aria-label={fmtDay(date, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })} className="space-y-2">
      {heading && (
        <div className="flex min-h-11 flex-wrap items-center gap-x-3">
          <h2 className="min-w-0 flex-1">
            <span className={`text-lg font-bold ${today ? 'text-accent' : ''}`}>{fmtDay(date, { weekday: 'long', day: 'numeric', month: 'long' })}</span>
            <span className="block text-sm text-muted">{[today && t.calendar.today, rest ? `☾ ${t.calendar.restDay}` : stats.sec ? tp.dayTotal(planLen(stats.sec)) : tp.nothing].filter(Boolean).join(' · ')}</span>
          </h2>
          <div role="group" aria-label={tp.dayView} className="grid grid-cols-2 rounded-xl bg-surface-2 p-0.5">
            {([[false, 'list', tp.list], [true, 'clock', tp.scale]] as const).map(([v, icon, name]) => (
              <button key={name} type="button" aria-pressed={scale === v} aria-label={name} title={name} onClick={() => mode(v)} className={`flex h-11 w-12 items-center justify-center rounded-lg ${scale === v ? 'bg-accent text-on-accent' : ''}`}><Icon name={icon} className="size-5" /></button>
            ))}
          </div>
        </div>
      )}
      {load && load.expected.n > 0 && <DayLoad plan={plan} date={date} p={load} />}
      {stats.carriedSec > 0 && <p className="text-sm text-muted">{tp.carried(planLen(stats.carriedSec))}</p>}
      {loose.length > 0 && scale && <h3 className="text-sm font-semibold text-muted">{tp.lanes.any}</h3>}
      {loose.map((i) => <PlanCard key={i.id} i={i} warn={plan.warn(i)} wide onOpen={() => onOpen(i)} />)}
      {scale ? <DayScale plan={plan} date={date} items={items} gaps={rest ? [] : gaps} onOpen={onOpen} /> : (
        <>
          {rows.map((r) => ('i' in r ? Array.isArray(r.i) ? <GroupCard key={r.i[0].id} g={r.i} plan={plan} wide /> : <PlanCard key={r.i.id} i={r.i} warn={plan.warn(r.i)} wide onOpen={() => onOpen(r.i as PlanItem)} /> : <GapRow key={r.at} g={r.g} date={date} />))}
          {!rows.length && !loose.length && !done.length && <p className={`rounded-2xl bg-surface p-4 ${rest ? '' : 'text-muted'}`}>{rest ? t.calendar.restBody : windowsFor(date, ctx.cal.planner).length ? `${tp.nothing}.` : tp.noWindow}</p>}
        </>
      )}
      {done.map((s) => <UnplannedCard key={s.id} s={s} tz={ctx.timeZone} onOpen={() => navigate(`/history/${s.id}`)} />)}
      <div className={`grid gap-2 pt-1 ${stacked ? '' : 'min-[380px]:grid-cols-2'}`}>
        <button type="button" onClick={() => openPlanner({ is: 'pick', date, time: gaps[0]?.from })} className="min-h-12 rounded-xl bg-surface-2 px-3 font-semibold">+ {tp.addWorkout}</button>
        <RestToggle key={date} date={date} data={data} />
      </div>
    </section>
  );
}

/** The load of the day, and the way to what it is made of. */
function DayLoad({ plan, date, p }: { plan: Plan; date: string; p: Progress }) {
  const levels = plan.ctx.levels!;
  const l = sumOf(p);
  const level = levelText(l, levels.scale(date).day, p.missing);
  const result = resultText(levels.day(date), p);
  const text = p.over && !l.n ? tv.noneLogged : loadText(l);
  return (
    <button type="button" onClick={() => openPlanner({ is: 'load', date, scope: 'day' })} aria-label={`${t.planner.v2.load.title}: ${[level, text, result].filter(Boolean).join(', ')}`} className="flex min-h-11 w-full flex-wrap items-center gap-x-2 rounded-xl bg-surface-2 px-3 py-1.5 text-left text-[15px] tabular-nums">
      <LevelBars level={levelOf(l.au, levels.scale(date).day)} /><span className="font-semibold">{level ?? t.planner.v2.load.title}</span><span>{level ? tv.au(l.au) : text}</span>{result && <span className="text-muted">{result.replace(/\.$/, '')}</span>}<span aria-hidden className="ml-auto text-accent">›</span>
    </button>
  );
}

const HOUR = 56;
/** The day on a scale of hours: length and gaps as they are. Things at the same time stand side by side. */
function DayScale({ plan, date, items, gaps, onOpen }: { plan: Plan; date: string; items: PlanItem[]; gaps: Gap[]; onOpen: (i: PlanItem) => void }) {
  const tz = plan.ctx.timeZone;
  const from = zonedToUtc(date, '00:00', tz);
  const to = zonedToUtc(plusDays(date, 1), '00:00', tz);
  const timed = items.filter((i) => holds(i) || i.start !== undefined).filter((i) => i.start! < to && (i.end! > from || i.start! >= from)).sort((a, b) => a.start! - b.start! || b.end! - a.end!);
  const hourOf = (ms: number) => (Math.min(to, Math.max(from, ms)) - from) / 3_600_000;
  const win = windowsFor(date, plan.ctx.cal.planner);
  const partial = timed.filter((i) => !i.occurrence?.allDay);
  const first = Math.floor(Math.min(...win.map((w) => minutesOf(w.from) / 60), ...partial.map((i) => hourOf(i.blockStart ?? i.start!)), 8));
  const last = Math.ceil(Math.max(...win.map((w) => minutesOf(w.to) / 60), ...partial.map((i) => hourOf(i.blockEnd ?? i.end!)), 20));
  const y = (ms: number) => (Math.min(last, Math.max(first, hourOf(ms))) - first) * HOUR;
  // Short ones get the height their words need, so what follows closely moves to a column of its own.
  const columns: number[] = [];
  const placed = timed.map((i) => {
    const top = y(i.start!);
    const height = Math.max(30, y(i.end!) - top);
    let col = columns.findIndex((end) => end <= top + 1);
    if (col < 0) col = columns.push(0) - 1;
    columns[col] = top + height;
    return { i, top, height, col };
  });
  const cols = Math.max(1, columns.length);
  const now = plan.ctx.now;
  return (
    <div className="relative rounded-2xl border border-line bg-surface" style={{ height: (last - first) * HOUR + 16 }}>
      <div className="absolute inset-x-0 top-2 bottom-2">
        {Array.from({ length: last - first + 1 }, (_, k) => (
          <div key={k} aria-hidden className="absolute inset-x-0 flex items-center" style={{ top: k * HOUR }}><span className="w-12 -translate-y-px pl-2 text-xs text-muted tabular-nums">{String(first + k).padStart(2, '0')}:00</span><span className="h-px flex-1 bg-line" /></div>
        ))}
        <div className="absolute inset-y-0 right-2 left-13">
          {gaps.map((g) => {
            // A short one before it is drawn taller than its time: the free part starts under it.
            const top = Math.max(y(g.start), ...placed.filter((p) => p.top < y(g.start)).map((p) => p.top + p.height)) + 1;
            return { g, top, height: y(g.end) - top - 1 };
          }).filter((r) => r.height >= 22).map(({ g, top, height }) => (
            <button key={g.start} type="button" onClick={() => openPlanner({ is: 'pick', date, time: g.from })} aria-label={`${tp.freeTime} ${tp.until(g.from, g.to)}. ${tp.findFits}`}
              className="absolute inset-x-0 flex items-center justify-center rounded-lg border border-dashed border-line px-2 text-[13px] text-muted" style={{ top, height }}>+ {tp.free(planLen((g.end - g.start) / 1000))}</button>
          ))}
          {placed.map(({ i, top, height, col }) => {
            const look = lookOf(i);
            const [bs, be] = [y(i.blockStart ?? i.start!), y(i.blockEnd ?? i.end!)];
            return (
              <div key={i.id}>
                {(bs < top || be > top + height) && <span aria-hidden className="absolute inset-x-0 rounded-lg bg-surface-2" style={{ top: bs, height: be - bs }} />}
                <button type="button" onClick={() => onOpen(i)} aria-label={spoken(i)} className={`absolute flex items-start gap-1.5 overflow-hidden rounded-lg border px-2 py-1 text-left text-[13px] leading-5 font-semibold ${i.status === 'skipped' ? 'line-through opacity-60' : ''}`}
                  style={{ ...look.card, top, height, left: `${(col / cols) * 100}%`, width: `${100 / cols}%` }}>
                  <Icon name={look.icon} className="size-4.5 shrink-0" /><span className="min-w-0"><span className="tabular-nums">{i.startTime ?? tp.allDay}</span> {i.name}</span>
                </button>
              </div>
            );
          })}
          {now > from && now < to && hourOf(now) >= first && hourOf(now) <= last && <span className="pointer-events-none absolute inset-x-0 h-0.5 bg-accent" style={{ top: y(now) }} title={clock(now, tz)} />}
        </div>
      </div>
    </div>
  );
}
