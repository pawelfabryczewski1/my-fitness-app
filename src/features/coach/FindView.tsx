import { ScrollRow } from '../../ui/ScrollRow';
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { availableEquipment, exerciseLinks, liveExercises, planWeek, today } from '../../data/coachRepo';
import { useCategories, useEquipment, useFolders } from '../../data/hooks';
import { LEVELS } from '../../domain/circuit/profile';
import { NO_CRITERIA, recommend, type Criteria, type Recommendation } from '../../domain/coach/recommend';
import { emptyRequest, themeForGoal, type Area, type Theme } from '../../domain/coach/request';
import { todayPlan, type SessionKind } from '../../domain/coach/rules';
import { isCaution, suggestToday, trained } from '../../domain/coach/suggest';
import type { CoachGoal, CoachLevel, CoachProfile, Readiness } from '../../domain/coach/types';
import { dateIn } from '../../domain/calendar/time';
import { categoryOptions, doneByWorkout, muscleOptions, workoutFacets } from '../../domain/search/workoutFilters';
import { summarizeCircuit } from '../../domain/summary/summary';
import { t } from '../../i18n/en';
import { Chip } from '../../ui/Chip';
import { FoldSection } from '../../ui/FoldSection';
import { Stepper } from '../../ui/Stepper';
import { useCalendarData, type CalendarData } from '../calendar/calendarUI';
import { WorkoutCard } from '../workouts/WorkoutCard';
import { useEquipmentMap } from '../workouts/WorkoutMeta';
import { ChipRow, card, Heading, primary, ProfileHint, secondary, TimeRow, type ViewProps } from './coachParts';
import { newPlan, useCoachStore } from './coachStore';
import { PlanView } from './PlanView';
import { ReasonRow, reasonText } from './reasons';

const tc = t.coach;
const GOALS = Object.keys(tc.profile.goals) as CoachGoal[];

/** Everything the ranking looks at. Undefined while loading. */
function useRecommender(data: CalendarData | undefined, profile: CoachProfile) {
  const equipment = useEquipment();
  const categories = useCategories();
  const folders = useFolders();
  return useMemo(() => {
    if (!data || !equipment || !categories || !folders) return undefined;
    const journeys = [...data.journeys.values()].filter((j) => j.status !== 'archived');
    const ctx = { exMap: data.exMap, categories, folders, journeys, done: doneByWorkout(data.sessions) };
    const cache = new Map([...data.circuits.values()].map((c) => [c.id, workoutFacets(c, summarizeCircuit(c, (id) => data.exMap.get(id)), ctx)]));
    const input = {
      today: data.today, timeZone: data.cal.timeZone, now: Date.now(), circuits: data.circuits, journeys: data.journeys, schedule: data.schedule, sessions: data.sessions, exMap: data.exMap, profile,
      facets: (c: { id: string }) => cache.get(c.id)!, available: new Set(['bodyweight', ...equipment.filter((e) => e.available).map((e) => e.key)]),
    };
    return { input, categoryOptions: categoryOptions([...data.circuits.values()], categories), muscleOptions: muscleOptions(categories) };
  }, [data, equipment, categories, folders, profile]);
}

/** Workout cards with the reasons for each. */
function Picks({ list, data }: { list: Recommendation[]; data: CalendarData }) {
  const eqByKey = useEquipmentMap();
  const label = (k: string) => (eqByKey.get(k)?.label ?? k).toLowerCase();
  const journeys = [...data.journeys.values()].filter((j) => j.status !== 'archived');
  return (
    <ul className="grid grid-cols-1 gap-3 lg:grid-cols-2">
      {list.map((r) => (
        <li key={r.circuit.id} className="min-w-0">
          <WorkoutCard c={r.circuit} exMap={data.exMap} eqByKey={eqByKey} journeys={journeys}
            startQuery={new URLSearchParams({ ...(r.scheduleId && { schedule: r.scheduleId }), ...(r.journeyId && { journey: r.journeyId }), from: 'coach' }).toString()}
            footer={<ul className="space-y-1 px-4 py-3 text-[15px]" aria-label={tc.why}>{r.reasons.map((x, i) => <ReasonRow key={i} text={reasonText(x, label)} caution={isCaution(x)} />)}</ul>} />
        </li>
      ))}
    </ul>
  );
}

/** Your workouts that fit some wishes, for the goal, area and recovery screens. Nothing when there are none. */
export function MatchingWorkouts({ title, criteria, profile, max = 3 }: { title: string; criteria: Partial<Criteria>; profile: CoachProfile; max?: number }) {
  const data = useCalendarData();
  const r = useRecommender(data, profile);
  if (!data || !r) return null;
  const list = recommend(r.input, { ...NO_CRITERIA, ...criteria }, max).filter((x) => !x.misses);
  if (!list.length) return null;
  return <section className="space-y-2"><Heading>{title}</Heading><Picks list={list} data={data} /></section>;
}

const TYPE_TO_THEME: Record<string, Theme> = { strength: 'strength', cardio: 'conditioning', mobility: 'mobility', flexibility: 'mobility', stretching: 'mobility', plyometrics: 'plyometric', agility: 'agility', abs: 'strength', bands: 'strength' };

export function FindView({ profile, openProfile }: ViewProps) {
  const data = useCalendarData();
  const r = useRecommender(data, profile);
  const [q, setQ] = useState<Criteria>({ ...NO_CRITERIA, equipment: 'mine' });
  const { setRequest, setPlan } = useCoachStore();
  const list = useMemo(() => (r ? recommend(r.input, q) : []), [r, q]);
  if (!data || !r) return null;
  const toggle = (l: string[], k: string) => (l.includes(k) ? l.filter((x) => x !== k) : [...l, k]);
  // The same wishes, handed to the builder.
  const like = () => {
    const areas = q.muscles.filter((m) => m !== 'fullBody' && m in AREA_KEYS) as Area[];
    setRequest('', emptyRequest({
      minutes: q.minutes, level: q.level, noGear: q.equipment === 'none', areas: q.categories.includes('abs') && !areas.length ? ['abs'] : areas,
      theme: q.categories.map((c) => TYPE_TO_THEME[c]).find(Boolean) ?? (q.goal && themeForGoal(q.goal)),
    }));
    setPlan('create', undefined);
  };
  return (
    <>
      <ProfileHint profile={profile} openProfile={openProfile} />
      <section className={card}>
        <TimeRow value={q.minutes ?? 0} onPick={(m) => setQ({ ...q, minutes: m || undefined })} />
        <ChipRow label={tc.goal} scroll active={q.goal ?? ''} onPick={(g) => setQ({ ...q, goal: (g || undefined) as CoachGoal | undefined })} options={[{ key: '', label: tc.noProfileGoal }, ...GOALS.filter((g) => g !== 'health').map((g) => ({ key: g as string, label: tc.profile.goals[g] }))]} />
        <ChipRow label={tc.category} scroll active={q.categories} onPick={(k) => setQ({ ...q, categories: toggle(q.categories, k) })} options={r.categoryOptions} />
        <ChipRow label={tc.area} scroll active={q.muscles} onPick={(k) => setQ({ ...q, muscles: toggle(q.muscles, k) })} options={r.muscleOptions} />
        <ChipRow label={tc.level} scroll active={q.level ?? ''} onPick={(l) => setQ({ ...q, level: (l || undefined) as CoachLevel | undefined })} options={[{ key: '', label: tc.anyLevel }, ...LEVELS.map((l) => ({ key: l as string, label: t.difficulty[l] }))]} />
        <ChipRow label={tc.equipment} active={q.equipment} onPick={(k) => setQ({ ...q, equipment: k })} options={[{ key: 'mine', label: tc.mine }, { key: 'none', label: tc.noGear }, { key: 'any', label: tc.anyGear }]} />
      </section>
      <section className="space-y-2" aria-live="polite">
        {list.length === 0 ? <p className="text-muted">{tc.noWorkouts}</p> : <Heading>{list[0].misses ? tc.noExact : tc.found(list.length)}</Heading>}
        <Picks list={list} data={data} />
      </section>
      <Link to="/coach?do=create" onClick={like} className={secondary}>{tc.createLike}</Link>
    </>
  );
}
const AREA_KEYS: Record<string, true> = { legs: true, abs: true, glutes: true, hips: true, adductors: true, hamstrings: true, quads: true, calves: true, back: true, shoulders: true, chest: true, arms: true };

export function NextView(props: ViewProps) {
  const { profile, openProfile } = props;
  const data = useCalendarData();
  const r = useRecommender(data, profile);
  const [minutes, setMinutes] = useState(0);
  const eqByKey = useEquipmentMap();
  const list = useMemo(() => {
    if (!r) return [];
    // Suggestions from your calendar and journeys lead; the goal decides between the rest.
    return recommend(r.input, { ...NO_CRITERIA, minutes: minutes || undefined, equipment: 'mine' }, 3);
  }, [r, minutes]);
  if (!data || !r) return null;
  const doneToday = trained(r.input).some((s) => dateIn(s.startedAt, data.cal.timeZone) === data.today);
  const rest = suggestToday(r.input).find((s) => s.kind === 'rest');
  return (
    <>
      <ProfileHint profile={profile} openProfile={openProfile} />
      {doneToday && <p role="note" className="rounded-2xl bg-surface-2 p-3">{tc.trainedToday}</p>}
      {rest && (
        <section className={`${card} space-y-2!`}>
          <h2 className="text-lg font-bold">{tc.restFirst}</h2>
          <ul className="space-y-1 text-[15px]">{rest.reasons.map((x) => <ReasonRow key={x.kind} caution text={reasonText(x, (k) => eqByKey.get(k)?.label ?? k)} />)}</ul>
          <Link to="/coach?do=recovery" className={secondary}>{tc.easySession}</Link>
        </section>
      )}
      <TimeRow value={minutes} onPick={setMinutes} />
      <section className="space-y-2" aria-live="polite">
        {list.length === 0 ? <p className="text-muted">{tc.noWorkouts}</p> : <Heading>{list[0].misses ? tc.noExact : tc.nextTitle}</Heading>}
        <Picks list={list} data={data} />
      </section>
      <FoldSection title={tc.sessionToday} foldId="coach-today"><TodaySession {...props} /></FoldSection>
    </>
  );
}

// ---------- today's session by feel and focus ----------

const KINDS = Object.keys(tc.kinds) as SessionKind[];
const READY = Object.keys(tc.readiness) as Readiness[];
const TITLE_TO_KIND: [RegExp, SessionKind][] = [
  [/^Full body A/, 'fullBodyA'], [/^Full body B/, 'fullBodyB'], [/^Upper body \+ core/, 'upperCore'], [/^Upper/, 'upper'], [/^Lower/, 'lower'],
  [/^Conditioning/, 'conditioning'], [/^Active recovery/, 'recovery'], [/^Activation/, 'activation'], [/^Mobility/, 'mobility'],
];
const kindFromTitle = (title: string): SessionKind => TITLE_TO_KIND.find(([r]) => r.test(title))?.[1] ?? 'fullBodyA';

function TodaySession({ profile }: ViewProps) {
  const [kind, setKind] = useState<SessionKind | 'auto'>('auto');
  const [minutes, setMinutes] = useState(profile.sessionMinutes);
  const [readiness, setReadiness] = useState<Readiness>('normal');
  const [shuffle, setShuffle] = useState(0);
  const { plans, setPlan } = useCoachStore();
  const plan = plans.next;

  async function run(n: number) {
    const [lib, eq, d] = await Promise.all([liveExercises(), availableEquipment(), today()]);
    const links = await exerciseLinks(lib);
    // "From my week": today's slot of the weekly plan, else a full-body session.
    const week = kind === 'auto' ? (await planWeek(profile, d.date, n)).sessions.find((s) => s.date === d.date && s.blocks.length) : undefined;
    const k: SessionKind = kind !== 'auto' ? kind : week ? kindFromTitle(week.title) : 'fullBodyA';
    setPlan('next', newPlan(todayPlan(lib, eq, profile, { kind: k, minutes, readiness, seed: `${d.date}:${n}`, power: profile.goal === 'sport', light: week?.intensity === 'medium', why: week?.focus, date: d.date }, links)));
    setShuffle(n);
  }

  return (
    <div className="space-y-3">
      <div className={card}>
        <ChipRow label={tc.readinessQ} active={readiness} onPick={setReadiness} options={READY.map((r) => ({ key: r, label: tc.readiness[r] }))} />
        <div role="group" aria-label={tc.focus}>
          <span className="mb-1 block text-sm font-semibold text-muted">{tc.focus}</span>
          <ScrollRow>
            <Chip active={kind === 'auto'} onClick={() => setKind('auto')}>{tc.auto}</Chip>
            {KINDS.map((k) => <Chip key={k} active={kind === k} onClick={() => setKind(k)}>{tc.kinds[k]}</Chip>)}
          </ScrollRow>
        </div>
        <Stepper label={tc.minutes} value={minutes} step={5} min={10} max={180} onChange={setMinutes} />
        <button onClick={() => void run(0)} className={primary}>{tc.buildToday}</button>
      </div>
      {plan && (
        <>
          <PlanView key={plan.id} state={plan} onChange={(p) => setPlan('next', p)} />
          {plan.plan.sessions.length > 0 && <button onClick={() => void run(shuffle + 1)} className={secondary}>{tc.other}</button>}
        </>
      )}
    </div>
  );
}
