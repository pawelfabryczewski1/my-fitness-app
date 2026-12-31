import { EndJourney } from '../EndJourney';
import { useMemo, useRef, useState, type ReactNode } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useCan } from '../../../access/session';
import { guidedRepo, refsOf, resolveRefs, workoutsOf } from '../../../data/guidedRepo';
import { useDefinitions } from '../../../data/hooks';
import { journeysRepo } from '../../../data/repositories';
import { createJourney, journeySessions } from '../../../domain/journey/journey';
import { evaluate, route, testStanding, type EngineWhy, type GuidedJourney } from '../../../domain/journey/engine/engine';
import { summarizeCircuit } from '../../../domain/summary/summary';
import { regionLabel, workoutRegions } from '../../../domain/calendar/regions';
import { t } from '../../../i18n/en';
import { useToast } from '../../../state/toastStore';
import { ConfirmDialog, Sheet, SheetButton } from '../../../ui/Sheet';
import { fmtDay, useCalendarData, type CalendarData } from '../../calendar/calendarUI';
import { PlanJourneySheet } from '../../calendar/PlanJourneySheet';
import { LevelBadge, useEquipmentMap } from '../../workouts/WorkoutMeta';
import { JourneyHistory } from '../JourneyHistory';
import { CoverTitle } from './Cover';
import { dayFit, isCaution } from '../../../domain/coach/suggest';
import { ReasonRow, reasonText } from '../../coach/reasons';
import { Branches } from './Branches';
import { CoachNotes } from './CoachNotes';
import { PathChoice } from './PathCard';
import { ProfileCard } from './ProfileCard';
import { ChangeLog, Proposals } from './Proposals';
import { formatTestValue, improvement } from './format';
import { JourneyDone } from './JourneyDone';
import { isSequence, SequenceMap } from './SequenceMap';
import { isLadder, MilestoneMap } from './MilestoneMap';
import { OffPath, StageMap, stepName } from './StageMap';
import { KnownResultBox, TestSheet, useKnownResult } from './TestSheet';
import { TestsSection } from './TestsSection';
import { whyText } from './words';
import { Loading } from '../../../ui/Loading';
import { EmptyState } from '../../../ui/EmptyState';
import { tour } from '../../../ui/tour';

const g = t.guided;
const m_ = g.milestones;
const cta = 'flex min-h-16 w-full flex-col items-center justify-center rounded-2xl px-3 py-1.5 text-center text-lg font-bold leading-tight';

function Section({ title, action, children }: { title: string; action?: ReactNode; children: ReactNode }) {
  return (
    <section>
      <div className="flex min-h-11 items-center gap-2"><h2 className="flex-1 text-sm font-bold uppercase tracking-wide text-muted">{title}</h2>{action}</div>
      {children}
    </section>
  );
}
/** Only right after finishing, not on every later visit. */
const sinceNow = (at: number) => Date.now() - at < 60_000;
const Fact = ({ label, children, wide }: { label: string; children: ReactNode; wide?: boolean }) => <div className={`min-w-0 rounded-xl bg-surface-2 p-3 ${wide ? 'col-span-2' : ''}`}><dt className="text-sm text-muted">{label}</dt><dd className="text-lg font-bold leading-tight break-words">{children}</dd></div>;

/** What a guided journey offers, before starting it. */
export function GuidedPreviewPage() {
  const { defId } = useParams();
  const data = useCalendarData();
  const defs = useDefinitions();
  const canEdit = useCan('journeys.edit');
  const def = defs?.find((d) => d.id === defId);
  const j = useMemo(() => {
    if (!def || !data) return undefined;
    // Everything on show: no path and no progress yet.
    const shown = { ...def, path: 'fixed' as const };
    return { ...createJourney({ id: 'preview', defId: def.id }), run: { def: shown, tests: [], circuits: resolveRefs(refsOf(def.challenges), [...data.circuits.values()]) } } as GuidedJourney;
  }, [def, data]);
  if (!data || !defs) return <Loading />;
  if (!def || !j || (def.publication !== 'published' && !canEdit)) return <div className="pt-safe"><EmptyState page icon="target" title={g.notFound} actions={[{ label: t.journeys.back, to: '/journeys' }]} /></div>;
  const mine = [...data.journeys.values()].find((x) => x.defId === def.id && (x.status === 'active' || x.status === 'paused'));
  return <Page j={j} data={data} preview={{ adaptive: def.path === 'adaptive', mine: mine?.id }} />;
}

export const GuidedPage = ({ j, data }: { j: GuidedJourney; data: CalendarData }) => <Page j={j} data={data} />;

function Page({ j, data, preview }: { j: GuidedJourney; data: CalendarData; preview?: { adaptive: boolean; mine?: string } }) {
  const navigate = useNavigate();
  const toast = useToast((s) => s.show);
  const canTrain = useCan('training.personal');
  const eqByKey = useEquipmentMap();
  const state = useMemo(() => evaluate(j, data.sessions), [j, data.sessions]);
  const [sheet, setSheet] = useState<'menu' | 'path' | 'plan' | 'delete' | null>(null);
  const [archiving, setArchiving] = useState(false);
  const [test, setTest] = useState<{ ids: string[]; why?: EngineWhy[] }>();
  const [busy, setBusy] = useState(false);
  const pathRef = useRef<HTMLDivElement>(null);
  const { def } = j.run;
  const { next, current } = state;
  const running = j.status === 'active';
  const history = journeySessions(j, data.sessions);
  const way = useMemo(() => { const w = route(j); return w.length ? w : def.challenges; }, [j, def]);
  const workouts = useMemo(() => workoutsOf(refsOf(def.challenges), data.circuits, j.run.circuits, data.exMap), [def, data, j]);
  const { equipment, muscles } = useMemo(() => {
    const steps = way.flatMap((c) => c.steps.flatMap((s) => workouts.get(s.workout) ?? []));
    const keys = new Set(steps.flatMap((c) => summarizeCircuit(c, (x) => data.exMap.get(x)).equipmentKeys));
    // The regions most of its workouts train, the most frequent first.
    const count = new Map<string, number>();
    for (const r of steps.flatMap((c) => workoutRegions(c, data.exMap))) count.set(r, (count.get(r) ?? 0) + 1);
    return { equipment: [...keys].flatMap((k) => eqByKey.get(k)?.label ?? []), muscles: [...count].sort((a, b) => b[1] - a[1]).slice(0, 4).map(([k]) => regionLabel(k)) };
  }, [way, workouts, data, eqByKey]);
  const total = def.challenges.some((c) => c.tracks?.length) ? state.workouts.total : def.path === 'fixed' || j.path ? way.reduce((n, c) => n + c.steps.length, 0) : 0;
  const ladder = isLadder(def);
  const Progression = isSequence(def) ? SequenceMap : ladder ? MilestoneMap : StageMap;
  const targets = state.challenges.flatMap((c) => c.milestones);
  // The first result can come from somewhere else: offer it instead of another test.
  const firstTest = !preview && next?.kind === 'test' && next.why[0]?.kind === 'baseline' && next.testIds.length === 1 ? def.tests.find((x) => x.id === next.testIds[0]) : undefined;
  const known = useKnownResult(j, firstTest);
  const gains = def.tests.map((x) => testStanding(x, j.run.tests)).filter((s) => s.def.kind !== 'skill' && s.results.length > 1);
  // Starting what is on today's calendar ticks it off there too.
  const playUrl = (workoutId: string) => {
    const entry = data.schedule.find((e) => e.journeyId === j.id && e.workoutId === workoutId && e.date === data.today && e.status === 'planned');
    return `/circuits/${workoutId}/play?${new URLSearchParams({ ...(entry && { schedule: entry.id }), journey: j.id })}`;
  };
  const upcoming = data.schedule.filter((e) => e.journeyId === j.id && e.status === 'planned' && e.date >= data.today).sort((a, b) => a.date.localeCompare(b.date))[0];
  const name = (id?: string) => (id ? data.circuits.get(id)?.name : undefined) ?? '';
  const enroll = async () => {
    setBusy(true);
    const id = await guidedRepo.enroll(def.id);
    setBusy(false);
    if (id) navigate(`/journeys/${id}`, { replace: true });
  };
  const setStatus = async (s: GuidedJourney['status']) => { await journeysRepo.setStatus(j.id, s); setSheet(null); toast(t.ui.done.journeyStatus[s](j.name)); };
  // The name it has in this journey, when it has one.
  const nextName = (w: { workoutId: string }) => { const s = state.challenges.flatMap((c) => c.steps).find((x) => x.workoutId === w.workoutId && x.status === 'next'); return s ? stepName(s.def, { workouts }) : name(w.workoutId); };
  const why = next && 'why' in next ? next.why : [];
  // How the suggested workout sits with yesterday's training and matches, by the coach's own rules.
  const cautions = useMemo(() => (next?.kind === 'workout' ? dayFit({ ...data, timeZone: data.cal.timeZone, now: Date.now(), profile: data.settings.coach })(next.workoutId).filter(isCaution) : []), [next, data]);
  const mapRef = useRef<HTMLDivElement>(null);
  // Added challenges go before the last stage, which brings everything together.
  const setPath = async (ids: string[]) => { await guidedRepo.choosePath(j.id, ids); toast(g.pathSet); };
  const addToPath = (id: string) => { const ids = j.path!.ids; const end = ids.findIndex((x) => def.challenges.find((c) => c.id === x)?.finale); void setPath(end < 0 ? [...ids, id] : [...ids.slice(0, end), id, ...ids.slice(end)]); };
  const myFocus = state.challenges.find((c) => c.status !== 'done' && c.def.area)?.def.area;

  const action = !canTrain ? null : preview ? (
    preview.mine ? <Link to={`/journeys/${preview.mine}`} className={`${cta} bg-accent text-on-accent`}>{g.open}</Link>
      : <button {...tour('journey.start')} disabled={busy} onClick={() => void enroll()} className={`${cta} bg-accent text-on-accent disabled:opacity-40`}>{g.start}</button>
  ) : j.status === 'paused' ? <button onClick={() => void journeysRepo.setStatus(j.id, 'active')} className={`${cta} bg-accent text-on-accent`}>{g.resume}</button>
    : next?.kind === 'workout' ? <Link {...tour('journey.next')} to={playUrl(next.workoutId)} className={`${cta} bg-done text-on-done`}><span>▶ {g.continue}</span><span className="line-clamp-1 text-sm font-semibold">{nextName(next)}</span></Link>
      : next?.kind === 'test' ? (
        <>
          <button onClick={() => setTest({ ids: next.testIds, why: next.why })} className={`${cta} bg-accent text-on-accent`}><span>{g.takeTest}</span><span className="line-clamp-1 text-sm font-semibold">{next.testIds.length === 1 ? def.tests.find((x) => x.id === next.testIds[0])?.name : g.tests(next.testIds.length)}</span></button>
          {state.workout && <Link to={playUrl(state.workout.workoutId)} className="mt-2 flex min-h-12 items-center justify-center rounded-2xl bg-surface-2 px-3 text-center font-semibold">{g.orTrain(name(state.workout.workoutId))}</Link>}
        </>
      ) : next?.kind === 'path' ? <button onClick={() => pathRef.current?.scrollIntoView({ behavior: 'smooth' })} className={`${cta} bg-accent text-on-accent`}>{g.choosePath}</button>
        : next?.kind === 'track' ? <button onClick={() => mapRef.current?.scrollIntoView({ behavior: 'smooth' })} className={`${cta} bg-accent text-on-accent`}><span>{g.fork.chooseCta}</span><span className="line-clamp-1 text-sm font-semibold">{current?.def.name}</span></button>
        : next?.kind === 'missing' ? <><p className="mb-2 text-muted">{g.restoreHint}</p><button onClick={async () => { await guidedRepo.restoreWorkouts(j.id); toast(g.restored); }} className={`${cta} bg-accent text-on-accent`}>{g.restore}</button></>
          : null;

  return (
    <div className="flex h-full flex-col">
      <header className="pt-safe flex items-center gap-2 border-b border-line px-2 pb-2">
        <Link to="/journeys" className="flex min-h-12 shrink-0 items-center px-2 text-lg text-accent">‹ {t.journeys.back}</Link>
        <span className="flex-1" />
        {canTrain && !preview && <button onClick={() => setSheet('menu')} className="flex size-12 items-center justify-center rounded-xl text-2xl" aria-label={t.journeys.actions}>⋯</button>}
      </header>
      <div className="flex-1 overflow-y-auto px-4 pb-8 pc:px-8">
        {j.completedAt && !preview && <div className="mt-4"><JourneyDone j={j} sessions={data.sessions} exMap={data.exMap} celebrate={sinceNow(j.completedAt)} /></div>}
        <section {...tour('journey.overview')} className="mt-4 overflow-hidden rounded-3xl border border-line bg-surface pc:grid pc:grid-cols-[3fr_2fr]">
          <div className="contents pc:block"><CoverTitle page def={def} meta={g.weekPlan(def.weeks, preview ? def.perWeek : state.pace)} /></div>
          <div className="px-4 pt-2 pb-4 pc:self-center pc:p-6">
            {(def.category !== 'custom' || def.difficulty) && <p className="flex flex-wrap items-center gap-x-3 text-[15px] text-muted">{def.category !== 'custom' && <span>{t.journeys.goal[def.category]}</span>}{def.difficulty && <LevelBadge level={def.difficulty} />}</p>}
            {(preview || !history.length) && <p className="mt-2">{def.description}</p>}
            {!preview && state.challenges.length > 0 && (
              <div className="mt-4">
                <p className="flex items-baseline justify-between gap-3"><span className="min-w-0 truncate font-semibold">{current ? `${g.now}: ${(ladder && targets.find((m) => m.status === 'current')?.def.name) || current.def.name}` : state.complete ? g.status.done : ''}</span><span className="text-xl font-black tabular-nums">{Math.round(state.pct * 100)}%</span></p>
                <div className="mt-1.5 h-3 overflow-hidden rounded-full bg-line" role="progressbar" aria-label={def.name} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(state.pct * 100)}><div className="h-full rounded-full bg-done" style={{ width: `${state.pct * 100}%` }} /></div>
                <p className="mt-2 flex flex-wrap gap-x-4 text-sm text-muted"><span>{ladder ? m_.count(targets.filter((m) => m.status === 'done').length, targets.length) : `${g.challenges}: ${g.challengesOf(state.challenges.filter((c) => c.status === 'done').length, state.challenges.length)}`}</span><span>{g.workouts}: {state.workouts.total && (state.complete || state.workouts.done < state.workouts.total) ? g.challengesOf(state.workouts.done, state.workouts.total) : history.length}</span></p>
              </div>
            )}
            {!preview && gains.length > 0 && (
              <ul className="mt-3 space-y-1">{gains.map((s) => <li key={s.def.id} className="flex flex-wrap items-baseline justify-between gap-x-3 rounded-xl bg-surface-2 px-3 py-2"><span className="text-sm text-muted">{gains.length > 1 ? s.def.name : m_.improvement}</span><span className="font-bold tabular-nums">{formatTestValue(s.def, s.baseline!.value)} → {formatTestValue(s.def, s.best!.value)}{improvement(s.def, s.baseline!.value, s.best!.value) && <span className="text-done"> {improvement(s.def, s.baseline!.value, s.best!.value)}</span>}</span></li>)}</ul>
            )}
            {firstTest && known && canTrain && running && <div className="mt-4"><KnownResultBox test={firstTest} known={known} onUse={() => void guidedRepo.recordAssessment(j.id, firstTest.id, known.value, undefined, Date.now(), { source: known.source, at: known.at })} /></div>}
            {canTrain && !preview && j.status === 'completed' && <button disabled={busy} onClick={() => void enroll()} className="mt-4 min-h-12 w-full rounded-xl bg-surface-2 font-semibold">{g.startAgain}</button>}
            {action && <div className="mt-4">{action}</div>}
            {running && !preview && why.length > 0 && <ul className="mt-3 space-y-0.5 text-[15px] text-muted">{why.map((w) => <li key={w.kind}>{whyText(w)}</li>)}</ul>}
            {cautions.length > 0 && <ul className="mt-2 space-y-0.5 text-[15px]">{cautions.map((r) => <ReasonRow key={r.kind} text={reasonText(r)} caution />)}</ul>}
            {upcoming && !preview && <p className="mt-2 text-sm text-muted">{t.calendar.nextUp}: {fmtDay(upcoming.date)}{upcoming.startTime ? ` ${upcoming.startTime}` : ''} · {name(upcoming.workoutId)}</p>}
          </div>
        </section>

        <div className="mt-3 grid grid-cols-1 gap-x-6 gap-y-3 lg:grid-cols-[3fr_2fr] lg:items-start">
          <div className="min-w-0 space-y-3">
            {canTrain && state.proposals.length > 0 && <Section title={g.adapt.title}><Proposals list={state.proposals} j={j} workouts={workouts} /></Section>}
            {!preview && state.areas.length > 1 && j.status !== 'completed' && <Section title={g.profile.title}><ProfileCard j={j} canAdd={canTrain && running} /></Section>}
            {!preview && canTrain && running && state.suggestions.length > 0 && (
              <div ref={pathRef} className="scroll-mt-3">
                <Section title={j.path ? g.newSuggestion : g.suggestion}>
                  <div className="rounded-2xl border-2 border-accent bg-surface p-4"><p className="mb-3 text-muted">{g.suggestionHint}</p><PathChoice j={j} paths={state.suggestions} isNew /></div>
                </Section>
              </div>
            )}
            <div ref={mapRef} className="scroll-mt-3"><Section title={preview ? g.mapPreview : g.map} action={!preview && canTrain && j.path && running && <button onClick={() => setSheet('path')} className="min-h-11 px-2 text-sm font-semibold text-accent">{g.changePath}</button>}>
              {preview?.adaptive && <p className="mb-3 text-muted">{g.allChallenges}</p>}
              {!preview && j.path && running && state.paths.some((x) => x.focus && x.focus !== myFocus) && myFocus && (
                <div className="mb-3">
                  <Branches label={g.fork.paths} list={[
                    { key: 'mine', name: g.startWith(g.areas[myFocus]), yours: true, text: state.challenges.filter((c) => c.status !== 'done').map((c) => c.def.name).join(' → '), onOpen: () => setSheet('path') },
                    ...state.paths.filter((x) => x.focus && x.focus !== myFocus).map((x) => ({ key: x.ids.join(), name: g.startWith(g.areas[x.focus!]), text: x.ids.filter((id) => x.why[id].kind !== 'done').map((id) => def.challenges.find((c) => c.id === id)?.name).join(' → '), onOpen: () => setSheet('path') })),
                  ]} />
                </div>
              )}
              {state.challenges.length ? (
                <Progression j={j} state={state} workouts={workouts} circuits={data.circuits} exMap={data.exMap} preview={!!preview} canStart={canTrain && running} playUrl={playUrl}
                  onRestore={() => { void guidedRepo.restoreWorkouts(j.id).then(() => toast(g.restored)); }} onTest={(ids) => setTest({ ids })} onPath={!preview && j.path && def.path === 'adaptive' ? (ids) => void setPath(ids) : undefined} />
              ) : <p className="rounded-2xl border border-dashed border-line p-4 text-muted">{g.mapEmpty}</p>}
            </Section></div>
            {!preview && state.challenges.length > 0 && state.offPath.length > 0 && (
              <details><summary className="flex min-h-11 cursor-pointer items-center font-semibold text-accent">{g.offPath} ({state.offPath.length})</summary><OffPath list={state.offPath} onAdd={canTrain && running ? addToPath : undefined} /></details>
            )}
            {!preview && <ChangeLog j={j} workouts={workouts} />}
          </div>

          <div className="min-w-0 space-y-3">
            {!preview && running && <Section title={g.coach.title}><CoachNotes j={j} state={state} sessions={data.sessions} /></Section>}
            {!preview && def.tests.length > 0 && <Section title={g.testsTitle}><TestsSection j={j} state={state} canAdd={canTrain && running} onTest={(id) => setTest({ ids: [id] })} /></Section>}
            <Section title={g.about}>
              <div className="space-y-3 rounded-2xl border border-line bg-surface p-4">
                {!preview && history.length > 0 && <p>{def.description}</p>}
                {def.outcomes.length > 0 && <div><h3 className="text-sm font-semibold text-muted">{g.outcomes}</h3><ul className="list-disc pl-5">{def.outcomes.map((o) => <li key={o}>{o}</li>)}</ul></div>}
                <div><h3 className="text-sm font-semibold text-muted">{g.how}</h3>
                  <ul>{[...new Set(def.challenges.map((c) => c.mode))].map((m) => <li key={m}><strong>{g.modes[m]}.</strong> {g.modeText[m]}</li>)}</ul></div>
                <dl className="grid grid-cols-2 gap-2">
                  {ladder ? <Fact label={m_.title}>{targets.length}</Fact> : total > 0 && <Fact label={g.workouts}>{total}</Fact>}
                  <Fact label={g.duration}>{g.weeksN(def.weeks)}</Fact>
                  <Fact label={g.frequency}>{g.aWeek(def.perWeek)}</Fact>
                  {def.difficulty && <Fact label={t.library.difficulty}>{t.difficulty[def.difficulty]}</Fact>}
                  {muscles.length > 0 && <Fact wide label={g.muscles}>{muscles.join(', ')}</Fact>}
                  <Fact wide label={g.equipment}>{equipment.join(', ') || g.noEquipment}</Fact>
                </dl>
              </div>
            </Section>
            {!preview && <Section title={t.journeys.history}><JourneyHistory sessions={history} /></Section>}
          </div>
        </div>
      </div>

      {test && <TestSheet j={j} sessions={data.sessions} workoutName={name} testIds={test.ids} why={test.why} onClose={() => setTest(undefined)} />}
      {sheet === 'path' && <Sheet title={g.changePath} onClose={() => setSheet(null)}><div className="pb-4">{state.paths.length ? <PathChoice j={j} paths={state.paths} isNew={false} onDone={() => setSheet(null)} /> : <p className="text-muted">{g.noOther}</p>}</div></Sheet>}
      {sheet === 'plan' && <PlanJourneySheet j={j} onClose={() => setSheet(null)} onDone={(n) => { setSheet(null); toast(t.calendar.planned(n)); }} />}
      {sheet === 'menu' && (
        <Sheet title={t.journeys.actions} onClose={() => setSheet(null)}>
          {running && state.challenges.length > 0 && !state.complete && <SheetButton onClick={() => setSheet('plan')}>{j.plan ? g.reschedule : t.calendar.planJourney}</SheetButton>}
          {running && <SheetButton onClick={() => setStatus('paused')}>{t.journeys.pause}</SheetButton>}
          {!running && !state.complete && <SheetButton onClick={() => setStatus('active')}>{j.status === 'archived' ? t.journeys.unarchive : t.journeys.resume}</SheetButton>}
          {j.status !== 'archived' && <SheetButton onClick={() => { setSheet(null); setArchiving(true); }}>{t.journeys.archive}</SheetButton>}
          <SheetButton danger onClick={() => setSheet('delete')}>{t.journeys.delete}</SheetButton>
        </Sheet>
      )}
      {archiving && <EndJourney j={j} status="archived" message={t.ui.done.journeyStatus.archived(j.name)} onDone={() => setArchiving(false)} />}
      {sheet === 'delete' && <ConfirmDialog title={`${t.journeys.delete}?`} body={t.journeys.deleteBody} confirmLabel={t.journeys.delete}
        onCancel={() => setSheet(null)} onConfirm={async () => { await journeysRepo.remove(j.id); toast(t.ui.done.journeyDeleted(j.name), { action: { label: t.ui.undo, run: () => journeysRepo.restore(j.id) } }); navigate('/journeys', { replace: true }); }} />}
    </div>
  );
}
