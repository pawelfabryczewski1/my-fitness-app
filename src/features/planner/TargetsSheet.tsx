// What you want: load of a week and a month, days per level, and a level or rest for each weekday. All of it optional.
import { useState } from 'react';
import { updatePlanner } from '../../data/plannerRepo';
import { dateIn } from '../../domain/calendar/time';
import { hasTargets, leastOf, levelsAt, rangeOf, weekStartOf, withChange } from '../../domain/planner/levels';
import { LOAD_LEVELS, type LoadRange, type LoadSteps, type LoadTargets } from '../../domain/planner/types';
import type { CalendarSettings } from '../../domain/types';
import { t } from '../../i18n/en';
import { toast } from '../../state/toastStore';
import { Sheet } from '../../ui/Sheet';
import { Stepper } from '../../ui/Stepper';
import { choice, Labeled, primary } from './fields';
import { LevelBars } from './Levels';
import { NumberField } from './LevelsSheet';
import { weekRange } from './WeekSummary';

const tt = t.planner.v2.levels.targetsSheet;
const tv = t.planner.v2.levels;
const box = 'space-y-3 rounded-2xl border border-line p-3';
type Pick = LoadRange | 'rest' | 'follow' | undefined;

/** A level, a range of your own, or one of the other choices. */
function RangePicker({ name, value, steps, extra = [], onChange }: { name: string; value: Pick; steps: LoadSteps; extra?: { value: 'rest' | 'follow'; label: string; off?: boolean }[]; onChange: (x: Pick) => void }) {
  const level = typeof value === 'object' && 'level' in value ? value.level : undefined;
  const own = typeof value === 'object' && !('level' in value) ? value : undefined;
  return (
    <div role="group" aria-label={name} className="space-y-2">
      <div className="grid grid-cols-2 gap-2">
        <button type="button" aria-pressed={value === undefined} onClick={() => onChange(undefined)} className={choice(value === undefined)}>{tt.none}</button>
        {extra.map((x) => <button key={x.value} type="button" disabled={x.off} aria-pressed={value === x.value} onClick={() => onChange(x.value)} className={`${choice(value === x.value)} disabled:opacity-50`}>{x.label}</button>)}
        {LOAD_LEVELS.map((l) => <button key={l} type="button" aria-pressed={level === l} onClick={() => onChange({ level: l })} className={`${choice(level === l)} flex items-center justify-center gap-2`}><LevelBars level={l} plain />{tv.names[l]}</button>)}
        <button type="button" aria-pressed={!!own} onClick={() => onChange(own ?? { min: steps.medium, max: steps.high - 1 })} className={choice(!!own)}>{tt.range}</button>
      </div>
      {own && <div className="grid grid-cols-2 gap-2"><Labeled name={tt.min}><NumberField label={`${name}: ${tt.min}`} value={own.min || undefined} onChange={(n) => onChange({ ...own, min: n ?? 0 })} /></Labeled><Labeled name={tt.max}><NumberField label={`${name}: ${tt.max}`} value={own.max} placeholder={tt.noMax} onChange={(n) => onChange({ min: own.min, ...(n !== undefined && { max: n }) })} /></Labeled></div>}
    </div>
  );
}

export function LoadTargetsSheet({ cal, date, onClose }: { cal: CalendarSettings; date?: string; onClose: () => void }) {
  const p = cal.planner ?? {};
  const first = p.weekStart ?? 0;
  const today = dateIn(Date.now(), cal.timeZone);
  // What is over keeps the targets it had.
  const week = weekStartOf(date && date > today ? date : today, first);
  const general = [...(p.load?.targets ?? [])].sort((a, b) => a.from.localeCompare(b.from)).at(-1)?.v ?? {};
  const own = p.load?.weeks?.[week];
  const [x, setX] = useState<LoadTargets>(() => ({ ...(own ?? general), month: general.month }));
  const [only, setOnly] = useState(!!own);
  const [day, setDay] = useState<number>();
  const at = levelsAt(p);
  const scale = at.scale(week), month = at.monthScale(week);
  const set = (y: Partial<LoadTargets>) => setX((was) => ({ ...was, ...y }));
  const count = LOAD_LEVELS.reduce((n, l) => n + (x.days?.[l] ?? 0), 0);
  const ranges = [x.week, x.month, ...Object.values(x.weekdays ?? {})].filter((r): r is { min: number; max?: number } => typeof r === 'object' && !('level' in r));
  const error = count > 7 ? tt.errors.days : ranges.some((r) => !r.min) ? tt.errors.empty : ranges.some((r) => r.max !== undefined && r.max <= r.min) ? tt.errors.range : undefined;
  const followed = x.week && levelsAt({ weekStart: first, load: { ...p.load, targets: [{ from: '0000', v: { week: x.week, month: 'follow' } }] } }).month(week);
  const say = (r: LoadRange, s: LoadSteps) => tv.range(rangeOf(r, s));
  const clean = (y: LoadTargets): LoadTargets => {
    const days = Object.fromEntries(Object.entries(y.days ?? {}).filter(([, n]) => n));
    return { ...(y.week && { week: y.week }), ...(y.month && { month: y.month }), ...(Object.keys(days).length && { days }), ...(Object.keys(y.weekdays ?? {}).length && { weekdays: y.weekdays }) };
  };
  const save = async () => {
    const v = clean(x);
    await updatePlanner((was) => {
      const load = was.load ?? {};
      const weeks = { ...load.weeks };
      if (only) { const { month: _, ...mine } = v; weeks[week] = mine; return { load: { ...load, weeks } }; }
      delete weeks[week];
      return { load: { ...load, targets: withChange(load.targets, today, v, was.weekStart), weeks: Object.keys(weeks).length ? weeks : undefined } };
    });
    toast(tt.saved);
    onClose();
  };
  const goGeneral = async () => { await updatePlanner((was) => { const weeks = { ...was.load?.weeks }; delete weeks[week]; return { load: { ...was.load, weeks: Object.keys(weeks).length ? weeks : undefined } }; }); toast(tt.saved); onClose(); };
  const dayPick = day === undefined ? undefined : x.weekdays?.[day];
  const nameOf = (r: Pick) => (r === undefined ? tt.open : r === 'rest' ? tt.rest : typeof r === 'object' && 'level' in r ? tv.short[r.level] : typeof r === 'object' ? tt.range : '');
  // In the order of your week; the number stays 0 = Monday.
  const order = Array.from({ length: 7 }, (_, k) => (k + first) % 7);
  return (
    <Sheet title={tt.title} onClose={onClose} footer={<div className="mb-3">{error && <p role="alert" className="mb-2 font-semibold text-danger">{error}</p>}<button type="button" disabled={!!error} onClick={() => void save()} className={primary}>{tt.save}</button></div>}>
      <div className="space-y-3 pb-4">
        <p className="text-muted">{tt.intro} {tt.from_}</p>
        <div role="group" aria-label={tt.scope} className="grid grid-cols-2 gap-2">{([false, true] as const).map((v) => <button key={String(v)} type="button" aria-pressed={only === v} onClick={() => setOnly(v)} className={`${choice(only === v)} leading-tight`}>{v ? <>{tt.this}<span className="block text-[13px] font-normal">{weekRange(week)}</span></> : tt.every}</button>)}</div>
        {own && <p className="rounded-xl bg-surface-2 p-3 text-[15px]">{tt.own} {hasTargets(general) && <button type="button" onClick={() => void goGeneral()} className="min-h-11 font-semibold text-accent">{tt.general}</button>}</p>}
        <section aria-label={tt.week} className={box}>
          <h3 className="text-[17px] font-bold">{tt.week}</h3>
          <RangePicker name={tt.week} value={x.week} steps={scale.week} onChange={(r) => set({ week: typeof r === 'object' ? r : undefined, ...(r === undefined && x.month === 'follow' && { month: undefined }) })} />
          {x.week && <p role="status" className="font-semibold tabular-nums">{tt.isWeek(say(x.week, scale.week))}</p>}
        </section>
        <section aria-label={tt.days} className={box}>
          <h3 className="text-[17px] font-bold">{tt.days}</h3>
          {LOAD_LEVELS.map((l) => <div key={l} className="flex items-center gap-2"><span className="flex min-w-0 flex-1 items-center gap-2 font-semibold"><LevelBars level={l} />{tv.names[l]}</span><Stepper compact label={`${tt.days}: ${tv.names[l]}`} value={x.days?.[l] ?? 0} min={0} max={7} onChange={(n) => set({ days: { ...x.days, [l]: n } })} /></div>)}
          {count > 0 && <p role="status" className="text-[15px] text-muted">{leastOf(x.days, scale.day) ? tt.daysSum(count, tv.au(leastOf(x.days, scale.day))) : tt.daysLow(count)}</p>}
        </section>
        <section aria-label={tt.weekdays} className={box}>
          <h3 className="text-[17px] font-bold">{tt.weekdays}</h3>
          <div className="grid grid-cols-7 gap-1">{order.map((d) => { const r = x.weekdays?.[d]; return (
            <button key={d} type="button" aria-expanded={day === d} aria-label={`${t.calendar.weekdaysShort[d]}: ${nameOf(r)}`} onClick={() => setDay(day === d ? undefined : d)} className={`flex min-h-19 min-w-0 flex-col items-center gap-1 rounded-xl border-2 py-1.5 text-[12px] leading-tight ${day === d ? 'border-accent' : 'border-line'}`}>
              <span className="text-[13px] font-semibold">{t.calendar.weekdaysShort[d]}</span><span className="flex h-4 items-center">{r === 'rest' ? <span className="font-bold text-rest">☾</span> : typeof r === 'object' && 'level' in r ? <LevelBars level={r.level} /> : '–'}</span><span className="text-center">{nameOf(r)}</span>
            </button>
          ); })}</div>
          {day === undefined ? <p className="text-sm text-muted">{tt.weekdaysHelp}</p> : <>
            <RangePicker name={t.calendar.weekdaysShort[day]} value={dayPick} steps={scale.day} extra={[{ value: 'rest', label: tt.rest }]} onChange={(r) => { const w = { ...x.weekdays }; if (r === undefined || r === 'follow') delete w[day]; else w[day] = r; set({ weekdays: w }); }} />
            {typeof dayPick === 'object' && <p role="status" className="font-semibold tabular-nums">{say(dayPick, scale.day)}</p>}
          </>}
        </section>
        <section aria-label={tt.month} className={box}>
          <h3 className="text-[17px] font-bold">{tt.month}</h3>
          {only ? <p className="text-muted">{tt.monthOnly}</p> : <>
            <RangePicker name={tt.month} value={x.month} steps={month.month} extra={[{ value: 'follow', label: tt.follow, off: !x.week }]} onChange={(r) => set({ month: r === 'rest' ? undefined : r })} />
            {!x.week && <p className="text-sm text-muted">{tt.followNone}</p>}
            {x.month && <p role="status" className="font-semibold tabular-nums">{x.month === 'follow' ? followed && tt.isMonth(tv.range(followed)) : tt.isMonth(say(x.month, month.month))}</p>}
          </>}
        </section>
      </div>
    </Sheet>
  );
}
