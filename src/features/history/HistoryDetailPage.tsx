import { EmptyState } from '../../ui/EmptyState';
import { toast } from '../../state/toastStore';
import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useCircuit, useExerciseMap, useJourney, useSession, useSessions, useSettings } from '../../data/hooks';
import { sessionsRepo } from '../../data/repositories';
import { byExercise, completed, volume } from '../../domain/history/stats';
import { formatDuration } from '../../domain/summary/summary';
import { calendarDefaults } from '../../domain/calendar/schedule';
import { dateIn, timeIn } from '../../domain/calendar/time';
import { fmtDay } from '../calendar/calendarUI';
import { JourneyMark } from '../calendar/parts';
import { repeatUrl } from './HistoryRow';
import { WorkoutMix } from '../balance/WorkoutMix';
import { sessionTally } from '../../domain/history/outcome';
import { ConfirmDialog } from '../../ui/Sheet';
import { EffortPicker } from '../planner/Effort';
import { plannerV2On } from '../planner/flag';
import { t } from '../../i18n/en';
import { Loading } from '../../ui/Loading';
import { CorrectSheet } from '../challenges/CorrectSheet';
import { distanceIn, formatKm, formatTime, isRun } from '../../domain/running/pace';
import { isFreeRun, measured, runsIn } from '../../domain/running/runs';
import { EditRunSheet } from '../running/EditRunSheet';
import { Averages, runLine } from '../running/parts';
import { WeightLog } from './WeightLog';
import { CountedFor } from '../challenges/CountedFor';
import { tour } from '../../ui/tour';


export function HistoryDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const s = useSession(id);
  const exMap = useExerciseMap();
  const sessions = useSessions();
  const circuit = useCircuit(s?.circuitId);
  const journey = useJourney(s?.journeyId);
  const { timeZone } = calendarDefaults(useSettings()?.calendar);
  const [notes, setNotes] = useState('');
  /** The run being edited, by its place in the sets. */
  const [editing, setEditing] = useState<number>();
  const [confirm, setConfirm] = useState(false);
  // A challenge can ask for the missing numbers of a workout.
  const [params, setParams] = useSearchParams();
  const correcting = params.get('correct') === '1';
  const setCorrecting = (on: boolean) => setParams(on ? { correct: '1' } : {}, { replace: true });
  useEffect(() => { if (s) setNotes(s.notes ?? ''); }, [s?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  if (s === undefined && id) return <Loading />;
  if (!s || s.deletedAt) return <EmptyState page icon="clock" title={t.ui.notFound} text={t.ui.notFoundText} actions={[{ label: t.history.back, to: '/history' }]} />;
  const vol = Math.round(volume(s.sets));
  const again = repeatUrl(s, circuit ?? undefined, journey ?? undefined);
  const tally = sessionTally(s);
  const runs = exMap ? measured(s.sets, exMap) : [];
  const own = isFreeRun(s);
  const [result] = own ? runsIn(s) : [];

  return (
    <div className="h-full overflow-y-auto pb-10 pc:px-4">
      <header className="pt-safe sticky top-0 z-10 bg-bg/95 px-2 pb-2 backdrop-blur">
        <button onClick={() => navigate('/history')} className="min-h-12 px-3 text-lg text-accent">‹ {t.history.back}</button>
      </header>
      <div className="px-4">
        <h1 className="text-3xl font-bold leading-tight">{s.circuitSnapshot?.name}</h1>
        <p className="mt-1 text-muted">{fmtDay(dateIn(s.startedAt, timeZone), { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}, {timeIn(s.startedAt, timeZone)}</p>
        <div {...tour('history.facts')} className="mt-3 flex flex-wrap gap-2 text-sm">
          <span className="rounded-md bg-surface-2 px-2 py-1 font-semibold">{formatDuration(s.activeDurationMs / 1000)}</span>
          <span className="rounded-md bg-surface-2 px-2 py-1 font-semibold">{t.history.sets(completed(s.sets).length)}</span>
          {vol > 0 && <span className="rounded-md bg-surface-2 px-2 py-1 font-semibold">{t.history.volume(vol)}</span>}
          {s.endedEarly && <span className="rounded-md bg-surface px-2 py-1 text-muted">{t.history.endedEarly}</span>}
        </div>

        <p className="mt-3 text-[17px]"><span className="font-semibold text-done">{t.history.exercisesDone(tally.done)}</span>{tally.skipped > 0 && <span className="text-muted"> · {t.history.skipped(tally.skipped)}</span>}</p>
        {result && <div className="mt-4 max-w-md"><p className="mb-2 text-xl font-bold tabular-nums">{formatKm(result.distanceM)}</p><Averages kmh={result.kmh} paceSec={result.paceSec} /></div>}
        {own && runs.map(({ x, i }) => <button key={i} onClick={() => setEditing(i)} className="mt-3 min-h-12 w-full max-w-md rounded-xl bg-surface-2 font-semibold">✎ {x.distanceM ? t.running.edit : t.running.addDistance}</button>)}
        {journey && !journey.deletedAt && <Link to={`/journeys/${journey.id}`} aria-label={`${t.history.journey}: ${journey.name}`} className="mt-2 inline-flex min-h-11 items-center"><JourneyMark j={journey} /></Link>}

        <h2 className="mt-6 mb-2 text-lg font-semibold">{plannerV2On() ? t.planner.v2.rate.question : t.history.rpe}</h2>
        {plannerV2On() ? <div className="pc:max-w-3xl"><EffortPicker label={t.planner.v2.rate.question} value={s.rpe} onChange={(rpe) => { void sessionsRepo.update(s.id, { rpe }); toast(t.ui.done.effort); }} /></div> : <div className="grid grid-cols-5 gap-1.5 sm:grid-cols-10 pc:max-w-3xl" role="group" aria-label={t.history.rpe}>
          {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => (
            <button key={n} aria-pressed={s.rpe === n} onClick={async () => { await sessionsRepo.update(s.id, { rpe: s.rpe === n ? undefined : n }); toast(t.ui.done.effort); }}
              className={`min-h-11 rounded-lg font-semibold ${s.rpe === n ? 'bg-accent text-on-accent' : 'bg-surface-2'}`}>{n}</button>
          ))}
        </div>}

        {exMap && completed(s.sets).length > 0 && (
          <details className="group mt-6 rounded-2xl bg-surface px-4 py-1 pc:max-w-3xl">
            <summary className="flex min-h-11 cursor-pointer items-center text-lg font-semibold"><span className="flex-1">{t.balance.mixTitle}</span><span aria-hidden className="text-muted transition-transform group-open:rotate-90">›</span></summary>
            <WorkoutMix session={s} exMap={exMap} title={null} className="pb-3" />
          </details>
        )}

        <h2 className="mt-6 mb-2 text-lg font-semibold">{t.history.exercises}</h2>
        <ul {...tour('history.sets')} className="space-y-2 pc:grid pc:grid-cols-2 pc:gap-2 pc:space-y-0 pc:min-[1500px]:grid-cols-3">
          {byExercise(s).map((line) => {
            const ex = exMap?.get(line.exerciseId);
            return (
            <li key={line.exerciseId} className="rounded-2xl bg-surface p-3">
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-[17px] font-semibold">{ex?.name ?? '—'}</span>
                {line.skipped > 0 && <span className="text-sm text-muted">{t.history.skipped(line.skipped)}</span>}
              </div>
              <div className="mt-1 flex flex-wrap gap-1.5">
                {line.sets.filter((x) => x.status === 'completed').map((x, i) => (
                  <span key={i} className="rounded-md bg-surface-2 px-2 py-0.5 text-sm tabular-nums">
                    {x.side && x.side !== 'both' ? `${x.side === 'left' ? 'L' : 'R'} ` : ''}
                    {x.weightKg ? `${x.weightKg} kg × ` : ''}{x.reps ? `${x.reps}` : x.actualDurationMs ? x.distanceM ? runLine(x.distanceM, x.actualDurationMs) : isRun(ex) ? `${formatTime(x.actualDurationMs / 1000)}${ex?.speedKmh ? ` · ${t.running.about(formatKm(distanceIn(ex.speedKmh, x.actualDurationMs / 1000)))}` : ''}` : `${Math.round(x.actualDurationMs / 1000)} s` : '✓'}
                  </span>
                ))}
              </div>
              {!own && runs.filter(({ x }) => x.exerciseId === line.exerciseId).map(({ x, i }, n, all) => (
                <button key={i} onClick={() => setEditing(i)} className="mt-2 min-h-11 w-full rounded-xl bg-surface-2 text-[15px] font-semibold">✎ {x.distanceM ? t.running.edit : t.running.addDistance}{all.length > 1 ? ` (${n + 1})` : ''}</button>
              ))}
            </li>
            );
          })}
        </ul>
        {!own && completed(s.sets).length > 0 && <button onClick={() => setCorrecting(true)} className="mt-2 min-h-12 w-full rounded-xl bg-surface-2 font-semibold pc:block pc:max-w-md">{t.quests.correct}</button>}
        {exMap && sessions && <WeightLog key={s.id} s={s} sessions={sessions} exMap={exMap} onChange={(sets) => void sessionsRepo.update(s.id, { sets })} />}
        <CountedFor s={s} />

        <h2 className="mt-6 mb-2 text-lg font-semibold">{t.history.notes}</h2>
        <textarea data-private aria-label={t.history.notes} rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} onBlur={async () => { if (notes.trim() === (s.notes ?? '')) return; await sessionsRepo.update(s.id, { notes: notes.trim() || undefined }); toast(t.ui.done.notes); }}
          className="w-full rounded-xl border border-line bg-surface p-3 text-[17px] pc:block pc:max-w-3xl outline-none focus:border-accent" />

        {again
          ? <button onClick={() => navigate(again)} className="mt-6 min-h-14 w-full rounded-2xl bg-done pc:block pc:max-w-md text-lg font-bold text-on-done">▶ {t.history.repeat}</button>
          : <p className="mt-6 text-sm text-muted">{t.history.circuitGone}</p>}
        <button onClick={() => setConfirm(true)} className="mt-3 min-h-12 w-full rounded-xl bg-surface-2 font-semibold text-danger pc:block pc:max-w-md">{t.history.delete}</button>
      </div>
      {correcting && exMap && <CorrectSheet s={s} exMap={exMap} onClose={() => setCorrecting(false)} onSave={async (c) => { await sessionsRepo.update(s.id, c); toast(t.quests.toast.corrected); }} />}
      {editing !== undefined && s.sets[editing] && <EditRunSheet s={s} index={editing} onClose={() => setEditing(undefined)} onSave={async (patch) => { await sessionsRepo.update(s.id, patch); toast(t.running.edited); }} />}
      {confirm && <ConfirmDialog title={t.history.deleteTitle} body={t.history.deleteBody} confirmLabel={t.history.delete}
        onCancel={() => setConfirm(false)} onConfirm={async () => { await sessionsRepo.remove(s.id); toast(t.ui.done.historyDeleted); navigate('/history', { replace: true }); }} />}
    </div>
  );
}
