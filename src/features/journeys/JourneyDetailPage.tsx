import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { DndContext, KeyboardSensor, PointerSensor, TouchSensor, closestCenter, useSensor, useSensors, type DragEndEvent } from '@dnd-kit/core';
import { SortableContext, arrayMove, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { db } from '../../data/db';
import { useCircuits, useExerciseMap, useJourney, useSessions } from '../../data/hooks';
import { journeysRepo } from '../../data/repositories';
import { createCircuit } from '../../domain/circuit/factory';
import { journeyProgress, journeySessions, perWeekOf } from '../../domain/journey/journey';
import { formatDuration, summarizeCircuit } from '../../domain/summary/summary';
import type { Circuit, Exercise, Journey } from '../../domain/types';
import { ConfirmDialog, Sheet, SheetButton } from '../../ui/Sheet';
import { Stepper } from '../../ui/Stepper';
import { colorVar, ProgressBar, WorkoutPicker } from './parts';
import { t } from '../../i18n/en';
import { PlanJourneySheet } from '../calendar/PlanJourneySheet';
import { useSchedule } from '../../data/hooks';
import { exportIcs } from '../calendar/icsExport';
import { calendarDefaults } from '../../domain/calendar/schedule';
import { useSettings } from '../../data/hooks';
import { programmeOf } from '../../domain/journey/programmes';
import { ProgrammeSection } from './ProgrammeSection';

function WorkoutRow({ j, c, exMap }: { j: Journey; c: Circuit; exMap: Map<string, Exercise> }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: c.id });
  const s = summarizeCircuit(c, (id) => exMap.get(id));
  return (
    <li ref={setNodeRef} style={{ transform: CSS.Transform.toString(transform), transition, zIndex: isDragging ? 20 : undefined }}
      className={`relative rounded-2xl border border-line bg-surface ${isDragging ? 'shadow-2xl' : ''}`}>
      <div className="flex items-center gap-1 p-2">
        <button {...attributes} {...listeners} className="flex h-14 w-10 shrink-0 touch-none items-center justify-center text-2xl text-muted" aria-label="Drag to reorder">⠿</button>
        <Link to={`/circuits/${c.id}`} className="min-w-0 flex-1 py-1">
          <div className="truncate text-lg font-bold">{c.name}</div>
          <div className="text-[15px] text-muted">{c.isDraft ? t.builder.draft : `${formatDuration(s.totalSec)} · ${t.workouts.exercises(s.exerciseCount)}`}</div>
        </Link>
        {!c.isDraft && s.exerciseCount > 0 && (
          <Link to={`/circuits/${c.id}/play?journey=${j.id}`} className="flex size-14 shrink-0 items-center justify-center rounded-full bg-done text-2xl text-on-done" aria-label={`${t.player.start} ${c.name}`}>▶</Link>
        )}
      </div>
      <div className="flex items-center gap-2 border-t border-line px-3 py-2">
        <Stepper compact label={`${c.name} ${t.journeys.perWeek}`} value={perWeekOf(j, c.id)} min={0} max={7} onChange={(n) => journeysRepo.setPerWeek(j.id, c.id, n)} />
        <span className="flex-1 text-[15px] text-muted">× {t.journeys.perWeek}</span>
        <button onClick={() => journeysRepo.removeWorkout(j.id, c.id)} className="flex size-12 items-center justify-center rounded-xl text-2xl text-danger" aria-label={`${t.journeys.remove}: ${c.name}`}>✕</button>
      </div>
    </li>
  );
}

export function JourneyDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const j = useJourney(id);
  const circuits = useCircuits();
  const sessions = useSessions();
  const exMap = useExerciseMap();
  const [menu, setMenu] = useState(false);
  const [picker, setPicker] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [params, setParams] = useSearchParams();
  // Offered right after creating or editing a journey (?plan=1).
  const [planning, setPlanning] = useState(() => params.get('plan') === '1');
  useEffect(() => { if (params.has('plan')) { params.delete('plan'); setParams(params, { replace: true }); } }, [params, setParams]);
  const [planToast, setPlanToast] = useState<string | null>(null);
  const schedule = useSchedule();
  const settings = useSettings();
  const journeys = useMemo(() => (j ? new Map([[j.id, j]]) : new Map()), [j]);
  const byId = useMemo(() => new Map((circuits ?? []).map((c) => [c.id, c])), [circuits]);
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 120, tolerance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );
  if (j === undefined || !circuits || !sessions || !exMap) return <div className="p-6 text-muted">Loading…</div>;
  if (!j || j.deletedAt) return <div className="p-6 text-muted">Journey not found. <Link className="text-accent" to="/journeys">{t.journeys.back}</Link></div>;

  const workouts = j.workoutIds.map((cid) => byId.get(cid)).filter((c): c is Circuit => !!c);
  const p = journeyProgress(j, sessions, Date.now(), new Set(byId.keys()));
  const done = journeySessions(j, sessions);
  const onDragEnd = (e: DragEndEvent) => {
    if (!e.over || e.active.id === e.over.id) return;
    const ids = workouts.map((c) => c.id);
    void journeysRepo.reorder(j.id, arrayMove(ids, ids.indexOf(String(e.active.id)), ids.indexOf(String(e.over.id))));
  };
  const newWorkout = async () => {
    const c = { ...createCircuit(t.builder.untitled), isDraft: true };
    await db.circuits.add(c);
    await journeysRepo.addWorkouts(j.id, [c.id]);
    navigate(`/circuits/${c.id}`);
  };
  const act = async (fn: () => Promise<unknown>) => { await fn(); setMenu(false); };

  return (
    <div className="flex h-full flex-col">
      <header className="pt-safe flex items-center gap-2 border-b border-line px-2 pb-2">
        <Link to="/journeys" className="flex min-h-12 shrink-0 items-center px-2 text-lg text-accent">‹ {t.journeys.back}</Link>
        <span className="flex-1" />
        <button onClick={() => setMenu(true)} className="flex size-12 items-center justify-center rounded-xl text-2xl" aria-label={t.journeys.actions}>⋯</button>
      </header>
      <div className="flex-1 overflow-y-auto px-4 pb-8">
        <section className="mt-4 overflow-hidden rounded-3xl border border-line bg-surface">
          <div className="h-2" style={{ background: colorVar(j.color) }} />
          <div className="p-4">
            <div className="flex items-center gap-2">
              <span className="text-3xl" aria-hidden>{j.icon}</span>
              <h1 className="min-w-0 flex-1 text-2xl font-bold leading-tight">{j.name}</h1>
            </div>
            <div className="mt-2 flex flex-wrap gap-2 text-[13px]">
              <span className="rounded-md bg-surface-2 px-2 py-0.5">{t.journeys.goal[j.goal]}</span>
              <span className="rounded-md bg-surface-2 px-2 py-0.5">{t.journeys.status[j.status]}</span>
              {j.target && <span className="rounded-md bg-surface-2 px-2 py-0.5">{t.journeys.target}: {j.target.metric} {j.target.value}{j.target.unit ? ` ${j.target.unit}` : ''}</span>}
            </div>
            {j.objective && <p className="mt-3 text-[17px]">{j.objective}</p>}
            {j.status === 'paused' && done.length === 0 && (
              <button onClick={async () => { await journeysRepo.setStatus(j.id, 'active'); setPlanning(true); }} className="mt-4 min-h-14 w-full rounded-2xl bg-accent text-lg font-bold text-on-accent">{t.journeys.startJourney}</button>
            )}
            <div className="mt-4"><ProgressBar p={p} color={j.color} /></div>
            {(() => {
              const upcoming = (schedule ?? []).filter((e) => e.journeyId === j.id && e.status === 'planned').sort((a, b) => a.date.localeCompare(b.date));
              return (
                <div className="mt-3">
                  <div className="grid grid-cols-2 gap-2">
                    <button onClick={() => setPlanning(true)} className="min-h-12 rounded-2xl bg-surface-2 font-semibold">▦ {t.calendar.planJourney}</button>
                    <button disabled={!upcoming.length || !exMap} onClick={() => exportIcs(upcoming, { circuits: byId, journeys, exMap: exMap! }, calendarDefaults(settings?.calendar).feedPrivacy, 'levelapp-journey.ics')}
                      className="min-h-12 rounded-2xl bg-surface-2 font-semibold disabled:opacity-40">{t.calendar.exportJourney}</button>
                  </div>
                  {planToast && <p className="mt-2 font-semibold text-done" role="status">{planToast} · <Link className="text-accent" to="/calendar">{t.calendar.title} ›</Link></p>}
                  {upcoming[0] && !planToast && <p className="mt-2 text-sm text-muted">{t.calendar.nextUp}: {new Date(`${upcoming[0].date}T12:00`).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })}{upcoming[0].startTime ? ` ${upcoming[0].startTime}` : ''} · {byId.get(upcoming[0].workoutId)?.name}</p>}
                </div>
              );
            })()}
            <dl className="mt-3 grid grid-cols-2 gap-3">
              <div className="rounded-xl bg-surface-2 p-3"><dt className="text-sm text-muted">{t.journeys.workouts}</dt><dd className="text-xl font-bold">{t.journeys.progress(p.done, p.planned)}</dd></div>
              <div className="rounded-xl bg-surface-2 p-3"><dt className="text-sm text-muted">{t.journeys.dayLabel}</dt><dd className="text-xl font-bold">{t.journeys.day(p.day, p.totalDays)}</dd></div>
              <div className="rounded-xl bg-surface-2 p-3"><dt className="text-sm text-muted">{t.journeys.streakLabel}</dt><dd className="text-xl font-bold">{p.streak ? `🔥 ${t.journeys.streak(p.streak)}` : t.journeys.noStreak}</dd></div>
              <div className="rounded-xl bg-surface-2 p-3"><dt className="text-sm text-muted">{t.journeys.last7}</dt><dd className="text-xl font-bold">{t.journeys.ofPlan(p.thisWeek, p.weekly)}</dd></div>
            </dl>
          </div>
        </section>

        {(() => { const prog = programmeOf(j); return prog ? <ProgrammeSection p={prog} j={j} sessions={sessions} workouts={workouts} /> : null; })()}

        <h2 className="mt-6 mb-2 text-sm font-semibold uppercase tracking-wide text-muted">{t.journeys.workouts}</h2>
        {workouts.length === 0 && <p className="mb-3 text-muted">{t.journeys.noWorkouts}</p>}
        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
          <SortableContext items={workouts.map((c) => c.id)} strategy={verticalListSortingStrategy}>
            <ul className="space-y-3">{workouts.map((c) => <WorkoutRow key={c.id} j={j} c={c} exMap={exMap} />)}</ul>
          </SortableContext>
        </DndContext>
        <div className="mt-3 grid grid-cols-2 gap-2">
          <button onClick={() => setPicker(true)} className="min-h-14 rounded-2xl bg-surface-2 font-semibold">{t.journeys.addWorkouts}</button>
          <button onClick={newWorkout} className="min-h-14 rounded-2xl bg-surface-2 font-semibold">{t.journeys.newWorkout}</button>
        </div>

        <h2 className="mt-6 mb-2 text-sm font-semibold uppercase tracking-wide text-muted">{t.journeys.history}</h2>
        {done.length === 0 ? <p className="text-muted">{t.journeys.noHistory}</p> : (
          <ul className="divide-y divide-line rounded-2xl border border-line bg-surface">
            {done.map((s) => (
              <li key={s.id}>
                <Link to={`/history/${s.id}`} className="flex min-h-14 items-center gap-3 px-4 py-2">
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold">{s.circuitSnapshot.name}</span>
                    <span className="block text-sm text-muted">{new Date(s.startedAt).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })} · {Math.round(s.activeDurationMs / 60000)} min{s.endedEarly ? ' · ended early' : ''}</span>
                  </span>
                  <span className="text-muted">›</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>

      {planning && <PlanJourneySheet j={j} onClose={() => setPlanning(false)} onDone={(n) => { setPlanning(false); setPlanToast(t.calendar.planned(n)); }} />}
      {picker && <WorkoutPicker circuits={circuits} exclude={j.workoutIds} onClose={() => setPicker(false)}
        onAdd={async (ids) => { await journeysRepo.addWorkouts(j.id, ids); setPicker(false); }} />}
      {menu && (
        <Sheet title={t.journeys.actions} onClose={() => setMenu(false)}>
          <SheetButton onClick={() => navigate(`/journeys/${j.id}/edit`)}>{t.journeys.edit}</SheetButton>
          <SheetButton onClick={() => { setMenu(false); setPlanning(true); }}>▦ {t.calendar.planJourney}</SheetButton>
          <SheetButton onClick={() => act(async () => { const c = await journeysRepo.duplicate(j.id); if (c) navigate(`/journeys/${c.id}`); })}>{t.journeys.duplicate}</SheetButton>
          {j.status === 'active' && <SheetButton onClick={() => act(() => journeysRepo.setStatus(j.id, 'paused'))}>{t.journeys.pause}</SheetButton>}
          {j.status !== 'active' && <SheetButton onClick={() => act(() => journeysRepo.setStatus(j.id, 'active'))}>{j.status === 'archived' ? t.journeys.unarchive : t.journeys.resume}</SheetButton>}
          {j.status !== 'completed' && <SheetButton onClick={() => act(() => journeysRepo.setStatus(j.id, 'completed'))}>{t.journeys.complete}</SheetButton>}
          {j.status !== 'archived' && <SheetButton onClick={() => act(() => journeysRepo.setStatus(j.id, 'archived'))}>{t.journeys.archive}</SheetButton>}
          <SheetButton danger onClick={() => { setMenu(false); setConfirmDelete(true); }}>{t.journeys.delete}</SheetButton>
        </Sheet>
      )}
      {confirmDelete && <ConfirmDialog title={`${t.journeys.delete}?`} body={t.journeys.deleteBody} confirmLabel={t.journeys.delete}
        onCancel={() => setConfirmDelete(false)} onConfirm={async () => { await journeysRepo.remove(j.id); navigate('/journeys', { replace: true }); }} />}
    </div>
  );
}
