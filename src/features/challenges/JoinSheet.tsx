import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { questsRepo } from '../../data/questsRepo';
import { plusDays } from '../../domain/calendar/time';
import type { History } from '../../domain/quests/count';
import { questProgress } from '../../domain/quests/progress';
import type { Quest, QuestDef } from '../../domain/quests/types';
import { t } from '../../i18n/en';
import { toast } from '../../state/toastStore';
import { Sheet } from '../../ui/Sheet';
import { amount, day, dayLong } from './format';
import { main, PaceNote } from './parts';

const tq = t.quests;
const EVER = '1970-01-01';
export const draftQuest = (patch: Partial<Quest>): Quest => ({ id: 'draft', defId: '', startDate: '', createdAt: 0, updatedAt: 0, ...patch });

/** Whether workouts from before the first day count, and how much each choice brings in. */
export function EarlierChoice({ def, q, h, onChange }: { def: Pick<QuestDef, 'measure' | 'levels'>; q: Quest; h: History; onChange: (countFrom: string | undefined) => void }) {
  const { startDate, countFrom } = q;
  const options = useMemo(() => {
    const of = (from: string | undefined) => questProgress({ ...q, countFrom: from }, def, h).value;
    const zero = of(undefined);
    const list: [string | undefined, string][] = [[undefined, tq.earlierOptions.none], [plusDays(startDate, -7), tq.earlierOptions.week], [plusDays(startDate, -30), tq.earlierOptions.month], [EVER, tq.earlierOptions.all]];
    if (countFrom && !list.some(([d]) => d === countFrom)) list.push([countFrom, tq.since(day(countFrom))]);
    return list.map(([from, name]) => ({ from, name, adds: of(from) - zero }));
  }, [def, q, h, startDate, countFrom]);
  return (
    <fieldset>
      <legend className="mb-1 font-semibold">{tq.earlier}</legend>
      <div className="divide-y divide-line rounded-2xl bg-surface-2 px-3">
        {options.map((o) => (
          <label key={o.name} className="flex min-h-12 items-center gap-3 py-1">
            <input type="radio" name="earlier" checked={countFrom === o.from} onChange={() => onChange(o.from)} className="size-6 shrink-0 accent-[var(--color-accent)]" />
            <span className="min-w-0 flex-1">{o.name}</span>
            {o.from && <span className={`shrink-0 text-sm tabular-nums ${o.adds ? 'font-semibold text-done' : 'text-muted'}`}>{o.adds ? tq.adds(amount(def.measure, o.adds)) : tq.addsNothing}</span>}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export function JoinSheet({ def, h, onClose }: { def: QuestDef; h: History; onClose: () => void }) {
  const navigate = useNavigate();
  const [countFrom, setCountFrom] = useState<string>();
  const [busy, setBusy] = useState(false);
  const endDate = def.kind === 'challenge' ? plusDays(h.today, (def.days ?? 30) - 1) : undefined;
  const q = useMemo(() => draftQuest({ startDate: h.today, endDate, countFrom }), [h.today, endDate, countFrom]);
  const p = useMemo(() => questProgress(q, def, h), [q, def, h]);
  const join = async () => {
    if (busy) return;
    setBusy(true);
    const id = await questsRepo.join(def.id, { startDate: h.today, endDate, countFrom });
    toast(tq.toast.joined(def.name));
    onClose();
    navigate(`/challenges/${id}`, { replace: true });
  };
  return (
    <Sheet title={tq.joinTitle(def.name)} onClose={onClose} footer={<button onClick={() => void join()} disabled={busy} className={`${main} mb-3 disabled:opacity-60`}>{tq.join}</button>}>
      <div className="space-y-4 pb-4">
        <p className="text-muted">{endDate ? tq.runs(dayLong(h.today, h.today), dayLong(endDate, h.today)) : tq.startToday}</p>
        <EarlierChoice def={def} q={q} h={h} onChange={setCountFrom} />
        <PaceNote p={p} m={def.measure} h={h} />
      </div>
    </Sheet>
  );
}
