import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { saveCoachProfile } from '../../data/coachRepo';
import { useEquipment } from '../../data/hooks';
import { equipmentRepo } from '../../data/repositories';
import { BALANCE_GOALS, shiftTarget, toPercent, type BalanceSettings } from '../../domain/balance/goals';
import { DIMENSIONS } from '../../domain/balance/taxonomy';
import { WEEKDAYS } from '../../domain/coach/context';
import { SESSIONS_BY_LEVEL } from '../../domain/coach/rules';
import { coachLevel, type CoachProfile } from '../../domain/coach/types';
import { t } from '../../i18n/en';
import { Chip } from '../../ui/Chip';
import { Stepper } from '../../ui/Stepper';
import { ChipRow } from '../coach/coachParts';
import { BackBar, box, H2, MixBars } from './parts';
import { saveBalance, type BalanceData } from './useBalance';

const tb = t.balance;

/** Shows the change at once and saves a moment later, or as soon as you leave. */
export function useProfile(b: BalanceData): [CoachProfile, (patch: Partial<CoachProfile>) => void] {
  const [profile, setProfile] = useState(b.profile);
  const pending = useRef<CoachProfile | undefined>(undefined);
  const timer = useRef<number | undefined>(undefined);
  const flush = () => { window.clearTimeout(timer.current); if (pending.current) void saveCoachProfile(pending.current); pending.current = undefined; };
  useEffect(() => flush, []);
  return [profile, (patch) => {
    const next = { ...profile, ...patch };
    setProfile(next);
    pending.current = next;
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(flush, 400);
  }];
}

export function DayPicker({ days, onChange }: { days: number[]; onChange: (days: number[]) => void }) {
  return (
    <div role="group" aria-label={tb.days}>
      <span className="mb-1 block text-sm font-semibold text-muted">{tb.days}</span>
      <div className="grid grid-cols-7 gap-1">
        {WEEKDAYS.map((d, i) => {
          const on = days.includes(i);
          return <button key={d} type="button" aria-pressed={on} onClick={() => onChange(on ? days.filter((x) => x !== i) : [...days, i].sort())} className={`min-h-11 rounded-lg text-sm font-semibold ${on ? 'bg-accent text-on-accent' : 'bg-surface-2'}`}>{d}</button>;
        })}
      </div>
      {!days.length && <p role="alert" className="mt-1 text-sm text-danger">{tb.noDays}</p>}
    </div>
  );
}

export function TrainingFields({ profile, onChange }: { profile: CoachProfile; onChange: (patch: Partial<CoachProfile>) => void }) {
  return (
    <>
      <DayPicker days={profile.freeDays} onChange={(freeDays) => onChange({ freeDays })} />
      <Stepper label={tb.perWeekLabel} value={profile.sessionsPerWeek ?? SESSIONS_BY_LEVEL[coachLevel(profile)]} min={1} max={7} onChange={(v) => onChange({ sessionsPerWeek: v })} />
      <Stepper label={tb.minutesLabel} value={profile.sessionMinutes} step={5} min={10} max={180} onChange={(v) => onChange({ sessionMinutes: v })} />
    </>
  );
}

export function GoalFields({ b }: { b: BalanceData }) {
  const { goal, goal2, preferred } = b.goals;
  // New goals mean a new mix, so numbers of your own make room for it.
  const set = (patch: Partial<BalanceSettings>) => void saveBalance(b, { targets: undefined, ...patch });
  return (
    <>
      <ChipRow label={tb.mainGoal} active={goal} options={BALANCE_GOALS.map((g) => ({ key: g, label: tb.goals[g] }))} onPick={(g) => set({ goal: g, goal2: goal2 === g ? undefined : goal2 })} />
      <ChipRow label={tb.secondGoal} active={goal2 ?? goal} options={BALANCE_GOALS.filter((g) => g !== goal).map((g) => ({ key: g, label: tb.goals[g] }))} onPick={(g) => set({ goal, goal2: goal2 === g ? undefined : g })} />
      <div>
        <ChipRow label={tb.preferred} active={preferred} options={DIMENSIONS.map((d) => ({ key: d, label: tb.areas[d] }))} onPick={(d) => set({ goal, preferred: preferred.includes(d) ? preferred.filter((x) => x !== d) : [...preferred, d] })} />
        <p className="mt-1 text-sm text-muted">{tb.preferredHelp}</p>
      </div>
    </>
  );
}

/** What you train for, what you like, and what you have. Saved with every tap. */
export function GoalsView({ b }: { b: BalanceData }) {
  const [profile, change] = useProfile(b);
  const equipment = useEquipment();
  const [editing, setEditing] = useState(false);
  const { goal, targets, custom } = b.goals;
  const mix = toPercent(targets);
  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <BackBar to="/balance" title={tb.goalsTitle} />
      <p className="text-[15px] text-muted">{tb.goalsIntro} {tb.saved}</p>
      <section className={`${box} space-y-4`}><GoalFields b={b} /></section>
      <section className={box}>
        <h2 className={H2}>{tb.mix}</h2>
        <p className="text-sm text-muted">{custom ? tb.mixOwn : tb.mixFrom}</p>
        {editing ? (
          <div className="mt-2 space-y-2">
            {DIMENSIONS.map((d) => <Stepper key={d} label={tb.areas[d]} value={mix[d]} step={5} min={0} max={100} format={(x) => `${x}%`} onChange={(x) => void saveBalance(b, { goal, targets: shiftTarget(mix, d, x) })} />)}
            <p className="text-sm text-muted">{tb.mixSum}</p>
          </div>
        ) : <div className="mt-2"><MixBars now={mix} /></div>}
        <div className="flex flex-wrap gap-x-5">
          <button type="button" aria-expanded={editing} onClick={() => setEditing(!editing)} className="min-h-11 font-semibold text-accent">{editing ? t.ui.close : tb.mixEdit}</button>
          {custom && <button type="button" onClick={() => void saveBalance(b, { targets: undefined })} className="min-h-11 font-semibold text-accent">{tb.mixReset}</button>}
        </div>
      </section>
      <section className={`${box} space-y-4`}>
        <div><h2 className={H2}>{tb.trainingTitle}</h2><p className="text-sm text-muted">{tb.trainingHelp}</p></div>
        <TrainingFields profile={profile} onChange={change} />
      </section>
      <section className={box}>
        <h2 className={H2}>{tb.equipment}</h2>
        <p className="mb-2 text-sm text-muted">{tb.equipmentHelp}</p>
        <div role="group" aria-label={tb.equipment} className="flex flex-wrap gap-2">
          {(equipment ?? []).filter((e) => e.key !== 'bodyweight' && !e.deletedAt).map((e) => <Chip key={e.id} active={e.available} onClick={() => void equipmentRepo.setAvailable(e.id, !e.available)}>{e.label}</Chip>)}
        </div>
      </section>
      <Link to="/balance?view=plan" className="flex min-h-14 items-center justify-center rounded-2xl bg-accent px-3 text-lg font-bold text-on-accent">{tb.planWeek}</Link>
    </div>
  );
}
