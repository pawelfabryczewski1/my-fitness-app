import { evaluate, isGuided } from '../../domain/journey/engine/engine';
import { insights } from '../../domain/journey/engine/insights';
import { insightText } from '../journeys/guided/CoachNotes';
import { useCalendarData } from '../calendar/calendarUI';
import { whyText } from '../journeys/guided/words';
import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { buildFromRequest } from '../../data/coachRepo';
import { AREA_LABEL, THEME_LABEL } from '../../domain/coach/compose';
import { AREAS, isUnderstood, parseRequest, THEMES, type Area, type Theme, type WorkoutRequest } from '../../domain/coach/request';
import { BODY_AREAS, type BodyArea } from '../../domain/coach/safety';
import type { CoachLevel } from '../../domain/coach/types';
import { LEVELS } from '../../domain/circuit/profile';
import { t } from '../../i18n/en';
import { Icon, type IconName } from '../../ui/Icon';
import { useEquipmentMap } from '../workouts/WorkoutMeta';
import { ChipRow, card, Heading, primary, ProfileHint, secondary, TimeRow, type ViewProps } from './coachParts';
import { newPlan, useCoachStore, type CoachView } from './coachStore';
import { PlanView } from './PlanView';
import { SafetyCard } from './SafetyCard';
import { ReasonRow } from './reasons';
import { JourneyIcon } from '../journeys/JourneyIcon';
import { journeyTint } from '../journeys/tint';
import { tour } from '../../ui/tour';

const tc = t.coach;

function DescribeForm({ label, onSubmit }: { label: string; onSubmit: (text: string) => void }) {
  const [text, setText] = useState(useCoachStore((s) => s.text));
  const submit = (e: FormEvent) => { e.preventDefault(); if (text.trim()) onSubmit(text.trim()); };
  return (
    <form onSubmit={submit} className="space-y-3">
      <label className="block">
        <span className="mb-2 block text-lg font-bold">{label}</span>
        <textarea rows={2} value={text} onChange={(e) => setText(e.target.value)} placeholder={tc.describePlaceholder} enterKeyHint="go"
          onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) submit(e); }} className="block w-full resize-none rounded-xl border border-line bg-bg p-3 text-[17px]" />
      </label>
      <button disabled={!text.trim()} className={primary}>{tc.build}</button>
    </form>
  );
}

const TILES: { view: CoachView; icon: IconName }[] = [
  { view: 'find', icon: 'search' }, { view: 'plan', icon: 'calendar' }, { view: 'next', icon: 'next' }, { view: 'goal', icon: 'target' }, { view: 'muscle', icon: 'train' }, { view: 'recovery', icon: 'moon' },
];

/** The coach's front page: say what you want, or pick what you need help with. */
export function CoachHome({ profile, openProfile }: ViewProps) {
  const navigate = useNavigate();
  const setRequest = useCoachStore((s) => s.setRequest);
  const setPlan = useCoachStore((s) => s.setPlan);
  const create = (text: string) => { setRequest(text, parseRequest(text)); setPlan('create', undefined); navigate('/coach?do=create'); };
  return (
    <div className="space-y-5 px-4 py-4">
      <ProfileHint profile={profile} openProfile={openProfile} />
      <section {...tour('coach.describe')} className="rounded-2xl border border-line bg-surface p-4">
        <DescribeForm label={tc.describe} onSubmit={create} />
        <p className="mt-3 text-sm font-semibold text-muted">{tc.examplesTitle}</p>
        <ul>
          {tc.examples.map((x) => <li key={x}><button onClick={() => create(x)} className="min-h-11 text-left text-[15px] font-medium text-accent">“{x}”</button></li>)}
        </ul>
      </section>
      <JourneyCoach />
      <section {...tour('coach.tiles')}>
        <Heading>{tc.helpWith}</Heading>
        <ul className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {TILES.map(({ view, icon }) => (
            <li key={view}>
              <Link to={`/coach?do=${view}`} className="flex h-full min-h-16 items-center gap-3 rounded-2xl border border-line bg-surface px-4 py-3 active:bg-surface-2">
                <Icon name={icon} className="size-6 shrink-0 text-accent" />
                <span className="min-w-0 flex-1"><span className="block text-[17px] font-bold leading-tight">{tc.views[view].title}</span><span className="block text-sm text-muted">{tc.views[view].text}</span></span>
                <span aria-hidden className="text-xl text-muted">›</span>
              </Link>
            </li>
          ))}
          <li>
            <Link to="/balance?view=plan" className="flex h-full min-h-16 items-center gap-3 rounded-2xl border border-line bg-surface px-4 py-3 active:bg-surface-2">
              <Icon name="progress" className="size-6 shrink-0 text-accent" />
              <span className="min-w-0 flex-1"><span className="block text-[17px] font-bold leading-tight">{t.balance.planWeek}</span><span className="block text-sm text-muted">{t.balance.coachText}</span></span>
              <span aria-hidden className="text-xl text-muted">›</span>
            </Link>
          </li>
        </ul>
      </section>
      <p className="text-sm text-muted">{tc.howItWorks}</p>
    </div>
  );
}

/** Guided journeys you are on: why the next step is what it is, and changes waiting for your answer. */
function JourneyCoach() {
  const data = useCalendarData();
  const list = useMemo(() => (data ? [...data.journeys.values()].filter(isGuided).filter((j) => j.status === 'active').map((j) => ({ j, s: evaluate(j, data.sessions) })) : []), [data]);
  if (!list.length) return null;
  return (
    <section>
      <Heading>{t.guided.title}</Heading>
      <ul className="mt-2 space-y-2">{list.map(({ j, s }) => {
        const note = insights(j, s, data!.sessions)[0];
        const why = s.next && 'why' in s.next ? s.next.why[0] : undefined;
        return (
          <li key={j.id}>
            <Link to={`/journeys/${j.id}`} className="flex min-h-16 items-center gap-3 rounded-2xl border border-line bg-surface px-4 py-3 active:bg-surface-2">
              <JourneyIcon icon={j.icon} tint={journeyTint(j)} className="size-10" />
              <span className="min-w-0 flex-1"><span className="block text-[17px] font-bold leading-tight">{j.name}</span>
                {s.proposals.length > 0 && <span className="block text-sm font-semibold text-accent">{t.guided.adapt.title}: {s.proposals.length}</span>}
                {why && <span className="block text-sm text-muted">{s.workout && s.next?.kind === 'workout' ? `${data!.circuits.get(s.workout.workoutId)?.name}: ` : ''}{whyText(why)}</span>}
                {note && <span className="block text-sm text-muted">{insightText(note)}</span>}</span>
              <span aria-hidden className="text-xl text-muted">›</span>
            </Link>
          </li>
        );
      })}</ul>
    </section>
  );
}

/** A workout from words. What was read is shown as chips, so any of it can be changed. */
export function CreateView({ profile, openProfile }: ViewProps) {
  const { text, request, setRequest, plans, setPlan } = useCoachStore();
  const plan = plans.create;
  const eqByKey = useEquipmentMap();
  const [shuffle, setShuffle] = useState(0);
  const [busy, setBusy] = useState(false);
  const asked = useRef(0);

  const build = async (r: WorkoutRequest, n = 0) => {
    const turn = ++asked.current;
    setBusy(true);
    const b = await buildFromRequest(r, n, profile);
    // Only the last question counts when chips are tapped quickly.
    if (turn !== asked.current) return;
    setPlan('create', newPlan(b.plan, b.why));
    setShuffle(n);
    setBusy(false);
  };
  const ask = (words: string, r: WorkoutRequest) => { setRequest(words, r); void build(r); };
  // Coming from the front page with new words: build at once.
  const started = useRef(false);
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    if (!plan && (text || isUnderstood(request) || request.minutes)) void build(request);
  });

  const gear = request.noGear ? tc.noGear : request.gear.length ? request.gear.map((k) => eqByKey.get(k)?.label ?? k).join(', ') : tc.mine;
  const read = [request.sport, request.theme && THEME_LABEL[request.theme], ...request.areas.map((a) => AREA_LABEL[a]), request.minutes && t.history.minutes(request.minutes), request.level && t.difficulty[request.level], (request.noGear || request.gear.length > 0) && `${tc.equipment}: ${gear}`,
    ...request.without.map((k) => tc.without(eqByKey.get(k)?.label ?? k)), ...request.avoid.map(tc.without), ...request.avoidAreas.map((a) => tc.without(AREA_LABEL[a])), ...request.care.areas.map((a) => tc.easyOn(tc.profile.areas[a])), request.noJumps && tc.noJumps].filter((x): x is string => !!x);
  const set = (patch: Partial<WorkoutRequest>) => ask(text, { ...request, ...patch });
  return (
    <>
      <ProfileHint profile={profile} openProfile={openProfile} />
      <section className={card}>
        <DescribeForm key={text} label={tc.describe} onSubmit={(x) => ask(x, parseRequest(x))} />
        {request.warning && <SafetyCard typed />}
        {(plan || busy) && !request.warning && (
          <div className="space-y-2">
            {isUnderstood(request) || read.length > 0
              ? <p className="text-[15px]"><span className="font-semibold">{tc.readAs}:</span> {read.join(' · ')}</p>
              : <ul className="text-[15px]"><ReasonRow caution text={tc.notRead} /></ul>}
            <details>
              <summary className="flex min-h-11 cursor-pointer items-center font-semibold text-accent">{tc.adjust}</summary>
              <div className="space-y-4 pt-1">
                <ChipRow label={tc.profile.care} scroll active={request.care.areas as string[]} onPick={(k) => { const a = k as BodyArea; set({ care: { ...request.care, areas: request.care.areas.includes(a) ? request.care.areas.filter((x) => x !== a) : [...request.care.areas, a] } }); }} options={BODY_AREAS.map((a) => ({ key: a as string, label: tc.profile.areas[a] }))} />
                <ChipRow label={tc.kind} scroll active={request.theme ?? ''} onPick={(k) => set({ theme: (k || undefined) as Theme | undefined })} options={[{ key: '', label: tc.anyKind }, ...THEMES.map((k) => ({ key: k as string, label: THEME_LABEL[k] }))]} />
                <ChipRow label={tc.area} scroll active={request.areas.length ? request.areas : ['']} onPick={(a) => set({ areas: !a ? [] : request.areas.includes(a as Area) ? request.areas.filter((x) => x !== a) : [...request.areas, a as Area] })}
                  options={[{ key: '', label: tc.fullBody }, ...AREAS.map((a) => ({ key: a as string, label: AREA_LABEL[a] }))]} />
                <TimeRow value={request.minutes ?? 0} any={tc.usualTime} onPick={(m) => set({ minutes: m || undefined })} />
                <ChipRow label={tc.level} active={request.level ?? ''} onPick={(l) => set({ level: (l || undefined) as CoachLevel | undefined })} options={[{ key: '', label: tc.profileLevel }, ...LEVELS.map((l) => ({ key: l as string, label: t.difficulty[l] }))]} />
                <ChipRow label={tc.equipment} active={request.noGear ? 'none' : request.gear.length ? 'named' : 'mine'} onPick={(k) => { if (k !== 'named') set({ noGear: k === 'none', gear: [] }); }}
                  options={[{ key: 'mine', label: tc.mine }, { key: 'none', label: tc.noGear }, ...(request.gear.length ? [{ key: 'named', label: gear }] : [])]} />
              </div>
            </details>
          </div>
        )}
      </section>
      {busy && !plan && <p role="status" className="text-center text-muted">{tc.building}</p>}
      {plan && !request.warning && (
        <div aria-busy={busy} className={`space-y-3 ${busy ? 'opacity-50' : ''}`}>
          <PlanView key={plan.id} state={plan} onChange={(p) => setPlan('create', p)} />
          {plan.plan.sessions.length > 0 && <button disabled={busy} onClick={() => void build(request, shuffle + 1)} className={secondary}>{tc.other}</button>}
        </div>
      )}
    </>
  );
}
