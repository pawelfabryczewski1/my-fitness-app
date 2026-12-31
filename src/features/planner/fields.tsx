// Small pieces the planner's forms share.
import type { ReactNode } from 'react';
import { plusDays, zonedToUtc } from '../../domain/calendar/time';
import { conflictAt, type FreeTime } from '../../domain/planner/availability';
import { alternatives, type PlanContext } from '../../domain/planner/changes';
import { planItems, type PlanItem } from '../../domain/planner/plan';
import { t } from '../../i18n/en';
import { fmtDay } from '../calendar/calendarUI';
import { takenBy } from './plannerUI';

export const field = 'h-12 w-full min-w-0 rounded-xl border border-line bg-bg px-3 text-[17px]';
export const label = 'mb-1 block text-sm font-semibold text-muted';
export const primary = 'min-h-14 w-full rounded-2xl bg-accent px-4 text-lg font-bold text-on-accent disabled:opacity-40';
export const choice = (on: boolean) => `min-h-12 rounded-xl px-2 font-semibold ${on ? 'bg-accent text-on-accent' : 'bg-surface-2'}`;

export const Labeled = ({ name, children }: { name: string; children: ReactNode }) => <label className="block min-w-0"><span className={label}>{name}</span>{children}</label>;
export function Toggle({ name, checked, onChange }: { name: string; checked: boolean; onChange: (on: boolean) => void }) {
  return (
    <label className="flex min-h-12 items-center justify-between gap-3">
      <span className="text-[17px]">{name}</span>
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="size-7 shrink-0 accent-[var(--color-accent)]" />
    </label>
  );
}

export const without = (ctx: PlanContext, id?: string): PlanContext => (id ? { ...ctx, schedule: ctx.schedule.filter((e) => e.id !== id) } : ctx);
/** What is in the way of a workout at this time, not counting the workout itself. */
export const inTheWay = (ctx: PlanContext, date: string, time: string, seconds: number, except?: string): PlanItem | undefined =>
  conflictAt(zonedToUtc(date, time, ctx.timeZone), seconds, planItems(without(ctx, except), date, plusDays(date, 1)));

export function FreeTimes({ times, onPick, chosen }: { times: FreeTime[]; onPick: (f: FreeTime) => void; chosen?: { date: string; time?: string } }) {
  if (!times.length) return <p className="text-[15px] text-muted">{t.planner.noFree}</p>;
  return (
    <div>
      <p className={label}>{t.planner.tryInstead}</p>
      <div className="grid gap-2 min-[420px]:grid-cols-3">
        {times.map((f) => (
          <button key={f.start} type="button" onClick={() => onPick(f)} aria-pressed={chosen?.date === f.date && chosen.time === f.time} className={`${choice(chosen?.date === f.date && chosen.time === f.time)} py-1.5 tabular-nums`}>
            {fmtDay(f.date)}<span className="block text-lg font-bold">{f.time}</span>
          </button>
        ))}
      </div>
      <p className="mt-1 text-[13px] text-muted">{t.planner.freeOnly}</p>
    </div>
  );
}

/** Says by name and time what is in the way, and offers times that are really free. */
export function Conflict({ ctx, with: i, seconds, date, time, except, onPick }: { ctx: PlanContext; with: PlanItem; seconds: number; date: string; time?: string; except?: string; onPick: (f: FreeTime) => void }) {
  return (
    <div role="alert" className="space-y-2 rounded-xl border border-ready/50 bg-ready/10 p-3">
      <p className="font-semibold">{takenBy(i)}</p>
      <FreeTimes times={alternatives(ctx, seconds, date, { except, prefer: time })} onPick={onPick} />
    </div>
  );
}
