import { useState } from 'react';
import { planWeek } from '../../data/coachRepo';
import { WEEKDAYS } from '../../domain/coach/context';
import { SESSIONS_BY_LEVEL } from '../../domain/coach/rules';
import { coachLevel, type CoachGoal, type CoachLevel, type CoachProfile } from '../../domain/coach/types';
import { plusDays, weekdayOf } from '../../domain/calendar/time';
import { LEVELS } from '../../domain/circuit/profile';
import { t } from '../../i18n/en';
import { Stepper } from '../../ui/Stepper';
import { fmtDay, useCalendarData } from '../calendar/calendarUI';
import { ChipRow, card, primary, ProfileHint, secondary, type ViewProps } from './coachParts';
import { newPlan, useCoachStore } from './coachStore';
import { PlanView } from './PlanView';

const tc = t.coach;
const GOALS = Object.keys(tc.profile.goals) as CoachGoal[];

/** A week of training: the answers live in the coach profile, so they are asked only once. */
export function WeekView({ profile, onProfile, openProfile }: ViewProps) {
  const today = useCalendarData()?.today;
  const [start, setStart] = useState<'today' | 'monday'>('today');
  const [shuffle, setShuffle] = useState(0);
  const [busy, setBusy] = useState(false);
  const { plans, setPlan } = useCoachStore();
  const plan = plans.plan;
  if (!today) return null;
  const monday = plusDays(today, 7 - weekdayOf(today));
  const set = (patch: Partial<CoachProfile>) => onProfile({ ...profile, ...patch });
  const perWeek = profile.sessionsPerWeek ?? SESSIONS_BY_LEVEL[coachLevel(profile)];
  const run = async (n: number) => {
    setBusy(true);
    setPlan('plan', newPlan(await planWeek(profile, start === 'today' ? today : monday, n)));
    setShuffle(n);
    setBusy(false);
  };
  return (
    <>
      <ProfileHint profile={profile} openProfile={openProfile} />
      <section className={card}>
        <ChipRow label={tc.goal} scroll active={profile.goal} onPick={(goal) => set({ goal })} options={GOALS.map((g) => ({ key: g, label: tc.profile.goals[g] }))} />
        <div role="group" aria-label={tc.profile.freeDays}>
          <span className="mb-1 block text-sm font-semibold text-muted">{tc.profile.freeDays}</span>
          <div className="grid grid-cols-7 gap-1">
            {WEEKDAYS.map((d, i) => {
              const on = profile.freeDays.includes(i);
              return <button key={d} type="button" aria-pressed={on} onClick={() => set({ freeDays: on ? profile.freeDays.filter((x) => x !== i) : [...profile.freeDays, i].sort() })}
                className={`min-h-11 rounded-lg text-sm font-semibold ${on ? 'bg-accent text-on-accent' : 'bg-surface-2'}`}>{d}</button>;
            })}
          </div>
          {!profile.freeDays.length && <p role="alert" className="mt-1 text-sm text-danger">{tc.noDays}</p>}
        </div>
        <div className="space-y-2">
          <Stepper label={tc.perWeek} value={perWeek} min={1} max={7} onChange={(v) => set({ sessionsPerWeek: v })} />
          <Stepper label={tc.profile.sessionMinutes} value={profile.sessionMinutes} step={5} min={10} max={180} onChange={(v) => set({ sessionMinutes: v })} />
        </div>
        <ChipRow label={tc.level} active={coachLevel(profile)} onPick={(l) => set({ levelOverride: l as CoachLevel })} options={LEVELS.map((l) => ({ key: l, label: t.difficulty[l] }))} />
        <ChipRow label={tc.startOn} active={start} onPick={setStart} options={[{ key: 'today', label: tc.fromToday }, { key: 'monday', label: tc.fromMonday(fmtDay(monday, { day: 'numeric', month: 'short' })) }]} />
        <button disabled={busy || !profile.freeDays.length} onClick={() => void run(0)} className={primary}>{busy ? tc.building : tc.planWeek}</button>
        <p className="text-sm text-muted">{tc.savedInProfile}</p>
      </section>
      {plan && (
        <>
          <PlanView key={plan.id} state={plan} onChange={(p) => setPlan('plan', p)} />
          {!plan.added && plan.plan.sessions.length > 0 && <button disabled={busy} onClick={() => void run(shuffle + 1)} className={secondary}>{tc.otherWeek}</button>}
        </>
      )}
    </>
  );
}
