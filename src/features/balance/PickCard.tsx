import { useState } from 'react';
import { Link } from 'react-router-dom';
import type { Pick } from '../../domain/balance/recommend';
import { toPercent } from '../../domain/balance/goals';
import { plusDays } from '../../domain/calendar/time';
import { t } from '../../i18n/en';
import { toast } from '../../state/toastStore';
import { useScheduleUI } from '../calendar/calendarUI';
import { ReasonRow, reasonText } from '../coach/reasons';
import { JourneyStep } from '../workouts/WorkoutMenu';
import { EquipmentRow, useEquipmentMap, WorkoutFacts } from '../workouts/WorkoutMeta';
import { box } from './parts';
import { saveBalance, type BalanceData } from './useBalance';

const tb = t.balance;
const PUT_ASIDE_DAYS = 14;

/** Why this workout, in one or two sentences made of your own numbers. */
export function whyText({ why, dimension, area, x }: Pick, period: string): string {
  const what = area ? tb.kinds[area].toLowerCase() : tb.low(dimension);
  const f = why.kind === 'finding' ? why.finding : undefined;
  const fact = why.kind === 'goal' ? tb.whyGoal(dimension, Math.round(why.target * 100), why.days)
    : f?.kind === 'part' ? tb.whyPart(f.part, f.most) : f?.kind === 'low' ? tb.whyLow(dimension, f.over, f.workouts, why.of, period) : '';
  return `${fact} ${tb.consider(x.minutes, what)}`;
}

/** One suggested workout with its reason and what you can do about it. */
export function PickCard({ pick, b, period }: { pick: Pick; b: BalanceData; period: string }) {
  const eqByKey = useEquipmentMap();
  const openSchedule = useScheduleUI((s) => s.open);
  const [journey, setJourney] = useState(false);
  const { c, summary, mix } = pick.x;
  const dismiss = async () => {
    const before = b.data.settings.balance?.dismissed ?? {};
    // Old ones are cleared on the way, so the list never grows.
    const live = Object.fromEntries(Object.entries(before).filter(([, until]) => until > b.data.today));
    await saveBalance(b, { dismissed: { ...live, [c.id]: plusDays(b.data.today, PUT_ASIDE_DAYS) } });
    toast(tb.dismissed(c.name), { action: { label: t.ui.undo, run: () => saveBalance(b, { dismissed: live }) } });
  };
  const small = 'min-h-11 rounded-xl bg-surface-2 px-2 text-[15px] font-semibold leading-tight';
  return (
    <article className={`${box} flex h-full flex-col`}>
      <p className="text-sm font-bold text-accent">{pick.area ? tb.kinds[pick.area] : tb.areas[pick.dimension]} <span className="font-normal text-muted">· {tb.footWorkout(pick.dimension, toPercent(mix.share)[pick.dimension])}</span></p>
      <Link to={`/circuits/${c.id}`} className="mt-1 block">
        <h3 className="text-xl font-bold leading-snug break-words">{c.name}</h3>
        <WorkoutFacts c={c} s={summary} exMap={b.data.exMap} className="mt-0.5" />
        <EquipmentRow keys={summary.equipmentKeys} eqByKey={eqByKey} />
      </Link>
      <p className="mt-2 flex-1 text-[15px] leading-snug">{whyText(pick, period)}</p>
      {pick.hold.length > 0 && <ul className="mt-2 space-y-1 text-[15px]">{pick.hold.map((r) => <ReasonRow key={r.kind} text={reasonText(r)} caution />)}</ul>}
      <Link to={`/circuits/${c.id}/play`} aria-label={`${tb.start}: ${c.name}`} className="mt-3 flex min-h-12 items-center justify-center gap-1.5 rounded-xl bg-done px-3 font-bold text-on-done"><span aria-hidden>▶</span>{tb.start}</Link>
      <div className="mt-2 grid grid-cols-3 gap-2">
        <button type="button" aria-haspopup="dialog" onClick={() => openSchedule({ workoutId: c.id })} className={small}>{tb.schedule}</button>
        <button type="button" aria-haspopup="dialog" onClick={() => setJourney(true)} className={small}>{tb.toJourney}</button>
        <button type="button" aria-label={`${tb.dismiss}: ${c.name}`} onClick={() => void dismiss()} className={`${small} text-muted`}>{tb.dismiss}</button>
      </div>
      {journey && <JourneyStep c={c} onClose={() => setJourney(false)} />}
    </article>
  );
}
