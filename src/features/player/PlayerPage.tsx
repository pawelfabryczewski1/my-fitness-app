import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { ulid } from 'ulid';
import { unlockAudio } from '../../cues/audio';
import { unlockSpeech } from '../../cues/speech';
import { useWakeLock } from '../../cues/useWakeLock';
import { useCircuit, useEquipment, useExerciseMap, useJourney, useSettings } from '../../data/hooks';
import { journeysRepo, sessionsRepo } from '../../data/repositories';
import * as clock from '../../domain/clock/playerClock';
import type { PlayerEvent, PlayerState } from '../../domain/clock/playerClock';
import { summarizeCircuit } from '../../domain/summary/summary';
import { buildTimeline } from '../../domain/timeline/buildTimeline';
import type { SetLog, WorkoutSession } from '../../domain/types';
import { ConfirmDialog } from '../../ui/Sheet';
import { cueCountdown, cueFinish, cuePhaseStart } from './cueDirector';
import { FinishScreen } from './FinishScreen';
import { PlayerScreen } from './PlayerScreen';
import { PreStart } from './PreStart';
import { t } from '../../i18n/en';

const SAVE_KEY = 'player-session';
const MAX_RESUME_AGE_MS = 4 * 60 * 60 * 1000;

interface Saved {
  circuitId: string;
  circuitUpdatedAt: number;
  state: PlayerState;
}

export function PlayerPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  // Started from a journey: the session counts towards it.
  const journeyId = useSearchParams()[0].get('journey') ?? undefined;
  const journey = useJourney(journeyId);
  const exitTo = journeyId ? `/journeys/${journeyId}` : '/workouts';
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
  const stateRef = useRef<PlayerState | null>(null);
  stateRef.current = state;

  const playing = !!state && !clock.isFinished(state);
  useWakeLock(playing);

  // Offer to continue a workout that was interrupted (app closed, phone restarted).
  useEffect(() => {
    if (!circuit || state) return;
    try {
      const saved = JSON.parse(localStorage.getItem(SAVE_KEY) ?? 'null') as Saved | null;
      if (saved && saved.circuitId === circuit.id && saved.circuitUpdatedAt === circuit.updatedAt
          && !clock.isFinished(saved.state) && Date.now() - saved.state.startedAt < MAX_RESUME_AGE_MS) {
        setFrozen(circuit);
        setState(clock.pause(saved.state, Date.now()));
      }
    } catch {
      /* ignore broken save */
    }
  }, [circuit, state]);

  // Persist every change while playing.
  useEffect(() => {
    if (!state || !active) return;
    if (clock.isFinished(state)) localStorage.removeItem(SAVE_KEY);
    else localStorage.setItem(SAVE_KEY, JSON.stringify({ circuitId: active.id, circuitUpdatedAt: active.updatedAt, state } satisfies Saved));
  }, [state, active]);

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

  if (!circuit || !exMap || !equipment || !settings || !timeline || !active) {
    return <div className="p-6 text-muted">{circuit === null ? 'Circuit not found.' : 'Loading…'}</div>;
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

  if (!state) {
    return <PreStart circuit={circuit} summary={summary} exMap={exMap} eqByKey={eqByKey} settings={settings} onStart={start}
      journeyName={journey && !journey.deletedAt ? journey.name : undefined}
      onBack={() => (journeyId ? navigate(exitTo) : navigate(`/circuits/${circuit.id}`))} />;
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
    return (
      <FinishScreen endedEarly={endedEarly} activeMs={clock.activeMs(state, now)} completed={completed} skipped={sets.length - completed}
        rounds={amrapRounds || (lastDone ? lastDone.round : 0)}
        onDiscard={() => { localStorage.removeItem(SAVE_KEY); navigate(exitTo); }}
        onSave={async (rpe, notes) => {
          const n = Date.now();
          const session: WorkoutSession = {
            id: ulid(), circuitId: active.id, journeyId: journey && !journey.deletedAt ? journey.id : undefined, circuitSnapshot: active, startedAt: state.startedAt, endedAt: state.finishedAt ?? n,
            activeDurationMs: clock.activeMs(state, n), endedEarly, sets, rpe, notes: notes.trim() || undefined, createdAt: n, updatedAt: n,
          };
          // First workout of a journey that was waiting: start it now.
          if (session.journeyId && journey?.status === 'paused') await journeysRepo.setStatus(journey.id, 'active');
          await sessionsRepo.save(session);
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
          amrapRound: (d) => apply((s) => {
            const prev = s.results[s.phaseIndex] ?? { status: 'completed' as const, actualMs: 0 };
            return { ...s, results: { ...s.results, [s.phaseIndex]: { ...prev, amrapRounds: Math.max(0, (prev.amrapRounds ?? 0) + d) } } };
          }),
        }} />
      {confirmEnd && (
        <ConfirmDialog title={t.player.endConfirm} body={t.player.endBody} confirmLabel={t.player.endYes}
          onCancel={() => setConfirmEnd(false)}
          onConfirm={() => { setConfirmEnd(false); apply((s, n) => clock.finish(s, n)); }} />
      )}
    </>
  );
}
