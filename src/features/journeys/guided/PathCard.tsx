import { useState } from 'react';
import { guidedRepo } from '../../../data/guidedRepo';
import type { GuidedJourney } from '../../../domain/journey/engine/engine';
import type { PathSuggestion } from '../../../domain/journey/engine/paths';
import { t } from '../../../i18n/en';
import { useToast } from '../../../state/toastStore';
import { Chip } from '../../../ui/Chip';
import { levelChanges } from '../../../domain/journey/engine/profile';
import { pathWhyText } from './words';

const g = t.guided;
const names = (list: PathSuggestion['untested']) => list.map((a) => g.areas[a]).join(', ');

/** Paths to choose from, each stage with its reason. Nothing changes until one is accepted. */
export function PathChoice({ j, paths, isNew, onDone }: { j: GuidedJourney; paths: PathSuggestion[]; /** The first one is the engine's recommendation. */ isNew: boolean; onDone?: () => void }) {
  const toast = useToast((s) => s.show);
  const [at, setAt] = useState(0);
  const [busy, setBusy] = useState(false);
  const p = paths[Math.min(at, paths.length - 1)];
  const accept = async () => { setBusy(true); await guidedRepo.choosePath(j.id, p.ids); toast(g.pathSet); setBusy(false); onDone?.(); };
  // Why there is something new to decide: what your tests say now and said when you chose.
  const moved = isNew && j.path ? levelChanges(j.run.def, j.run.tests, j.path.at) : [];
  return (
    <div className="space-y-3">
      {moved.length > 0 && <div className="rounded-xl bg-surface-2 p-3"><h3 className="text-sm font-semibold text-muted">{g.adapt.sinceChoice}</h3><ul>{moved.map((m) => <li key={m.area}>{g.adapt.areaChange(g.areas[m.area], m.from ? t.difficulty[m.from] : g.notTested, t.difficulty[m.to])}</li>)}</ul></div>}
      {paths.length > 1 && (
        <div role="group" aria-label={g.others} className="flex flex-wrap gap-2">
          {paths.map((x, i) => <Chip key={x.ids.join()} active={x === p} onClick={() => setAt(i)}>{i === 0 && isNew ? g.recommended : x.focus ? g.startWith(g.areas[x.focus]) : g.recommended}</Chip>)}
        </div>
      )}
      <ol className="space-y-1">
        {p.ids.map((id, i) => (
          <li key={id} className="flex gap-3 rounded-xl bg-surface-2 p-3">
            <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-accent text-sm font-bold text-on-accent" aria-hidden>{i + 1}</span>
            <span className="min-w-0"><span className="block font-bold leading-tight">{j.run.def.challenges.find((c) => c.id === id)?.name}</span><span className="block text-[15px] text-muted">{pathWhyText(p.why[id])}</span></span>
          </li>
        ))}
      </ol>
      {p.strong.length > 0 && <p className="text-sm text-muted">{g.strong(names(p.strong))}</p>}
      {p.untested.length > 0 && <p className="text-sm text-muted">{g.untested(names(p.untested))}</p>}
      <button disabled={busy} onClick={() => void accept()} className="min-h-14 w-full rounded-2xl bg-accent text-lg font-bold text-on-accent disabled:opacity-40">{g.accept}</button>
      {isNew && j.path && <button onClick={() => void guidedRepo.keepPath(j.id)} className="min-h-12 w-full rounded-2xl bg-surface-2 font-semibold">{g.keep}</button>}
    </div>
  );
}
