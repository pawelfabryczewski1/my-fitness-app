import { useMemo, useState, type ReactNode } from 'react';
import { updatePlanner } from '../../data/plannerRepo';
import { plusDays } from '../../domain/calendar/time';
import { LEVELS } from '../../domain/circuit/profile';
import { TRAINING_TYPES, type TrainingType, type WeekPrefs, type WeekTarget } from '../../domain/planner/types';
import { hasPrefs, issuesOf, prefsOf, weekView } from '../../domain/planner/week';
import { t } from '../../i18n/en';
import { planLen } from '../../i18n/planner.en';
import { toast } from '../../state/toastStore';
import { Chip } from '../../ui/Chip';
import { Sheet } from '../../ui/Sheet';
import { Stepper } from '../../ui/Stepper';
import { useEquipmentMap } from '../workouts/WorkoutMeta';
import { choice, field, Labeled, primary, Toggle } from './fields';
import { openPlanner, type Plan } from './plannerUI';
import { weekRange } from './WeekSummary';

const tw = t.planner.v2.prefs;
type Scope = 'all' | 'this' | 'four';
const Part = ({ title, help, children }: { title: string; help?: string; children: ReactNode }) => <section aria-label={title} className="space-y-3 rounded-2xl border border-line p-3"><div><h3 className="text-[17px] font-bold">{title}</h3>{help && <p className="text-sm text-muted">{help}</p>}</div>{children}</section>;
const flip = <T,>(l: T[], x: T) => (l.includes(x) ? l.filter((y) => y !== x) : [...l, x]);

/** What you ask of a week. Saving it never touches what is planned. */
export function WeekPrefsSheet({ plan, week, onClose }: { plan: Plan; week: string; onClose: () => void }) {
  const { ctx, data } = plan;
  const planner = data.cal.planner;
  const own = !!planner?.weeks?.[week];
  const [w, setW] = useState<WeekPrefs>(() => prefsOf(planner, week));
  const [scope, setScope] = useState<Scope>(own ? 'this' : 'all');
  const [personal, setPersonal] = useState(planner?.personalEffort !== false);
  const equipment = useEquipmentMap();
  const set = (x: Partial<WeekPrefs>) => setW((was) => ({ ...was, ...x }));
  const targets = w.targets ?? [];
  const put = (k: number, x: Partial<WeekTarget> | undefined) => set({ targets: x ? targets.map((y, i) => (i === k ? { ...y, ...x } : y)) : targets.filter((_, i) => i !== k) });
  const weeks = scope === 'four' ? [0, 7, 14, 21].map((n) => plusDays(week, n)) : scope === 'this' ? [week] : [];
  const replaced = weeks.filter((x) => planner?.weeks?.[x] && !(own && x === week));
  const tidy = useMemo((): WeekPrefs => Object.fromEntries(Object.entries({ ...w, targets: targets.length ? targets : undefined, matchTypes: w.matchTypes?.length ? w.matchTypes : undefined, dayEffort: w.dayEffort && Object.keys(w.dayEffort).length ? w.dayEffort : undefined }).filter(([, v]) => v !== undefined && v !== false && v !== 0)), [w, targets]);
  const affected = useMemo(() => {
    const next = { ...ctx, cal: { ...ctx.cal, planner: { ...planner, weeks: { ...planner?.weeks, [week]: tidy } } } };
    return new Set(issuesOf(weekView(next, week)).filter((i) => i.reason.kind === 'match' || i.reason.kind === 'matchDay' || i.reason.kind === 'matchEffort' || i.reason.kind === 'timeNeeded').map((i) => i.item.id)).size;
  }, [ctx, planner, week, tidy]);

  const save = async () => {
    await updatePlanner((p) => {
      const all = { ...p.weeks };
      for (const x of weeks) all[x] = tidy;
      if (scope === 'all') delete all[week];
      return { personalEffort: personal ? undefined : false, started: true, ...(scope === 'all' && { week: tidy }), weeks: Object.keys(all).length ? all : undefined };
    });
    toast(tw.saved);
    onClose();
  };
  const general = async () => { await updatePlanner((p) => { const all = { ...p.weeks }; delete all[week]; return { weeks: Object.keys(all).length ? all : undefined }; }); toast(tw.saved); onClose(); };
  const effort = (n: number) => (n > 10 ? tw.none : `${n}/10`);
  const gear = [...equipment.values()].filter((e) => e.key !== 'bodyweight' && !e.deletedAt).sort((a, b) => a.label.localeCompare(b.label));
  return (
    <Sheet title={tw.title} onClose={onClose} footer={<button type="button" onClick={() => void save()} className={`${primary} mb-3`}>{tw.save}</button>}>
      <div className="space-y-3 pb-4">
        <p className="text-muted">{weekRange(week)}. {tw.intro}</p>
        {own && <p className="rounded-xl bg-surface-2 p-3 text-[15px]">{tw.ownWeek} {hasPrefs(planner?.week ?? {}) && <button type="button" onClick={() => void general()} className="min-h-11 font-semibold text-accent">{tw.useGeneral}</button>}</p>}
        <Part title={tw.time} help={tw.budgetHelp}>
          <Stepper label={tw.budget} value={w.budgetMin ?? 0} min={0} max={2400} step={30} format={(n) => (n ? planLen(n * 60) : tw.off)} onChange={(n) => set({ budgetMin: n || undefined })} />
          {!!w.budgetMin && <Toggle name={tw.budgetApp} checked={!!w.budgetApp} onChange={(budgetApp) => set({ budgetApp })} />}
          <button type="button" onClick={() => openPlanner({ is: 'prefs' })} className="flex min-h-12 w-full items-center justify-between rounded-xl bg-surface-2 px-4 text-left font-semibold">{tw.hours}<span aria-hidden>›</span></button>
        </Part>
        <Part title={tw.targets} help={tw.targetsHelp}>
          {targets.map((x, k) => {
            const name = t.planner.types[x.type];
            return (
              <div key={k} className="grid grid-cols-2 items-center gap-2 rounded-xl bg-surface-2/60 p-2">
                <select aria-label={t.planner.pick.types} value={x.type} onChange={(e) => put(k, { type: e.target.value as TrainingType })} className={field}>{TRAINING_TYPES.map((y) => <option key={y} value={y}>{t.planner.types[y]}</option>)}</select>
                <select aria-label={tw.level} value={x.level ?? ''} onChange={(e) => put(k, { level: LEVELS.find((l) => l === e.target.value) })} className={field}><option value="">{tw.anyLevel}</option>{LEVELS.map((l) => <option key={l} value={l}>{t.difficulty[l]}</option>)}</select>
                <Stepper compact label={name} value={x.n} min={1} max={14} onChange={(n) => put(k, { n })} />
                <span className="flex justify-end gap-1">{k > 0 && <button type="button" aria-label={tw.up(name)} onClick={() => { const l = [...targets]; [l[k - 1], l[k]] = [l[k], l[k - 1]]; set({ targets: l }); }} className="size-11 rounded-xl bg-surface-2">↑</button>}<button type="button" aria-label={tw.remove(name)} onClick={() => put(k, undefined)} className="size-11 rounded-xl bg-surface-2 text-muted">✕</button></span>
              </div>
            );
          })}
          <button type="button" onClick={() => set({ targets: [...targets, { type: (['strength', 'mobility', 'core'] as const).find((x) => !targets.some((y) => y.type === x)) ?? 'cardio', n: 1 }] })} className={`${choice(false)} w-full`}>+ {tw.addTarget}</button>
        </Part>
        <Part title={tw.suggest}>
          <div><p className="mb-1 text-sm font-semibold text-muted">{tw.level}</p><div className="flex flex-wrap gap-2"><Chip active={!w.level} onClick={() => set({ level: undefined })}>{tw.anyLevel}</Chip>{LEVELS.map((l) => <Chip key={l} active={w.level === l} onClick={() => set({ level: l })}>{t.difficulty[l]}</Chip>)}</div></div>
          <Stepper label={tw.cap} value={w.cap ?? 0} min={0} max={120} step={5} format={(n) => (n ? `${n} min` : tw.capOff)} onChange={(n) => set({ cap: n || undefined })} />
          <div><p className="mb-1 text-sm font-semibold text-muted">{tw.gear}</p><div className="grid grid-cols-2 gap-2"><button type="button" aria-pressed={!w.gear} onClick={() => set({ gear: undefined })} className={choice(!w.gear)}>{tw.gearMine}</button><button type="button" aria-pressed={!!w.gear} onClick={() => set({ gear: w.gear ?? gear.filter((e) => e.available).map((e) => e.key) })} className={choice(!!w.gear)}>{tw.gearOwn}</button></div>
            {w.gear && <div className="mt-2 flex flex-wrap gap-2">{gear.map((e) => <Chip key={e.key} active={w.gear!.includes(e.key)} onClick={() => set({ gear: flip(w.gear!, e.key) })}>{e.label}</Chip>)}</div>}</div>
          <div className="grid gap-3 min-[420px]:grid-cols-2"><Labeled name={tw.weekday}><input type="time" value={w.weekdayStart ?? ''} onChange={(e) => set({ weekdayStart: e.target.value || undefined })} className={field} /></Labeled><Labeled name={tw.weekend}><input type="time" value={w.weekendStart ?? ''} onChange={(e) => set({ weekendStart: e.target.value || undefined })} className={field} /></Labeled></div>
        </Part>
        <Part title={tw.match} help={tw.matchNote}>
          <Stepper label={tw.matchHours} value={w.matchHours ?? 0} min={0} max={96} step={w.matchHours && w.matchHours > 12 ? 6 : 1} format={(n) => (n ? `${n} h` : t.planner.prefs.off)} onChange={(n) => set({ matchHours: n || undefined, ...(n && !w.matchTypes && { matchTypes: ['strength', 'power', 'agility'] as TrainingType[] }) })} />
          {!!w.matchHours && <div><p className="mb-1 text-sm font-semibold text-muted">{tw.matchTypes}</p><div className="flex flex-wrap gap-2">{TRAINING_TYPES.filter((x) => x !== 'other').map((x) => <Chip key={x} active={!!w.matchTypes?.includes(x)} onClick={() => set({ matchTypes: flip(w.matchTypes ?? [], x) })}>{t.planner.types[x]}</Chip>)}</div></div>}
          <Toggle name={tw.matchDay} checked={!!w.matchDayClear} onChange={(matchDayClear) => set({ matchDayClear })} />
          {(!!w.matchHours || w.matchDayClear) && <p role="status" className="text-[15px] text-muted">{tw.affects(affected)}</p>}
        </Part>
        <Part title={tw.intensity} help={tw.intensityHelp}>
          <div><p className="mb-1 text-sm font-semibold text-muted">{tw.dayEffort}</p><div className="grid grid-cols-4 gap-2 min-[560px]:grid-cols-7">{t.calendar.weekdaysShort.map((d, k) => <label key={d} className="text-center text-sm">{d}<select aria-label={`${tw.dayEffort}: ${d}`} value={w.dayEffort?.[k] ?? ''} onChange={(e) => { const x = { ...w.dayEffort }; if (e.target.value === '') delete x[k]; else x[k] = Number(e.target.value); set({ dayEffort: x }); }} className={`${field} px-1! text-center`}><option value="">{tw.none}</option>{Array.from({ length: 11 }, (_, n) => <option key={n} value={n}>{n}</option>)}</select></label>)}</div></div>
          {!!w.matchHours && <Stepper label={tw.matchEffort} value={w.matchEffort ?? 11} min={0} max={11} format={effort} onChange={(n) => set({ matchEffort: n > 10 ? undefined : n })} />}
          <Stepper label={tw.hardRun} value={w.hardRun ?? 0} min={0} max={6} format={(n) => (n ? String(n) : t.planner.prefs.off)} onChange={(n) => set({ hardRun: n || undefined })} />
          <Stepper label={tw.hard} value={w.hard ?? 7} min={1} max={10} format={effort} onChange={(n) => set({ hard: n === 7 ? undefined : n })} />
          <Toggle name={tw.personal} checked={personal} onChange={setPersonal} />
        </Part>
        <fieldset><legend className="mb-1 text-[17px] font-bold">{tw.scope}</legend>
          <div className="grid gap-2">{(['all', 'this', 'four'] as const).map((x) => <button key={x} type="button" aria-pressed={scope === x} onClick={() => setScope(x)} className={choice(scope === x)}>{tw.scopes[x]}</button>)}</div>
          <p role="status" className="mt-2 text-[15px] text-muted">{scope === 'all' ? tw.always : tw.dates(scope === 'this' ? weekRange(week) : `${fmt(week)} – ${fmt(plusDays(week, 27))}`)} {replaced.length > 0 && <b className="text-text">{tw.replaces(replaced.map(weekRange).join(', '))}</b>}</p>
        </fieldset>
      </div>
    </Sheet>
  );
}
const fmt = (d: string) => weekRange(d).split(' – ')[0];
