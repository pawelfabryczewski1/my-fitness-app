import { useMemo, useState } from 'react';
import { savedWeeksRepo } from '../../data/plannerRepo';
import { useSavedWeeks } from '../../data/hooks';
import { plusDays } from '../../domain/calendar/time';
import { alternatives, applySavedWeek, copyWeek, previewChanges, weekItems, withIds, type PlanOp } from '../../domain/planner/changes';
import { goalState } from '../../domain/planner/stats';
import type { SavedWeek } from '../../domain/planner/types';
import { t } from '../../i18n/en';
import { planLen } from '../../i18n/planner.en';
import { toast } from '../../state/toastStore';
import { ConfirmDialog, Sheet } from '../../ui/Sheet';
import { Stepper } from '../../ui/Stepper';
import { fmtDay } from '../calendar/calendarUI';
import { choice, field, Labeled, primary } from './fields';
import { applyOps, openPlanner, when, type Plan } from './plannerUI';

const tp = t.planner;
const tc = tp.copy;
export const weekLabel = (start: string) => `${fmtDay(start, { day: 'numeric', month: 'short' })} – ${fmtDay(plusDays(start, 6), { day: 'numeric', month: 'short' })}`;
const dayTime = (s: string) => { const [d, time] = s.split('T'); return `${fmtDay(d)}, ${time ?? t.calendar.anytime}`; };

/** A week, or a saved one, into another: every workout with its new day, what is in the way, and one Undo. */
export function CopySheet({ plan, week, saved, onClose }: { plan: Plan; week: string; saved?: SavedWeek; onClose: () => void }) {
  const { data, ctx } = plan;
  const source = plan.weekOf(week);
  const [target, setTarget] = useState(() => { const next = plusDays(saved ? plan.weekOf(data.today) : source, saved ? 0 : 7); return next < plan.weekOf(data.today) ? plan.weekOf(data.today) : next; });
  const [weeks, setWeeks] = useState(1);
  const [out, setOut] = useState<string[]>([]);
  const [moved, setMoved] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const rows = useMemo(() => (saved ? applySavedWeek(ctx, saved, target, weeks) : copyWeek(ctx, source, target)), [ctx, saved, target, weeks, source]);
  const usable = rows.filter((r) => !r.already && !r.past);
  const chosen = usable.filter((r) => !out.includes(r.key));
  const ops = useMemo(() => chosen.map((r): PlanOp => ({ ...r.op, id: `preview-${r.key}`, localStart: moved[r.key] ?? r.localStart })), [chosen, moved]);
  const end = plusDays(target, weeks * 7 - 1);
  const preview = useMemo(() => previewChanges(ctx, ops, { from: target, to: end }), [ctx, ops, target, end]);
  const result = new Map(preview.results.map((r, k) => [chosen[k].key, r]));
  const goal = weeks === 1 ? goalState(preview.after, data.cal.planner) : {};
  const starts = Array.from({ length: 4 }, (_, k) => plusDays(plan.weekOf(data.today), k * 7)).filter((d) => saved || d !== source);
  const reset = () => { setOut([]); setMoved({}); };
  const elsewhere = (key: string, seconds: number, at: string) => {
    const [date, time] = at.split('T');
    const [free] = alternatives(ctx, seconds, date, { count: 1, prefer: time, also: preview.rows });
    if (free) setMoved({ ...moved, [key]: `${free.date}T${free.time}` }); else toast(tp.noFree, { tone: 'error' });
  };
  const save = async () => { setBusy(true); const ok = await applyOps(ctx, withIds(ops.map((o) => ({ ...o, id: undefined } as PlanOp))), tp.addedMany(ops.length)); setBusy(false); if (ok) onClose(); };

  return (
    <Sheet title={saved ? tc.applyTitle(saved.name) : tc.title} onClose={onClose} footer={
      <div className="mb-3">
        {!preview.ok && <p role="alert" className="mb-2 text-[15px] font-semibold text-ready">{tc.solve}</p>}
        <button type="button" disabled={!ops.length || !preview.ok || busy} onClick={save} className={primary}>{tc.add(ops.length)}</button>
      </div>
    }>
      <div className="space-y-3 pb-4">
        {!saved && <p className="font-semibold">{tc.from(weekLabel(source))}</p>}
        <fieldset>
          <legend className="mb-1 text-sm font-semibold text-muted">{tc.to}</legend>
          <div className="grid grid-cols-2 gap-2 min-[480px]:grid-cols-4">{starts.map((d) => <button key={d} type="button" aria-pressed={target === d} onClick={() => { setTarget(d); reset(); }} className={`${choice(target === d)} text-[15px] tabular-nums`}>{weekLabel(d)}</button>)}</div>
          <input type="date" aria-label={tc.to} value={target} onChange={(e) => { if (e.target.value) { setTarget(plan.weekOf(e.target.value)); reset(); } }} className={`${field} mt-2`} />
        </fieldset>
        {saved && <Stepper label={tc.weeks} value={weeks} min={1} max={8} onChange={(n) => { setWeeks(n); reset(); }} />}
        {!rows.length && <p className="rounded-2xl bg-surface-2 p-4 text-muted">{tc.empty}</p>}
        <ul className="space-y-2">
          {rows.map((r) => {
            const on = chosen.includes(r);
            const res = result.get(r.key);
            const c = ctx.circuits.get(r.op.workoutId);
            const off = r.already ? tc.already : r.past ? tc.pastDay : undefined;
            const at = moved[r.key] ?? r.localStart;
            return (
              <li key={r.key} className={`rounded-2xl border p-3 ${res?.problem ? 'border-ready/60 bg-ready/10' : 'border-line'}`}>
                <label className="flex items-center gap-3">
                  <input type="checkbox" checked={on} disabled={!!off} onChange={() => setOut(on ? [...out, r.key] : out.filter((x) => x !== r.key))} className="size-6 shrink-0 accent-[var(--color-accent)]" />
                  <span className={`min-w-0 flex-1 ${off ? 'text-muted' : ''}`}><span className="block font-semibold">{r.name}</span><span className="block text-[15px] text-muted tabular-nums">{dayTime(at)}{r.op.durationMin ? ` · ${t.calendar.min(r.op.durationMin)}` : ''}</span></span>
                  {off && <span className="shrink-0 text-sm font-semibold text-muted">{off}</span>}
                </label>
                {res?.problem && (
                  <div className="mt-2">
                    <p className="text-[15px]">{res.with ? tc.conflict(res.with.name, when(res.with)) : tc.gone}</p>
                    <div className="mt-2 grid grid-cols-2 gap-2">{res.with && c && <button type="button" onClick={() => elsewhere(r.key, r.op.durationMin! * 60, at)} className={choice(false)}>{tc.other}</button>}<button type="button" onClick={() => setOut([...out, r.key])} className={choice(false)}>{tc.omit}</button></div>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
        {rows.length > 0 && <p role="status" className="font-semibold">{tc.delta(planLen(preview.before.sec), planLen(preview.after.sec))}{goal.minutes?.left ? ` · ${tc.goal(planLen(goal.minutes.left * 60))}` : ''}</p>}
        <p className="text-[13px] text-muted">{tc.note}</p>
      </div>
    </Sheet>
  );
}

/** Weeks you keep to use again. */
export function SavedWeeksSheet({ plan, week, onClose }: { plan: Plan; week: string; onClose: () => void }) {
  const list = useSavedWeeks();
  const [name, setName] = useState('');
  const [remove, setRemove] = useState<SavedWeek>();
  const start = plan.weekOf(week);
  const items = weekItems(plan.ctx, start);
  const save = async () => { await savedWeeksRepo.save(name, items); toast(tc.savedToast(name.trim())); setName(''); };
  return (
    <Sheet title={tc.savedTitle} onClose={onClose}>
      <div className="space-y-4 pb-6">
        <ul className="space-y-2">
          {(list ?? []).map((w) => (
            <li key={w.id} className="flex items-center gap-2 rounded-2xl border border-line p-3">
              <span className="min-w-0 flex-1"><span className="block truncate font-semibold">{w.name}</span><span className="block text-sm text-muted">{tc.count(w.items.length, planLen(w.items.reduce((n, i) => n + i.durationMin * 60, 0)))}</span></span>
              <button type="button" onClick={() => openPlanner({ is: 'copy', week: start, saved: w })} aria-label={`${tc.use}: ${w.name}`} className="min-h-11 rounded-xl bg-accent px-4 font-semibold text-on-accent">{tc.use}</button>
              <button type="button" onClick={() => setRemove(w)} aria-label={`${tc.delete}: ${w.name}`} className="min-h-11 rounded-xl bg-surface-2 px-3 font-semibold text-danger">{tc.delete}</button>
            </li>
          ))}
          {list && !list.length && <li className="rounded-2xl bg-surface-2 p-4 text-muted">{tc.savedEmpty}</li>}
        </ul>
        <form className="space-y-2 border-t border-line pt-4" onSubmit={(e) => { e.preventDefault(); if (name.trim() && items.length) void save(); }}>
          <p className="font-semibold">{tc.from(weekLabel(start))}: {items.length}</p>
          <Labeled name={tc.name}><input value={name} maxLength={60} onChange={(e) => setName(e.target.value)} placeholder={tc.namePlaceholder} className={field} /></Labeled>
          <button disabled={!name.trim() || !items.length} className={primary}>{tc.save}</button>
        </form>
      </div>
      {remove && <ConfirmDialog title={tc.deleteTitle(remove.name)} body={tc.deleteBody} confirmLabel={tc.delete} onCancel={() => setRemove(undefined)} onConfirm={() => { const w = remove; setRemove(undefined); void savedWeeksRepo.remove(w.id).then(() => toast(tc.deletedToast(w.name), { action: { label: t.ui.undo, run: () => savedWeeksRepo.restore(w.id) } })); }} />}
    </Sheet>
  );
}
