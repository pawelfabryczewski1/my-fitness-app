import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { saveCoachSession, type SaveOptions } from '../../data/coachRepo';
import { useEquipment, useSettings } from '../../data/hooks';
import { WEEKDAYS } from '../../domain/coach/context';
import { addExercises, alternatives, patchExercise, removeExercise, repsOf, sessionExercises, sessionMinutes, swapExercise, withReps, type Match, type Spot } from '../../domain/coach/edit';
import { coachLevel, defaultProfile, type PlanExercise, type PlanSession } from '../../domain/coach/types';
import { weekdayOf } from '../../domain/calendar/time';
import type { Circuit, Exercise } from '../../domain/types';
import { t } from '../../i18n/en';
import { useToast } from '../../state/toastStore';
import { muscleLabel } from '../../ui/labels';
import { Sheet, SheetButton } from '../../ui/Sheet';
import { secs, Stepper } from '../../ui/Stepper';
import { ExercisePicker } from '../builder/ExercisePicker';
import { fmtDay, useScheduleUI } from '../calendar/calendarUI';
import { InfoButton } from '../explainer/InfoButton';
import { SaveSheet } from './SaveSheet';

const tc = t.coach;
const INTENSITY_CLS = { low: 'bg-done/10 text-done', medium: 'bg-ready/10 text-ready', high: 'bg-danger/10 text-danger' };

function dose(x: PlanExercise) {
  const work = x.duration_sec ? `${x.duration_sec} s` : x.reps ?? x.distance ?? '';
  return x.sets && x.sets > 1 ? `${x.sets} × ${work}` : work;
}

interface Props {
  s: PlanSession;
  library: Exercise[];
  match: Match;
  /** The only session on screen: open from the start. */
  single: boolean;
  /** The workout it was already saved as. */
  saved?: Circuit;
  /** Already on the calendar as part of the week. */
  locked?: boolean;
  /** Dates other sessions of the plan use, and the first day you can plan. */
  taken: string[];
  from: string;
  onChange: (s: PlanSession | null) => void;
  onSaved: (workoutId: string) => void;
}

/** One session of a coach plan: read it, change it, then save it as a normal workout. */
export function SessionCard({ s, library, match, single, saved, locked, taken, from, onChange, onSaved }: Props) {
  const [open, setOpen] = useState(single);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [swap, setSwap] = useState<Spot | null>(null);
  const [picker, setPicker] = useState<'add' | Spot | null>(null);
  const openSchedule = useScheduleUI((x) => x.open);
  const toast = useToast((x) => x.show);
  const count = sessionExercises(s).length;
  const known = useMemo(() => sessionExercises(s).filter((x) => match(x)).length, [s, match]);
  const missing = useMemo(() => sessionExercises(s).filter((x) => !match(x)).map((x) => x.name), [s, match]);
  const minutes = useMemo(() => (known ? sessionMinutes(s, match) : s.duration_min), [s, match, known]);
  const canEdit = !saved && !locked;
  const canSave = canEdit && known > 0 && open;

  const save = async (o: SaveOptions, schedule: boolean) => {
    const { circuit } = await saveCoachSession(s, o);
    setSaving(false);
    setEditing(false);
    onSaved(circuit.id);
    toast(tc.savedAs(circuit.name));
    if (schedule) openSchedule({ workoutId: circuit.id, date: s.date ?? undefined, journeyId: o.journeyIds?.[0] });
  };
  const small = 'flex min-h-11 items-center justify-center rounded-xl bg-surface-2 px-3 font-semibold';

  return (
    <article className="rounded-2xl border border-line bg-surface p-4">
      <header className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
        {s.day && <span className="text-sm font-semibold uppercase text-muted">{s.date ? fmtDay(s.date) : s.day}</span>}
        <h3 className="min-w-0 flex-1 basis-40 text-lg font-bold leading-tight">{s.title}</h3>
        {count > 0 && <span className="text-sm text-muted">{tc.min(minutes)}</span>}
        {(count > 0 || s.intensity !== 'low') && <span className={`rounded-md px-2 py-0.5 text-[13px] font-semibold ${INTENSITY_CLS[s.intensity]}`}>{tc.intensity[s.intensity]}</span>}
      </header>
      {s.focus && !single && <p className="mt-1 text-[15px] text-muted">{s.focus}</p>}
      {count > 0 && (
        <div className="mt-2 flex gap-2">
          {!single && <button onClick={() => { setOpen(!open); setEditing(false); }} aria-expanded={open} className="min-h-11 flex-1 text-left font-semibold text-accent">{open ? tc.hideExercises : tc.showExercises(count)}</button>}
          {canEdit && (open || editing) && <button onClick={() => setEditing(!editing)} aria-pressed={editing} className={`${small} flex-1 ${editing ? 'border border-accent text-accent' : ''}`}>{editing ? tc.doneEditing : tc.edit}</button>}
          {canSave && single && <button onClick={() => setSaving(true)} className={`${small} flex-1 bg-accent! text-on-accent`}>{tc.save}</button>}
        </div>
      )}
      {editing && s.date && (
        <div className="mt-3">
          <label className="flex items-center gap-3">
            <span className="text-[15px] text-muted">{tc.date}</span>
            <input type="date" min={from} value={s.date} className="h-12 min-w-0 flex-1 rounded-xl border border-line bg-bg px-3"
              onChange={(e) => { const d = e.target.value; if (d && d >= from) onChange({ ...s, date: d, day: WEEKDAYS[weekdayOf(d)] }); }} />
          </label>
          {taken.includes(s.date) && <p role="note" className="mt-1 text-sm text-ready">{tc.moved(fmtDay(s.date))}</p>}
        </div>
      )}
      {count > 0 && open && (
        <div className="mt-3 space-y-3">
          {s.blocks.map((b, bi) => (
            <section key={bi}>
              <h4 className="text-sm font-semibold uppercase tracking-wide text-muted">{tc.blocks[b.name]}</h4>
              <ol className="mt-1 space-y-2">
                {b.exercises.map((x, i) => {
                  const at = { block: bi, index: i };
                  const ex = match(x);
                  const set = (patch: Partial<PlanExercise>) => onChange(patchExercise(s, at, patch));
                  return (
                    <li key={`${x.library_id ?? x.name}-${i}`} className="rounded-xl bg-surface-2 py-1 pr-1 pl-3">
                      <div className="flex min-h-11 items-center gap-2">
                        <span className="min-w-0 flex-1 font-semibold leading-tight">{x.name}</span>
                        <span className="shrink-0 font-mono text-[15px]">{dose(x)}</span>
                        {ex ? <InfoButton exerciseId={ex.id} name={ex.name} /> : <span className="w-2" />}
                      </div>
                      {editing ? (
                        <div className="space-y-1 pr-2 pb-2">
                          {b.name !== 'warm-up' && b.name !== 'cool-down' && <Stepper label={tc.sets} value={x.sets ?? 1} min={1} max={10} onChange={(v) => set({ sets: v })} />}
                          {x.duration_sec ? <Stepper label={tc.seconds} value={x.duration_sec} step={5} min={5} max={600} onChange={(v) => set({ duration_sec: v })} />
                            : <Stepper label={tc.reps} value={repsOf(x) ?? 10} min={1} max={100} onChange={(v) => set(withReps(x, v))} />}
                          <Stepper label={tc.restLabel} value={x.rest_sec ?? 0} step={5} min={0} max={300} format={secs} onChange={(v) => set({ rest_sec: v })} />
                          <div className="grid grid-cols-2 gap-2 pt-1">
                            <button onClick={() => (ex ? setSwap(at) : setPicker(at))} aria-label={`${tc.swap}: ${x.name}`} className="min-h-11 rounded-xl border border-line bg-surface font-semibold">⇄ {tc.swap}</button>
                            <button onClick={() => onChange(removeExercise(s, at))} aria-label={`${tc.removeExercise}: ${x.name}`} className="min-h-11 rounded-xl border border-line bg-surface font-semibold text-danger">{tc.removeExercise}</button>
                          </div>
                        </div>
                      ) : (
                        <div className="pr-2 pb-1 text-[14px] text-muted">
                          {[x.intensity, x.rest_sec ? tc.rest(x.rest_sec) : null, x.tempo ? `tempo ${x.tempo}` : null].filter(Boolean).join(' · ')}
                          {/* For library exercises the cues are behind the "i". */}
                          {!ex && x.cues.length > 0 && <div className="text-text">{x.cues.join(' · ')}</div>}
                          {(x.regression || x.progression) && (
                            <div className="text-[13px]">
                              {x.regression && <span>{tc.easier}: {x.regression}</span>}
                              {x.regression && x.progression && ' · '}
                              {x.progression && <span>{tc.harder}: {x.progression}</span>}
                            </div>
                          )}
                        </div>
                      )}
                    </li>
                  );
                })}
              </ol>
            </section>
          ))}
        </div>
      )}
      {editing && (
        <div className="mt-3 grid gap-2">
          <button onClick={() => setPicker('add')} className="min-h-12 rounded-xl border border-dashed border-line font-semibold text-accent">{tc.addExercise}</button>
          {!single && <button onClick={() => onChange(null)} className="min-h-11 font-semibold text-danger">{tc.removeSession}</button>}
        </div>
      )}
      {missing.length > 0 && <p className="mt-2 text-sm text-muted">{tc.missing(missing)}</p>}
      {saved ? (
        <div className="mt-3">
          <p role="status" className="font-semibold text-done">✓ {tc.savedAs(saved.name)}</p>
          <div className={`mt-2 grid gap-2 ${locked ? 'grid-cols-2' : 'grid-cols-3'}`}>
            <Link to={`/circuits/${saved.id}/play?from=coach`} aria-label={`${t.player.start} ${saved.name}`} className={`${small} min-h-12! bg-done! font-bold text-on-done`}>▶ {t.player.start}</Link>
            <Link to={`/circuits/${saved.id}`} className={`${small} min-h-12!`}>{tc.openWorkout}</Link>
            {!locked && <button onClick={() => openSchedule({ workoutId: saved.id, date: s.date ?? undefined })} className={`${small} min-h-12!`}>{tc.schedule}</button>}
          </div>
        </div>
      ) : canSave && (
        <button onClick={() => setSaving(true)} className={`mt-3 min-h-14 w-full rounded-2xl text-lg font-bold ${single ? 'bg-accent text-on-accent' : 'border border-accent text-accent'}`}>{tc.saveWorkout}</button>
      )}

      {saving && <SaveSheet title={tc.saveTitle} name={s.title} onClose={() => setSaving(false)} onSave={save} />}
      {swap && <SwapSheet of={match(s.blocks[swap.block].exercises[swap.index])!} s={s} library={library} onClose={() => setSwap(null)} onAll={() => { setPicker(swap); setSwap(null); }}
        onPick={(e) => { onChange(swapExercise(s, swap, e)); setSwap(null); }} />}
      {picker && <ExercisePicker onCancel={() => setPicker(null)} onAdd={(list) => {
        if (picker === 'add') onChange(addExercises(s, list));
        else {
          // The first one takes the place; any others you ticked are added.
          const next = swapExercise(s, picker, list[0]);
          onChange(list.length > 1 ? addExercises(next, list.slice(1)) : next);
        }
        setPicker(null);
      }} />}
    </article>
  );
}

function SwapSheet({ of, s, library, onPick, onAll, onClose }: { of: Exercise; s: PlanSession; library: Exercise[]; onPick: (e: Exercise) => void; onAll: () => void; onClose: () => void }) {
  const equipment = useEquipment();
  const profile = useSettings()?.coach ?? defaultProfile();
  const list = useMemo(() => {
    const available = new Set(['bodyweight', ...(equipment ?? []).filter((e) => e.available).map((e) => e.key)]);
    return alternatives(of, library, available, coachLevel(profile), new Set(sessionExercises(s).map((x) => x.library_id ?? '')));
  }, [of, s, library, equipment, profile]);
  return (
    <Sheet title={tc.swapTitle(of.name)} onClose={onClose}>
      {!list.length && <p className="mb-3 text-muted">{tc.noSwap}</p>}
      {list.map((e) => (
        <SheetButton key={e.id} onClick={() => onPick(e)}>
          <span className="min-w-0 py-2"><span className="block">{e.name}</span><span className="block text-sm text-muted">{[t.difficulty[e.difficulty], ...e.primaryMuscles.slice(0, 2).map(muscleLabel)].join(' · ')}</span></span>
        </SheetButton>
      ))}
      <SheetButton onClick={onAll}><span className="text-accent">{tc.allExercises}</span></SheetButton>
    </Sheet>
  );
}
