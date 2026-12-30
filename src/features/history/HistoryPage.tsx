import { EmptyState } from '../../ui/EmptyState';
import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { isRestDay } from '../../domain/calendar/day';
import { dateIn } from '../../domain/calendar/time';
import { consistency } from '../../domain/history/consistency';
import { isCompleted, liveSessions, monthGrid } from '../../domain/history/stats';
import { formatDuration } from '../../domain/summary/summary';
import type { WorkoutSession } from '../../domain/types';
import { t } from '../../i18n/en';
import { useProgressiveList } from '../../ui/useProgressiveList';
import { fmtDay, useCalendarData } from '../calendar/calendarUI';
import { HistoryRow } from './HistoryRow';
import { RecordsView } from './RecordsView';
import { Loading } from '../../ui/Loading';
import { tour } from '../../ui/tour';

const monthFmt = new Intl.DateTimeFormat('en-GB', { month: 'long', year: 'numeric' });
const WEEKDAYS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

export function Stat({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="min-w-0 rounded-2xl bg-surface p-3 max-[359px]:p-2">
      <div className="text-[13px] leading-tight font-semibold uppercase tracking-wide text-muted max-[359px]:text-xs max-[359px]:normal-case max-[359px]:tracking-normal">{label}</div>
      <div className="mt-1 text-lg font-bold leading-tight">{value}</div>
      {sub && <div className="text-sm text-muted">{sub}</div>}
    </div>
  );
}

export function HistoryPage() {
  const data = useCalendarData();
  // In the address, so Back from an exercise returns to the records.
  const [params, setParams] = useSearchParams();
  const records = params.get('view') === 'records';
  const [cursor, setCursor] = useState(() => { const d = new Date(); return { y: d.getFullYear(), m: d.getMonth() }; });
  const [selectedDay, setSelectedDay] = useState<string | null>(null);

  const sessions = useMemo(() => liveSessions(data?.sessions ?? []), [data]);
  const byDay = useMemo(() => {
    const m = new Map<string, WorkoutSession[]>();
    // The same day the calendar shows it on.
    for (const s of sessions) { const k = dateIn(s.startedAt, data!.cal.timeZone); m.set(k, [...(m.get(k) ?? []), s]); }
    return m;
  }, [sessions, data]);
  const numbers = useMemo(() => data && consistency(data.sessions, { today: data.today, timeZone: data.cal.timeZone, isRest: (d) => isRestDay(d, data.cal) }), [data]);
  const list = selectedDay ? byDay.get(selectedDay) ?? [] : sessions;
  const { shown, scrollRef, endRef } = useProgressiveList(list, '', 'history');

  if (!data || !numbers) return <Loading />;
  const { week, month, total, streak, perWeek } = numbers;
  const grid = monthGrid(cursor.y, cursor.m);
  const todayKey = data.today;
  const shift = (d: number) => setCursor(({ y, m }) => { const n = new Date(y, m + d, 1); return { y: n.getFullYear(), m: n.getMonth() }; });
  const months = new Map<string, WorkoutSession[]>();
  for (const x of shown) { const k = dateIn(x.startedAt, data.cal.timeZone).slice(0, 7); months.set(k, [...(months.get(k) ?? []), x]); }

  return (
    <div ref={scrollRef} className="h-full overflow-y-auto pb-8 pc:px-4">
      <header className="pt-safe px-4 pb-2">
        <h1 className="sr-only">{t.history.title}</h1>
        <div className="grid grid-cols-2 gap-1 rounded-2xl bg-surface-2 p-1 md:max-w-md" role="tablist" aria-label={t.history.title}>
          {[false, true].map((r) => (
            <button key={String(r)} role="tab" aria-selected={records === r} onClick={() => setParams(r ? { view: 'records' } : {}, { replace: true })}
              className={`min-h-11 rounded-xl text-[15px] font-semibold ${records === r ? 'bg-accent text-on-accent' : 'text-muted'}`}>
              {r ? t.records.title : t.records.workouts}
            </button>
          ))}
        </div>
      </header>

      {records ? <RecordsView sessions={sessions} /> : sessions.length === 0 ? <div {...tour('history.empty')}><EmptyState icon="clock" title={t.ui.empty.history} text={t.ui.empty.historyText} actions={[{ label: t.ui.empty.findWorkout, to: '/workouts' }]} /></div> : <>
      <div className="grid grid-cols-6 gap-2 px-4 *:col-span-2 md:grid-cols-5 md:*:col-span-1! [&>:nth-child(n+4)]:col-span-3">
        <Stat label={t.history.thisWeek} value={t.history.workouts(week.workouts)} sub={t.history.minutes(week.minutes)} />
        <Stat label={t.history.thisMonth} value={t.history.workouts(month.workouts)} sub={t.history.minutes(month.minutes)} />
        <Stat label={t.history.streak} value={t.history.weeks(streak)} sub={streak > 0 ? '🔥' : undefined} />
        <Stat label={t.history.frequency} value={t.history.perWeek(perWeek)} sub={t.history.lastWeeks} />
        <Stat label={t.history.totalTime} value={formatDuration(total.minutes * 60)} sub={t.history.workouts(total.workouts)} />
      </div>
      <p className="px-4 pt-2 text-sm text-muted">{t.history.restNote}</p>

      <div className="lg:grid lg:grid-cols-[26rem_minmax(0,1fr)] lg:items-start">
      <section className="mx-4 mt-4 rounded-2xl bg-surface p-3 max-[374px]:p-1 md:max-w-md">
        <div className="flex items-center justify-between">
          <button onClick={() => shift(-1)} className="min-h-11 min-w-11 text-2xl text-muted" aria-label={t.history.prevMonth}>‹</button>
          <div className="font-semibold">{monthFmt.format(new Date(cursor.y, cursor.m, 1))}</div>
          <button onClick={() => shift(1)} className="min-h-11 min-w-11 text-2xl text-muted" aria-label={t.history.nextMonth}>›</button>
        </div>
        <div className="mt-1 grid grid-cols-7 text-center text-[13px] text-muted">{WEEKDAYS.map((d, i) => <div key={i}>{d}</div>)}</div>
        <div className="mt-1 grid grid-cols-7 gap-1 max-[374px]:gap-0.5">
          {grid.map((d, i) => {
            if (!d) return <div key={i} />;
            const k = `${cursor.y}-${String(cursor.m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
            const n = byDay.get(k)?.length ?? 0;
            const sel = selectedDay === k;
            return (
              // A day without a workout opens nothing, so it isn't a button to press.
              <button key={i} disabled={!n} aria-pressed={n ? sel : undefined} onClick={() => setSelectedDay(sel ? null : k)}
                className={`flex min-h-11 flex-col items-center justify-center rounded-lg text-sm ${n ? (byDay.get(k)!.some(isCompleted) ? 'bg-done/10 font-bold text-done' : 'bg-surface-2 font-bold') : 'text-muted'} ${sel ? 'ring-2 ring-accent' : ''} ${k === todayKey ? 'outline outline-1 outline-line' : ''}`}
                aria-label={`${d}${n ? `, ${t.history.workouts(n)}` : ''}`}>
                {d}
                {n > 0 && <span className="mt-0.5 size-1.5 rounded-full bg-current" />}
              </button>
            );
          })}
        </div>
      </section>

      <div>
      {selectedDay && (
        <div className="mt-4 flex items-center gap-2 px-4">
          <h2 className="min-w-0 flex-1 text-lg font-bold">{t.history.onDay(fmtDay(selectedDay))}</h2>
          <button onClick={() => setSelectedDay(null)} className="min-h-11 rounded-xl bg-surface-2 px-4 font-semibold">{t.history.showAll}</button>
        </div>
      )}
      {[...months].map(([m, rows]) => (
        <section key={m} className="mt-4 px-4">
          {!selectedDay && <h2 className="mb-2 text-sm font-bold uppercase tracking-wide text-muted">{fmtDay(`${m}-01`, { month: 'long', year: 'numeric' })}</h2>}
          <ul className="space-y-2 pc:min-[1500px]:grid pc:min-[1500px]:grid-cols-2 pc:min-[1500px]:gap-2 pc:min-[1500px]:space-y-0">{rows.map((x) => <HistoryRow key={x.id} s={x} data={data} />)}</ul>
        </section>
      ))}
      <div ref={endRef} />
      </div>
      </div>
      </>}
    </div>
  );
}
