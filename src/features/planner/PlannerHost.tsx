import { EntrySheet } from '../calendar/EntrySheet';
import { BlockSheet } from './BlockSheet';
import { CommitmentSheet } from './CommitmentSheet';
import { CopySheet, SavedWeeksSheet } from './CopySheet';
import { Picker } from './Picker';
import { PlaceSheet } from './PlaceSheet';
import { PrefsSheet } from './PlannerPrefs';
import { StatisticsDialog } from './StatisticsDialog';
import { appItem } from '../../domain/planner/plan';
import { EffortBlock } from './EffortBlock';
import { EffortSheet } from './EffortSheet';
import { LoadSheet } from './LoadSheet';
import { LoadLevelsSheet } from './LevelsSheet';
import { LoadWindow } from './LoadWindow';
import { LogSheet } from './LogSheet';
import { LoadTargetsSheet } from './TargetsSheet';
import { loadLevelsOn, plannerV2On } from './flag';
import { GroupSheet } from './groups';
import { FourSheet } from './FourWeeks';
import { MuscleSheet } from './MuscleSheet';
import { ReviewSheet } from './ReviewSheet';
import { WeekPrefsSheet } from './WeekPrefsSheet';
import { openPlanner, usePlan, type PlannerSheet } from './plannerUI';

/** Every window of the planner, so Today, a workout and a journey can open them too. PlannerGate fetches it with the first one. */
export default function PlannerHost({ sheet: s, onClose }: { sheet: PlannerSheet; onClose: () => void }) {
  const plan = usePlan();
  if (!plan) return null;
  switch (s.is) {
    case 'pick': return <Picker key={`${s.date}${s.time}${s.replace?.id}`} plan={plan} date={s.date} time={s.time} replace={s.replace} max={s.max} onClose={onClose} />;
    case 'block': return <BlockSheet key={s.edit?.key ?? s.date} plan={plan} date={s.date} time={s.time} kind={s.kind} edit={s.edit} onClose={onClose} />;
    case 'place': return <PlaceSheet plan={plan} id={s.id} mode={s.mode} date={s.date} time={s.time} onClose={onClose} />;
    case 'commitment': return <CommitmentSheet plan={plan} id={s.id} date={s.key} onClose={onClose} />;
    case 'entry': { const e = plan.data.schedule.find((x) => x.id === s.id); return e ? <EntrySheet e={e} data={plan.data} onClose={onClose} extra={plannerV2On() && <EffortBlock plan={plan} i={appItem(e, plan.ctx)} />} /> : null; }
    case 'copy': return <CopySheet key={s.saved?.id} plan={plan} week={s.week} saved={s.saved} onClose={onClose} />;
    case 'saved': return <SavedWeeksSheet plan={plan} week={s.week} onClose={onClose} />;
    case 'stats': return <StatisticsDialog plan={plan} date={s.date} scope={s.scope} onClose={onClose} />;
    case 'effort': return <EffortSheet key={s.id} plan={plan} id={s.id} date={s.date} onClose={onClose} />;
    case 'group': return <GroupSheet plan={plan} id={s.id} date={s.date} onClose={onClose} />;
    case 'week': return <WeekPrefsSheet key={s.week} plan={plan} week={s.week} onClose={onClose} />;
    case 'review': return <ReviewSheet key={`${s.week}${s.pending?.name}`} plan={plan} week={s.week} weeks={s.weeks} pending={s.pending} scenario={s.scenario} onClose={onClose} />;
    case 'four': return <FourSheet plan={plan} date={s.date} planning={s.plan} onClose={onClose} />;
    case 'muscles': return <MuscleSheet plan={plan} week={s.week} onClose={onClose} />;
    case 'load': return loadLevelsOn() ? <LoadWindow key={`${s.date}${s.scope}`} plan={plan} date={s.date} scope={s.scope} onClose={onClose} /> : <LoadSheet plan={plan} date={s.date} onClose={onClose} />;
    case 'log': return loadLevelsOn() ? <LogSheet key={s.edit ?? s.date} plan={plan} date={s.date} edit={s.edit} onClose={onClose} /> : null;
    case 'levels': return loadLevelsOn() ? <LoadLevelsSheet cal={plan.data.cal} onClose={onClose} onTargets={() => openPlanner({ is: 'targets' })} /> : null;
    case 'targets': return loadLevelsOn() ? <LoadTargetsSheet cal={plan.data.cal} date={s.date} onClose={onClose} /> : null;
    case 'prefs': return <PrefsSheet cal={plan.data.cal} onClose={onClose} />;
  }
}
