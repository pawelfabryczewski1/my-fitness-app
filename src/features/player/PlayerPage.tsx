import { useDialog } from '../../ui/useDialog';
import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { unlockAudio } from '../../cues/audio';
import { unlockSpeech } from '../../cues/speech';
import { useWakeLock } from '../../cues/useWakeLock';
import { useCircuit, useCircuits, useEquipment, useExerciseMap, useJourney, useSessions, useSettings } from '../../data/hooks';
import { sessionsRepo } from '../../data/repositories';
import * as clock from '../../domain/clock/playerClock';
import type { PlayerEvent, PlayerState } from '../../domain/clock/playerClock';
import { summarizeCircuit } from '../../domain/summary/summary';
import { buildTimeline, timelineSec } from '../../domain/timeline/buildTimeline';
import { exerciseTally, newRecords, sessionSets } from '../../domain/history/outcome';
import { careOf, clashesIn, needsDoctor } from '../../domain/coach/safety';
import { isCompleted } from '../../domain/history/stats';
import type { WorkoutSession } from '../../domain/types';
import { isGuided } from '../../domain/journey/engine/engine';
import { JourneyDone } from '../journeys/guided/JourneyDone';
import { journeyProgress, liveWorkoutIds, newMilestones } from '../../domain/journey/journey';
import { ConfirmDialog, Sheet, SheetButton } from '../../ui/Sheet';
import { cueCountdown, cueFinish, cueHeld, cuePhaseStart } from './cueDirector';
import { milestoneName } from '../journeys/Milestones';
import { MediaChoice } from '../media/MediaChoice';
import type { VisualKind } from '../../domain/media/exerciseMedia';
import { shownPhase } from '../../domain/clock/shownPhase';
import { AskDistances } from '../running/AskDistances';
import { FinishScreen } from './FinishScreen';
import { SessionQuests } from '../challenges/SessionQuests';
import { WeightLog } from '../history/WeightLog';
import { toast } from '../../state/toastStore';
import { LandscapeScreen } from './LandscapeScreen';
import { enterLandscape, leaveLandscape, useLandscapeMode } from './landscape';
import { PlayerScreen, type PlayerActions } from './PlayerScreen';
import { PreStart } from './PreStart';
import { BigScreen } from '../tv/BigScreen';
import { TvFeed } from '../tv/TvFeed';
import { noteStart } from '../../state/pageCompare';
import { useTv } from '../../tv/airplay';
import { phoneLink, useTvLink } from '../../tv/link/phone';
import type { TvAsk } from '../../domain/tv/protocol';
import { TvController } from '../tv/TvController';
import { TvLinkFeed } from '../tv/TvLinkFeed';
import { Switch, TvScreenSheet } from '../tv/TvScreenSheet';
import { settingsRepo } from '../../data/repositories';
import { CueToggles, DEFAULT_TRANSITION_SEC } from './CueToggles';
import { PlanCompare } from '../planner/PlanCompare';
import { keepStartPlan, startPlanFor } from './startPlan';
import { canResume, clearSaved, readSaved, resumeState, writeSaved, writeSeen } from './savedWorkout';
import { t } from '../../i18n/en';
import { useExplainerUI } from '../explainer/explainerStore';
import { Loading } from '../../ui/Loading';
import { EmptyState } from '../../ui/EmptyState';
import { usePc } from '../../app/pc';

const pcPlayer = () => import('./PcPlayer');
const PcPlayer = lazy(() => pcPlayer().then((m) => ({ default: m.PcPlayer })));
const PcKeys = lazy(() => pcPlayer().then((m) => ({ default: m.PcKeys })));

export function PlayerPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  // Started from a journey: the session counts towards it.
  const [params, setParams] = useSearchParams();
  // Started from the calendar: this entry is the one marked done.
  const scheduleId = params.get('schedule') ?? undefined;
  const [state, setState] = useState<PlayerState | null>(null);
  const sessions = useSessions();
  // One start is one workout: saving it again finds the same id, so it is never stored twice.
  const sessionId = state ? `${id}-${state.startedAt}` : undefined;
  const stored = sessionId ? sessions?.find((s) => s.id === sessionId) : undefined;
  // A calendar entry can bring its journey along when the workout is saved.
  const journeyId = params.get('journey') ?? stored?.journeyId;
  const journey = useJourney(journeyId);
  const circuits = useCircuits();
  // Started from Today: go back there. Otherwise back to where the workout came from.
  /** The home screen it was started from, to return to. */
  const from = params.get('from');
  const home = from === 'today' ? { to: '/', label: t.nav.today } : from === 'coach' ? { to: '/coach', label: t.nav.coach } : from === 'workouts' ? { to: '/workouts', label: t.builder.back } : undefined;
  const exitTo = home ? home.to : scheduleId ? '/calendar' : journeyId ? `/journeys/${journeyId}` : '/workouts';
  const circuit = useCircuit(id);
  const exMap = useExerciseMap();
  const equipment = useEquipment();
  const settings = useSettings();

  // Freeze the circuit when the workout starts so edits elsewhere can't shift the timeline.
  const [frozen, setFrozen] = useState<typeof circuit>(undefined);
  const active = frozen ?? circuit;
  // Fixed at the start too: the saved position counts on the same phases.
  const [startedWith, setStartedWith] = useState<number>();
  const transitionSec = startedWith ?? settings?.transitionSec ?? DEFAULT_TRANSITION_SEC;
  const timeline = useMemo(() => (active ? buildTimeline(active, { transitionSec }) : null), [active, transitionSec]);
  const [now, setNow] = useState(() => Date.now());
  const [menu, setMenu] = useState(false);
  const [tvSheet, setTvSheet] = useState(false);
  const [shownKind, setShownKind] = useState<VisualKind>('animation');
  /** Exercise whose demo video was paused from the menu; the next exercise plays again. */
  const [videoPausedFor, setVideoPausedFor] = useState<string>();
  const [confirm, setConfirm] = useState<'end' | 'restart' | 'replace' | 'doctor' | null>(null);
  const [saveFailed, setSaveFailed] = useState(false);
  /** What was filled in on the summary while the workout was not in History yet (saving takes a moment, or failed). */
  const [late, setLate] = useState<Partial<Pick<WorkoutSession, 'rpe' | 'notes' | 'sets' | 'counts'>>>({});
  /** The workout being saved, so it is only sent once. */
  const sending = useRef<string>(undefined);
  const lateRef = useRef(late);
  lateRef.current = late;
  /** Deleted on the summary: must not come back as an unsaved workout. */
  const deleted = useRef<string>(undefined);
  const takeBack = useRef<(() => Promise<void>) | undefined>(undefined);
  const lastSeen = useRef(0);
  const lastBeep = useRef('');
  // Explainer: after an auto-pause, Resume runs a 3-2-1 countdown (resumeIn) or is offered (offerResume).
  const [resumeIn, setResumeIn] = useState<number | null>(null);
  const [offerResume, setOfferResume] = useState(false);
  const stateRef = useRef<PlayerState | null>(null);
  stateRef.current = state;

  const playing = !!state && !clock.isFinished(state);
  /** What the TV's remote may do now (D169); set below, while the workout runs. */
  const fromTv = useRef<((what: TvAsk) => void) | undefined>(undefined);
  fromTv.current = undefined;
  useEffect(() => { phoneLink.onAsk((what) => fromTv.current?.(what)); return () => phoneLink.onAsk(undefined); }, []);
  useWakeLock(playing);
  const bigScreen = useTv((s) => s.bigScreen);
  const tvLink = useTvLink();
  const remote = tvLink.status === 'on' && !tvLink.plain;
  const pc = usePc();
  // Ready before Start is pressed.
  useEffect(() => { if (pc) pcPlayer().catch(() => undefined); }, [pc]);
  const landscape = useLandscapeMode(playing && !remote && !pc, settings?.autoLandscape !== false);
  /** The phone goes quiet only while the TV really plays the beeps. */
  const cues = useMemo(() => (settings && settings.tvDisplay?.audio === 'tv' && tvLink.status === 'on' && tvLink.tvSound ? { ...settings, sound: false } : settings), [settings, tvLink.status, tvLink.tvSound]);
  useEffect(() => { if (!playing) useTv.setState({ bigScreen: false }); return () => useTv.setState({ bigScreen: false }); }, [playing]);

  // Continue a workout that was interrupted (app closed, phone restarted), or show the summary of one not saved yet.
  useEffect(() => {
    if (!circuit || state) return;
    const kept = readSaved();
    if (!canResume(kept, circuit, Date.now())) return;
    setFrozen(kept.circuit ?? circuit);
    setStartedWith(kept.transitionSec ?? 0);
    setState(resumeState(kept, Date.now()));
    // It still belongs to the journey or calendar entry it was started from.
    if ((kept.query ?? '') !== params.toString()) setParams(kept.query ?? '', { replace: true });
  }, [circuit, state, params, setParams]);

  // Keep every change until the workout is saved or discarded.
  useEffect(() => {
    if (!state || !active || stored || deleted.current === sessionId) return;
    writeSaved({ circuitId: active.id, circuitUpdatedAt: active.updatedAt, circuit: active, transitionSec, state, query: params.toString() });
  }, [state, active, params, transitionSec, stored, sessionId]);

  const handleEvents = useCallback(
    (events: PlayerEvent[], st: PlayerState) => {
      if (!timeline || !cues || !exMap || !events.length) return;
      const last = events.at(-1)!;
      // After coming back from the background, only announce what is happening now.
      if (last.type === 'finished') cueFinish(cues);
      else if (last.type === 'held') cueHeld(cues);
      else if (Date.now() - st.phaseStartedAt < 2000) cuePhaseStart(timeline, last.phaseIndex, exMap, cues);
    },
    [timeline, cues, exMap],
  );

  // The loop only re-renders; time always comes from Date.now().
  useEffect(() => {
    if (!playing || !timeline || !settings) return;
    const iv = window.setInterval(() => {
      const n = Date.now();
      const cur = stateRef.current!;
      const { state: next, events } = clock.tick(timeline, cur, n, settings.autoNext === false);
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
          cueCountdown(cues ?? settings);
        }
      }
      if (n - lastSeen.current >= 1000) { lastSeen.current = n; writeSeen(n); }
      setNow(n);
    }, 100);
    return () => window.clearInterval(iv);
  }, [playing, timeline, settings, cues, handleEvents]);

  // A finished workout goes into History by itself; effort, notes and numbers can follow (D172).
  const finishedSession = useMemo((): WorkoutSession | undefined => {
    if (!state || !clock.isFinished(state) || !timeline || !active || !sessionId) return undefined;
    const sets = late.sets ?? sessionSets(timeline, state);
    const n = state.finishedAt!;
    return {
      id: sessionId, circuitId: active.id, journeyId: journey && !journey.deletedAt ? journey.id : undefined, circuitSnapshot: active, startedAt: state.startedAt, endedAt: n,
      activeDurationMs: clock.activeMs(state, n), endedEarly: sets.some((x) => x.status !== 'completed'), sets, ...(late.counts && { counts: late.counts }), rpe: late.rpe, notes: late.notes, ...startPlanFor(state.startedAt), createdAt: n, updatedAt: n,
    };
  }, [state, timeline, active, sessionId, journey, late]);
  const save = useCallback(async () => {
    if (!finishedSession) return;
    sending.current = finishedSession.id;
    setSaveFailed(false);
    try {
      takeBack.current = (await sessionsRepo.finish(finishedSession, scheduleId)).takeBack;
      // Filled in while it was being saved.
      if (Object.keys(lateRef.current).length) await sessionsRepo.update(finishedSession.id, lateRef.current);
      clearSaved();
    } catch { setSaveFailed(true); }
  }, [finishedSession, scheduleId]);
  const ready = !!finishedSession && !!sessions && !stored && (!journeyId || journey !== undefined) && finishedSession.sets.some((x) => x.status === 'completed');
  useEffect(() => { if (ready && sending.current !== sessionId) void save(); }, [ready, sessionId, save]);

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

  // A workout that is already running goes on, also when it was deleted meanwhile.
  if (circuit === null || (circuit?.deletedAt && !state)) return <div className="pt-safe"><EmptyState page icon="train" title={t.ui.notFound} text={t.ui.notFoundText} actions={[{ label: t.ui.empty.showAll, to: '/workouts' }]} /></div>;
  if (!circuit || !exMap || !equipment || !settings || !timeline || !active) return <Loading />;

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

  const start = (force = false, cleared = false) => {
    // Your own choice of workout stays possible, but never without the question.
    if (!cleared && needsDoctor(settings.coach)) { setConfirm('doctor'); return; }
    unlockAudio();
    unlockSpeech();
    const kept = readSaved();
    if (!force && kept && kept.circuitId !== circuit.id && canResume(kept, circuits?.find((c) => c.id === kept.circuitId), Date.now())) { setConfirm('replace'); return; }
    const n = Date.now();
    writeSeen(n);
    noteStart();
    setFrozen(circuit);
    setStartedWith(transitionSec);
    const st = clock.startPlayer(n);
    setState(st);
    setNow(n);
    void keepStartPlan(n, scheduleId);
    cuePhaseStart(timeline, 0, exMap, cues ?? settings);
  };

  /** Same plan from the beginning, as a new workout. */
  const restart = () => {
    const n = Date.now();
    setState(clock.startPlayer(n));
    setNow(n);
    cuePhaseStart(timeline, 0, exMap, cues ?? settings);
  };

  /** Back to the start screen of the same workout. The calendar entry was used up by the first one. */
  const again = () => {
    clearSaved();
    setLate({});
    setSaveFailed(false);
    takeBack.current = undefined;
    setFrozen(undefined);
    setStartedWith(undefined);
    setState(null);
    const q = new URLSearchParams(params);
    q.delete('schedule');
    setParams(q, { replace: true });
  };

  // First in each of the three screens below, so the TV stays connected from the start screen to the summary.
  const feed = <TvLinkFeed circuit={active} timeline={timeline} state={state} minutes={Math.max(1, Math.round(timelineSec(timeline) / 60))} exMap={exMap} settings={settings} />;

  const journeyView = (s: WorkoutSession) => {
    if (!journey || journey.deletedAt || !sessions || !circuits) return undefined;
    const live = liveWorkoutIds(circuits);
    const others = sessions.filter((x) => x.id !== s.id);
    const reached = newMilestones(journey, others, s, live);
    const after = journeyProgress(journey, [...others, s], s.endedAt, live);
    return {
      name: journey.name, before: journeyProgress(journey, others, s.endedAt, live).done, progress: t.journeys.progress(after.done, after.planned),
      milestones: reached.map(milestoneName),
      finale: isGuided(journey) && reached.some((m) => m.kind === 'finish') ? <JourneyDone j={journey} sessions={[...others, s]} exMap={exMap} celebrate /> : undefined,
    };
  };

  if (!state) {
    const other = confirm === 'replace' ? circuits?.find((c) => c.id === readSaved()?.circuitId) : undefined;
    return <>
    {feed}
    <PreStart circuit={circuit} summary={{ ...summary, totalSec: timelineSec(timeline) }} exMap={exMap} eqByKey={eqByKey} settings={settings} onStart={() => start()} doctor={needsDoctor(settings.coach)} clashing={clashesIn(circuit, exMap, careOf(settings.coach))}
      journeyName={journey && !journey.deletedAt ? journey.name : undefined}
      backLabel={home?.label}
      onBack={() => (home || journeyId || scheduleId ? navigate(exitTo) : navigate(`/circuits/${circuit.id}`))} />
      {other && <ConfirmDialog title={t.player.replaceTitle} body={t.player.replaceBody(other.name)} confirmLabel={t.player.replaceYes}
        onCancel={() => setConfirm(null)} onConfirm={() => { setConfirm(null); start(true, true); }} />}
      {confirm === 'doctor' && <ConfirmDialog title={t.coach.doctor.askTitle} body={t.coach.doctor.askBody} confirmLabel={t.coach.doctor.cleared}
        onCancel={() => setConfirm(null)} onConfirm={() => { setConfirm(null); start(false, true); }} />}
    </>;
  }

  if (clock.isFinished(state)) {
    // Once saved, what is in History is what counts.
    const session = stored ?? finishedSession!;
    const { sets } = session;
    const done = sets.filter((x) => x.status === 'completed');
    const amrapRounds = sets.reduce((a, x) => a + (x.rounds ?? 0), 0);
    const change = (patch: Partial<Pick<WorkoutSession, 'rpe' | 'notes' | 'sets' | 'counts'>>) => {
      setLate((x) => ({ ...x, ...patch }));
      if (stored) void sessionsRepo.update(stored.id, patch);
    };
    return (
      <>
      {feed}
      <FinishScreen complete={isCompleted(session)} activeMs={session.activeDurationMs} exercises={exerciseTally(active, sets)} sets={{ done: done.length, total: sets.length }}
        rounds={amrapRounds || (done.at(-1)?.round ?? 0)} records={newRecords(sessions ?? [], session)} exerciseName={(x) => exMap.get(x)?.name ?? ''}
        journey={journeyView(session)} saved={!!stored} failed={saveFailed}
        quests={done.length > 0 && <SessionQuests s={session} saved={!!stored} onCorrect={(c) => change(c)} />}
        runs={<AskDistances sets={sets} exMap={exMap} onChange={(next) => change({ sets: next })} />}
        weights={<WeightLog key={session.id} s={session} sessions={sessions ?? []} exMap={exMap} onChange={(next) => change({ sets: next })} />}
        rpe={session.rpe} planned={session.plan && session.rpe !== undefined && <PlanCompare s={session} />} onRpe={(rpe) => change({ rpe })} notes={session.notes ?? ''} onNotes={(notes) => change({ notes: notes.trim() || undefined })}
        onRepeat={again}
        onHome={() => { clearSaved(); navigate('/'); }}
        origin={scheduleId ? { label: t.finish.openCalendar, open: () => { clearSaved(); navigate('/calendar'); } }
          : journeyId ? { label: t.finish.openJourney, open: () => { clearSaved(); navigate(`/journeys/${journeyId}`); } } : undefined}
        onDelete={async () => {
          const { id: gone } = session;
          deleted.current = gone;
          await (takeBack.current ? takeBack.current() : sessionsRepo.remove(gone));
          clearSaved();
          navigate(exitTo);
          toast(t.ui.done.historyDeleted, { action: { label: t.ui.undo, run: () => sessionsRepo.restore(gone, scheduleId) } });
        }}
        onSave={() => void save()} />
      </>
    );
  }

  const shownId = shownPhase(timeline, state.phaseIndex).exerciseId;
  const actions: PlayerActions = {
    togglePause: () => {
      unlockAudio();
      apply((s, n) => (clock.isHeld(timeline, s) ? clock.next(timeline, s, n) : clock.isPaused(s) ? clock.resume(s, n) : clock.pause(s, n)));
    },
    next: () => apply((s, n) => clock.next(timeline, s, n)),
    skip: () => apply((s, n) => clock.skip(timeline, s, n)),
    repeat: () => apply((s, n) => clock.repeat(timeline, s, n)),
    previous: () => apply((s, n) => clock.previous(timeline, s, n)),
    // More rest after a rest that was over: it runs on.
    adjust: (ms) => apply((s, n) => (clock.isHeld(timeline, s) && ms > 0 ? clock.adjust(timeline, clock.resume(s, n), n, ms) : clock.adjust(timeline, s, n, ms))),
    setReps: (reps) => apply((s) => clock.setReps(timeline, s, reps)),
    done: () => apply((s, n) => clock.done(timeline, s, n)),
    end: () => setConfirm('end'),
    menu: () => setMenu(true),
    tv: () => setTvSheet(true),
    logLast: (patch) => apply((s) => {
      for (let i = s.phaseIndex - 1; i >= 0; i--) if (timeline.phases[i].kind === 'work') return clock.logResult(s, i, patch);
      return s;
    }),
    openInfo: (exerciseId, notes) => {
      const phase = timeline.phases[state.phaseIndex];
      const autoPause = phase.kind === 'work' && !clock.isPaused(state) && settings.infoPausesTimer !== false;
      if (autoPause) apply((s, n) => clock.pause(s, n));
      useExplainerUI.getState().open(exerciseId, {
        variant: 'player',
        autoPaused: autoPause,
        notes,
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
  };
  if (settings.tvDisplay?.remote !== false) {
    fromTv.current = (what) => {
      const still = clock.isPaused(state) || clock.isHeld(timeline, state);
      if (what === 'next') actions.next();
      else if (what === 'previous') actions.previous();
      else if (still === (what === 'resume')) actions.togglePause();
    };
  }
  const Screen = bigScreen ? BigScreen : pc ? PcPlayer : remote ? TvController : landscape ? LandscapeScreen : PlayerScreen;

  return (
    <>
      {feed}
      <TvFeed exerciseId={shownId} playing={!clock.isPaused(state) && videoPausedFor !== shownId} />
      <Suspense fallback={<Loading />}>
        <Screen circuit={active} timeline={timeline} state={state} now={now} exMap={exMap} videoPaused={videoPausedFor === shownId} onShownKind={setShownKind} onVideoPaused={(v) => setVideoPausedFor(v ? shownId : undefined)}
          actions={actions} />
        {pc && <PcKeys timeline={timeline} state={state} actions={actions} />}
      </Suspense>
      {(resumeIn !== null || offerResume) && (
        <ResumeOverlay onClose={() => { setResumeIn(null); setOfferResume(false); }}>
          {resumeIn !== null ? (
            <>
              <div className="font-display text-[160px] leading-none text-ready tabular-nums" aria-live="assertive">{resumeIn}</div>
              <div className="text-xl font-semibold">{t.explainer.resuming(exMap.get(timeline.phases[state.phaseIndex]?.exerciseId ?? '')?.name ?? '')}</div>
            </>
          ) : (
            <button onClick={() => { setOfferResume(false); setResumeIn(3); }} className="min-h-20 w-full max-w-sm rounded-3xl bg-accent text-2xl font-black text-on-accent">▶ {t.explainer.resume321}</button>
          )}
          <button onClick={() => { setResumeIn(null); setOfferResume(false); }} className="mt-2 min-h-14 rounded-2xl bg-surface-2 px-6 text-lg font-semibold">{t.explainer.stayPaused}</button>
        </ResumeOverlay>
      )}
      {menu && (
        <Sheet title={t.player.menuTitle} onClose={() => setMenu(false)}>
          <div className="mb-3"><CueToggles settings={settings} /></div>
          {shownId && settings.workoutPicture !== 'none' && (
            <MediaChoice exerciseId={shownId} shown={shownKind} still={settings.workoutPicture === 'still'}
              videoPaused={videoPausedFor === shownId} onVideoPaused={(v) => setVideoPausedFor(v ? shownId : undefined)} />
          )}
          {!bigScreen && !remote && !pc && <SheetButton onClick={() => { setMenu(false); if (landscape) leaveLandscape(); else void enterLandscape(); }}>{landscape ? t.landscape.exit : t.landscape.open}</SheetButton>}
          {landscape && <SheetButton onClick={() => { setMenu(false); apply((s, n) => clock.repeat(timeline, s, n)); }}>{t.landscape.repeatExercise}</SheetButton>}
          {!pc && <div className="mb-2 rounded-2xl bg-surface-2 px-4 py-2"><Switch label={t.landscape.auto} help={t.landscape.autoHelp} on={settings.autoLandscape !== false} onChange={(v) => void settingsRepo.update({ autoLandscape: v })} /></div>}
          <SheetButton onClick={() => { setMenu(false); setTvSheet(true); }}>{t.tvLink.title}</SheetButton>
          <SheetButton onClick={() => { setMenu(false); useTv.setState({ bigScreen: !bigScreen }); }}>{bigScreen ? t.tv.bigOff : t.tv.bigOn}</SheetButton>
          <SheetButton onClick={() => { setMenu(false); setConfirm('restart'); }}>↻ {t.player.restart}</SheetButton>
          <SheetButton danger onClick={() => { setMenu(false); setConfirm('end'); }}>{t.player.finishWorkout}</SheetButton>
        </Sheet>
      )}
      {tvSheet && <TvScreenSheet onClose={() => setTvSheet(false)} />}
      {confirm === 'end' && (
        <ConfirmDialog title={t.player.endConfirm} body={t.player.endBody} confirmLabel={t.player.endYes}
          onCancel={() => setConfirm(null)}
          onConfirm={() => { setConfirm(null); apply((s, n) => clock.finish(s, n)); }} />
      )}
      {confirm === 'restart' && (
        <ConfirmDialog title={t.player.restartConfirm} body={t.player.restartBody} confirmLabel={t.player.restartYes}
          onCancel={() => setConfirm(null)} onConfirm={() => { setConfirm(null); restart(); }} />
      )}
    </>
  );
}

/** After the "how to" panel closes: continue with a countdown, or stay paused (also with Escape). */
function ResumeOverlay({ onClose, children }: { onClose: () => void; children: ReactNode }) {
  const dialog = useDialog(onClose);
  return (
    <div ref={dialog} tabIndex={-1} className="fixed inset-0 z-[55] flex flex-col items-center justify-center gap-3 bg-scrim/80 px-6 text-center" role="dialog" aria-modal="true" aria-label={t.explainer.resume}>
      {children}
    </div>
  );
}
