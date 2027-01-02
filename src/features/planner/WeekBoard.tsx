import { useState } from 'react';
import { useDndContext, useDroppable } from '@dnd-kit/core';
import { useNavigate } from 'react-router-dom';
import { isRestDay } from '../../domain/calendar/day';
import { plusDays, timeIn } from '../../domain/calendar/time';
import { bestStart, laneOf, type Lane } from '../../domain/planner/availability';
import { levelOf } from '../../domain/planner/levels';
import { loadFor } from '../../domain/planner/load';
import type { PlanItem } from '../../domain/planner/plan';
import { planStats } from '../../domain/planner/stats';
import { t } from '../../i18n/en';
import { planLen } from '../../i18n/planner.en';
import { Icon } from '../../ui/Icon';
import { fmtDay } from '../calendar/calendarUI';
import { DayPlan, gapsOn, sessionsOn } from './DayPlan';
import { LevelBars, levelText } from './Levels';
import { markOf } from './look';
import { GroupCard, grouped, useCompact } from './groups';
import { PlanCard } from './PlanCard';
import { openPlanner, type Plan } from './plannerUI';

const tp = t.planner;
export type BoardLane = 'any' | Lane;
interface Props { plan: Plan; start: string; show: (i: PlanItem) => boolean; onOpen: (i: PlanItem) => void; onDay: (d: string) => void }
export const daysOf = (start: string) => Array.from({ length: 7 }, (_, k) => plusDays(start, k));
/** Something without its own time that day stands with "Any time": also a block that takes the whole day. */
const laneFor = (i: PlanItem): BoardLane => (i.startTime ? laneOf(i.startTime) : 'any');
/** More than this in one lane folds away until you ask for it. */
const FEW = 3;

/** The first good time in a half of the day, for the + in it. */
export const laneTime = (plan: Plan, date: string, lane: BoardLane) => (lane === 'any' ? undefined : bestStart(date, 600, gapsOn(plan, date), plan.ctx.timeZone, lane === laneOf(plan.ctx.cal.defaultTime) ? plan.ctx.cal.defaultTime : undefined, lane)?.time ?? (lane === 'am' ? '08:00' : '18:00'));

function LaneCell({ plan, date, lane, items, onOpen }: { plan: Plan; date: string; lane: BoardLane; items: PlanItem[]; onOpen: (i: PlanItem) => void }) {
  const { setNodeRef, isOver } = useDroppable({ id: `lane:${date}:${lane}` });
  const [all, setAll] = useState(false);
  const list = grouped(items, plan.items(date, date), useCompact());
  const shown = all ? list : list.slice(0, list.length > FEW + 1 ? FEW : FEW + 1);
  const add = `${tp.addTo(fmtDay(date, { weekday: 'long', day: 'numeric', month: 'long' }), tp.lanesLong[lane])}`;
  return (
    <div ref={setNodeRef} className={`group/lane flex min-w-0 flex-col gap-1.5 border-t border-l border-line p-1.5 ${lane === 'any' ? '' : 'min-h-34'} ${date === plan.data.today ? 'bg-accent/7' : ''} ${isOver ? 'ring-2 ring-accent ring-inset' : ''}`}>
      {shown.map((i) => (Array.isArray(i) ? <GroupCard key={i[0].id} g={i} plan={plan} /> : <PlanCard key={i.id} i={i} warn={plan.warn(i)} drag onOpen={() => onOpen(i)} />))}
      {list.length > shown.length || all ? <button type="button" aria-expanded={all} onClick={() => setAll(!all)} className="min-h-9 rounded-lg text-sm font-semibold text-accent">{all ? tp.showLess : tp.moreItems(list.slice(shown.length).flat().length)}</button> : null}
      <button type="button" onClick={() => openPlanner({ is: 'pick', date, time: laneTime(plan, date, lane) })} aria-label={add} title={add}
        className={`flex w-full items-center justify-center rounded-lg text-2xl text-muted ${items.length ? 'min-h-8' : lane === 'any' ? 'min-h-8' : 'min-h-11 flex-1'}`}>+</button>
    </div>
  );
}

/** Seven days side by side, in the same lanes for the whole week. */
export function WeekBoard({ plan, start, show, onOpen, onDay }: Props) {
  const navigate = useNavigate();
  const days = daysOf(start);
  const { data, ctx } = plan;
  const all = plan.items(start, days[6]);
  const stats = planStats(plan.counted(start, days[6]), start, days[6], ctx.timeZone);
  const levels = ctx.levels;
  const load = levels && loadFor(plan.counted(start, days[6]), start, days[6], ctx.timeZone, 'forecast');
  const lanes = (['any', 'am', 'pm'] as const).map((lane) => ({ lane, cells: days.map((d) => all.filter((i) => i.date === d && laneFor(i) === lane && show(i))) }));
  const dragging = !!useDndContext().active;
  const extra = days.map((d) => sessionsOn(plan, d));
  return (
    <div className="overflow-hidden rounded-3xl border border-line bg-surface">
      <div className="grid grid-cols-[3.25rem_repeat(7,minmax(0,1fr))]">
        <div />
        {days.map((d, k) => {
          const isToday = d === data.today;
          const rest = isRestDay(d, data.cal, data.schedule.filter((e) => e.date === d));
          return (
            <button key={d} type="button" onClick={() => onDay(d)} aria-label={[t.calendar.openDay(fmtDay(d, { weekday: 'long', day: 'numeric', month: 'long' })), load && levelText(load.days[k], levels!.scale(d).day)].filter(Boolean).join(', ')} aria-current={isToday ? 'date' : undefined}
              className={`min-w-0 border-l border-line px-1 py-2 text-center ${isToday ? 'bg-accent/7' : ''}`}>
              <span className={`flex items-center justify-center gap-2 ${isToday ? 'font-bold text-accent' : 'text-muted'}`}>{fmtDay(d, { weekday: 'short' })}<span className={`flex size-8 items-center justify-center rounded-full text-lg font-bold ${isToday ? 'bg-accent text-on-accent' : 'text-text'}`}>{Number(d.slice(8))}</span></span>
              <span className={`block min-h-5 text-[13px] tabular-nums ${rest ? 'font-semibold text-rest' : 'text-muted'}`}>{rest ? `☾ ${t.calendar.restDay}` : stats.days[k].sec ? planLen(stats.days[k].sec) : ''}</span>
              {load && levelOf(load.days[k].au, levels!.scale(d).day) && <span className="flex flex-wrap items-center justify-center gap-x-1.5 text-[13px] leading-4 tabular-nums"><LevelBars level={levelOf(load.days[k].au, levels!.scale(d).day)} className="size-3.5" /><span className="font-semibold">{t.planner.v2.levels.names[levelOf(load.days[k].au, levels!.scale(d).day)!]}</span><span>{load.days[k].rated < load.days[k].n ? '≥ ' : ''}{t.planner.v2.levels.au(load.days[k].au)}</span></span>}
            </button>
          );
        })}
        {lanes.map(({ lane, cells }) => (lane === 'any' && !dragging && !cells.some((c) => c.length) ? null : (
          <div key={lane} className="contents" role="group" aria-label={tp.lanes[lane]}>
            <div className="flex flex-col items-center justify-center gap-1 border-t border-line px-1 text-center text-xs text-muted">{lane !== 'any' && <Icon name={lane === 'am' ? 'sun' : 'moon'} className="size-4.5" />}{tp.lanes[lane]}</div>
            {cells.map((items, k) => <LaneCell key={days[k]} plan={plan} date={days[k]} lane={lane} items={items} onOpen={onOpen} />)}
          </div>
        )))}
        {extra.some((x) => x.length) && (
          <>
            <div className="flex items-center justify-center border-t border-line text-done"><Icon name="check" className="size-5" /><span className="sr-only">{t.calendar.status.unplanned}</span></div>
            {extra.map((list, k) => (
              <div key={days[k]} className="min-w-0 space-y-1 border-t border-l border-line p-1.5">
                {list.map((s) => <button key={s.id} type="button" onClick={() => navigate(`/history/${s.id}`)} className="block w-full rounded-lg border border-dashed border-line px-2 py-1.5 text-left text-[13px]"><span className="line-clamp-2 font-semibold">{s.circuitSnapshot?.name ?? '—'}</span><span className="text-muted">{timeIn(s.startedAt, ctx.timeZone)} · {t.calendar.status.unplanned}</span></button>)}
              </div>
            ))}
          </>
        )}
      </div>
      <div className="flex flex-wrap items-center gap-x-5 gap-y-1 border-t border-line px-4 py-2.5 text-sm text-muted">
        <span className="inline-flex items-center gap-2"><span aria-hidden className="size-3.5 rounded" style={{ background: markOf({ source: 'app', type: 'strength' }) }} />{tp.legend.workout}</span>
        <span className="inline-flex items-center gap-2"><span aria-hidden className="size-3.5 rounded" style={{ background: markOf({ source: 'external' }) }} />{tp.legend.external}</span>
        <span className="inline-flex items-center gap-1.5"><Icon name="repeat" className="size-4" />{tp.legend.repeats}</span>
        <span>{tp.legend.drag}</span>
      </div>
    </div>
  );
}

/** A phone: the week as a strip, the chosen day below it. */
export function WeekStrip({ plan, start, show, onOpen, onDay, date }: Props & { date: string }) {
  const days = daysOf(start);
  const { data, ctx } = plan;
  const stats = planStats(plan.counted(start, days[6]), start, days[6], ctx.timeZone);
  return (
    <div>
      <div className="sticky top-0 z-10 -mx-4 mb-3 grid grid-cols-7 gap-1 border-b border-line bg-bg px-3 pt-1 pb-2">
        {days.map((d, k) => {
          const on = d === date;
          const marks = plan.counted(start, days[6]).filter((i) => i.date === d && show(i));
          const rest = isRestDay(d, data.cal, data.schedule.filter((e) => e.date === d));
          return (
            <button key={d} type="button" onClick={() => onDay(d)} aria-pressed={on} aria-current={d === data.today ? 'date' : undefined}
              aria-label={[fmtDay(d, { weekday: 'long', day: 'numeric', month: 'long' }), rest ? t.calendar.restDay : stats.days[k].sec ? tp.dayTotal(planLen(stats.days[k].sec)) : tp.nothing].join(', ')}
              className={`flex min-h-19 min-w-0 flex-col items-center rounded-2xl border py-1.5 ${on ? 'border-accent bg-accent text-on-accent' : d === data.today ? 'border-accent bg-surface' : 'border-transparent bg-surface'}`}>
              <span className={`text-xs font-semibold ${on ? '' : 'text-muted'}`}>{fmtDay(d, { weekday: 'short' })}</span>
              <span className="text-lg leading-6 font-bold tabular-nums">{Number(d.slice(8))}</span>
              <span aria-hidden className="mt-0.5 flex h-2 items-center gap-0.5">{rest ? <span className={`text-xs font-bold ${on ? '' : 'text-rest'}`}>☾</span> : marks.slice(0, 4).map((i) => <span key={i.id} className={`size-2 ${i.source === 'app' ? 'rounded-full' : 'rounded-xs'}`} style={{ background: on ? 'currentColor' : markOf(i) }} />)}</span>
              <span aria-hidden className={`text-[11px] leading-4 tabular-nums ${on ? '' : 'text-muted'}`}>{stats.days[k].sec ? short(stats.days[k].sec) : ''}</span>
            </button>
          );
        })}
      </div>
      <DayPlan key={date} plan={plan} date={date} show={show} onOpen={onOpen} />
    </div>
  );
}
/** 2:05 where "2 h 05 min" has no room. */
export const short = (sec: number) => { const m = Math.round(sec / 60); return m < 60 ? `${m}m` : `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`; };
