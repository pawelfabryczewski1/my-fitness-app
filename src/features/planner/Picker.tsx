import { useDeferredValue, useMemo, useState, type ReactNode } from 'react';
import { toggleShortlist } from '../../data/plannerRepo';
import { db } from '../../data/db';
import { useCategories, useEquipment, useFolders } from '../../data/hooks';
import { isTime, plusDays, zonedToUtc } from '../../domain/calendar/time';
import { roomFrom } from '../../domain/planner/availability';
import { alternatives, previewChanges, withIds, type PlanOp } from '../../domain/planner/changes';
import { dropFilter, findWorkouts, NO_PICK_FILTERS, pickFilterCount, PICK_SORTS, PICK_SOURCES, type Candidate, type PickFilters, type PickKey } from '../../domain/planner/find';
import { snapshotOf } from '../../domain/planner/kinds';
import { planItems } from '../../domain/planner/plan';
import { TRAINING_TYPES } from '../../domain/planner/types';
import { LEVELS } from '../../domain/circuit/profile';
import { coachLevel } from '../../domain/coach/types';
import { muscleOptions } from '../../domain/search/workoutFilters';
import { searchWorkouts } from '../../domain/search/workoutSearch';
import type { ScheduledWorkout } from '../../domain/types';
import { t } from '../../i18n/en';
import { planLen } from '../../i18n/planner.en';
import { Chip } from '../../ui/Chip';
import { EmptyState } from '../../ui/EmptyState';
import { Icon } from '../../ui/Icon';
import { ScrollRow } from '../../ui/ScrollRow';
import { SearchField } from '../../ui/SearchField';
import { Sheet } from '../../ui/Sheet';
import { useDialog } from '../../ui/useDialog';
import { useProgressiveList } from '../../ui/useProgressiveList';
import { fmtDay, useScheduleUI } from '../calendar/calendarUI';
import { useWorkoutFacets } from '../workouts/useWorkoutFacets';
import { EquipmentRow, LevelBadge, useEquipmentMap } from '../workouts/WorkoutMeta';
import { useMine } from '../workouts/WorkoutFilterSheet';
import { field, FreeTimes, label, Labeled, primary, Toggle, without } from './fields';
import { DayPreview } from './DayPreview';
import { WorkoutLoad } from './WorkoutLoad';
import { loadOf, workoutEffort } from '../../domain/planner/effort';
import { inkOf, lookOf, TYPE_ICON } from './look';
import { applyOps, clock, takenBy, type Plan } from './plannerUI';

const tp = t.planner;
const tk = tp.pick;
const MINUTES = [10, 15, 20, 25, 30];
const AGAIN = 3 * 86_400_000;

interface Props { plan: Plan; date: string; time?: string; replace?: ScheduledWorkout; max?: number; onClose: () => void; docked?: boolean }

/** On a phone a tall sheet from below, on a larger screen a window; beside the board on a PC (`docked`). */
export function Picker(p: Props) {
  if (p.docked) return <aside aria-label={tk.title} className="relative flex h-full min-h-0 flex-col overflow-hidden border-l border-line bg-surface"><Body {...p} /></aside>;
  return <Window {...p} />;
}
function Window(p: Props) {
  const ref = useDialog(p.onClose);
  return (
    <div ref={ref} tabIndex={-1} role="dialog" aria-modal="true" aria-label={p.replace ? tk.replaceTitle(p.replace.snap?.name ?? '') : tk.title} onClick={p.onClose} className="fixed inset-0 z-50 flex flex-col justify-end bg-scrim/60 desk:justify-center desk:p-6">
      <div onClick={(e) => e.stopPropagation()} className="relative mx-auto flex h-[calc(var(--page-h)*.93)] w-full max-w-2xl flex-col overflow-hidden rounded-t-3xl bg-surface desk:max-h-[860px] desk:rounded-3xl"><Body {...p} /></div>
    </div>
  );
}

function Body({ plan, date: firstDate, time: firstTime, replace, max, onClose, docked }: Props) {
  const { data, ctx } = plan;
  const [date, setDate] = useState(firstDate);
  const [time, setTime] = useState(firstTime ?? '');
  const [query, setQuery] = useState('');
  const asked = useDeferredValue(query);
  const [filters, setFilters] = useState<PickFilters>({ ...NO_PICK_FILTERS, max });
  const [sheet, setSheet] = useState(false);
  const [detail, setDetail] = useState<string>();
  const [several, setSeveral] = useState(false);
  const [chosen, setChosen] = useState<string[]>([]);
  const [review, setReview] = useState(false);
  const [busy, setBusy] = useState(false);
  const mine = useMine();
  const eqByKey = useEquipmentMap();
  const base = useMemo(() => without(ctx, replace?.id), [ctx, replace]);
  const at = isTime(time) && date ? time : undefined;
  const room = useMemo(() => (at ? roomFrom(zonedToUtc(date, at, ctx.timeZone), planItems(base, date, plusDays(date, 1)), ctx.timeZone) : undefined), [at, date, base, ctx.timeZone]);

  const candidates = useCandidates(plan);
  const shortlist = useMemo(() => new Set(data.cal.planner?.shortlist ?? []), [data.cal.planner?.shortlist]);
  const seconds = room?.conflict ? undefined : room?.seconds;
  const found = useMemo(() => (asked.trim() ? searchWorkouts(candidates.list.map((w) => w.c), asked, { exercise: (id) => data.exMap.get(id), bestFirst: true, labels: candidates.labels }).map((h) => h.c.id) : undefined), [candidates, asked, data.exMap]);
  const level = data.settings.coach ? coachLevel(data.settings.coach) : undefined;
  const { list, without: broader } = useMemo(() => findWorkouts(candidates.list, filters, { seconds, shortlist, level, now: ctx.now }, found), [candidates, filters, seconds, shortlist, level, ctx.now, found]);
  const progress = useProgressiveList(list, JSON.stringify([asked, filters, date, at]));
  const byId = useMemo(() => new Map(candidates.list.map((w) => [w.c.id, w])), [candidates]);

  const auOf = (w: Candidate) => { const e = ctx.effort && workoutEffort(w.c, w.snap.seconds, ctx.effort).value; return e === undefined ? undefined : loadOf(e, w.snap.seconds); };
  const fits = (w: Candidate) => !at || (!room!.conflict && w.snap.seconds <= room!.seconds);
  const add = async (w: Candidate, to: { date: string; time?: string } = { date, time: at }) => {
    if (!w.snap.seconds) { onClose(); useScheduleUI.getState().open({ workoutId: w.c.id, date: to.date }); return; }
    setBusy(true);
    const localStart = to.time ? `${to.date}T${to.time}` : to.date;
    const ops: PlanOp[] = replace ? [{ action: 'replace', id: replace.id, workoutId: w.c.id }] : withIds([{ action: 'add', workoutId: w.c.id, localStart }]);
    const ok = await applyOps(ctx, ops, replace ? tp.replaced(w.c.name) : tp.added(w.c.name, `${fmtDay(to.date)}${to.time ? ` ${to.time}` : ''}`));
    setBusy(false);
    if (!ok) return;
    setDetail(undefined);
    if (!docked || replace) onClose();
    else if (to.time) setTime(clock(zonedToUtc(to.date, to.time, ctx.timeZone) + Math.ceil(w.snap.seconds / 300) * 300_000, ctx.timeZone));
  };
  const reasons = (w: Candidate) => [
    at && (fits(w) ? (room!.next ? tk.reasonBefore(room!.next.name) : tk.reasonFits) : room!.conflict ? undefined : tk.reasonLong(planLen(w.snap.seconds - room!.seconds))),
    w.facets.equipment.includes('none') ? tk.reasonNoGear : mine && w.snap.equipment.every((k) => k === 'bodyweight' || mine.includes(k)) ? tk.reasonGear : undefined,
    w.c.isFavorite && tk.reasonFavorite, w.facets.lastDone && ctx.now - w.facets.lastDone < AGAIN && tk.reasonAgain,
  ].filter(Boolean).join(' · ');
  const name = (key: PickKey): string => ({
    fits: tk.fits, length: tk.length, types: tk.types, levels: tk.levels, have: filters.have?.length ? tk.mine : tk.noEquipment, uses: tk.uses, muscles: tk.muscles, tag: filters.tag ?? tk.tag, lowImpact: tk.lowImpact, favorites: tk.favorites, recent: tk.recent, shortlist: tk.shortlist, source: tk.sources[filters.source],
  })[key];
  const count = pickFilterCount(filters);
  const set = (f: Partial<PickFilters>) => setFilters((was) => ({ ...was, ...f }));
  const open = detail ? byId.get(detail) : undefined;
  const title = replace ? tk.replaceTitle(replace.snap?.name ?? '') : tk.title;

  return (
    <>
      <div className="shrink-0 px-4 pt-2">
        <div className="flex items-center gap-2"><h2 className="min-w-0 flex-1 truncate text-lg font-bold">{title}</h2><button type="button" onClick={onClose} aria-label={tk.close} className="flex size-12 shrink-0 items-center justify-center text-xl text-muted">✕</button></div>
        {!replace && (
          <div className="grid grid-cols-2 gap-2">
            <Labeled name={tk.date}><input type="date" value={date} onChange={(e) => e.target.value && setDate(e.target.value)} className={field} /></Labeled>
            <div className="min-w-0"><Labeled name={tk.start}><input type="time" value={time} onChange={(e) => setTime(e.target.value)} className={field} /></Labeled></div>
          </div>
        )}
        <div className="mt-2 flex min-h-11 items-center gap-2 rounded-xl bg-surface-2 px-3 text-[15px]" role="status">
          <Icon name="clock" className="size-5 shrink-0" />
          <span className="min-w-0 flex-1 py-1.5">{!at ? <b>{tk.availableAny}</b> : room!.conflict ? <b className="text-ready">{takenBy(room!.conflict)}</b> : <><b>{tk.available(planLen(room!.seconds))}</b> · {tk.finish(clock(room!.until, ctx.timeZone), room!.next?.name)}</>}</span>
          {!replace && at && <button type="button" onClick={() => setTime('')} className="min-h-11 shrink-0 font-semibold text-accent">{tk.anyTime}</button>}
        </div>
        <SearchField value={query} onChange={setQuery} placeholder={tk.search} className="mt-2" />
        <ScrollRow label={tk.filters} className="-mx-4 mt-1">
          <Chip active={count > 0} onClick={() => setSheet(true)}><span className="inline-flex items-center gap-1.5"><Icon name="filter" className="size-4.5" />{tk.filters}{count ? ` · ${count}` : ''}</span></Chip>
          {at && !room!.conflict && <Chip active={filters.fits} onClick={() => set({ fits: !filters.fits })}>{tk.fits}</Chip>}
          <Chip active={filters.have?.length === 0} onClick={() => set({ have: filters.have?.length === 0 ? undefined : [] })}>{tk.noEquipment}</Chip>
          {mine && <Chip active={!!filters.have?.length} onClick={() => set({ have: filters.have?.length ? undefined : mine })}>{tk.mine}</Chip>}
          <Chip active={filters.lowImpact} onClick={() => set({ lowImpact: !filters.lowImpact })}>{tk.lowImpact}</Chip>
          <Chip active={filters.favorites} onClick={() => set({ favorites: !filters.favorites })}>{tk.favorites}</Chip>
          <Chip active={filters.recent} onClick={() => set({ recent: !filters.recent })}>{tk.recent}</Chip>
          {shortlist.size > 0 && <Chip active={filters.shortlist} onClick={() => set({ shortlist: !filters.shortlist })}>{tk.shortlist} · {shortlist.size}</Chip>}
        </ScrollRow>
        <div className="flex min-h-11 items-center justify-between gap-2 border-b border-line text-[15px]">
          <span role="status" className="font-semibold">{tk.results(list.length)}</span>
          {!replace && <button type="button" aria-pressed={several} onClick={() => { setSeveral(!several); setChosen([]); }} className="min-h-11 font-semibold text-accent">{several ? tk.severalOff : tk.several}</button>}
        </div>
      </div>

      <div ref={progress.scrollRef} className="min-h-0 flex-1 overflow-y-auto px-4 pb-4" inert={!!open || review}>
        <ul>
          {progress.shown.map((w) => {
            const ok = fits(w);
            const on = chosen.includes(w.c.id);
            return (
              <li key={w.c.id} className="flex items-center gap-2 border-b border-line py-1.5">
                {several && <input type="checkbox" checked={on} aria-label={tk.choose(w.c.name)} onChange={() => setChosen(on ? chosen.filter((x) => x !== w.c.id) : [...chosen, w.c.id])} className="size-7 shrink-0 accent-[var(--color-accent)]" />}
                <button type="button" onClick={() => setDetail(w.c.id)} className="min-h-14 min-w-0 flex-1 py-1 text-left">
                  <span className="block text-[17px] leading-snug font-semibold">{w.c.name}</span>
                  <span className="mt-0.5 flex flex-wrap items-center gap-x-2.5 text-[15px] text-muted">
                    <b className="text-text tabular-nums">{w.snap.approx ? tp.about : ''}{planLen(w.snap.seconds)}</b>
                    <span className="inline-flex items-center gap-1 font-semibold" style={{ color: inkOf(w.snap.type) }}><Icon name={TYPE_ICON[w.snap.type]} className="size-4.5" />{tp.types[w.snap.type]}</span>
                    {w.snap.level && <LevelBadge level={w.snap.level} />}
                    {docked && !w.facets.equipment.includes('none') && <EquipmentRow keys={w.snap.equipment} eqByKey={eqByKey} iconsOnly />}
                  </span>
                  <WorkoutLoad c={w.c} seconds={w.snap.seconds} brief />
                  {!docked && <EquipmentRow keys={w.snap.equipment} eqByKey={eqByKey} />}
                  <span className={`block text-[13px] ${ok || room!.conflict ? 'text-muted' : 'text-ready'}`}>{reasons(w)}</span>
                </button>
                {!several && (ok
                  ? <button type="button" disabled={busy} onClick={() => void add(w)} aria-label={(replace ? tk.useNamed : tk.addNamed)(w.c.name)} className="min-h-12 shrink-0 rounded-xl bg-accent px-4 font-bold text-on-accent">{replace ? tk.use : tk.add}</button>
                  : <button type="button" onClick={() => setDetail(w.c.id)} aria-label={tk.findTimeFor(w.c.name)} className="min-h-12 w-20 shrink-0 rounded-xl bg-surface-2 px-2 text-sm leading-tight font-semibold">{tk.findTime}</button>)}
              </li>
            );
          })}
        </ul>
        <div ref={progress.endRef} />
        {!list.length && (candidates.list.length ? (
          <EmptyState icon="search" title={tk.none} text={broader.length ? undefined : tk.noneSearch} actions={[...broader.slice(0, 3).map((b) => ({ label: tk.noneWithout(name(b.key), b.n), onClick: () => setFilters(dropFilter(filters, b.key)) })), !broader.length && { label: tk.clear, onClick: () => { setFilters(NO_PICK_FILTERS); setQuery(''); } }]} />
        ) : <EmptyState icon="train" title={tk.noneAll} actions={[{ label: t.ui.empty.newWorkout, to: '/workouts' }]} />)}
      </div>
      {several && !review && <div className="pb-safe shrink-0 border-t border-line px-4 pt-3"><button type="button" disabled={!chosen.length} onClick={() => setReview(true)} className={`${primary} mb-3`}>{tk.planThem} ({chosen.length})</button></div>}

      {open && (
        <Over title={open.c.name} onBack={() => setDetail(undefined)} footer={fits(open) && !several ? <button type="button" disabled={busy} onClick={() => void add(open)} className={primary}>{replace ? tk.use : `${tk.add}: ${fmtDay(date)}${at ? `, ${at}` : `, ${t.calendar.anytime.toLowerCase()}`}`}</button> : undefined}>
          {ctx.levels && date && !several && <div className="mb-4"><DayPreview plan={plan} ctx={base} date={replace?.date ?? date} au={auOf(open)} /></div>}
          <Detail w={open} plan={plan} labels={candidates.muscles} listed={shortlist.has(open.c.id)} />
          {!replace && !several && <div className="mt-5"><FreeTimes times={alternatives(base, open.snap.seconds, date, { prefer: at })} onPick={(f) => void add(open, f)} /></div>}
        </Over>
      )}
      {review && <Review plan={plan} chosen={chosen.flatMap((id) => byId.get(id) ?? [])} date={date} time={at} onBack={() => setReview(false)} onDone={() => { setReview(false); setSeveral(false); setChosen([]); if (!docked) onClose(); }} />}
      {sheet && <FilterSheet filters={filters} set={set} onClose={() => setSheet(false)} onClear={() => setFilters({ ...NO_PICK_FILTERS, fits: filters.fits })} found={list.length} tags={candidates.tags} muscles={candidates.muscles} hasJourneys={data.journeys.size > 0} />}
    </>
  );
}

/** A step over the list, which stays where it was. */
function Over({ title, onBack, children, footer }: { title: string; onBack: () => void; children: ReactNode; footer?: ReactNode }) {
  return (
    <section aria-label={title} className="absolute inset-0 z-10 flex flex-col bg-surface">
      <header className="flex shrink-0 items-start gap-1 border-b border-line px-2 py-1"><button type="button" autoFocus onClick={onBack} aria-label={tk.back} className="flex size-12 shrink-0 items-center justify-center text-2xl text-muted">‹</button><h3 className="min-w-0 flex-1 py-2.5 pr-3 text-lg leading-snug font-bold">{title}</h3></header>
      <div className="min-h-0 flex-1 overflow-y-auto px-4 py-3">{children}</div>
      {footer && <div className="pb-safe shrink-0 border-t border-line px-4 pt-3"><div className="mb-3">{footer}</div></div>}
    </section>
  );
}

/** What is in it: circuits and exercises, body parts, gear, level and where the length comes from. */
function Detail({ w, plan, labels, listed }: { w: Candidate; plan: Plan; labels: { key: string; label: string }[]; listed: boolean }) {
  const eqByKey = useEquipmentMap();
  const { c, snap, facets } = w;
  const look = lookOf({ source: 'app', type: snap.type });
  return (
    <div className="space-y-3">
      <div className="rounded-2xl border p-3" style={look.card}>
        <p className="flex flex-wrap items-center gap-x-3 font-semibold"><span className="inline-flex items-center gap-1.5" style={{ color: look.ink }}><Icon name={look.icon} className="size-5" />{look.label}</span><span className="tabular-nums">{snap.approx ? tp.about : ''}{planLen(snap.seconds)}</span>{snap.level && <LevelBadge level={snap.level} />}</p>
        <p className="mt-1 text-[13px] text-muted">{snap.approx ? tk.estimate : tk.exactLength}</p>
      </div>
      <WorkoutLoad c={c} seconds={snap.seconds} />
      {c.description && <p>{c.description}</p>}
      {facets.muscles.length > 0 && <p><span className="text-muted">{tk.muscles}: </span>{labels.filter((m) => facets.muscles.includes(m.key)).map((m) => m.label).join(', ')}</p>}
      <EquipmentRow keys={snap.equipment} eqByKey={eqByKey} />
      {c.blocks.map((b) => (
        <section key={b.id} aria-label={b.name}><h4 className="font-bold">{b.name} <span className="font-normal text-muted">{b.rounds > 1 ? `· ${tk.rounds(b.rounds)}` : ''}</span></h4><ol className="mt-1 list-decimal pl-6 text-[15px] text-muted">{b.exercises.map((x) => <li key={x.id}>{plan.data.exMap.get(x.exerciseId)?.name ?? '—'}</li>)}</ol></section>
      ))}
      <Labeled name={tk.kindOf}><select value={snap.type} onChange={(e) => void db.circuits.update(c.id, { trainingType: e.target.value as typeof snap.type, updatedAt: Date.now() })} className={field}>{TRAINING_TYPES.map((x) => <option key={x} value={x}>{tp.types[x]}</option>)}</select></Labeled>
      {snap.tags.length > 0 && <p className="text-[15px] text-muted">{snap.tags.map((x) => `#${x}`).join(' ')}</p>}
      <button type="button" aria-pressed={listed} onClick={() => void toggleShortlist(c.id)} className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-surface-2 px-4 font-semibold"><Icon name={listed ? 'check' : 'star'} className="size-5" />{listed ? tk.offShortlist : tk.toShortlist}</button>
    </div>
  );
}

/** Several at once: every workout with a time of its own, checked against the plan and each other before anything is saved. */
function Review({ plan, chosen, date, time, onBack, onDone }: { plan: Plan; chosen: Candidate[]; date: string; time?: string; onBack: () => void; onDone: () => void }) {
  const { ctx } = plan;
  const [at, setAt] = useState<Record<string, { date: string; time: string }>>(() => {
    const out: Record<string, { date: string; time: string }> = {};
    const rows: ScheduledWorkout[] = [];
    let from = date;
    for (const w of chosen) {
      // One a day, so a week of them does not land on one evening.
      const [free] = alternatives(ctx, w.snap.seconds, from, { count: 1, prefer: time ?? ctx.cal.defaultTime, also: rows });
      out[w.c.id] = free ? { date: free.date, time: free.time } : { date: from, time: '' };
      rows.push(...previewChanges(ctx, [{ action: 'add', workoutId: w.c.id, localStart: free ? `${free.date}T${free.time}` : from }]).rows);
      from = plusDays(free?.date ?? from, 1);
    }
    return out;
  });
  const [busy, setBusy] = useState(false);
  const ops = useMemo(() => chosen.map((w): PlanOp => ({ action: 'add', id: `preview-${w.c.id}`, workoutId: w.c.id, localStart: isTime(at[w.c.id].time) ? `${at[w.c.id].date}T${at[w.c.id].time}` : at[w.c.id].date })), [chosen, at]);
  const preview = useMemo(() => previewChanges(ctx, ops), [ctx, ops]);
  const save = async () => { setBusy(true); const ok = await applyOps(ctx, withIds(ops.map((o) => ({ ...o, id: undefined }) as PlanOp)), tp.addedMany(ops.length)); setBusy(false); if (ok) onDone(); };
  return (
    <Over title={tk.reviewTitle} onBack={onBack} footer={<><p role="status" className="mb-2 text-[15px] font-semibold">{tp.copy.delta(planLen(preview.before.sec), planLen(preview.after.sec)).replace(/^[^:]+: /, '')}</p><button type="button" disabled={!preview.ok || busy} onClick={save} className={primary}>{tk.addAll(ops.length)}</button></>}>
      <ul className="space-y-3">
        {chosen.map((w, k) => {
          const r = preview.results[k];
          const v = at[w.c.id];
          return (
            <li key={w.c.id} className={`rounded-2xl border p-3 ${r?.problem ? 'border-ready/60 bg-ready/10' : 'border-line'}`}>
              <p className="font-semibold">{w.c.name} <span className="font-normal text-muted">{planLen(w.snap.seconds)}</span></p>
              <div className="mt-2 grid grid-cols-2 gap-2"><input type="date" aria-label={`${tk.date}: ${w.c.name}`} value={v.date} onChange={(e) => e.target.value && setAt({ ...at, [w.c.id]: { ...v, date: e.target.value } })} className={field} /><input type="time" aria-label={`${tk.start}: ${w.c.name}`} value={v.time} onChange={(e) => setAt({ ...at, [w.c.id]: { ...v, time: e.target.value } })} className={field} /></div>
              {r?.problem && <p role="alert" className="mt-2 text-[15px] font-semibold">{r.with ? takenBy(r.with) : tp.problem[r.problem]}</p>}
            </li>
          );
        })}
      </ul>
    </Over>
  );
}

function FilterSheet({ filters: f, set, onClose, onClear, found, tags, muscles, hasJourneys }: { filters: PickFilters; set: (f: Partial<PickFilters>) => void; onClose: () => void; onClear: () => void; found: number; tags: string[]; muscles: { key: string; label: string }[]; hasJourneys: boolean }) {
  const equipment = useEquipment();
  const flip = <T,>(l: T[], x: T) => (l.includes(x) ? l.filter((y) => y !== x) : [...l, x]);
  const num = (s: string) => { const n = Number.parseInt(s, 10); return n > 0 ? n : undefined; };
  const group = (title: string, children: ReactNode) => <fieldset><legend className={label}>{title}</legend><div className="flex flex-wrap gap-2">{children}</div></fieldset>;
  return (
    <Sheet title={tk.filters} onClose={onClose} footer={<div className="mb-3 grid grid-cols-[auto_1fr] gap-2"><button type="button" onClick={onClear} className="min-h-14 rounded-2xl bg-surface-2 px-5 font-semibold">{t.ui.clearAll}</button><button type="button" onClick={onClose} className={primary}>{tk.show(found)}</button></div>}>
      <div className="space-y-4 pb-4">
        {group(tk.length, MINUTES.map((m) => { const on = f.max === m && f.min === undefined; return <Chip key={m} active={on} onClick={() => set({ min: undefined, max: on ? undefined : m })}>{tk.upTo(m)}</Chip>; }))}
        <div className="grid grid-cols-2 gap-2"><Labeled name={tk.from}><input type="number" inputMode="numeric" min={1} max={300} value={f.min ?? ''} onChange={(e) => set({ min: num(e.target.value) })} className={field} /></Labeled><Labeled name={tk.to}><input type="number" inputMode="numeric" min={1} max={300} value={f.max ?? ''} onChange={(e) => set({ max: num(e.target.value) })} className={field} /></Labeled></div>
        {group(tk.types, TRAINING_TYPES.map((x) => <Chip key={x} active={f.types.includes(x)} onClick={() => set({ types: flip(f.types, x) })}><span className="inline-flex items-center gap-1.5"><Icon name={TYPE_ICON[x]} className="size-4.5" />{tp.types[x]}</span></Chip>))}
        {group(tk.levels, LEVELS.map((x) => <Chip key={x} active={f.levels.includes(x)} onClick={() => set({ levels: flip(f.levels, x) })}>{t.difficulty[x]}</Chip>))}
        {group(tk.muscles, muscles.map((x) => <Chip key={x.key} active={f.muscles.includes(x.key)} onClick={() => set({ muscles: flip(f.muscles, x.key) })}>{x.label}</Chip>))}
        {group(tk.uses, (equipment ?? []).filter((e) => e.key !== 'bodyweight' && !e.deletedAt).map((e) => <Chip key={e.key} active={f.uses.includes(e.key)} onClick={() => set({ uses: flip(f.uses, e.key) })}>{e.label}</Chip>))}
        <Labeled name={tk.tag}><select value={f.tag ?? ''} onChange={(e) => set({ tag: e.target.value || undefined })} className={field}><option value="">{tk.anyTag}</option>{tags.map((x) => <option key={x} value={x}>{x}</option>)}</select></Labeled>
        <div className="grid grid-cols-2 gap-2">
          <Labeled name={tk.source}><select value={f.source} onChange={(e) => set({ source: e.target.value as PickFilters['source'] })} className={field}>{PICK_SOURCES.filter((x) => x !== 'journeys' || hasJourneys).map((x) => <option key={x} value={x}>{tk.sources[x]}</option>)}</select></Labeled>
          <Labeled name={tk.sort}><select value={f.sort} onChange={(e) => set({ sort: e.target.value as PickFilters['sort'] })} className={field}>{PICK_SORTS.map((x) => <option key={x} value={x}>{tk.sorts[x]}</option>)}</select></Labeled>
        </div>
        <Toggle name={tk.fits} checked={f.fits} onChange={(fits) => set({ fits })} />
      </div>
    </Sheet>
  );
}

/** Every workout you can plan, with its facts; worked out again only when your workouts change. */
function useCandidates(plan: Plan) {
  const { circuits, exMap, sessions, journeys } = plan.data;
  const categories = useCategories();
  const folders = useFolders();
  const usable = useMemo(() => [...circuits.values()].filter((c) => !c.isDraft && !c.deletedAt), [circuits]);
  const live = useMemo(() => [...journeys.values()].filter((j) => j.status !== 'archived'), [journeys]);
  const { facets } = useWorkoutFacets({ circuits: usable, exMap, categories, folders, journeys: live, sessions });
  const eqByKey = useEquipmentMap();
  return useMemo(() => {
    const muscles = muscleOptions(categories ?? []);
    const muscleName = new Map(muscles.map((m) => [m.key, m.label]));
    const journeyName = new Map(live.map((j) => [j.id, j.name]));
    return {
      list: usable.flatMap((c): Candidate[] => { const f = facets.get(c.id); return f ? [{ c, facets: f, snap: snapshotOf(c, exMap) }] : []; }),
      muscles, tags: [...new Set(usable.flatMap((c) => c.tags))].sort((a, b) => a.localeCompare(b)),
      labels: (c: { id: string }) => { const f = facets.get(c.id); return f ? [...f.muscles.map((k) => muscleName.get(k) ?? ''), ...f.journeys.map((k) => journeyName.get(k) ?? ''), ...f.equipment.map((k) => eqByKey.get(k)?.label ?? '')] : []; },
    };
  }, [usable, facets, exMap, categories, live, eqByKey]);
}
