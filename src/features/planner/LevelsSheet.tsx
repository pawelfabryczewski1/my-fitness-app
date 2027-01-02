// Your own scale: one solid training, where the levels of a training or a day begin, and what follows from it for a week and a month.
import { useState } from 'react';
import { updatePlanner } from '../../data/plannerRepo';
import { dateIn } from '../../domain/calendar/time';
import { scaleError, scaleOf, START, STEP_EFFORT, STEPS, withChange } from '../../domain/planner/levels';
import type { LoadScale } from '../../domain/planner/types';
import type { CalendarSettings } from '../../domain/types';
import { t } from '../../i18n/en';
import { toast } from '../../state/toastStore';
import { ConfirmDialog, Sheet } from '../../ui/Sheet';
import { Stepper } from '../../ui/Stepper';
import { field, primary } from './fields';
import { LevelBars } from './Levels';

const ts = t.planner.v2.levels.settingsSheet;
const tv = t.planner.v2.levels;
const box = 'space-y-3 rounded-2xl border border-line p-3';
const now = (cal: CalendarSettings) => dateIn(Date.now(), cal.timeZone);
/** The version in force today. */
const current = <T,>(list: { from: string; v: T }[] | undefined) => [...(list ?? [])].sort((a, b) => a.from.localeCompare(b.from)).at(-1)?.v;
const whole = (s: string) => { const n = Number.parseInt(s.replace(/\D/g, ''), 10); return Number.isFinite(n) ? Math.min(n, 99_999) : undefined; };

export function LoadLevelsSheet({ cal, onClose, onTargets }: { cal: CalendarSettings; onClose: () => void; onTargets?: () => void }) {
  const [s, setS] = useState<LoadScale>(() => current(cal.planner?.load?.scales) ?? {});
  const [ask, setAsk] = useState(false);
  const x = scaleOf(s);
  const error = scaleError(x);
  const put = (of: 'day' | 'week' | 'month', k: (typeof STEPS)[number], n: number | undefined) => setS((was) => { const own = { ...was[of], [k]: n }; if (n === undefined) delete own[k]; return { ...was, [of]: Object.keys(own).length ? own : undefined }; });
  const save = async (v: LoadScale) => {
    await updatePlanner((p) => ({ load: { ...p.load, scales: withChange(p.load?.scales, now(cal), v, p.weekStart) } }));
    toast(ts.saved);
    onClose();
  };
  const why = !error ? undefined : error.kind === 'productive' ? ts.errors.productive : error.step === 'medium' ? ts.errors.positive : ts.errors.order(ts.errors.of[error.of], tv.names[error.step], tv.names[error.step === 'high' ? 'medium' : 'high']);
  const line = (name: string, help: string) => <span className="min-w-0 flex-1"><span className="block font-semibold">{name}</span><span className="block text-sm text-muted">{help}</span></span>;
  return (
    <Sheet title={ts.title} onClose={onClose} footer={<div className="mb-3">{why && <p role="alert" className="mb-2 font-semibold text-danger">{why}</p>}<button type="button" disabled={!!error} onClick={() => void save(s)} className={primary}>{ts.save}</button></div>}>
      <div className="space-y-3 pb-4">
        <p className="text-muted">{ts.intro} {ts.from_}</p>
        <section aria-label={ts.solid} className={box}>
          <h3 className="text-[17px] font-bold">{ts.solid}</h3>
          <div className="flex items-center gap-2">{line(ts.whole, ts.wholeHelp)}<Stepper compact label={ts.whole} value={x.whole} min={5} max={300} step={5} format={(n) => `${n} min`} onChange={(n) => setS({ ...s, whole: n === START.whole ? undefined : n })} /></div>
          <div className="flex items-center gap-2">{line(ts.productive, ts.productiveHelp)}<Stepper compact label={ts.productive} value={x.productive} min={5} max={300} step={5} format={(n) => `${n} min`} onChange={(n) => setS({ ...s, productive: n === START.productive ? undefined : n })} /></div>
          <p className="text-sm text-muted">{ts.share(Math.round((x.productive / x.whole) * 100))}</p>
        </section>
        <section aria-label={ts.day} className={box}>
          <h3 className="text-[17px] font-bold">{ts.day}</h3>
          {STEPS.map((k) => {
            const own = s.day?.[k] !== undefined;
            return (
              <div key={k} className="flex items-center gap-2">
                <span className="min-w-0 flex-1"><span className="flex items-center gap-2 font-semibold"><LevelBars level={k} />{tv.names[k]}</span>{own ? <span className="block text-sm text-muted">{ts.typed} · <button type="button" aria-label={`${ts.again}: ${tv.names[k]}`} onClick={() => put('day', k, undefined)} className="min-h-11 font-semibold text-accent">{ts.again}</button></span> : <span className="block text-sm text-muted">{ts.at(x.productive, STEP_EFFORT[k])}</span>}</span>
                <NumberField label={`${ts.day}: ${tv.names[k]} (AU)`} value={x.day[k]} own={own} onChange={(n) => put('day', k, n)} className="w-28!" />
              </div>
            );
          })}
          <p className="text-sm text-muted">{ts.low} {ts.typeHelp}</p>
        </section>
        <section aria-label={ts.weekMonth} className={box}>
          <h3 className="text-[17px] font-bold">{ts.weekMonth}</h3>
          <div className="flex items-center gap-2">{line(ts.days, ts.daysHelp)}<Stepper compact label={ts.days} value={x.days} min={1} max={7} onChange={(n) => setS({ ...s, days: n === START.days ? undefined : n })} /></div>
          <div className="grid grid-cols-[minmax(0,1fr)_6.25rem_6.25rem] items-center gap-2">
            <span className="text-sm font-semibold text-muted">{ts.from}</span><span className="text-sm font-semibold text-muted">{ts.week}</span><span className="text-sm font-semibold text-muted">{ts.month}</span>
            {STEPS.map((k) => (
              <div key={k} className="contents"><span className="flex min-w-0 items-center gap-1.5 font-semibold"><LevelBars level={k} /><span className="min-w-0">{tv.names[k]}</span></span>{(['week', 'month'] as const).map((of) => <NumberField key={of} label={`${ts[of]}: ${tv.names[k]} (AU)`} value={x[of][k]} own={s[of]?.[k] !== undefined} onChange={(n) => put(of, k, n)} />)}</div>
            ))}
          </div>
          {(s.week || s.month) && <button type="button" onClick={() => setS({ ...s, week: undefined, month: undefined })} className="min-h-11 font-semibold text-accent">{ts.again}</button>}
        </section>
        <button type="button" onClick={() => setAsk(true)} className="min-h-12 w-full rounded-2xl bg-surface-2 px-4 font-semibold">{ts.reset}</button>
        {onTargets && <button type="button" onClick={onTargets} className="flex min-h-12 w-full items-center justify-between rounded-2xl bg-surface-2 px-4 font-semibold">{t.planner.v2.levels.targetsSheet.title}<span aria-hidden>›</span></button>}
        <p className="text-sm text-muted">{ts.note}</p>
      </div>
      {ask && <ConfirmDialog title={ts.resetTitle} body={ts.resetBody} confirmLabel={ts.reset} onCancel={() => setAsk(false)} onConfirm={() => { setAsk(false); setS({}); }} />}
    </Sheet>
  );
}

/** A whole number you may type over. Bold and framed once it is your own; empty = worked out again. */
export function NumberField({ label, value, own, onChange, className = '', placeholder }: { label: string; value: number | undefined; own?: boolean; onChange: (n: number | undefined) => void; className?: string; placeholder?: string }) {
  // While you type, what you typed; otherwise the number as it is now.
  const [text, setText] = useState<string>();
  return <input aria-label={label} inputMode="numeric" placeholder={placeholder} value={text ?? (value === undefined ? '' : String(Math.round(value)))} onFocus={(e) => e.target.select()} onBlur={() => setText(undefined)} onChange={(e) => { const s = e.target.value.replace(/\D/g, '').slice(0, 5); setText(s); onChange(whole(s)); }} className={`${field} px-2! text-right tabular-nums ${own ? 'border-accent! font-bold' : ''} ${className}`} />;
}
