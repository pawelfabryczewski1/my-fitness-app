import { useLocation } from 'react-router-dom';
import { useEffect } from 'react';
import { EntrySheet } from '../calendar/EntrySheet';
import { BlockSheet } from './BlockSheet';
import { CommitmentSheet } from './CommitmentSheet';
import { CopySheet, SavedWeeksSheet } from './CopySheet';
import { Picker } from './Picker';
import { PlaceSheet } from './PlaceSheet';
import { PrefsSheet } from './PlannerPrefs';
import { StatisticsDialog } from './StatisticsDialog';
import { usePlan, usePlannerUI, type PlannerSheet } from './plannerUI';

/** Mounted once in App: every window of the planner, so Today, a workout and a journey can open them too. */
export default function PlannerHost() {
  const sheet = usePlannerUI((s) => s.sheet);
  const docked = usePlannerUI((s) => s.docked);
  const close = usePlannerUI((s) => s.close);
  const path = useLocation().pathname;
  useEffect(() => close, [path, close]);
  if (!sheet || (docked && sheet.is === 'pick')) return null;
  return <Open sheet={sheet} onClose={close} />;
}

function Open({ sheet: s, onClose }: { sheet: PlannerSheet; onClose: () => void }) {
  const plan = usePlan();
  if (!plan) return null;
  switch (s.is) {
    case 'pick': return <Picker key={`${s.date}${s.time}${s.replace?.id}`} plan={plan} date={s.date} time={s.time} replace={s.replace} max={s.max} onClose={onClose} />;
    case 'block': return <BlockSheet key={s.edit?.key ?? s.date} plan={plan} date={s.date} time={s.time} kind={s.kind} edit={s.edit} onClose={onClose} />;
    case 'place': return <PlaceSheet plan={plan} id={s.id} mode={s.mode} date={s.date} time={s.time} onClose={onClose} />;
    case 'commitment': return <CommitmentSheet plan={plan} id={s.id} date={s.key} onClose={onClose} />;
    case 'entry': { const e = plan.data.schedule.find((x) => x.id === s.id); return e ? <EntrySheet e={e} data={plan.data} onClose={onClose} /> : null; }
    case 'copy': return <CopySheet key={s.saved?.id} plan={plan} week={s.week} saved={s.saved} onClose={onClose} />;
    case 'saved': return <SavedWeeksSheet plan={plan} week={s.week} onClose={onClose} />;
    case 'stats': return <StatisticsDialog plan={plan} date={s.date} scope={s.scope} onClose={onClose} />;
    case 'prefs': return <PrefsSheet cal={plan.data.cal} onClose={onClose} />;
  }
}
