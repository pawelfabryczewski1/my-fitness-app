import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { ulid } from 'ulid';
import { unlockAudio } from '../../cues/audio';
import { unlockSpeech } from '../../cues/speech';
import { useWakeLock } from '../../cues/useWakeLock';
import { useCircuit, useCircuits, useEquipment, useExerciseMap, useJourney, useSessions, useSettings } from '../../data/hooks';
import { journeysRepo, sessionsRepo } from '../../data/repositories';
import * as clock from '../../domain/clock/playerClock';
import type { PlayerEvent, PlayerState } from '../../domain/clock/playerClock';
import { summarizeCircuit } from '../../domain/summary/summary';
import { buildTimeline } from '../../domain/timeline/buildTimeline';
import type { SetLog, WorkoutSession } from '../../domain/types';
import { journeyProgress, liveWorkoutIds, newMilestones } from '../../domain/journey/journey';
import { ConfirmDialog } from '../../ui/Sheet';
import { cueCountdown, cueFinish, cuePhaseStart } from './cueDirector';
import { milestoneName } from '../journeys/Milestones';
import { FinishScreen } from './FinishScreen';
import { PlayerScreen } from './PlayerScreen';
import { PreStart } from './PreStart';
import { SAVE_KEY, canResume, readSaved, type SavedWorkout } from './savedWorkout';
import { t } from '../../i18n/en';
import { useExplainerUI } from '../explainer/explainerStore';

export function PlayerPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  // Started from a journey: the session counts towards it.
  const [params] = useSearchParams();
  const journeyId = params.get('journey') ?? undefined;
  // Started from the calendar: this entry is the one marked done.
  const scheduleId = params.get('schedule') ?? undefined;
  const journey = useJourney(journeyId);
  const sessions = useSessions();
  const circuits = useCircuits();
  // Started from Today: go back there. Otherwise back to where the workout came from.
  /** The home screen it was started from, to return to. */
  const from = params.get('from');
  const home = from === 'today' ? { to: '/', label: t.nav.today } : from === 'workouts' ? { to: '/workouts', label: t.builder.back } : undefined;
  const exitTo = home ? home.to : scheduleId ? '/calendar' : journeyId ? `/journeys/${journeyId}` : '/workouts';
  const circuit = useCircuit(id);
  const exMap = useExerciseMap();
  const equipment = useEquipment();
  const settings = useSettings();

  // Freeze the circuit when the workout starts so edits elsewhere can't shift the timeline.
  const [frozen, setFrozen] = useState<typeof circuit>(undefined);
  const active = frozen ?? circuit;
  const timeline = useMemo(() => (active ? buildTimeline(active) : null), [active]);
  const [state, setState] = useState<PlayerState | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [confirmEnd, setConfirmEnd] = useState(false);
  const lastBeep = useRef('');
  // Explainer: after an auto-pause, Resume runs a 3-2-1 countdown (resumeIn) or is offered (offerResume).
  const [resumeIn, setResumeIn] = useState<number | null>(null);
  const [offerResume, setOfferResume] = useState(false);
  const stateRef = useRef<PlayerState | null>(null);
  stateRef.current = state;

  const playing = !!state && !clock.isFinished(state);
  useWakeLock(playing);

  // Offer to continue a workout that was interrupted (app closed, phone restarted).
  useEffect(() => {
    if (!circuit || state) return;
    const saved = readSaved();
    if (canResume(saved, circuit, Date.now())) {
      setFrozen(circuit);
      setState(clock.pause(saved.state, Date.now()));
    }
  }, [circuit, state]);

  // Persist every change while playing.
  useEffect(() => {
    if (!state || !active) return;
    if (clock.isFinished(state)) localStorage.removeItem(SAVE_KEY);
    else localStorage.setItem(SAVE_KEY, JSON.stringify({ circuitId: active.id, circuitUpdatedAt: active.updatedAt, state, query: params.toString() } satisfies SavedWorkout));
  }, [state, active, params]);

  const handleEvents = useCallback(
    (events: PlayerEvent[], st: PlayerState) => {
      if (!timeline || !settings || !exMap || !events.length) return;
      const last = events.at(-1)!;
      // After coming back from the background, only announce what is happening now.
      if (last.type === 'finished') cueFinish(settings);
      else if (Date.now() - st.phaseStartedAt < 2000) cuePhaseStart(timeline, last.phaseIndex, exMap, settings);
    },
    [timeline, settings, exMap],
  );

  // The loop only re-renders; time always comes from Date.now().
  useEffect(() => {
    if (!playing || !timeline || !settings) return;
    const iv = window.setInterval(() => {
      const n = Date.now();
      const cur = stateRef.current!;
      const { state: next, events } = clock.tick(timeline, cur, n);
      if (next !== cur) {
        setState(next);
        handleEvents(events, next);
      }
      const rem = clock.remainingMs(timeline, next, n);
      if (rem !== null && !clock.isPaused(next) && settings.countdownBeeps > 0) {
        const sec = Math.ceil(rem / 1000);
        const key = `${next.phaseIndex}:${sec}`;
        if (sec >= 1 && sec <= settings.countdownBeeps && key !== lastBeep.current && rem > 0) {
          lastBeep.current = key;
          cueCountdown(settings);
        }
      }
      setNow(n);
    }, 100);
    return () => window.clearInterval(iv);
  }, [playing, timeline, settings, handleEvents]);

  // Leaving the player closes an open explainer without running its callback.
  useEffect(() => () => { useExplainerUI.setState({ exerciseId: undefined, onClose: undefined, autoPaused: false }); }, []);

  // 3-2-1 before resuming after the info panel.
  useEffect(() => {
    if (resumeIn === null) return;
    if (resumeIn > 0 && settings && settings.countdownBeeps > 0) cueCountdown(settings);
    const id = window.setTimeout(() => {
      if (resumeIn > 1) { setResumeIn(resumeIn - 1); return; }
      setResumeIn(null);
      const cur = stateRef.current;
      if (cur && clock.isPaused(cur)) {
        const n = Date.now();
        setState(clock.resume(cur, n));
        setNow(n);
      }
    }, 1000);
    return () => window.clearTimeout(id);
  }, [resumeIn, settings]);

  if (!circuit || !exMap || !equipment || !settings || !timeline || !active) {
    return <div className="p-6 text-muted">{circuit === null ? 'Workout not found.' : 'Loading…'}</div>;
  }

  const eqByKey = new Map(equipment.map((e) => [e.key, e]));
  const summary = summarizeCircuit(active, (x) => exMap.get(x));

  const apply = (fn: (s: PlayerState, n: number) => { state: PlayerState; events: PlayerEvent[] } | PlayerState) => {
    if (!state) return;
    const n = Date.now();
    const r = fn(state, n);
    const res = 'events' in r ? r : { state: r, events: [] };
    setState(res.state);
    setNow(n);
    handleEvents(res.events, res.state);
  };

  const start = () => {
    unlockAudio();
    unlockSpeech();
    const n = Date.now();
    setFrozen(circuit);
    const st = clock.startPlayer(n);
    setState(st);
    setNow(n);
    cuePhaseStart(timeline, 0, exMap, settings);
  };

  /** Milestones the finished workout brings, shown before it is saved. */
  const reachedNow = (s: WorkoutSession) => {
    if (!journey || journey.deletedAt || !sessions || !circuits) return undefined;
    const live = liveWorkoutIds(circuits);
    const p = journeyProgress(journey, [...sessions, s], s.endedAt, live);
    return { names: newMilestones(journey, sessions, s, live).map(milestoneName), progress: t.journeys.milestones.journey(journey.name, t.journeys.progress(p.done, p.planned)) };
  };

  if (!state) {
    return <PreStart circuit={circuit} summary={summary} exMap={exMap} eqByKey={eqByKey} settings={settings} onStart={start}
      journeyName={journey && !journey.deletedAt ? journey.name : undefined}
      backLabel={home?.label}
      onBack={() => (home || journeyId || scheduleId ? navigate(exitTo) : navigate(`/circuits/${circuit.id}`))} />;
  }

  if (clock.isFinished(state)) {
    const workPhases = timeline.phases.filter((p) => p.kind === 'work');
    const sets: SetLog[] = workPhases.flatMap((p): SetLog[] => {
      const r = state.results[p.index];
      if (!r) return [{ circuitExerciseId: p.circuitExerciseId!, exerciseId: p.exerciseId!, blockIndex: p.blockIndex, round: p.round, side: p.side, status: 'skipped' as const }];
      return [{ circuitExerciseId: p.circuitExerciseId!, exerciseId: p.exerciseId!, blockIndex: p.blockIndex, round: p.round, side: p.side,
        status: r.status, actualDurationMs: r.actualMs, reps: r.reps, weightKg: r.weightKg }];
    });
    const completed = sets.filter((s) => s.status === 'completed').length;
    const lastDone = [...workPhases].reverse().find((p) => state.results[p.index]?.status === 'completed');
    const amrapRounds = Object.values(state.results).reduce((a, r) => a + (r.amrapRounds ?? 0), 0);
    const endedEarly = completed < workPhases.length;
    const finished = (n: number, rpe?: number, notes?: string): WorkoutSession => ({
      id: ulid(), circuitId: active.id, journeyId: journey && !journey.deletedAt ? journey.id : undefined, circuitSnapshot: active, startedAt: state.startedAt, endedAt: state.finishedAt ?? n,
      activeDurationMs: clock.activeMs(state, n), endedEarly, sets, rpe, notes, createdAt: n, updatedAt: n,
    });
    return (
      <FinishScreen endedEarly={endedEarly} activeMs={clock.activeMs(state, now)} completed={completed} skipped={sets.length - completed}
        rounds={amrapRounds || (lastDone ? lastDone.round : 0)}
        reached={reachedNow(finished(now))}
        onDiscard={() => { localStorage.removeItem(SAVE_KEY); navigate(exitTo); }}
        onSave={async (rpe, notes) => {
          const n = Date.now();
          const session = finished(n, rpe, notes.trim() || undefined);
          // First workout of a journey that was waiting: start it now.
          if (session.journeyId && journey?.status === 'paused') await journeysRepo.setStatus(journey.id, 'active');
          await sessionsRepo.save(session, scheduleId);
          localStorage.removeItem(SAVE_KEY);
          navigate(exitTo);
        }} />
    );
  }

  return (
    <>
      <PlayerScreen circuit={active} timeline={timeline} state={state} now={now} exMap={exMap}
        actions={{
          togglePause: () => {
            unlockAudio();
            apply((s, n) => (clock.isPaused(s) ? clock.resume(s, n) : clock.pause(s, n)));
          },
          skip: () => apply((s, n) => clock.skip(timeline, s, n)),
          previous: () => apply((s, n) => clock.previous(timeline, s, n)),
          adjust: (ms) => apply((s, n) => clock.adjust(timeline, s, n, ms)),
          done: () => apply((s, n) => clock.done(timeline, s, n)),
          end: () => setConfirmEnd(true),
          logLast: (patch) => apply((s) => {
            for (let i = s.phaseIndex - 1; i >= 0; i--) if (timeline.phases[i].kind === 'work') return clock.logResult(s, i, patch);
            return s;
          }),
          openInfo: (exerciseId) => {
            const phase = timeline.phases[state.phaseIndex];
            const autoPause = phase.kind === 'work' && !clock.isPaused(state) && settings.infoPausesTimer !== false;
            if (autoPause) apply((s, n) => clock.pause(s, n));
            useExplainerUI.getState().open(exerciseId, {
              variant: 'player',
              autoPaused: autoPause,
              onClose: (resume) => {
                if (!autoPause) return;
                if (resume) setResumeIn(3);
                else setOfferResume(true);
              },
            });
          },
          amrapRound: (d) => apply((s) => {
            const prev = s.results[s.phaseIndex] ?? { status: 'completed' as const, actualMs: 0 };
            return { ...s, results: { ...s.results, [s.phaseIndex]: { ...prev, amrapRounds: Math.max(0, (prev.amrapRounds ?? 0) + d) } } };
          }),
        }} />
      {(resumeIn !== null || offerResume) && (
        <div className="fixed inset-0 z-[55] flex flex-col items-center justify-center gap-3 bg-scrim/80 px-6 text-center" role="dialog" aria-modal="true" aria-label={t.explainer.resume}>
          {resumeIn !== null ? (
            <>
              <div className="font-display text-[160px] leading-none text-ready tabular-nums" aria-live="assertive">{resumeIn}</div>
              <div className="text-xl font-semibold">{t.explainer.resuming(exMap.get(timeline.phases[state.phaseIndex]?.exerciseId ?? '')?.name ?? '')}</div>
            </>
          ) : (
            <button onClick={() => { setOfferResume(false); setResumeIn(3); }} className="min-h-20 w-full max-w-sm rounded-3xl bg-accent text-2xl font-black text-on-accent">▶ {t.explainer.resume321}</button>
          )}
          <button onClick={() => { setResumeIn(null); setOfferResume(false); }} className="mt-2 min-h-14 rounded-2xl bg-surface-2 px-6 text-lg font-semibold">{t.explainer.stayPaused}</button>
        </div>
      )}
      {confirmEnd && (
        <ConfirmDialog title={t.player.endConfirm} body={t.player.endBody} confirmLabel={t.player.endYes}
          onCancel={() => setConfirmEnd(false)}
          onConfirm={() => { setConfirmEnd(false); apply((s, n) => clock.finish(s, n)); }} />
      )}
    </>
  );
}
