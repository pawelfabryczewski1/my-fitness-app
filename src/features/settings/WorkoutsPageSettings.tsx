import { Link } from 'react-router-dom';
import { settingsRepo } from '../../data/repositories';
import type { Settings } from '../../domain/types';
import { t } from '../../i18n/en';
import { ENOUGH_VISITS, resetCompare, usePageCompare, type PageStyle } from '../../state/pageCompare';
import { Collapsible } from '../../ui/Collapsible';

const td = t.discover;
const STYLES: PageStyle[] = ['classic', 'cards'];

/** Which version of the Workouts page to use, and how the two have done on this phone. */
export function WorkoutsPageSettings({ settings }: { settings: Settings }) {
  const style = settings.workoutsPage?.style ?? 'classic';
  const counts = usePageCompare((x) => x.counts);
  const enough = STYLES.every((x) => counts[x].visits >= ENOUGH_VISITS);
  const any = STYLES.some((x) => counts[x].visits > 0);
  return (
    <Collapsible id="workouts-page" title={td.settingsTitle} summary={td.styles[style]}>
      <div className="px-4">
        <div className="grid grid-cols-2 gap-2" role="group" aria-label={td.settingsTitle}>
          {STYLES.map((x) => (
            <button key={x} aria-pressed={style === x} onClick={() => settingsRepo.update({ workoutsPage: { ...settings.workoutsPage, style: x } })}
              className={`min-h-12 rounded-xl font-semibold ${style === x ? 'bg-accent text-on-accent' : 'bg-surface-2'}`}>{td.styles[x]}</button>
          ))}
        </div>
        <p className="mt-2 text-sm text-muted">{td.styleHelp[style]}</p>
        <Link to="/workouts" className="mt-1 inline-flex min-h-12 items-center font-semibold text-accent">{td.open} ›</Link>
        <h3 className="mt-3 font-semibold">{td.compare}</h3>
        <p className="text-sm text-muted">{td.compareHelp}</p>
        <div className="mt-2 grid grid-cols-2 gap-2">
          {STYLES.map((x) => (
            <div key={x} className="rounded-xl bg-surface-2 p-3">
              <p className="font-semibold">{td.styles[x]}</p>
              <p>{td.visits(counts[x].visits)}</p>
              <p>{td.starts(counts[x].starts)}</p>
              {enough && <p className="font-semibold text-accent">{td.rate(Math.round(Math.min(1, counts[x].starts / counts[x].visits) * 100))}</p>}
            </div>
          ))}
        </div>
        {!enough && <p className="mt-2 text-sm text-muted">{td.few}</p>}
        {any && <button onClick={resetCompare} className="mt-1 min-h-12 font-semibold text-accent">{td.resetCounts}</button>}
      </div>
    </Collapsible>
  );
}
