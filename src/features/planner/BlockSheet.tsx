import { useMemo, useState } from 'react';
import { scheduleRepo } from '../../data/scheduleRepo';
import { updatePlanner } from '../../data/plannerRepo';
import type { EditScope } from '../../domain/calendar/schedule';
import { EVENING_BEFORE } from '../../domain/calendar/schedule';
import { isTime, plusDays, weekdayOf } from '../../domain/calendar/time';
import { plusMinutes } from '../../domain/planner/availability';
import { displacedBy, displacedOps, type Displace } from '../../domain/planner/changes';
import { cancelDates, clashes, commitmentError, editCommitment, newCommitment, occurrenceOf, occurrences, ruleDates } from '../../domain/planner/commitments';
import { COMMITMENT_KINDS, type Commitment, type CommitmentFields, type CommitmentKind, type WeeklyRepeat } from '../../domain/planner/types';
import { t } from '../../i18n/en';
import { toast } from '../../state/toastStore';
import { Icon } from '../../ui/Icon';
import { Sheet } from '../../ui/Sheet';
import { Stepper } from '../../ui/Stepper';
import { fmtDay } from '../calendar/calendarUI';
import { choice, field, label, Labeled, primary, Toggle } from './fields';
import { lookOf } from './look';
import { loadLevelsOn, plannerV2On } from './flag';
import { issuesOf, weekView } from '../../domain/planner/week';
import { applyPlan, openPlanner, when, type Plan } from './plannerUI';

const tp = t.planner;
const tb = tp.block;
type Kind = CommitmentKind | 'rest';
const ICON = { training: 'ball', game: 'trophy', busy: 'lock', rest: 'moon' } as const;
const SPORTS = ['Football', 'Running', 'Gym', 'Cycling', 'Swimming', 'Tennis', 'Basketball', 'Volleyball', 'Martial arts', 'Dance'];
const REMINDERS = [15, 30, 60, 120, EVENING_BEFORE];

interface Form {
  kind: Kind; title: string; sport: string; date: string; startTime: string; endTime: string; allDay: boolean; days: number;
  weekly: boolean; byDay: number[]; interval: number; ends: 'never' | 'until' | 'count'; until: string; count: number;
  beforeMin: number; afterMin: number; reminder?: number; note: string;
}

/** Training elsewhere, a game, busy time or a rest day: one form for new ones and for changes to one date, the rest or all. */
export function BlockSheet({ plan, date, time, kind, edit, onClose }: { plan: Plan; date?: string; time?: string; kind?: CommitmentKind; edit?: { id: string; key: string }; onClose: () => void }) {
  const { data, ctx } = plan;
  const prefs = data.cal.planner;
  const [old] = useState(() => (edit ? data.commitments.find((c) => c.id === edit.id) : undefined));
  const [occ] = useState(() => (old && edit ? occurrenceOf(old, edit.key) : undefined));
  const [f, setF] = useState<Form>(() => {
    const day = occ?.date ?? date ?? data.today;
    const start = occ?.startTime ?? time ?? '19:00';
    const r = old?.repeat;
    return {
      kind: occ?.kind ?? kind ?? 'training', title: occ?.title ?? '', sport: occ?.sport ?? '', date: day, startTime: start, endTime: occ?.endTime ?? plusMinutes(start, 120), allDay: occ?.allDay ?? false, days: occ?.days ?? 1,
      weekly: !!r, byDay: r?.byDay ?? [weekdayOf(day)], interval: r?.interval ?? 1, ends: r?.until ? 'until' : r?.count ? 'count' : 'never', until: r?.until ?? plusDays(day, 84), count: r?.count ?? 10,
      beforeMin: occ?.beforeMin ?? prefs?.beforeMin ?? 0, afterMin: occ?.afterMin ?? prefs?.afterMin ?? 0, reminder: occ?.reminder, note: occ?.note ?? '',
    };
  });
  const [scope, setScope] = useState<EditScope>('this');
  const [touched, setTouched] = useState(false);
  const [step, setStep] = useState<'form' | 'displaced'>('form');
  const [choices, setChoices] = useState<Record<string, Displace>>({});
  const [free, setFree] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [restOpen, setRestOpen] = useState<'move' | 'skip'>('move');
  const set = (x: Partial<Form>) => { setF((was) => ({ ...was, ...x })); setTouched(false); };
  const series = !!old?.repeat;
  const oneDate = series && scope === 'this';
  const rest = f.kind === 'rest';

  // The rows this form stands for, and what they would run into. Nothing is saved here.
  const [fixedId] = useState(() => newCommitment({ kind: 'busy', title: '', date: data.today, allDay: true, beforeMin: 0, afterMin: 0, timeZone: ctx.timeZone }).id);
  const { rows, error } = useMemo((): { rows: Commitment[]; error?: keyof typeof tb.errors } => {
    if (f.kind === 'rest') return { rows: [] };
    const repeat: WeeklyRepeat | undefined = f.weekly ? { byDay: f.byDay, interval: f.interval, ...(f.ends === 'until' && { until: f.until }), ...(f.ends === 'count' && { count: f.count }) } : undefined;
    const whole = f.allDay && f.kind === 'busy';
    const fields: CommitmentFields = {
      kind: f.kind, title: f.title, sport: f.sport || undefined, note: f.note || undefined, date: f.date, startTime: whole ? undefined : f.startTime, endTime: whole ? undefined : f.endTime,
      allDay: whole, days: whole ? f.days : undefined, beforeMin: f.beforeMin, afterMin: f.afterMin, reminder: f.reminder,
    };
    const bad = commitmentError({ ...fields, repeat: oneDate ? undefined : repeat });
    if (bad) return { rows: [], error: bad };
    if (!old || !edit) return { rows: [{ ...newCommitment({ ...fields, repeat, timeZone: ctx.timeZone }, ctx.now), id: fixedId }] };
    return { rows: editCommitment(old, edit.key, oneDate ? fields : { ...fields, repeat }, scope, Math.max(ctx.now, old.updatedAt + 1), fixedId) };
  }, [f, old, edit, scope, oneDate, ctx, fixedId]);
  const others = useMemo(() => data.commitments.filter((c) => !rows.some((r) => r.id === c.id)), [data.commitments, rows]);
  const hits = useMemo(() => clashes(rows, others, data.today), [rows, others, data.today]);
  // Others that give way on the dates that overlap, because you said so.
  const giving = useMemo(() => [...new Set(hits.map((h) => h.other.commitmentId))].map((id) => {
    const keys = [...new Set(hits.filter((h) => h.other.commitmentId === id).map((h) => h.other.key))];
    return { c: others.find((c) => c.id === id)!, keys };
  }), [hits, others]);
  const open = giving.filter((g) => !free.includes(g.c.id));
  const changed = useMemo(() => [...rows, ...giving.filter((g) => free.includes(g.c.id)).map((g) => cancelDates(g.c, g.keys, Math.max(ctx.now, g.c.updatedAt + 1)))], [rows, giving, free, ctx.now]);
  const after = useMemo(() => ({ ...ctx, commitments: [...ctx.commitments.filter((c) => !changed.some((x) => x.id === c.id)), ...changed] }), [ctx, changed]);
  const covered = useMemo(() => (rows.length ? displacedBy(after, rows) : []), [after, rows]);
  const plans = useMemo(() => displacedOps(after, covered, (id) => choices[id] ?? 'move'), [after, covered, choices]);
  const next = useMemo(() => rows.flatMap((r) => (oneDate ? [] : occurrences(r, f.date > data.today ? f.date : data.today, plusDays(f.date > data.today ? f.date : data.today, 200)))).slice(0, 4), [rows, oneDate, f.date, data.today]);
  const restPlanned = data.schedule.filter((e) => e.date === f.date && e.status === 'planned').length;

  const save = async () => {
    if (rest) {
      if (!f.date) { setTouched(true); return; }
      setBusy(true);
      try { await scheduleRepo.markRest(f.date, { every: f.weekly, open: restOpen }); } finally { setBusy(false); }
      toast(t.ui.done.restOn(fmtDay(f.date)));
      onClose();
      return;
    }
    if (error || open.length) { setTouched(true); return; }
    // A changed game and the workouts it affects are looked at together, before either is saved.
    if (f.kind === 'game' && step === 'form' && plannerV2On()) {
      const first = occurrences(rows[rows.length - 1], f.date > data.today ? f.date : data.today, plusDays(f.date > data.today ? f.date : data.today, 30))[0]?.date ?? f.date;
      const weeks = [...new Set([first, ...covered.map((i) => i.date)].map(plan.weekOf))].sort();
      // What is locked or part of a group is not moved by a review: the next step asks about each of those.
      const held = weeks.flatMap((w) => issuesOf(weekView(after, w))).some((x) => x.hold && covered.some((i) => i.id === x.item.id));
      if (!held && weeks.length <= 4 && (covered.length || weeks.some((w) => issuesOf(weekView(after, w)).some((x) => x.item.source === 'app')))) { openPlanner({ is: 'review', week: plan.weekOf(first), weeks, pending: { rows: changed, name: f.title.trim() } }); return; }
    }
    if (covered.length && step === 'form') { setStep('displaced'); return; }
    setBusy(true);
    const ok = await applyPlan(ctx, { commitments: changed, ops: plans.map((p) => p.op) }, edit ? tp.saved(f.title.trim()) : `${f.title.trim()}: ${tp.blocked.toLowerCase()}`);
    setBusy(false);
    if (ok) { if (!edit) void updatePlanner(() => ({ started: true })); onClose(); }
  };

  if (step === 'displaced') {
    return (
      <Sheet title={tb.displacedTitle(covered.length)} onClose={onClose} footer={<div className="mb-3 grid grid-cols-[auto_1fr] gap-2"><button type="button" onClick={() => setStep('form')} className="min-h-14 rounded-2xl bg-surface-2 px-5 font-semibold">{t.ui.cancel}</button><button type="button" disabled={busy} onClick={save} className={primary}>{tb.confirm}</button></div>}>
        <p className="mb-3 text-muted">{tb.displacedBody}</p>
        <ul className="space-y-3 pb-4">
          {plans.map(({ item, op, to }) => {
            const want = choices[item.id] ?? 'move';
            return (
              <li key={item.id} className="rounded-2xl border border-line p-3">
                <p className="font-bold">{item.name}</p><p className="text-[15px] text-muted">{when(item)}</p>
                <div role="group" aria-label={item.name} className="mt-2 grid grid-cols-3 gap-1">{(['move', 'anytime', 'skip'] as const).map((c) => <button key={c} type="button" aria-pressed={want === c} onClick={() => setChoices({ ...choices, [item.id]: c })} className={`${choice(want === c)} text-[15px]`}>{tb.choices[c]}</button>)}</div>
                {want === 'move' && <p className="mt-2 text-[15px] font-semibold">{to && op.action === 'move' ? tb.movesTo(`${fmtDay(to.date)}, ${to.time}`) : tb.noRoom}</p>}
              </li>
            );
          })}
        </ul>
      </Sheet>
    );
  }

  return (
    <Sheet title={old ? tb.editTitle(old.title) : tb.title} onClose={onClose} footer={
      <div className="mb-3">
        {touched && (error || (rest && !f.date)) && <p role="alert" className="mb-2 font-semibold text-danger">{tb.errors[error ?? 'date']}</p>}
        <button type="button" disabled={busy} onClick={save} className={primary}>{rest ? tb.restSave : covered.length && !open.length && !error ? tb.next : tb.save}</button>
      </div>
    }>
      <div className="space-y-4 pb-4">
        {!edit && loadLevelsOn() && <button type="button" onClick={() => openPlanner({ is: 'log', date: f.date })} className="flex min-h-12 w-full items-center justify-between gap-3 rounded-xl bg-surface-2 px-4 text-left"><span><span className="block font-semibold">{t.planner.v2.levels.already}</span><span className="block text-sm text-muted">{t.planner.v2.levels.log}</span></span><span aria-hidden>›</span></button>}
        {series && (
          <fieldset>
            <legend className={label}>{tb.scope}</legend>
            <div className="grid gap-2">{(['this', 'following', 'all'] as const).map((s) => <label key={s} className={`flex min-h-12 items-center gap-3 rounded-xl px-3 ${scope === s ? 'bg-accent text-on-accent' : 'bg-surface-2'}`}><input type="radio" name="block-scope" checked={scope === s} onChange={() => { setScope(s); if (s === 'all') set({ date: old!.date }); else set({ date: occ?.date ?? f.date }); }} className="size-5" />{tb.scopes[s]}</label>)}</div>
            <p className="mt-2 text-[15px] text-muted" role="status">{scope === 'this' ? tb.affects(fmtDay(edit!.key)) : scope === 'following' ? tb.affectsFrom(fmtDay(edit!.key)) : tb.affectsAll}</p>
          </fieldset>
        )}
        <fieldset>
          <legend className={label}>{tb.kind}</legend>
          <div className={`grid gap-2 ${edit ? 'grid-cols-3' : 'grid-cols-2 min-[480px]:grid-cols-4'}`}>
            {([...COMMITMENT_KINDS, ...(edit ? [] : ['rest' as const])] as Kind[]).map((k) => {
              const on = f.kind === k;
              return <button key={k} type="button" aria-pressed={on} onClick={() => set({ kind: k, ...(k !== 'busy' && { allDay: false }) })} className={`flex min-h-14 items-center justify-center gap-2 rounded-xl border-2 px-2 font-semibold ${on ? 'border-accent' : 'border-transparent'} ${k === 'busy' || k === 'rest' ? 'bg-surface-2' : ''}`} style={k === 'rest' || k === 'busy' ? undefined : lookOf({ source: 'external', kind: k }).card}><Icon name={ICON[k]} className={`size-5 ${k === 'rest' ? 'text-rest' : ''}`} />{tb.kindNames[k]}{on && <Icon name="check" className="size-4" />}</button>;
            })}
          </div>
          <p className="mt-2 text-[15px] text-muted" role="status">{tb.kindHelp[f.kind]}</p>
        </fieldset>
        {f.kind !== 'rest' && (
          <div className="grid gap-3 min-[480px]:grid-cols-2">
            <Labeled name={tb.name}><input value={f.title} maxLength={80} onChange={(e) => set({ title: e.target.value })} placeholder={tb.namePlaceholder[f.kind]} className={field} aria-invalid={touched && error === 'title'} /></Labeled>
            {f.kind !== 'busy' && <Labeled name={tb.sport}><input value={f.sport} maxLength={40} list="planner-sports" onChange={(e) => set({ sport: e.target.value })} className={field} /><datalist id="planner-sports">{SPORTS.map((s) => <option key={s} value={s} />)}</datalist></Labeled>}
          </div>
        )}
        {f.kind === 'busy' && <Toggle name={tb.allDay} checked={f.allDay} onChange={(allDay) => set({ allDay })} />}
        <div className="grid grid-cols-2 gap-3">
          {!(series && scope !== 'this') && <div className={rest || f.allDay ? '' : 'col-span-2'}><Labeled name={f.weekly && !oneDate ? tb.first : tb.date}><input type="date" value={f.date} onChange={(e) => { const d = e.target.value; set({ date: d, ...(d && f.byDay.length === 1 && f.byDay[0] === weekdayOf(f.date) && { byDay: [weekdayOf(d)] }) }); }} className={field} /></Labeled></div>}
          {f.kind === 'busy' && f.allDay && <div className="col-span-2"><Stepper label={tb.days} value={f.days} min={1} max={60} onChange={(days) => set({ days })} /></div>}
          {!rest && !f.allDay && <>
            <Labeled name={tb.from}><input type="time" value={f.startTime} onChange={(e) => set({ startTime: e.target.value })} className={field} /></Labeled>
            <Labeled name={tb.to}><input type="time" value={f.endTime} onChange={(e) => set({ endTime: e.target.value })} className={field} /></Labeled>
          </>}
        </div>
        {!rest && !f.allDay && isTime(f.startTime) && isTime(f.endTime) && f.endTime < f.startTime && <p role="status" className="text-[15px] text-muted">{tb.nextDay}</p>}

        {!oneDate && (
          <fieldset className="space-y-3">
            <Toggle name={rest ? t.calendar.restEvery(f.date ? fmtDay(f.date, { weekday: 'long' }) : '') : tb.weekly} checked={f.weekly} onChange={(weekly) => set({ weekly })} />
            {f.weekly && !rest && (
              <>
                <div role="group" aria-label={tb.on} className="grid grid-cols-7 gap-1 max-[374px]:grid-cols-4">
                  {t.calendar.weekdaysShort.map((d, i) => <button key={d} type="button" aria-pressed={f.byDay.includes(i)} onClick={() => set({ byDay: f.byDay.includes(i) ? f.byDay.filter((x) => x !== i) : [...f.byDay, i].sort() })} className={`min-h-11 rounded-lg text-sm font-semibold ${f.byDay.includes(i) ? 'bg-accent text-on-accent' : 'bg-surface-2'}`}>{d}</button>)}
                </div>
                <Stepper label={tb.every} value={f.interval} min={1} max={12} onChange={(interval) => set({ interval })} />
                <div><span className={label}>{tb.ends}</span><div className="grid grid-cols-3 gap-2">{(['never', 'until', 'count'] as const).map((e) => <button key={e} type="button" aria-pressed={f.ends === e} onClick={() => set({ ends: e })} className={choice(f.ends === e)}>{{ never: tb.never, until: tb.onDate, count: tb.after }[e]}</button>)}</div></div>
                {f.ends === 'until' && <input type="date" aria-label={tb.onDate} value={f.until} min={f.date} onChange={(e) => set({ until: e.target.value })} className={field} />}
                {f.ends === 'count' && <Stepper label={tb.times} value={f.count} min={1} max={200} onChange={(count) => set({ count })} />}
                {next.length > 0 && <p className="text-[15px] text-muted" role="status">{tb.preview}: {next.map((o) => fmtDay(o.date)).join(' · ')}{old || ruleDates(f.date, rows[0].repeat!, f.date, plusDays(f.date, 400)).length > 4 ? ' …' : ''}</p>}
              </>
            )}
          </fieldset>
        )}
        {rest && restPlanned > 0 && <fieldset><legend className="mb-2">{t.calendar.restOpen(restPlanned)}</legend><div className="grid grid-cols-2 gap-2">{(['move', 'skip'] as const).map((c) => <button key={c} type="button" aria-pressed={restOpen === c} onClick={() => setRestOpen(c)} className={choice(restOpen === c)}>{c === 'move' ? t.calendar.restMove : t.calendar.restSkip}</button>)}</div></fieldset>}

        {giving.map((g) => {
          const on = free.includes(g.c.id);
          const days = [...new Set(hits.filter((h) => h.other.commitmentId === g.c.id).map((h) => h.other.date))];
          const first = hits.find((h) => h.other.commitmentId === g.c.id)!.other;
          return (
            <div key={g.c.id} role="alert" className="rounded-xl border border-ready/50 bg-ready/10 p-3">
              <p className="font-semibold">{tb.clash(g.c.title)}{first.startTime ? ` (${first.startTime}–${first.endTime})` : ''}</p>
              <p className="text-[15px]">{tb.clashOn(days.slice(0, 3).map((d) => fmtDay(d)).join(', '), days.length - Math.min(3, days.length))} {!on && tb.clashFix}</p>
              <Toggle name={`${tp.commitment.remove}: ${g.c.title}, ${days.length === 1 ? fmtDay(days[0]) : `${days.length}×`}`} checked={on} onChange={(v) => setFree(v ? [...free, g.c.id] : free.filter((x) => x !== g.c.id))} />
            </div>
          );
        })}

        {!rest && (
          <details className="rounded-2xl border border-line px-3" open={!!(f.beforeMin || f.afterMin || f.note || f.reminder !== undefined)}>
            <summary className="flex min-h-12 cursor-pointer items-center font-semibold">{tb.more}</summary>
            <div className="space-y-3 pb-3">
              <Stepper label={tb.before} value={f.beforeMin} min={0} max={240} step={5} onChange={(beforeMin) => set({ beforeMin })} />
              <Stepper label={tb.afterMin} value={f.afterMin} min={0} max={240} step={5} onChange={(afterMin) => set({ afterMin })} />
              <Labeled name={tb.reminder}><select value={f.reminder ?? ''} onChange={(e) => set({ reminder: e.target.value === '' ? undefined : Number(e.target.value) })} className={field}><option value="">{tb.noReminder}</option>{REMINDERS.map((r) => <option key={r} value={r}>{t.calendar.reminderOptions[r] ?? `${r} min before`}</option>)}</select></Labeled>
              <Labeled name={tb.note}><textarea value={f.note} maxLength={500} rows={2} onChange={(e) => set({ note: e.target.value })} placeholder={tb.notePlaceholder} className="w-full rounded-xl border border-line bg-bg p-3 text-[17px]" /></Labeled>
            </div>
          </details>
        )}
        {!rest && <p className="text-[13px] text-muted">{tb.zone(old?.timeZone ?? ctx.timeZone)}</p>}
      </div>
    </Sheet>
  );
}
