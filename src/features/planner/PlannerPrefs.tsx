import { Link } from 'react-router-dom';
import { updatePlanner } from '../../data/plannerRepo';
import type { PlannerSettings, TrainingWindow } from '../../domain/planner/types';
import type { CalendarSettings } from '../../domain/types';
import { t } from '../../i18n/en';
import { Sheet } from '../../ui/Sheet';
import { Stepper } from '../../ui/Stepper';
import { choice, field, Toggle } from './fields';
import { loadLevelsOn } from './flag';
import { openPlanner } from './plannerUI';

const tr = t.planner.prefs;
/** How your week works: first day, training hours, targets and the usual time around commitments. Also in Settings → Calendar. */
export function PlannerPrefs({ cal }: { cal: CalendarSettings }) {
  const p = cal.planner ?? {};
  const set = (x: Partial<PlannerSettings>) => void updatePlanner(() => x);
  const windows = p.windows ?? [];
  const put = (k: number, w: TrainingWindow | undefined) => set({ windows: w ? windows.map((x, i) => (i === k ? w : x)) : windows.filter((_, i) => i !== k) });
  const heading = 'text-[17px] font-semibold';
  return (
    <div className="space-y-6">
      {loadLevelsOn() && <div className="grid gap-2 min-[420px]:grid-cols-2">{([['levels', t.planner.v2.levels.settingsSheet.title], ['targets', t.planner.v2.levels.targetsSheet.title]] as const).map(([is, name]) => <button key={is} type="button" onClick={() => openPlanner({ is })} className="flex min-h-12 items-center justify-between rounded-xl bg-surface-2 px-4 text-left font-semibold">{name}<span aria-hidden>›</span></button>)}</div>}
      <fieldset><legend className={`${heading} mb-2`}>{tr.weekStart}</legend><div className="grid grid-cols-2 gap-2">{([0, 6] as const).map((d) => <button key={d} type="button" aria-pressed={(p.weekStart ?? 0) === d} onClick={() => set({ weekStart: d })} className={choice((p.weekStart ?? 0) === d)}>{d ? tr.sunday : tr.monday}</button>)}</div></fieldset>
      <section aria-label={tr.windows}>
        <h3 className={heading}>{tr.windows}</h3>
        <p className="mb-2 text-sm text-muted">{windows.some((w) => !w.date) ? tr.windowsHelp : `${tr.windowsDefault} ${tr.windowsHelp}`}</p>
        <ul className="space-y-2">
          {windows.map((w, k) => (
            <li key={k} className="rounded-2xl border border-line p-3">
              {w.date !== undefined ? <input type="date" aria-label={tr.addDate} value={w.date} onChange={(e) => put(k, { ...w, date: e.target.value })} className={`${field} mb-2`} /> : (
                <div className="mb-2 grid grid-cols-7 gap-1">{t.calendar.weekdaysShort.map((d, i) => { const on = !!w.days?.includes(i); return <button key={d} type="button" aria-pressed={on} onClick={() => put(k, { ...w, days: on ? w.days!.filter((x) => x !== i) : [...(w.days ?? []), i].sort() })} className={`min-h-11 rounded-lg text-[13px] font-semibold ${on ? 'bg-accent text-on-accent' : 'bg-surface-2'}`}>{d}</button>; })}</div>
              )}
              <div className="grid grid-cols-[1fr_1fr_auto] items-center gap-2">
                <input type="time" aria-label={tr.from} value={w.from} onChange={(e) => e.target.value && put(k, { ...w, from: e.target.value })} className={field} /><input type="time" aria-label={tr.to} value={w.to} onChange={(e) => e.target.value && put(k, { ...w, to: e.target.value })} className={field} />
                <button type="button" onClick={() => put(k, undefined)} aria-label={tr.removeWindow} className="size-12 rounded-xl bg-surface-2 text-xl text-muted">✕</button>
              </div>
              {w.date !== undefined && <p className="mt-1 text-[13px] text-muted">{tr.noTraining}</p>}
            </li>
          ))}
        </ul>
        <div className="mt-2 grid grid-cols-2 gap-2">
          <button type="button" onClick={() => set({ started: true, windows: [...windows, { days: windows.some((w) => !w.date) ? [5, 6] : [0, 1, 2, 3, 4], from: '17:00', to: '21:00' }] })} className={choice(false)}>+ {tr.addWindow}</button>
          <button type="button" onClick={() => set({ windows: [...windows, { date: new Intl.DateTimeFormat('en-CA', { timeZone: cal.timeZone }).format(Date.now()), from: '09:00', to: '12:00' }] })} className={choice(false)}>+ {tr.addDate}</button>
        </div>
      </section>
      <section aria-label={tr.goals} className="space-y-2">
        <h3 className={heading}>{tr.goals}</h3>
        <Stepper label={tr.goalMinutes} value={p.goalMinutes ?? 0} min={0} max={1500} step={15} format={(n) => (n ? String(n) : tr.off)} onChange={(n) => set({ goalMinutes: n || undefined })} />
        <Stepper label={tr.goalWorkouts} value={p.goalWorkouts ?? 0} min={0} max={21} format={(n) => (n ? String(n) : tr.off)} onChange={(n) => set({ goalWorkouts: n || undefined })} />
        {!!p.goalMinutes && <Toggle name={tr.goalExternal} checked={!!p.goalExternal} onChange={(goalExternal) => set({ goalExternal })} />}
      </section>
      <section aria-label={tr.buffers} className="space-y-2">
        <h3 className={heading}>{tr.buffers}</h3>
        <Stepper label={tr.before} value={p.beforeMin ?? 0} min={0} max={120} step={5} onChange={(beforeMin) => set({ beforeMin })} />
        <Stepper label={tr.after} value={p.afterMin ?? 0} min={0} max={120} step={5} onChange={(afterMin) => set({ afterMin })} />
      </section>
    </div>
  );
}

export function PrefsSheet({ cal, onClose }: { cal: CalendarSettings; onClose: () => void }) {
  return (
    <Sheet title={t.planner.settings} onClose={onClose} footer={<button type="button" onClick={onClose} className="mb-3 min-h-14 w-full rounded-2xl bg-accent text-lg font-bold text-on-accent">{tr.done}</button>}>
      <PlannerPrefs cal={cal} />
      <div className="mt-6 mb-4 grid gap-2">{[tr.zone, tr.equipment].map((x) => <Link key={x} to="/settings" onClick={onClose} className="flex min-h-12 items-center justify-between rounded-xl bg-surface-2 px-4 font-semibold">{x}<span aria-hidden>›</span></Link>)}</div>
    </Sheet>
  );
}
