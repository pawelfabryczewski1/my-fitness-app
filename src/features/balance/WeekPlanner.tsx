import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { scheduleRepo } from '../../data/scheduleRepo';
import { db } from '../../data/db';
import { overlap, within } from '../../domain/balance/analysis';
import { toPercent } from '../../domain/balance/goals';
import { canDo, forAMoment, tooHard, type Candidate } from '../../domain/balance/recommend';
import { isEasy, mixTotal, planBalancedWeek, shortInWeek, takenOn, trainingDates, weekNotes, type PlanItem, type WeekInput, type WeekNote } from '../../domain/balance/week';
import { isRestDay } from '../../domain/calendar/day';
import { newEntry } from '../../domain/calendar/schedule';
import { hhmm, isTime, minutesOf, plusDays, weekdayOf } from '../../domain/calendar/time';
import { RED_FLAG_TEXT, safetyOf } from '../../domain/coach/rules';
import { t } from '../../i18n/en';
import { toast } from '../../state/toastStore';
import { Sheet, SheetButton } from '../../ui/Sheet';
import { fmtDay } from '../calendar/calendarUI';
import { ChipRow, primary, secondary } from '../coach/coachParts';
import { listOf } from '../coach/reasons';
import { GoalFields, TrainingFields, useProfile } from './GoalsView';
import { BackBar, box, H2, MixBars } from './parts';
import { usePlanStore } from './planStore';
import type { BalanceData } from './useBalance';

const tb = t.balance;
const RECENT_DAYS = 6;
const weekday = (d: string) => fmtDay(d, { weekday: 'long' });

/** A week that comes close to your target mix: suggested, changed by you, then put on the calendar. */
export function WeekPlanner({ b }: { b: BalanceData }) {
  const { data } = b;
  const { today, cal } = data;
  const [profile, change] = useProfile(b);
  const { from, items, shuffle, added, set, clear } = usePlanStore();
  const [start, setStart] = useState<'today' | 'monday'>('today');
  const [time, setTime] = useState(cal.defaultTime);
  const [extras, setExtras] = useState(true);
  const [open, setOpen] = useState(!items);
  const [picking, setPicking] = useState<{ date: string; item?: PlanItem }>();
  const [busy, setBusy] = useState(false);
  const monday = plusDays(today, 7 - weekdayOf(today));
  // A draft from an earlier day starts again: its first days would lie in the past.
  const live = from !== undefined && from >= today && items ? items : undefined;
  const byId = useMemo(() => new Map(b.candidates.map((x) => [x.c.id, x])), [b.candidates]);

  const inputFor = (first: string): WeekInput => {
    const dates = Array.from({ length: 7 }, (_, n) => plusDays(first, n));
    const on = (d: string) => takenOn(d, today, data.schedule, b.log, byId, data.exMap);
    // Rows this plan added itself are not "already there".
    const taken = new Map(dates.map((d) => [d, on(d)]).filter(([, list]) => list.length) as [string, ReturnType<typeof on>][]);
    return {
      dates, taken, candidates: b.candidates, goals: b.goals, profile, available: b.available, extras, hardBefore: on(plusDays(first, -1)).some((x) => x.hard),
      rest: new Set(dates.filter((d) => isRestDay(d, cal, data.schedule.filter((e) => !e.deletedAt && e.date === d)))),
      recent: new Set(within(b.rows, { from: plusDays(today, -RECENT_DAYS), to: today }).map((r) => r.s.circuitId)),
    };
  };
  const firstDay = start === 'today' ? today : monday;
  const input = inputFor(live ? from! : firstDay);
  const suggest = (n: number) => {
    const next = planBalancedWeek({ ...inputFor(firstDay), shuffle: n });
    set({ from: firstDay, items: next, shuffle: n, added: undefined });
    setOpen(!next.length);
  };

  if (safetyOf(profile).redFlag) return <><BackBar to="/balance" title={tb.planTitle} /><p className="mt-2 rounded-xl border border-danger/50 bg-danger/10 p-3">{RED_FLAG_TEXT}</p></>;

  const settings = (
    <section className={`${box} space-y-4`}>
      <GoalFields b={b} />
      <TrainingFields profile={profile} onChange={change} />
      <label className="flex min-h-12 items-center gap-3"><span className="min-w-0 flex-1 text-[15px] text-muted">{tb.startTime}</span>
        <input type="time" value={time} onChange={(e) => setTime(e.target.value)} className="h-12 min-w-0 appearance-none rounded-xl border border-line bg-bg px-3 text-base" /></label>
      <label className="flex min-h-11 items-center gap-3">
        <input type="checkbox" checked={extras} onChange={(e) => setExtras(e.target.checked)} className="size-6 shrink-0 accent-[var(--color-accent)]" />
        <span className="text-[15px]"><span className="font-semibold">{tb.extras}</span><span className="block text-sm text-muted">{tb.extrasHelp}</span></span>
      </label>
      <ChipRow label={tb.startOn} active={start} onPick={setStart} options={[{ key: 'today', label: tb.fromToday }, { key: 'monday', label: tb.fromMonday(fmtDay(monday, { day: 'numeric', month: 'short' })) }]} />
      <button type="button" disabled={!profile.freeDays.length} onClick={() => suggest(0)} className={primary}>{tb.suggest}</button>
    </section>
  );

  const of = (d: string) => (live ?? []).filter((i) => i.date === d).flatMap((item) => { const x = byId.get(item.workoutId); return x ? [{ item, x }] : []; });
  const mine = input.dates.flatMap(of);
  // Once added, the planned rows are on the calendar themselves and would count twice.
  const days = input.dates.map((date) => ({ date, taken: added ? [] : input.taken.get(date) ?? [], own: of(date) }));
  const shown = added ? input.dates.map((date) => ({ date, taken: input.taken.get(date) ?? [], own: [] as typeof mine })) : days;
  const all = shown.map((d) => ({ date: d.date, items: [...d.taken, ...d.own.map(({ x }) => ({ mix: x.mix, minutes: x.minutes, hard: !isEasy(x.mix) }))] }));
  const { share, minutes } = mixTotal(all.flatMap((d) => d.items));
  const notes = weekNotes(all, profile, input.hardBefore);
  const short = minutes ? shortInWeek(share, b.goals.targets) : [];

  const noteText = (n: WeekNote) => (n.kind === 'hardInRow' ? tb.notes.hardInRow(weekday(n.date), weekday(n.after)) : n.kind === 'manyHard' ? tb.notes.manyHard(n.days, n.max) : tb.notes.long(weekday(n.date), n.minutes, n.have));
  const save = async () => {
    setBusy(true);
    try {
      const rows = input.dates.flatMap((date) => {
        let at = isTime(time) ? minutesOf(time) : undefined;
        return of(date).map(({ x }) => {
          const startTime = at !== undefined && at < 24 * 60 ? hhmm(at) : undefined;
          if (at !== undefined) at += x.minutes;
          return newEntry({ workoutId: x.c.id, date, startTime, durationMin: Math.max(5, x.minutes), reminderOffsets: cal.defaultReminders, timeZone: cal.timeZone });
        });
      });
      await scheduleRepo.add(rows);
      const ids = rows.map((r) => r.id);
      set({ added: ids });
      const undo = async () => {
        // Only rows still open: one you have trained in the meantime stays.
        for (const r of await db.schedule.bulkGet(ids)) if (r && !r.deletedAt && r.status === 'planned') await scheduleRepo.remove(r, 'this');
        set({ added: undefined });
        toast(tb.undone);
      };
      toast(tb.added(rows.length), { action: { label: t.ui.undo, run: undo } });
    } finally { setBusy(false); }
  };
  const replace = (next: PlanItem[]) => set({ items: next });

  return (
    <div className="mx-auto max-w-5xl">
      <BackBar to="/balance" title={tb.planTitle} />
      <p className="mb-3 text-[15px] text-muted">{tb.planWeekText}</p>
      {!live ? settings : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] lg:items-start">
          <section className="min-w-0">
            <h2 className={H2}>{tb.yourWeek}</h2>
            {!added && !mine.length && <p className="mt-1 text-[15px]">{trainingDates(input).length ? tb.noPlan : tb.noOpenDays}</p>}
            {!added && mine.length > 0 && <p className="text-sm text-muted">{tb.weekHint}</p>}
            {added && <p role="status" className="mt-1 text-[15px]"><span className="font-semibold text-done">✓ {tb.added(added.length)}.</span> {tb.addedText}</p>}
            <ol className="mt-2 space-y-2">
              {shown.map((d) => (
                <li key={d.date} className="rounded-2xl bg-surface px-3 py-2">
                  <div className="flex min-h-11 items-center gap-2">
                    <h3 className="font-bold">{d.date === today ? `${t.nav.today}, ` : ''}{fmtDay(d.date)}</h3>
                    <span className="flex-1 text-sm text-muted">{!d.taken.length && !d.own.length && (input.rest.has(d.date) ? tb.rest : tb.free)}</span>
                    {!added && <button type="button" aria-haspopup="dialog" aria-label={tb.addOn(weekday(d.date))} onClick={() => setPicking({ date: d.date })} className="min-h-11 rounded-xl px-3 font-semibold text-accent">+ {tb.add}</button>}
                  </div>
                  <ul className="space-y-1.5">
                    {d.taken.map((x, n) => (
                      <li key={`${x.id}-${n}`} className="flex min-h-12 items-center gap-3 rounded-xl border border-line px-3 py-1.5">
                        <span className="min-w-0 flex-1"><span className="block font-semibold leading-tight">{x.name}</span><Facts x={x} /></span>
                        <span className={`shrink-0 text-sm ${x.done ? 'font-semibold text-done' : 'text-muted'}`}>{x.done ? `✓ ${tb.done}` : tb.onCalendar}</span>
                      </li>
                    ))}
                    {d.own.map(({ item, x }) => (
                      <li key={item.key}>
                        <button type="button" aria-haspopup="dialog" aria-label={tb.change(x.c.name)} onClick={() => setPicking({ date: d.date, item })} className="flex min-h-14 w-full items-center gap-3 rounded-xl bg-surface-2 px-3 py-1.5 text-left">
                          <span className="min-w-0 flex-1"><span className="block font-semibold leading-tight">{x.c.name}</span><Facts x={{ mix: x.mix, minutes: x.minutes, hard: !isEasy(x.mix) }} /></span>
                          <span aria-hidden className="text-xl text-muted">⋯</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                </li>
              ))}
            </ol>
          </section>
          <div className="min-w-0 space-y-3 lg:sticky lg:top-2">
            <section className={box}>
              <h2 className={H2}>{tb.planMix}</h2>
              <p className="mb-2 text-sm text-muted">{tb.planMixHelp}</p>
              <MixBars now={toPercent(share)} target={toPercent(b.goals.targets)} />
              {(notes.length > 0 || short.length > 0) && (
                <ul className="mt-3 space-y-1.5 text-[15px]">
                  {notes.map((n) => <li key={noteText(n)} className="flex gap-2"><span aria-hidden className="font-bold text-ready">!</span>{noteText(n)}</li>)}
                  {short.length > 0 && <li className="text-muted">{tb.short(listOf(short.map(tb.low), 'disjunction'))}</li>}
                </ul>
              )}
            </section>
            {added ? (
              <>
                <Link to="/calendar" className="flex min-h-14 items-center justify-center rounded-2xl bg-accent px-3 text-lg font-bold text-on-accent">{tb.openCalendar}</Link>
                <button type="button" onClick={() => { clear(); setOpen(true); }} className={secondary}>{tb.newWeek}</button>
              </>
            ) : (
              <>
                {mine.length > 0 && <button type="button" disabled={busy} onClick={() => void save()} className={primary}>{tb.toCalendar(mine.length)}</button>}
                {mine.length > 0 && <button type="button" onClick={() => suggest(shuffle + 1)} className={secondary}>{tb.another}</button>}
                <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="min-h-11 font-semibold text-accent">{tb.settings} <span aria-hidden>{open ? '▴' : '▾'}</span></button>
                {open && settings}
              </>
            )}
          </div>
        </div>
      )}
      {picking && live && <PickSheet b={b} minutes={profile.sessionMinutes} profile={profile} input={input} items={live} at={picking} byId={byId} onClose={() => setPicking(undefined)} onChange={(next) => { replace(next); setPicking(undefined); }} />}
    </div>
  );
}

const Facts = ({ x }: { x: { mix?: Candidate['mix']; minutes: number; hard: boolean } }) => (
  <span className="block text-sm text-muted">{x.mix ? `${tb.areas[x.mix.main]} · ` : ''}{t.history.minutes(x.minutes)} · {x.hard ? tb.hard : tb.easy}</span>
);

const MAX_OPTIONS = 12;
/** Swap, move or remove a planned workout, or add one to a day. */
function PickSheet({ b, minutes, profile, input, items, at, byId, onClose, onChange }: {
  b: BalanceData; minutes: number; profile: BalanceData['profile']; input: WeekInput; items: PlanItem[]; at: { date: string; item?: PlanItem }; byId: Map<string, Candidate>; onClose: () => void; onChange: (items: PlanItem[]) => void;
}) {
  const { item, date } = at;
  const current = item && byId.get(item.workoutId);
  const [all, setAll] = useState(false);
  const options = useMemo(() => {
    const others = items.filter((i) => i.key !== item?.key);
    const used = new Set(others.map((i) => i.workoutId));
    const rest = [...[...input.taken.values()].flat(), ...others.flatMap((i) => byId.get(i.workoutId) ?? [])];
    const value = (x: Candidate) => overlap(mixTotal([...rest, x]).share, b.goals.targets);
    return b.candidates.filter((x) => x.c.id !== item?.workoutId && !used.has(x.c.id) && !forAMoment(x.c) && canDo(x, b.available, minutes) && !tooHard(x, profile))
      .map((x) => ({ x, v: value(x) })).sort((p, q) => q.v - p.v || p.x.c.name.localeCompare(q.x.c.name)).map((p) => p.x);
  }, [b, byId, input.taken, item, items, minutes, profile]);
  const put = (x: Candidate) => onChange(item ? items.map((i) => (i.key === item.key ? { ...i, workoutId: x.c.id } : i)) : [...items, { key: `${date}-${x.c.id}-${items.length}`, date, workoutId: x.c.id }]);
  return (
    <Sheet title={current ? current.c.name : tb.addOn(weekday(date))} onClose={onClose}>
      {item && current && (
        <>
          <Link to={`/circuits/${current.c.id}`} className="mb-2 flex min-h-14 items-center rounded-2xl bg-surface-2 px-4 text-[17px] font-medium">{tb.lookAt}</Link>
          <SheetButton danger onClick={() => onChange(items.filter((i) => i.key !== item.key))}>{tb.remove}</SheetButton>
          <div role="group" aria-label={tb.move} className="mb-4">
            <h3 className="mb-1 text-sm font-semibold text-muted">{tb.move}</h3>
            <div className="grid grid-cols-7 gap-1">
              {input.dates.map((d) => <button key={d} type="button" aria-pressed={d === item.date} aria-label={fmtDay(d)} onClick={() => onChange(items.map((i) => (i.key === item.key ? { ...i, date: d } : i)))}
                className={`min-h-12 rounded-lg text-sm leading-tight font-semibold ${d === item.date ? 'bg-accent text-on-accent' : 'bg-surface-2'}`}>{fmtDay(d, { weekday: 'short' })}<span className="block font-normal">{fmtDay(d, { day: 'numeric' })}</span></button>)}
            </div>
          </div>
          <h3 className="text-sm font-semibold text-muted">{tb.swap}</h3>
        </>
      )}
      <p className="mb-2 text-sm text-muted">{options.length ? tb.fitsFirst : tb.noFit}</p>
      <ul className="pb-3">
        {options.slice(0, all ? undefined : MAX_OPTIONS).map((x) => (
          <li key={x.c.id}><SheetButton onClick={() => put(x)}><span className="min-w-0 py-1.5"><span className="block font-semibold leading-tight">{x.c.name}</span><Facts x={{ mix: x.mix, minutes: x.minutes, hard: !isEasy(x.mix) }} /></span></SheetButton></li>
        ))}
        {!all && options.length > MAX_OPTIONS && <li><button type="button" onClick={() => setAll(true)} className="min-h-12 w-full font-semibold text-accent">{t.muscles.showMore(options.length - MAX_OPTIONS)}</button></li>}
      </ul>
    </Sheet>
  );
}
