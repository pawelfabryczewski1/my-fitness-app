import { toast } from '../../state/toastStore';
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { db } from '../../data/db';
import { useCircuits, useExerciseMap } from '../../data/hooks';
import { journeysRepo } from '../../data/repositories';
import { LEVELS } from '../../domain/circuit/profile';
import { COLORS, GOALS, ICONS, addDays, createJourney, daysBetween, isOptional, journeyLevel, perWeekOf } from '../../domain/journey/journey';
import { formatDuration, summarizeCircuit } from '../../domain/summary/summary';
import type { Circuit, Exercise, Journey } from '../../domain/types';
import { Chip } from '../../ui/Chip';
import { Stepper } from '../../ui/Stepper';
import { MilestonesEditor } from './Milestones';
import { colorVar, WorkoutPicker } from './parts';
import { t } from '../../i18n/en';
import { JourneyIcon, journeyIconName } from './JourneyIcon';

const field = 'h-12 w-full rounded-xl border border-line bg-bg px-3 text-[17px]';
const area = 'w-full rounded-xl border border-line bg-bg p-3 text-[17px]';
const label = 'mb-1 block text-sm font-semibold text-muted';

function Part({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
  return (
    <section className="space-y-4 rounded-3xl bg-surface p-4">
      <div><h2 className="text-lg font-bold">{title}</h2>{hint && <p className="text-sm text-muted">{hint}</p>}</div>
      {children}
    </section>
  );
}

/** Create or change a journey: goal, plan, workouts and milestones on one page. Only a name is needed. */
export function JourneyEditorPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const circuits = useCircuits();
  const exMap = useExerciseMap();
  const [j, setJ] = useState<Journey | null>(id ? null : createJourney({ name: '' }));
  const [picker, setPicker] = useState(false);
  const [more, setMore] = useState(false);
  useEffect(() => { if (id) void db.journeys.get(id).then((x) => { if (x?.defId) navigate(`/journeys/${id}`, { replace: true }); else setJ(x ?? null); }); }, [id, navigate]);
  const byId = useMemo(() => new Map((circuits ?? []).map((c) => [c.id, c])), [circuits]);
  if (!j || !circuits || !exMap) return <div className="p-6 text-muted">Loading…</div>;

  const set = (patch: Partial<Journey>) => setJ({ ...j, ...patch });
  const weeks = j.endDate ? Math.max(1, Math.round((daysBetween(j.startDate, j.endDate) + 1) / 7)) : 0;
  const setWeeks = (w: number) => set({ endDate: w ? addDays(j.startDate, w * 7 - 1) : undefined });
  const workouts = j.workoutIds.map((x) => byId.get(x)).filter((c): c is Circuit => !!c);
  const estimated = journeyLevel({ ...j, difficulty: undefined }, byId, exMap as Map<string, Exercise>);
  const move = (at: number, by: number) => {
    const ids = workouts.map((c) => c.id);
    [ids[at], ids[at + by]] = [ids[at + by], ids[at]];
    set({ workoutIds: ids });
  };
  const removeWorkout = (cid: string) => {
    const { [cid]: _gone, ...perWeek } = j.perWeek ?? {};
    set({ workoutIds: j.workoutIds.filter((x) => x !== cid), perWeek, optionalIds: j.optionalIds?.filter((x) => x !== cid), skips: j.skips?.filter((x) => x.workoutId !== cid) });
  };
  const save = async () => {
    await journeysRepo.save({ ...j, name: j.name.trim() || t.journeys.untitled, objective: j.objective.trim(), description: j.description?.trim() || undefined,
      target: j.target?.metric.trim() ? { ...j.target, metric: j.target.metric.trim() } : undefined });
    toast(id ? t.ui.done.journeySaved(j.name.trim() || t.journeys.untitled) : t.ui.done.journeyCreated(j.name.trim() || t.journeys.untitled));
    navigate(`/journeys/${j.id}${!id && j.workoutIds.length ? '?plan=1' : ''}`, { replace: true });
  };

  return (
    <div className="flex h-full flex-col">
      <header className="pt-safe flex items-center gap-2 border-b border-line px-2 pb-2">
        <button onClick={() => navigate(-1)} className="min-h-12 px-2 text-lg text-accent">{t.journeys.cancel}</button>
        <h1 className="min-w-0 flex-1 truncate text-center text-lg font-bold">{id ? t.journeys.edit : t.journeys.newTitle}</h1>
        <button onClick={save} className="min-h-12 rounded-xl bg-accent px-4 font-bold text-on-accent">{t.journeys.save.split(' ')[0]}</button>
      </header>
      <div className="flex-1 overflow-y-auto px-4 py-4">
        <div className="mx-auto max-w-2xl space-y-4">
          <Part title={t.journeys.partGoal}>
            <div>
              <label className={label} htmlFor="jn">{t.journeys.name}</label>
              <input id="jn" className={field} value={j.name} onChange={(e) => set({ name: e.target.value })} placeholder={t.journeys.namePlaceholder} />
            </div>
            <div>
              <label className={label} htmlFor="jo">{t.journeys.objective}</label>
              <textarea id="jo" rows={2} className={area} value={j.objective} onChange={(e) => set({ objective: e.target.value })} placeholder={t.journeys.objectivePlaceholder} />
            </div>
            <div>
              <label className={label} htmlFor="jd">{t.journeys.description}</label>
              <textarea id="jd" rows={2} className={area} value={j.description ?? ''} onChange={(e) => set({ description: e.target.value })} placeholder={t.journeys.descriptionPlaceholder} />
            </div>
            <div>
              <span className={label}>{t.journeys.icon}</span>
              <div className="flex flex-wrap gap-2">
                {[...new Set([...ICONS, j.icon])].map((ic) => (
                  <button key={ic} onClick={() => set({ icon: ic })} aria-pressed={j.icon === ic} aria-label={`${t.journeys.icon}: ${journeyIconName(ic)}`}
                    className={`flex size-12 items-center justify-center rounded-xl ${j.icon === ic ? 'bg-accent text-on-accent' : 'bg-surface-2'}`}><JourneyIcon icon={ic} className="size-7" /></button>
                ))}
              </div>
            </div>
            <div>
              <span className={label}>{t.journeys.category}</span>
              <div className="flex flex-wrap gap-2">{GOALS.map((g) => <Chip key={g} active={j.goal === g} onClick={() => set({ goal: g })}>{t.journeys.goal[g]}</Chip>)}</div>
            </div>
            <div>
              <span className={label}>{t.library.difficulty}</span>
              <div className="flex flex-wrap gap-2">
                <Chip active={!j.difficulty} onClick={() => set({ difficulty: undefined })}>{t.builder.difficultyAuto(estimated && t.difficulty[estimated])}</Chip>
                {LEVELS.map((l) => <Chip key={l} active={j.difficulty === l} onClick={() => set({ difficulty: l })}>{t.difficulty[l]}</Chip>)}
              </div>
            </div>
          </Part>

          <Part title={t.journeys.partPlan} hint={weeks ? undefined : t.journeys.noEndHint}>
            <Stepper label={t.journeys.duration} value={weeks} min={0} max={52} onChange={setWeeks} format={(w) => (w ? t.journeys.weeks(w) : t.journeys.noEnd)} />
            <div>
              <label className={label} htmlFor="js">{t.journeys.start}</label>
              <input id="js" type="date" className={field} value={j.startDate}
                onChange={(e) => { if (!e.target.value) return; setJ({ ...j, startDate: e.target.value, endDate: weeks ? addDays(e.target.value, weeks * 7 - 1) : undefined }); }} />
              {j.endDate && <p className="mt-1 text-sm text-muted">{t.journeys.ends(j.endDate)}</p>}
            </div>
          </Part>

          <Part title={t.journeys.workouts} hint={t.journeys.workoutsHint}>
            {workouts.length > 0 && (
              <ul className="space-y-2">
                {workouts.map((c, i) => {
                  const optional = isOptional(j, c.id);
                  return (
                    <li key={c.id} className="rounded-2xl bg-surface-2 p-2 pl-3">
                      <div className="flex items-center gap-1">
                        <span className="min-w-0 flex-1"><span className="line-clamp-2 font-semibold break-words">{c.name}</span><span className="block text-sm text-muted">{formatDuration(summarizeCircuit(c, (x) => exMap.get(x)).totalSec)}{optional ? ` · ${t.journeys.optional}` : ''}</span></span>
                        <button onClick={() => move(i, -1)} disabled={i === 0} aria-label={`${t.journeys.moveUp}: ${c.name}`} className="size-11 shrink-0 text-xl text-muted disabled:opacity-30">↑</button>
                        <button onClick={() => move(i, 1)} disabled={i === workouts.length - 1} aria-label={`${t.journeys.moveDown}: ${c.name}`} className="size-11 shrink-0 text-xl text-muted disabled:opacity-30">↓</button>
                        <button onClick={() => removeWorkout(c.id)} aria-label={`${t.journeys.remove}: ${c.name}`} className="size-11 shrink-0 text-xl text-danger">✕</button>
                      </div>
                      {!optional && <div className="[&_button]:bg-surface"><Stepper label={t.journeys.perWeekLabel} value={perWeekOf(j, c.id)} min={1} max={7} onChange={(n) => set({ perWeek: { ...j.perWeek, [c.id]: n } })} /></div>}
                    </li>
                  );
                })}
              </ul>
            )}
            <button onClick={() => setPicker(true)} className="min-h-12 w-full rounded-xl bg-surface-2 font-semibold">{t.journeys.addWorkouts}</button>
            <label className="flex min-h-12 items-center gap-3">
              <span className="min-w-0 flex-1"><span className="block font-medium">{t.journeys.inOrder}</span><span className="block text-sm text-muted">{t.journeys.inOrderHint}</span></span>
              <input type="checkbox" className="size-6 shrink-0 accent-[var(--color-accent)]" checked={!!j.inOrder} onChange={(e) => set({ inOrder: e.target.checked || undefined })} />
            </label>
          </Part>

          <Part title={t.journeys.milestones.title} hint={t.journeys.milestones.hint}>
            <MilestonesEditor value={j.milestones ?? []} onChange={(milestones) => set({ milestones })} />
          </Part>

          <section className="rounded-3xl bg-surface p-4">
            <h2><button onClick={() => setMore(!more)} aria-expanded={more} className="flex min-h-11 w-full items-center text-left text-lg font-bold"><span className="flex-1">{t.journeys.more}</span><span aria-hidden className={`text-xl text-muted transition-transform ${more ? 'rotate-90' : ''}`}>›</span></button></h2>
            {more && (
              <div className="space-y-4 pt-3">
                <div>
                  <span className={label}>{t.journeys.targetMetric}</span>
                  <div className="grid grid-cols-[1fr_5rem_4.5rem] gap-2">
                    <input className={field} aria-label={t.journeys.targetMetric} placeholder={t.journeys.metricPlaceholder} value={j.target?.metric ?? ''}
                      onChange={(e) => set({ target: { value: j.target?.value ?? 0, unit: j.target?.unit, metric: e.target.value } })} />
                    <input className={field} aria-label={t.journeys.value} type="number" inputMode="decimal" value={j.target?.value ?? ''}
                      onChange={(e) => set({ target: { metric: j.target?.metric ?? '', unit: j.target?.unit, value: Number(e.target.value) } })} />
                    <input className={field} aria-label={t.journeys.unit} placeholder="kg" value={j.target?.unit ?? ''}
                      onChange={(e) => set({ target: { metric: j.target?.metric ?? '', value: j.target?.value ?? 0, unit: e.target.value || undefined } })} />
                  </div>
                </div>
                <div>
                  <span className={label}>{t.journeys.color}</span>
                  <div className="flex flex-wrap gap-3">
                    {COLORS.map((c) => (
                      <button key={c} onClick={() => set({ color: c })} aria-label={c} aria-pressed={j.color === c}
                        className={`size-12 rounded-full border-4 ${j.color === c ? 'border-text' : 'border-transparent'}`} style={{ background: colorVar(c) }} />
                    ))}
                  </div>
                </div>
              </div>
            )}
          </section>
          <button onClick={save} className="min-h-14 w-full rounded-2xl bg-accent text-lg font-bold text-on-accent">{t.journeys.save}</button>
        </div>
      </div>
      {picker && <WorkoutPicker circuits={circuits} exclude={j.workoutIds} onClose={() => setPicker(false)}
        onAdd={(ids) => { set({ workoutIds: [...j.workoutIds, ...ids] }); setPicker(false); }} />}
    </div>
  );
}
