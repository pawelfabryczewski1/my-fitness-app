import { useState } from 'react';
import { isTime, zonedToUtc } from '../../domain/calendar/time';
import { alternatives, withIds } from '../../domain/planner/changes';
import { itemLoad } from '../../domain/planner/load';
import { appItem } from '../../domain/planner/plan';
import { t } from '../../i18n/en';
import { Sheet } from '../../ui/Sheet';
import { fmtDay } from '../calendar/calendarUI';
import { Conflict, field, FreeTimes, inTheWay, Labeled, primary, Toggle, without } from './fields';
import { DayPreview } from './DayPreview';
import { lenOf } from './PlanCard';
import { applyOps, nameOf, type Plan } from './plannerUI';

const tp = t.planner;
/** Move or plan once more: everything dragging can do, and an exact time. */
export function PlaceSheet({ plan, id, mode, date: toDate, time: toTime, onClose }: { plan: Plan; id: string; mode: 'move' | 'duplicate'; date?: string; time?: string; onClose: () => void }) {
  const { data, ctx } = plan;
  const e = data.schedule.find((x) => x.id === id);
  const [date, setDate] = useState(toDate ?? (e && e.date >= data.today ? e.date : data.today));
  const [any, setAny] = useState(toDate ? !toTime : !e?.startTime);
  const [time, setTime] = useState(toTime ?? e?.startTime ?? data.cal.defaultTime);
  const [busy, setBusy] = useState(false);
  if (!e) return null;
  const i = appItem(e, ctx);
  const name = nameOf(data, e);
  const except = mode === 'move' ? id : undefined;
  const ok = !!date && (any || isTime(time));
  const hit = ok && !any ? inTheWay(ctx, date, time, i.seconds, except) : undefined;
  const past = ok && !any && zonedToUtc(date, time, ctx.timeZone) + i.seconds * 1000 < ctx.now;
  const same = mode === 'move' && date === e.date && (any ? !e.startTime : time === e.startTime);
  const localStart = any ? date : `${date}T${time}`;
  const pick = (f: { date: string; time: string }) => { setDate(f.date); setTime(f.time); setAny(false); };
  const save = async () => {
    setBusy(true);
    const saved = await applyOps(ctx, mode === 'move' ? [{ action: 'move', id, localStart }]
      : withIds([{ action: 'add', workoutId: e.workoutId, localStart, durationMin: e.durationMin, reminders: e.reminderOffsets, note: e.note }]),
    (mode === 'move' ? tp.moved : tp.added)(name, any ? fmtDay(date) : `${fmtDay(date)} ${time}`));
    setBusy(false);
    if (saved) onClose();
  };
  return (
    <Sheet title={mode === 'move' ? tp.moveTitle(name) : tp.duplicateTitle(name)} onClose={onClose}
      footer={<button type="button" disabled={!ok || !!hit || same || busy} onClick={save} className={`${primary} mb-3`}>{mode === 'move' ? tp.moveHere : tp.addHere}</button>}>
      <div className="space-y-3 pb-4">
        <p className="text-muted">{lenOf(i)}</p>
        <div className="grid grid-cols-2 gap-3">
          <Labeled name={tp.pick.date}><input type="date" value={date} onChange={(ev) => setDate(ev.target.value)} className={field} /></Labeled>
          <Labeled name={tp.pick.start}><input type="time" value={any ? '' : time} disabled={any} onChange={(ev) => setTime(ev.target.value)} className={`${field} disabled:opacity-40`} /></Labeled>
        </div>
        <Toggle name={t.calendar.anytimeThatDay} checked={any} onChange={setAny} />
        {ctx.levels && ok && !hit && <DayPreview plan={plan} ctx={except ? without(ctx, id) : ctx} date={date} au={itemLoad(i).au} />}
        {past && <p role="note" className="text-[15px] text-muted">{tp.past}</p>}
        {hit ? <Conflict ctx={ctx} with={hit} seconds={i.seconds} date={date} time={time} except={except} onPick={pick} />
          : <FreeTimes times={alternatives(ctx, i.seconds, date || data.today, { except, prefer: e.startTime })} onPick={pick} chosen={{ date, time: any ? undefined : time }} />}
      </div>
    </Sheet>
  );
}
