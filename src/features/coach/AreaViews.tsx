import { useEffect, useMemo, useRef, useState } from 'react';
import { buildFromRequest } from '../../data/coachRepo';
import { regionLabel, workoutRegions } from '../../domain/calendar/regions';
import { dateIn, diffDays, plusDays } from '../../domain/calendar/time';
import { AREA_LABEL, areaFit } from '../../domain/coach/compose';
import { AREAS, emptyRequest, type Area, type WorkoutRequest } from '../../domain/coach/request';
import { trained } from '../../domain/coach/suggest';
import type { CoachProfile } from '../../domain/coach/types';
import { completed } from '../../domain/history/stats';
import { t } from '../../i18n/en';
import { fmtDay, useCalendarData } from '../calendar/calendarUI';
import { ChipRow, card, Heading, primary, ProfileHint, secondary, TimeRow, type ViewProps } from './coachParts';
import { newPlan, useCoachStore, type CoachView } from './coachStore';
import { MatchingWorkouts } from './FindView';
import { PlanView } from './PlanView';

const tc = t.coach;
const DAYS = 30;

/** Builds a workout for one of the coach screens and keeps it there. */
function useBuilder(view: CoachView, profile: CoachProfile) {
  const { plans, setPlan } = useCoachStore();
  const [shuffle, setShuffle] = useState(0);
  const turn = useRef(0);
  const build = async (r: WorkoutRequest, n = 0) => {
    const mine = ++turn.current;
    const b = await buildFromRequest(r, n, profile);
    if (mine !== turn.current) return;
    setPlan(view, newPlan(b.plan, b.why, r));
    setShuffle(n);
  };
  const plan = plans[view];
  const result = plan && (
    <div className="space-y-3">
      <PlanView key={plan.id} state={plan} onChange={(p) => setPlan(view, p)} />
      {plan.request && plan.plan.sessions.length > 0 && <button onClick={() => void build(plan.request!, shuffle + 1)} className={secondary}>{tc.other}</button>}
    </div>
  );
  return { build, result, plan, clear: () => setPlan(view, undefined) };
}

export function AreaView({ profile, openProfile }: ViewProps) {
  const data = useCalendarData();
  const [area, setArea] = useState<Area>();
  const [minutes, setMinutes] = useState(0);
  const { build, result, clear } = useBuilder('muscle', profile);
  const facts = useMemo(() => {
    if (!data || !area) return undefined;
    const since = plusDays(data.today, 1 - DAYS);
    const rows = trained(data).map((s) => ({ date: dateIn(s.startedAt, data.cal.timeZone), sets: completed(s.sets).filter((x) => { const e = data.exMap.get(x.exerciseId); return e && areaFit(e, area) > 0; }).length }))
      .filter((x) => x.date >= since && x.sets > 0);
    return { sets: rows.reduce((n, x) => n + x.sets, 0), workouts: rows.length, last: rows[0] && diffDays(rows[0].date, data.today) };
  }, [data, area]);
  if (!data) return null;
  const name = area && AREA_LABEL[area].toLowerCase();
  const request = (theme: 'strength' | 'mobility') => emptyRequest({ theme, areas: area ? [area] : [], minutes: minutes || undefined });
  return (
    <>
      <ProfileHint profile={profile} openProfile={openProfile} />
      <section className={card}>
        <ChipRow label={tc.pickArea} active={area ?? ''} onPick={(a) => { setArea(a as Area); clear(); }} options={AREAS.map((a) => ({ key: a as string, label: AREA_LABEL[a] }))} />
        {area && name && facts && (
          <>
            <div className="text-[15px]" aria-live="polite">
              <p className="font-semibold">{facts.workouts ? tc.areaDone(name, facts.sets, facts.workouts) : tc.areaNever(name)}</p>
              {facts.last !== undefined && <p>{tc.areaLast(facts.last)}</p>}
              <p className="mt-1 text-sm text-muted">{tc.areaMeans}</p>
            </div>
            <TimeRow value={minutes} any={tc.usualTime} onPick={setMinutes} />
            <div className="grid grid-cols-2 gap-2">
              <button onClick={() => void build(request('strength'))} className={primary}>{tc.buildStrength}</button>
              <button onClick={() => void build(request('mobility'))} className={`${primary} border border-accent bg-transparent! text-accent!`}>{tc.buildMobility}</button>
            </div>
          </>
        )}
      </section>
      {result}
      {area && <MatchingWorkouts title={tc.areaWorkouts} profile={profile} criteria={{ muscles: area === 'upper' ? ['chest', 'back', 'shoulders', 'arms'] : [area], minutes: minutes || undefined, equipment: 'mine' }} />}
    </>
  );
}

export function RecoveryView({ profile, openProfile }: ViewProps) {
  const data = useCalendarData();
  const [minutes, setMinutes] = useState(20);
  const { build, result, plan } = useBuilder('recovery', profile);
  const request = (m: number) => emptyRequest({ theme: 'recovery', minutes: m });
  // The session is there when you arrive; an earlier one with your changes stays.
  const started = useRef(false);
  useEffect(() => { if (!started.current) { started.current = true; if (!plan) void build(request(minutes)); } });
  if (!data) return null;
  const past = trained(data).map((s) => ({ s, date: dateIn(s.startedAt, data.cal.timeZone) })).filter((x) => x.date >= plusDays(data.today, -2));
  return (
    <>
      <ProfileHint profile={profile} openProfile={openProfile} />
      <section className={card}>
        <div>
          <Heading>{tc.recoveryBased}</Heading>
          {past.length === 0 ? <p className="mt-1">{tc.recoveryNothing}</p> : (
            <ul className="mt-1 space-y-1">
              {past.map(({ s, date }) => <li key={s.id}>{tc.recoveryDid(s.circuitSnapshot.name, fmtDay(date, { weekday: 'long' }), workoutRegions(s.circuitSnapshot, data.exMap).map(regionLabel).join(', '), s.rpe)}</li>)}
            </ul>
          )}
          <p className="mt-2 text-sm text-muted">{tc.recoveryLimits}</p>
        </div>
        <TimeRow value={minutes} any={null} choices={[10, 15, 20, 30]} onPick={(m) => { setMinutes(m); void build(request(m)); }} />
      </section>
      {result}
      <MatchingWorkouts title={tc.recoveryWorkouts} profile={profile} criteria={{ categories: ['recovery', 'mobility'], equipment: 'mine' }} />
    </>
  );
}
