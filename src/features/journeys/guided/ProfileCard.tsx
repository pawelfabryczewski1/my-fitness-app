import { useEffect, useMemo, useState } from 'react';
import { guidedRepo } from '../../../data/guidedRepo';
import type { GuidedJourney } from '../../../domain/journey/engine/engine';
import { profileOf, type AreaProfile, type FitnessProfile } from '../../../domain/journey/engine/profile';
import type { Area } from '../../../domain/journey/engine/types';
import type { Difficulty } from '../../../domain/types';
import { t } from '../../../i18n/en';
import { useToast } from '../../../state/toastStore';

const g = t.guided;
const p_ = g.profile;
const RANKS: Difficulty[] = ['beginner', 'intermediate', 'advanced'];
export const areaNames = (list: Area[]) => list.map((a) => g.areas[a]).join(', ');

/** Three steps per area: filled up to today's level, with a line under what you started with. */
function AreaRow({ a, tag }: { a: AreaProfile; tag?: 'strongest' | 'weakest' }) {
  const now = RANKS.indexOf(a.now), start = RANKS.indexOf(a.start);
  const changed = now !== start;
  return (
    <li className="py-2">
      <p className="flex flex-wrap items-baseline justify-between gap-x-3">
        <span className="font-semibold">{g.areas[a.area]}{tag && <span className={`ml-2 text-sm font-semibold ${tag === 'weakest' ? 'text-accent' : 'text-done'}`}>{p_[tag]}</span>}</span>
        <span className="text-sm">{changed && <span className="text-muted">{t.difficulty[a.start]} → </span>}<strong className={now > start ? 'text-done' : ''}>{t.difficulty[a.now]}</strong></span>
      </p>
      <div aria-hidden className="mt-1.5 grid grid-cols-3 gap-1">{RANKS.map((l, i) => <span key={l} className={`h-2.5 rounded-full ${i <= now ? (i > start ? 'bg-done' : tag === 'weakest' ? 'bg-accent' : 'bg-muted') : 'bg-line'}`} />)}</div>
      {!changed && a.better.length > 0 && <p className="mt-1 text-sm text-done">{p_.better}</p>}
    </li>
  );
}

export const AreaList = ({ p }: { p: FitnessProfile }) => (
  <ul className="divide-y divide-line">{p.tested.map((a) => <AreaRow key={a.area} a={a} tag={p.weakest.includes(a.area) ? 'weakest' : p.strongest.length <= 2 && p.strongest.includes(a.area) ? 'strongest' : undefined} />)}</ul>
);

/** Where you stand per area, from your own tests, and results you already have elsewhere. */
export function ProfileCard({ j, canAdd }: { j: GuidedJourney; canAdd: boolean }) {
  const toast = useToast((s) => s.show);
  const p = useMemo(() => profileOf(j.run.def, j.run.tests), [j]);
  const [known, setKnown] = useState(0);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    let on = true;
    void guidedRepo.knownResults(j.id).then((l) => { if (on) setKnown(l.length); });
    return () => { on = false; };
  }, [j]);
  return (
    <div className="rounded-2xl border border-line bg-surface p-4">
      {p.tested.length ? <AreaList p={p} /> : <p className="text-muted">{p_.empty}</p>}
      {p.develop.length > 0 && <p className="mt-2 text-[15px]"><span className="text-muted">{p_.develop}: </span>{areaNames(p.develop)}</p>}
      {p.startLevel && <p className="mt-1 text-[15px]"><span className="text-muted">{p_.startLevel}: </span>{t.difficulty[p.startLevel]}</p>}
      {p.tested.length > 0 && p.untested.length > 0 && <p className="mt-1 text-[15px] text-muted">{p_.untested}: {areaNames(p.untested)}</p>}
      {canAdd && known > 0 && (
        <div className="mt-3 rounded-2xl border-2 border-accent p-3">
          <p>{p_.known(known)}</p>
          <button disabled={busy} onClick={async () => { setBusy(true); toast(p_.used(await guidedRepo.useKnownResults(j.id))); setBusy(false); }} className="mt-2 min-h-12 w-full rounded-xl bg-surface-2 font-semibold disabled:opacity-40">{p_.use(known)}</button>
        </div>
      )}
      <p className="mt-2 text-sm text-muted">{g.levelsNote}</p>
    </div>
  );
}
