import { plannerOn } from '../planner/flag';
import { EmptyState } from '../../ui/EmptyState';
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { DndContext, KeyboardSensor, PointerSensor, TouchSensor, closestCenter, useSensor, useSensors, type DragEndEvent } from '@dnd-kit/core';
import { SortableContext, arrayMove, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { useCan } from '../../access/session';
import { db } from '../../data/db';
import { useCircuits } from '../../data/hooks';
import { journeysRepo } from '../../data/repositories';
import { createCircuit } from '../../domain/circuit/factory';
import { calendarDefaults } from '../../domain/calendar/schedule';
import { addDays, durationWeeks, journeyMilestones, journeySessions, liveWorkoutIds, perWeekOf, type WorkoutStanding } from '../../domain/journey/journey';
import { isGuided } from '../../domain/journey/engine/engine';
import { formatDuration, summarizeCircuit } from '../../domain/summary/summary';
import type { Circuit, Equipment, Exercise, Journey } from '../../domain/types';
import { useToast } from '../../state/toastStore';
import { ConfirmDialog, Sheet, SheetButton } from '../../ui/Sheet';
import { Stepper } from '../../ui/Stepper';
import { useScheduleUI, fmtDay, useCalendarData } from '../calendar/calendarUI';
import { exportIcs } from '../calendar/icsExport';
import { PlanJourneySheet } from '../calendar/PlanJourneySheet';
import { WorkoutCard } from '../workouts/WorkoutCard';
import { LevelBadge, useEquipmentMap } from '../workouts/WorkoutMeta';
import { activityDate, JourneyProgressLine, journeyView } from './JourneyCard';
import { GuidedPage } from './guided/GuidedPage';
import { JourneyHistory } from './JourneyHistory';
import { milestoneName, MilestonesEditor } from './Milestones';
import { WorkoutPicker } from './parts';
import { t } from '../../i18n/en';
import { WorkoutMix } from '../balance/WorkoutMix';
import { EndJourney } from './EndJourney';
import { JourneyIcon } from './JourneyIcon';
import { journeyTint } from './tint';
import { Loading } from '../../ui/Loading';
import { tour } from '../../ui/tour';

/** "3 of 16 done", "Optional", "Skipped"… */
function standingText(w: WorkoutStanding): { text: string; tone: string } {
  if (w.optional) return { text: w.done ? t.journeys.optionalDone(w.done) : t.journeys.optional, tone: w.done ? 'text-done' : 'text-muted' };
  if (w.goal === 0) return { text: t.journeys.skippedAll, tone: 'text-muted' };
  const skipped = w.skipped ? ` · ${t.journeys.skippedN(w.skipped)}` : '';
  if (w.goal === undefined) return { text: (w.done ? t.journeys.doneN(w.done) : t.journeys.notDone) + skipped, tone: w.done ? 'text-done' : 'text-muted' };
  if (w.done >= w.goal) return { text: `✓ ${t.journeys.doneOf(w.goal, w.goal)}${w.done > w.goal ? ` · ${t.journeys.extraN(w.done - w.goal)}` : ''}${skipped}`, tone: 'text-done' };
  return { text: t.journeys.doneOf(w.done, w.goal) + skipped, tone: w.done ? 'text-text' : 'text-muted' };
}

function WorkoutRow({ j, c, w, exMap, eqByKey, canTrain, onOptions }: {
  j: Journey; c: Circuit; w?: WorkoutStanding; exMap: Map<string, Exercise>; eqByKey: Map<string, Equipment>; canTrain: boolean; onOptions: () => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: c.id, disabled: !canTrain });
  const status = w && standingText(w);
  const plan = w && !w.optional ? t.journeys.timesAWeek(perWeekOf(j, c.id)) : undefined;
  return (
    <li ref={setNodeRef} style={{ transform: CSS.Transform.toString(transform), transition, zIndex: isDragging ? 20 : undefined }} className={`relative rounded-2xl ${isDragging ? 'shadow-2xl' : ''}`}>
      <WorkoutCard c={c} exMap={exMap} eqByKey={eqByKey} startQuery={`journey=${j.id}`} openedFrom={{ journey: j.id }} locked={w?.locked ? t.journeys.locked : undefined}
        grip={canTrain && <button {...attributes} {...listeners} className="relative z-10 flex size-11 shrink-0 touch-none items-center justify-center text-xl text-muted" aria-label={`${t.journeys.reorder}: ${c.name}`}>⠿</button>}
        footer={canTrain && (
          <button onClick={onOptions} aria-label={`${t.journeys.workoutOptions}: ${c.name}`} aria-haspopup="dialog" className="flex min-h-12 w-full items-center gap-3 px-4 text-left text-[15px]">
            {status && <span className={`min-w-0 flex-1 font-semibold ${status.tone}`}>{status.text}</span>}
            <span className="shrink-0 text-muted">{plan ?? ''} <span aria-hidden>›</span></span>
          </button>
        )} />
    </li>
  );
}

/** How often, optional, skip and remove: the plan for one workout of this journey. */
function WorkoutOptions({ j, c, w, onClose }: { j: Journey; c: Circuit; w?: WorkoutStanding; onClose: () => void }) {
  const toast = useToast((s) => s.show);
  const optional = !!w?.optional;
  const canSkip = !optional && (w?.goal === undefined || w.done < w.goal);
  return (
    <Sheet title={c.name} onClose={onClose}>
      {!optional && (
        <div className="mb-2 rounded-2xl bg-surface-2 px-4 py-2 [&_button]:bg-surface">
          <Stepper label={t.journeys.perWeekLabel} value={perWeekOf(j, c.id)} min={1} max={7} onChange={(n) => journeysRepo.setPerWeek(j.id, c.id, n)} />
        </div>
      )}
      <label className="mb-2 flex min-h-14 items-center gap-3 rounded-2xl bg-surface-2 px-4 py-2">
        <span className="min-w-0 flex-1"><span className="block text-[17px] font-medium">{t.journeys.optional}</span><span className="block text-sm text-muted">{t.journeys.optionalHint}</span></span>
        <input type="checkbox" className="size-6 shrink-0 accent-[var(--color-accent)]" checked={optional} onChange={() => journeysRepo.setOptional(j.id, c.id, !optional)} />
      </label>
      {canSkip && <SheetButton onClick={async () => { onClose(); await journeysRepo.skipOnce(j.id, c.id); toast(t.journeys.skippedToast(c.name)); }}>
        <span><span className="block">{t.journeys.skipOnce}</span><span className="block text-sm text-muted">{t.journeys.skipHint}</span></span>
      </SheetButton>}
      {!!w?.skipped && <SheetButton onClick={async () => { onClose(); await journeysRepo.undoSkip(j.id, c.id); toast(t.ui.done.skipUndone(c.name)); }}>{t.journeys.undoSkip}</SheetButton>}
      <SheetButton danger onClick={async () => { onClose(); const undo = await journeysRepo.removeWorkout(j.id, c.id); toast(t.journeys.removed(c.name), undo && { action: { label: t.ui.undo, run: undo } }); }}>{t.journeys.remove}</SheetButton>
    </Sheet>
  );
}

function Section({ title, action, children }: { title: string; action?: ReactNode; children: ReactNode }) {
  return (
    <section>
      <div className="flex min-h-11 items-center gap-2"><h2 className="flex-1 text-sm font-bold uppercase tracking-wide text-muted">{title}</h2>{action}</div>
      {children}
    </section>
  );
}
const Fact = ({ label, value }: { label: string; value: ReactNode }) => (
  <div className="rounded-xl bg-surface-2 p-3"><dt className="text-sm text-muted">{label}</dt><dd className="text-lg font-bold leading-tight">{value}</dd></div>
);

export function JourneyDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const data = useCalendarData();
  const circuits = useCircuits();
  const eqByKey = useEquipmentMap();
  const canTrain = useCan('training.personal');
  const toast = useToast((s) => s.show);
  const [sheet, setSheet] = useState<'menu' | 'picker' | 'milestones' | 'delete' | null>(null);
  const [ending, setEnding] = useState<{ status: 'completed' | 'archived'; message: string }>();
  const [optionsFor, setOptionsFor] = useState<string | null>(null);
  const [params, setParams] = useSearchParams();
  // Offered right after creating a journey (?plan=1).
  const [planning, setPlanning] = useState(() => params.get('plan') === '1');
  useEffect(() => { if (params.has('plan')) { params.delete('plan'); setParams(params, { replace: true }); } }, [params, setParams]);
  const [planToast, setPlanToast] = useState<string | null>(null);
  const j = id ? data?.journeys.get(id) : undefined;
  const v = useMemo(() => (j && data ? journeyView(j, data) : undefined), [j, data]);
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 120, tolerance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );
  if (!data || !circuits) return <Loading />;
  if (!j || !v) return <EmptyState page icon="target" title={t.ui.notFound} text={t.ui.notFoundText} actions={[{ label: t.ui.empty.toJourneys, to: '/journeys' }]} />;
  if (isGuided(j)) return <GuidedPage j={j} data={data} />;
  if (j.defId) return <div className="p-6 text-muted">{t.guided.notFound} <Link className="text-accent" to="/journeys">{t.journeys.back}</Link></div>;

  const { p, state, level, next } = v;
  const workouts = j.workoutIds.map((cid) => data.circuits.get(cid)).filter((c): c is Circuit => !!c);
  const seconds = new Map(workouts.map((c) => [c.id, summarizeCircuit(c, (x) => data.exMap.get(x)).totalSec]));
  const live = liveWorkoutIds(workouts);
  const weekSec = [...p.workouts].reduce((a, [cid, w]) => a + (w.optional ? 0 : (seconds.get(cid) ?? 0) * perWeekOf(j, cid)), 0);
  const totalSec = [...p.workouts].reduce((a, [cid, w]) => a + (seconds.get(cid) ?? 0) * (w.goal ?? 0), 0);
  const weeks = durationWeeks(j);
  const notStarted = state.kind === 'notStarted';
  const history = journeySessions(j, data.sessions);
  const milestones = journeyMilestones(j, p);
  const mixWeek = workouts.map((c) => ({ c, times: perWeekOf(j, c.id) }));
  const upcoming = data.schedule.filter((e) => e.journeyId === j.id && e.status === 'planned' && e.date >= data.today).sort((a, b) => a.date.localeCompare(b.date));
  const nextMilestone = milestones.find((m) => !m.at && m.need);
  const optioned = optionsFor ? data.circuits.get(optionsFor) : undefined;
  /** When the plan gets there: the share of the journey's days. */
  const expected = (need: number) => (p.planned && p.totalDays && j.status === 'active' ? fmtDay(addDays(j.startDate, Math.ceil((p.totalDays * need) / p.planned) - 1), { day: 'numeric', month: 'short' }) : undefined);

  const onDragEnd = (e: DragEndEvent) => {
    if (!e.over || e.active.id === e.over.id) return;
    const ids = workouts.map((c) => c.id);
    void journeysRepo.reorder(j.id, arrayMove(ids, ids.indexOf(String(e.active.id)), ids.indexOf(String(e.over.id))));
  };
  const newWorkout = async () => {
    const c = { ...createCircuit(t.builder.untitled), isDraft: true };
    await db.circuits.add(c);
    await journeysRepo.addWorkouts(j.id, [c.id]);
    navigate(`/circuits/${c.id}`, { state: { journey: j.id } });
  };
  const act = async (fn: () => Promise<unknown>) => { await fn(); setSheet(null); };
  const end = (s: 'completed' | 'archived') => { setSheet(null); setEnding({ status: s, message: t.ui.done.journeyStatus[s](j.name) }); };
  const status = (s: Journey['status']) => act(async () => { await journeysRepo.setStatus(j.id, s); toast(t.ui.done.journeyStatus[s](j.name)); });

  return (
    <div className="flex h-full flex-col">
      <header className="pt-safe flex items-center gap-2 border-b border-line px-2 pb-2">
        <Link to="/journeys" className="flex min-h-12 shrink-0 items-center px-2 text-lg text-accent">‹ {t.journeys.back}</Link>
        <span className="flex-1" />
        {canTrain && <button onClick={() => setSheet('menu')} className="flex size-12 items-center justify-center rounded-xl text-2xl" aria-label={t.journeys.actions}>⋯</button>}
      </header>
      <div className="flex-1 overflow-y-auto px-4 pb-8 pc:px-8">
        <section {...tour('journey.overview')} className="mt-4 overflow-hidden rounded-3xl border border-line bg-surface">
          <div className="h-1.5" style={{ background: journeyTint(j) }} />
          <div className="p-4">
            <div className="flex items-start gap-3">
              <JourneyIcon icon={j.icon} tint={journeyTint(j)} className="size-14" />
              <div className="min-w-0 flex-1">
                <h1 className="text-2xl font-bold leading-tight break-words">{j.name}</h1>
                <p className="mt-1 flex flex-wrap items-center gap-x-3 text-[15px] text-muted"><span>{t.journeys.goal[j.goal]}</span>{level && <LevelBadge level={level} />}{notStarted && <span>{t.journeys.state.notStarted}</span>}</p>
              </div>
            </div>
            {!notStarted && <div className="mt-4"><JourneyProgressLine v={v} /></div>}
            {canTrain && j.status === 'paused' && history.length === 0 && (
              <button {...tour('journey.start')} onClick={async () => { await journeysRepo.setStatus(j.id, 'active'); setPlanning(true); }} className="mt-4 min-h-14 w-full rounded-2xl bg-accent text-lg font-bold text-on-accent">{t.journeys.startJourney}</button>
            )}
            {canTrain && next && (
              <Link {...tour('journey.next')} to={`/circuits/${next.id}/play?${v.nextQuery}`} className="mt-4 flex min-h-14 flex-col items-center justify-center rounded-2xl bg-done px-3 py-1.5 text-center text-on-done">
                <span className="text-lg font-bold leading-tight">▶ {t.journeys.startNext}</span><span className="line-clamp-1 text-sm font-semibold">{next.name}</span>
              </Link>
            )}
            {canTrain && next && plannerOn() && !next.isDraft && <button type="button" onClick={() => useScheduleUI.getState().open({ workoutId: next.id, journeyId: j.id })} className="mt-2 min-h-12 w-full rounded-2xl bg-surface-2 font-semibold">{t.planner.schedule}</button>}
            {canTrain && state.kind === 'finished' && (
              <div className="mt-4 rounded-2xl bg-surface-2 p-3">
                <p className="font-bold text-done">{t.journeys.allDone}</p>
                <button onClick={() => setEnding({ status: 'completed', message: t.journeys.completedToast(j.name) })} className="mt-2 min-h-12 w-full rounded-xl bg-done font-bold text-on-done">{t.journeys.complete}</button>
              </div>
            )}
            {j.status === 'active' && !next && state.kind !== 'finished' && p.day > 0 && p.weekly > 0 && <p className="mt-4 font-semibold text-done">✓ {t.today.weekDone}</p>}
          </div>
        </section>

        <div className="mt-3 grid grid-cols-1 gap-x-6 gap-y-3 lg:grid-cols-2 lg:items-start">
          <div className="min-w-0 space-y-3">
            <Section title={t.journeys.overview}>
              <div className="rounded-2xl border border-line bg-surface p-4">
                {j.objective && <><h3 className="text-sm font-semibold text-muted">{t.journeys.objective}</h3><p className="whitespace-pre-line text-[17px]">{j.objective}</p></>}
                {j.target && <p className="mt-1 font-semibold">{t.journeys.target}: {j.target.metric} {j.target.value}{j.target.unit ? ` ${j.target.unit}` : ''}</p>}
                {j.description && <p className="mt-3 whitespace-pre-line text-[15px] text-muted">{j.description}</p>}
                <h3 className={`text-sm font-semibold text-muted ${j.objective || j.target || j.description ? 'mt-3' : ''}`}>{t.journeys.expected}</h3>
                <p className="text-[15px]">{p.weekly ? t.journeys.expectedText(p.weekly, formatDuration(Math.round(weekSec / 60) * 60), weeks) : t.journeys.expectedNone}{j.endDate && !notStarted && p.weekly > 0 ? ` ${t.journeys.expectedEnd(fmtDay(j.endDate, { day: 'numeric', month: 'long' }))}` : ''}{j.inOrder ? ` ${t.journeys.inOrderNote}` : ''}</p>
                <WorkoutMix week={mixWeek} exMap={data.exMap} title={t.balance.journeyMix} className="mt-4" />
                <dl className="mt-3 grid grid-cols-2 gap-2">
                  <Fact label={t.journeys.totalWorkouts} value={p.planned ?? t.journeys.perWeekN(p.weekly)} />
                  <Fact label={t.journeys.totalTime} value={p.planned !== undefined ? formatDuration(Math.round(totalSec / 60) * 60) : t.journeys.timePerWeek(formatDuration(Math.round(weekSec / 60) * 60))} />
                </dl>
                {canTrain && (
                  <div className="mt-3 grid grid-cols-2 gap-2">
                    <button onClick={() => setPlanning(true)} className="min-h-12 rounded-2xl bg-surface-2 px-2 font-semibold">{t.calendar.planJourney}</button>
                    <button disabled={!upcoming.length} onClick={() => exportIcs(upcoming, { circuits: data.circuits, journeys: data.journeys, exMap: data.exMap }, calendarDefaults(data.settings.calendar).feedPrivacy, 'levelapp-journey.ics')}
                      className="min-h-12 rounded-2xl bg-surface-2 px-2 font-semibold disabled:opacity-40">{t.calendar.exportJourney}</button>
                  </div>
                )}
                {planToast && <p className="mt-2 font-semibold text-done" role="status">{planToast} · <Link className="text-accent" to="/calendar">{t.calendar.title} ›</Link></p>}
                {upcoming[0] && !planToast && <p className="mt-2 text-sm text-muted">{t.calendar.nextUp}: {fmtDay(upcoming[0].date)}{upcoming[0].startTime ? ` ${upcoming[0].startTime}` : ''} · {data.circuits.get(upcoming[0].workoutId)?.name}</p>}
              </div>
            </Section>

            <Section title={t.journeys.plan}>
              {workouts.length === 0 && <p className="mb-3 text-muted">{t.journeys.noWorkouts}</p>}
              <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
                <SortableContext items={workouts.map((c) => c.id)} strategy={verticalListSortingStrategy}>
                  <ul className="space-y-3">{workouts.map((c) => <WorkoutRow key={c.id} j={j} c={c} w={live.has(c.id) ? p.workouts.get(c.id) : undefined} exMap={data.exMap} eqByKey={eqByKey} canTrain={canTrain} onOptions={() => setOptionsFor(c.id)} />)}</ul>
                </SortableContext>
              </DndContext>
              {canTrain && (
                <div className="mt-3 grid grid-cols-2 gap-2">
                  <button onClick={() => setSheet('picker')} className="min-h-14 rounded-2xl bg-surface-2 font-semibold">{t.journeys.addWorkouts}</button>
                  <button onClick={newWorkout} className="min-h-14 rounded-2xl bg-surface-2 font-semibold">{t.journeys.newWorkout}</button>
                </div>
              )}
            </Section>
          </div>

          <div className="min-w-0 space-y-3">
            {!notStarted && (
              <Section title={t.journeys.progressTitle}>
                <dl className="grid grid-cols-2 gap-2">
                  <Fact label={t.journeys.completed} value={p.done} />
                  <Fact label={t.journeys.remaining} value={p.planned === undefined ? t.journeys.noEnd : p.planned - p.done} />
                  <Fact label={t.journeys.frequency} value={t.journeys.aWeek(p.frequency, p.weekly)} />
                  <Fact label={t.journeys.streakLabel} value={p.streak ? t.journeys.streak(p.streak) : t.journeys.noStreak} />
                </dl>
                {(p.extra > 0 || p.skipped > 0) && <p className="mt-2 text-sm text-muted">{[p.extra > 0 && t.journeys.extraNote(p.extra), p.skipped > 0 && t.journeys.skippedNote(p.skipped)].filter(Boolean).join(' ')}</p>}
              </Section>
            )}

            <Section title={t.journeys.milestones.title} action={canTrain && <button onClick={() => setSheet('milestones')} className="min-h-11 px-2 text-sm font-semibold text-accent">{t.journeys.milestones.edit}</button>}>
              <ol className="divide-y divide-line rounded-2xl border border-line bg-surface">
                {milestones.map((m) => {
                  const hand = m.own && !m.own.workouts;
                  const toggle = () => {
                    void journeysRepo.setMilestones(j.id, (j.milestones ?? []).map((x) => (x.id === m.own!.id ? { ...x, doneAt: x.doneAt ? undefined : Date.now() } : x)));
                    if (!m.at) toast(t.journeys.milestones.toast(milestoneName(m)));
                  };
                  const mark = `flex size-7 shrink-0 items-center justify-center rounded-full border-2 text-sm font-black ${m.at ? 'border-done bg-done text-on-done' : 'border-line text-transparent'}`;
                  return (
                    <li key={m.key} className="flex min-h-14 items-center gap-1 pr-4">
                      {hand && canTrain
                        ? <button onClick={toggle} aria-pressed={!!m.at} aria-label={milestoneName(m)} className="flex size-14 shrink-0 items-center justify-center"><span className={mark} aria-hidden>✓</span></button>
                        : <span className="flex size-14 shrink-0 items-center justify-center"><span className={mark} aria-hidden>✓</span></span>}
                      <span className="min-w-0 flex-1 py-2">
                        <span className={`block break-words ${m.at ? 'font-bold' : 'font-medium'}`}>{milestoneName(m)}</span>
                        <span className="block text-sm text-muted">
                          {m.at ? t.journeys.milestones.reachedOn(activityDate(m.at)) : hand ? t.journeys.milestones.byHand
                            : m === nextMilestone && p.done > 0 ? t.journeys.milestones.toGo(m.need! - p.done)
                              : [t.journeys.milestones.after(m.need!), m.kind !== 'own' && m.kind !== 'first' && expected(m.need!) && t.journeys.milestones.around(expected(m.need!)!)].filter(Boolean).join(' · ')}
                        </span>
                      </span>
                    </li>
                  );
                })}
              </ol>
            </Section>

            <Section title={t.journeys.history}>
              <JourneyHistory sessions={history} />
            </Section>
          </div>
        </div>
      </div>

      {planning && <PlanJourneySheet j={j} onClose={() => setPlanning(false)} onDone={(n) => { setPlanning(false); setPlanToast(t.calendar.planned(n)); }} />}
      {optioned && j.workoutIds.includes(optioned.id) && <WorkoutOptions j={j} c={optioned} w={p.workouts.get(optioned.id)} onClose={() => setOptionsFor(null)} />}
      {sheet === 'milestones' && (
        <Sheet title={t.journeys.milestones.title} onClose={() => setSheet(null)} footer={<button onClick={() => setSheet(null)} className="min-h-14 w-full rounded-2xl bg-accent text-lg font-bold text-on-accent">{t.journeys.done}</button>}>
          <p className="mb-3 text-muted">{t.journeys.milestones.hint}</p>
          <div className="pb-4"><MilestonesEditor value={j.milestones ?? []} onChange={(m) => journeysRepo.setMilestones(j.id, m)} /></div>
        </Sheet>
      )}
      {sheet === 'picker' && <WorkoutPicker circuits={circuits} exclude={j.workoutIds} onClose={() => setSheet(null)}
        onAdd={async (ids) => { await journeysRepo.addWorkouts(j.id, ids); setSheet(null); toast(t.ui.done.journeyWorkouts(ids.length)); }} />}
      {sheet === 'menu' && (
        <Sheet title={t.journeys.actions} onClose={() => setSheet(null)}>
          <SheetButton onClick={() => navigate(`/journeys/${j.id}/edit`)}>{t.journeys.edit}</SheetButton>
          <SheetButton onClick={() => { setSheet(null); setPlanning(true); }}>{t.calendar.planJourney}</SheetButton>
          <SheetButton onClick={() => act(async () => { const c = await journeysRepo.duplicate(j.id); if (c) { navigate(`/journeys/${c.id}`); toast(t.ui.done.journeyCreated(c.name)); } })}>{t.journeys.duplicate}</SheetButton>
          {j.status === 'active' && <SheetButton onClick={() => status('paused')}>{t.journeys.pause}</SheetButton>}
          {j.status !== 'active' && <SheetButton onClick={() => status('active')}>{j.status === 'archived' ? t.journeys.unarchive : t.journeys.resume}</SheetButton>}
          {j.status !== 'completed' && <SheetButton onClick={() => end('completed')}>{t.journeys.complete}</SheetButton>}
          {j.status !== 'archived' && <SheetButton onClick={() => end('archived')}>{t.journeys.archive}</SheetButton>}
          <SheetButton danger onClick={() => setSheet('delete')}>{t.journeys.delete}</SheetButton>
        </Sheet>
      )}
      {ending && <EndJourney j={j} {...ending} onDone={() => setEnding(undefined)} />}
      {sheet === 'delete' && <ConfirmDialog title={`${t.journeys.delete}?`} body={t.journeys.deleteBody} confirmLabel={t.journeys.delete}
        onCancel={() => setSheet(null)} onConfirm={async () => { await journeysRepo.remove(j.id); toast(t.ui.done.journeyDeleted(j.name), { action: { label: t.ui.undo, run: () => journeysRepo.restore(j.id) } }); navigate('/journeys', { replace: true }); }} />}
    </div>
  );
}
