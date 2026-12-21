import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useSessions } from '../../data/hooks';
import { dayKey, monthGrid, totals, weekStart, weekStreak, completed } from '../../domain/history/stats';
import { formatDuration } from '../../domain/summary/summary';
import type { WorkoutSession } from '../../domain/types';
import { t } from '../../i18n/en';
import { RecordsView } from './RecordsView';

const dateFmt = new Intl.DateTimeFormat('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
const monthFmt = new Intl.DateTimeFormat('en-GB', { month: 'long', year: 'numeric' });
const WEEKDAYS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

export function Stat({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="rounded-2xl bg-surface p-3">
      <div className="text-xs font-semibold uppercase tracking-wide text-muted">{label}</div>
      <div className="mt-1 text-lg font-bold leading-tight">{value}</div>
      {sub && <div className="text-sm text-muted">{sub}</div>}
    </div>
  );
}

export function HistoryPage() {
  const sessions = useSessions();
  const now = Date.now();
  // In the address, so Back from an exercise returns to the records.
  const [params, setParams] = useSearchParams();
  const records = params.get('view') === 'records';
  const [cursor, setCursor] = useState(() => { const d = new Date(); return { y: d.getFullYear(), m: d.getMonth() }; });
  const [selectedDay, setSelectedDay] = useState<string | null>(null);

  const byDay = useMemo(() => {
    const m = new Map<string, WorkoutSession[]>();
    for (const s of sessions ?? []) { const k = dayKey(s.startedAt); m.set(k, [...(m.get(k) ?? []), s]); }
    return m;
  }, [sessions]);

  if (!sessions) return <div className="p-6 text-muted">…</div>;
  const week = totals(sessions, weekStart(now));
  const monthStart = new Date(new Date(now).getFullYear(), new Date(now).getMonth(), 1).getTime();
  const month = totals(sessions, monthStart);
  const streak = weekStreak(sessions, now);
  const grid = monthGrid(cursor.y, cursor.m);
  const todayKey = dayKey(now);
  const shift = (d: number) => setCursor(({ y, m }) => { const n = new Date(y, m + d, 1); return { y: n.getFullYear(), m: n.getMonth() }; });
  const list = selectedDay ? byDay.get(selectedDay) ?? [] : sessions;

  return (
    <div className="h-full overflow-y-auto pb-8">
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

      {records ? <RecordsView sessions={sessions} /> : <>
      <div className="grid grid-cols-3 gap-2 px-4">
        <Stat label={t.history.thisWeek} value={t.history.workouts(week.workouts)} sub={t.history.minutes(week.activeMin)} />
        <Stat label={t.history.streak} value={t.history.weeks(streak)} sub={streak > 0 ? '🔥' : undefined} />
        <Stat label={t.history.thisMonth} value={t.history.workouts(month.workouts)} sub={month.volumeKg ? `${month.volumeKg.toLocaleString('en-GB')} kg` : t.history.minutes(month.activeMin)} />
      </div>

      <div className="lg:grid lg:grid-cols-[26rem_minmax(0,1fr)] lg:items-start">
      <section className="mx-4 mt-4 rounded-2xl bg-surface p-3 md:max-w-md">
        <div className="flex items-center justify-between">
          <button onClick={() => shift(-1)} className="min-h-11 min-w-11 text-2xl text-muted" aria-label={t.history.prevMonth}>‹</button>
          <div className="font-semibold">{monthFmt.format(new Date(cursor.y, cursor.m, 1))}</div>
          <button onClick={() => shift(1)} className="min-h-11 min-w-11 text-2xl text-muted" aria-label={t.history.nextMonth}>›</button>
        </div>
        <div className="mt-1 grid grid-cols-7 text-center text-xs text-muted">{WEEKDAYS.map((d, i) => <div key={i}>{d}</div>)}</div>
        <div className="mt-1 grid grid-cols-7 gap-1">
          {grid.map((d, i) => {
            if (!d) return <div key={i} />;
            const k = dayKey(new Date(cursor.y, cursor.m, d).getTime());
            const n = byDay.get(k)?.length ?? 0;
            const sel = selectedDay === k;
            return (
              <button key={i} onClick={() => setSelectedDay(sel || !n ? null : k)}
                className={`flex aspect-square flex-col items-center justify-center rounded-lg text-sm ${n ? 'bg-done/20 font-bold text-done' : 'text-muted'} ${sel ? 'ring-2 ring-accent' : ''} ${k === todayKey ? 'outline outline-1 outline-line' : ''}`}
                aria-label={`${d}${n ? `, ${t.history.workouts(n)}` : ''}`}>
                {d}
                {n > 0 && <span className="mt-0.5 size-1.5 rounded-full bg-done" />}
              </button>
            );
          })}
        </div>
      </section>

      <div>
      {sessions.length === 0 && <p className="px-4 pt-6 text-muted">{t.history.empty}</p>}
      <ul className="mt-4 space-y-2 px-4">
        {list.map((s) => (
          <li key={s.id}>
            <Link to={`/history/${s.id}`} className="flex min-h-16 items-center gap-3 rounded-2xl bg-surface p-3">
              <div className="min-w-0 flex-1">
                <div className="truncate text-[17px] font-semibold">{s.circuitSnapshot?.name ?? '—'}</div>
                <div className="truncate text-sm text-muted">
                  {dateFmt.format(s.startedAt)} · {formatDuration(s.activeDurationMs / 1000)} · {t.history.sets(completed(s.sets).length)}
                  {s.endedEarly ? ` · ${t.history.endedEarly}` : ''}
                </div>
              </div>
              {s.rpe && <span className="rounded-lg bg-surface-2 px-2 py-1 text-sm font-semibold">RPE {s.rpe}</span>}
              <span className="text-muted">›</span>
            </Link>
          </li>
        ))}
      </ul>
      </div>
      </div>
      </>}
    </div>
  );
}
