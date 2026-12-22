import { useState } from 'react';
import { ulid } from 'ulid';
import type { Area, ChallengeDef, JourneyDefinition, ProgressionMode, TrackDef, WorkoutStep } from '../../../domain/journey/engine/types';
import type { Circuit, Difficulty } from '../../../domain/types';
import { t } from '../../../i18n/en';
import { Chip } from '../../../ui/Chip';
import { Stepper } from '../../../ui/Stepper';
import { WorkoutPicker } from '../parts';
import { Check, Conditions, Group, input, Labelled, levelOptions, moved, Moves, replaced, Select, small } from './fields';

const g = t.guided;
const a = g.admin;
const MODES = Object.keys(g.modes) as ProgressionMode[];
export const AREAS = Object.keys(g.areas) as Area[];

interface Props {
  d: JourneyDefinition;
  c: ChallengeDef;
  i: number;
  circuits: Circuit[];
  refName: (ref: string) => string | undefined;
  /** How a workout is stored: by ready-made key when it has one, so it exists on every phone. */
  toRef: (id: string) => string;
  onChange: (c: ChallengeDef) => void;
  onMove: (by: number) => void;
  onRemove: () => void;
  startOpen: boolean;
}

export function ChallengeEditor({ d, c, i, circuits, refName, toRef, onChange, onMove, onRemove, startOpen }: Props) {
  const [open, setOpen] = useState(startOpen);
  /** Adding workouts, or substitutes for one step. */
  const [picker, setPicker] = useState<'steps' | number | null>(null);
  const set = (patch: Partial<ChallengeDef>) => onChange({ ...c, ...patch });
  const setStep = (k: number, patch: Partial<WorkoutStep>) => set({ steps: replaced(c.steps, k, { ...c.steps[k], ...patch }) });
  const setTracks = (tracks: TrackDef[]) => set({ tracks: tracks.length ? tracks : undefined });
  const others = d.challenges.filter((x) => x.id !== c.id);
  /** Also takes the workout off the targets that named it. */
  const removeStep = (k: number) => set({
    steps: c.steps.filter((_, x) => x !== k),
    tracks: c.tracks?.map((x) => ({ ...x, steps: x.steps.filter((y) => y !== c.steps[k].id) })),
    milestones: c.milestones.map((m) => { const steps = m.steps?.filter((x) => x !== c.steps[k].id); return { ...m, steps: steps?.length ? steps : undefined }; }),
  });
  const must = c.steps.filter((s) => !s.optional).length;
  const nameOf = (ref: string) => refName(ref) ?? g.step.missing;
  const title = c.name.trim() || `${a.newChallenge} ${i + 1}`;
  const adaptivePath = d.path === 'adaptive';
  const requires = c.requires === undefined ? 'before' : c.requires.length ? 'chosen' : 'nothing';

  return (
    <li className="rounded-2xl border border-line bg-surface">
      <div className="flex items-center gap-1 pl-3">
        <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} className="flex min-h-14 min-w-0 flex-1 items-center gap-2 py-2 text-left">
          <span aria-hidden className={`text-xl text-muted transition-transform ${open ? 'rotate-90' : ''}`}>›</span>
          <span className="min-w-0 flex-1"><span className="block font-bold break-words">{i + 1}. {title}</span><span className="block text-sm text-muted">{g.modes[c.mode]} · {c.steps.length} {g.workouts.toLowerCase()}</span></span>
        </button>
        <Moves name={title} i={i} n={d.challenges.length} onMove={onMove} onRemove={onRemove} />
      </div>
      {open && (
        <div className="space-y-4 border-t border-line p-3">
          <Labelled label={a.name}><input className={input} value={c.name} onChange={(e) => set({ name: e.target.value })} /></Labelled>
          <Labelled label={a.description}><textarea rows={2} className={`${input} h-auto py-2`} value={c.description} onChange={(e) => set({ description: e.target.value })} /></Labelled>
          <Group label={a.mode}>
            <div className="flex flex-wrap gap-2">{MODES.map((m) => <Chip key={m} active={c.mode === m} onClick={() => set({ mode: m, minWorkouts: undefined })}>{g.modes[m]}</Chip>)}</div>
            <p className="mt-1 text-sm text-muted">{g.modeText[c.mode]}</p>
          </Group>
          {(adaptivePath || c.mode === 'adaptive') && (
            <>
              {adaptivePath && <Check label={a.finale} checked={!!c.finale} onChange={(on) => set({ finale: on || undefined })} />}
              {!c.finale && (
                <div className="grid grid-cols-2 gap-2">
                  <Labelled label={a.area}><Select label={a.area} value={c.area ?? ''} onChange={(v) => set({ area: (v || undefined) as Area | undefined })} options={[['', a.noArea], ...AREAS.map((x): [string, string] => [x, g.areas[x]])]} /></Labelled>
                  <Labelled label={a.level}><Select label={a.level} value={c.level ?? 'beginner'} onChange={(level) => set({ level })} options={levelOptions} /></Labelled>
                </div>
              )}
            </>
          )}

          <Group label={a.workouts}>
            <ol className="space-y-2">
              {c.steps.map((s, k) => (
                <li key={s.id} className="rounded-xl bg-surface-2 p-2 pl-3">
                  <div className="flex items-center gap-1"><span className="min-w-0 flex-1 font-semibold break-words">{k + 1}. {nameOf(s.workout)}</span>
                    <Moves name={nameOf(s.workout)} i={k} n={c.steps.length} onMove={(by) => set({ steps: moved(c.steps, k, by) })} onRemove={() => removeStep(k)} /></div>
                  <div className="mb-1 grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <input aria-label={`${a.stepName}: ${nameOf(s.workout)}`} placeholder={a.stepName} className={input} value={s.name ?? ''} onChange={(e) => setStep(k, { name: e.target.value || undefined })} />
                    <input aria-label={`${a.stepGoal}: ${nameOf(s.workout)}`} placeholder={a.stepGoal} className={input} value={s.goal ?? ''} onChange={(e) => setStep(k, { goal: e.target.value || undefined })} />
                  </div>
                  {c.mode === 'milestone' && <Check label={a.foundation} hint={a.foundationHint} checked={!!s.foundation} onChange={(on) => setStep(k, { foundation: on || undefined })} />}
                  <Check label={a.optional} checked={!!s.optional} onChange={(on) => setStep(k, { optional: on || undefined })} />
                  {c.mode === 'adaptive' && <Select label={`${a.level}: ${nameOf(s.workout)}`} value={s.level ?? ''} onChange={(v) => setStep(k, { level: (v || undefined) as Difficulty | undefined })} options={[['', a.anyLevel], ...levelOptions]} />}
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    {s.alternatives?.map((ref) => <button key={ref} type="button" onClick={() => setStep(k, { alternatives: s.alternatives!.filter((x) => x !== ref) })} aria-label={`${a.remove}: ${nameOf(ref)}`} className="min-h-11 rounded-xl border border-line px-3 text-sm">{nameOf(ref)} <span aria-hidden className="text-danger">✕</span></button>)}
                    <button type="button" onClick={() => setPicker(k)} className="min-h-11 px-1 text-sm font-semibold text-accent">{a.addSubstitute}</button>
                  </div>
                </li>
              ))}
            </ol>
            <button type="button" onClick={() => setPicker('steps')} className={`${small} mt-2 w-full`}>{a.addWorkouts}</button>
          </Group>

          {c.mode === 'sequential' && must > 0 && <Stepper label={a.min} value={Math.min(c.minWorkouts ?? must, must)} min={1} max={must} onChange={(n) => set({ minWorkouts: n === must ? undefined : n })} format={(n) => (n === must ? a.all : String(n))} />}
          {c.mode === 'adaptive' && <Stepper label={a.min} value={c.minWorkouts ?? Math.max(3, c.steps.length)} min={1} max={60} onChange={(minWorkouts) => set({ minWorkouts })} />}

          {c.mode === 'adaptive' && (
            <Group label={a.tracks}>
              <p className="text-sm text-muted">{a.tracksHint}</p>
              <ol className="mt-2 space-y-2">
                {(c.tracks ?? []).map((x, k) => {
                  const patch = (y: Partial<TrackDef>) => setTracks(replaced(c.tracks!, k, { ...x, ...y }));
                  return (
                    <li key={x.id} className="space-y-2 rounded-xl border border-line p-2">
                      <input aria-label={a.trackName} placeholder={a.trackName} className={input} value={x.name} onChange={(e) => patch({ name: e.target.value })} />
                      <div className="flex justify-end"><Moves name={x.name || `${k + 1}`} i={k} n={c.tracks!.length} onMove={(by) => setTracks(moved(c.tracks!, k, by))} onRemove={() => setTracks(c.tracks!.filter((_, y) => y !== k))} /></div>
                      <textarea rows={2} aria-label={`${a.trackText}: ${x.name}`} placeholder={a.trackText} className={`${input} h-auto py-2`} value={x.description} onChange={(e) => patch({ description: e.target.value })} />
                      <Group label={a.trackAreas}><div className="flex flex-wrap gap-2">{AREAS.map((y) => <Chip key={y} active={x.areas.includes(y)} onClick={() => patch({ areas: x.areas.includes(y) ? x.areas.filter((z) => z !== y) : [...x.areas, y] })}>{g.areas[y]}</Chip>)}</div></Group>
                      <Group label={a.trackWorkouts}>{c.steps.map((s) => <Check key={s.id} label={s.name ?? nameOf(s.workout)} checked={x.steps.includes(s.id)} onChange={(on) => patch({ steps: on ? [...x.steps, s.id] : x.steps.filter((y) => y !== s.id) })} />)}</Group>
                    </li>
                  );
                })}
              </ol>
              <button type="button" onClick={() => setTracks([...(c.tracks ?? []), { id: ulid(), name: '', description: '', areas: [], steps: [] }])} className={`${small} mt-2 w-full`}>{a.addTrack}</button>
            </Group>
          )}
          {(c.mode === 'milestone' || c.milestones.length > 0) && (
            <Group label={a.milestones}>
              <ol className="space-y-2">
                {c.milestones.map((m, k) => (
                  <li key={m.id} className="space-y-2 rounded-xl border border-line p-2">
                    <div className="flex items-center gap-1"><input aria-label={a.milestoneName} placeholder={a.milestoneName} className={input} value={m.name} onChange={(e) => set({ milestones: replaced(c.milestones, k, { ...m, name: e.target.value }) })} /></div>
                    <div className="flex justify-end"><Moves name={m.name || `${k + 1}`} i={k} n={c.milestones.length} onMove={(by) => set({ milestones: moved(c.milestones, k, by) })} onRemove={() => set({ milestones: c.milestones.filter((_, x) => x !== k) })} /></div>
                    <textarea rows={2} aria-label={`${a.milestoneText}: ${m.name}`} placeholder={a.milestoneText} className={`${input} h-auto py-2`} value={m.description ?? ''} onChange={(e) => set({ milestones: replaced(c.milestones, k, { ...m, description: e.target.value || undefined }) })} />
                    <Labelled label={a.difficulty}><Select label={`${a.difficulty}: ${m.name}`} value={m.difficulty ?? ''} onChange={(v) => set({ milestones: replaced(c.milestones, k, { ...m, difficulty: (v || undefined) as Difficulty | undefined }) })} options={[['', a.noArea], ...levelOptions]} /></Labelled>
                    {c.steps.filter((s) => !s.foundation).length > 1 && (
                      <Group label={a.milestoneWorkouts}><p className="text-sm text-muted">{a.milestoneWorkoutsHint}</p>
                        {c.steps.filter((s) => !s.foundation).map((s) => <Check key={s.id} label={s.name ?? nameOf(s.workout)} checked={!!m.steps?.includes(s.id)} onChange={(on) => { const steps = on ? [...(m.steps ?? []), s.id] : m.steps!.filter((x) => x !== s.id); set({ milestones: replaced(c.milestones, k, { ...m, steps: steps.length ? steps : undefined }) }); }} />)}
                      </Group>
                    )}
                    <Group label={a.conditions}><Conditions d={d} workouts value={m.conditions} onChange={(conditions) => set({ milestones: replaced(c.milestones, k, { ...m, conditions }) })} /></Group>
                  </li>
                ))}
              </ol>
              <button type="button" onClick={() => set({ milestones: [...c.milestones, { id: ulid(), name: '', conditions: d.tests.length ? [{ type: 'test', testId: d.tests[0].id, target: d.tests[0].kind === 'skill' ? 1 : NaN }] : [] }] })} className={`${small} mt-2 w-full`}>{a.addMilestone}</button>
            </Group>
          )}
          {c.mode !== 'adaptive' && <Check label={a.anyOrder} hint={a.anyOrderHint[c.mode]} checked={!!c.anyOrder} onChange={(on) => set({ anyOrder: on || undefined })} />}

          <Group label={a.requires}>
            <div className="flex flex-wrap gap-2">
              <Chip active={requires === 'before'} onClick={() => set({ requires: undefined })}>{a.before}</Chip>
              <Chip active={requires === 'nothing'} onClick={() => set({ requires: [] })}>{a.nothing}</Chip>
              {others.length > 0 && <Chip active={requires === 'chosen'} onClick={() => set({ requires: [others[Math.max(0, i - 1)]?.id ?? others[0].id] })}>{a.chosen}</Chip>}
            </div>
            {requires === 'chosen' && others.map((x) => <Check key={x.id} label={x.name || '…'} checked={c.requires!.includes(x.id)} onChange={(on) => set({ requires: on ? [...c.requires!, x.id] : c.requires!.filter((y) => y !== x.id) })} />)}
          </Group>
          <Group label={a.unlock}><Conditions d={d} workouts={false} value={c.unlock ?? []} onChange={(x) => set({ unlock: x.length ? x : undefined })} /></Group>
          <Group label={a.complete}><Conditions d={d} workouts value={c.complete ?? []} onChange={(x) => set({ complete: x.length ? x : undefined })} /></Group>
        </div>
      )}
      {picker !== null && <WorkoutPicker circuits={circuits} exclude={[]} onClose={() => setPicker(null)} onAdd={(ids) => {
        const refs = ids.map(toRef);
        if (picker === 'steps') set({ steps: [...c.steps, ...refs.map((workout) => ({ id: ulid(), workout }))] });
        else setStep(picker, { alternatives: [...new Set([...(c.steps[picker].alternatives ?? []), ...refs])].filter((x) => x !== c.steps[picker].workout) });
        setPicker(null);
      }} />}
    </li>
  );
}
