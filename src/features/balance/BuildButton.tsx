import { useNavigate } from 'react-router-dom';
import { db } from '../../data/db';
import { draftFor } from '../../domain/balance/recommend';
import type { Dimension, TrainingArea } from '../../domain/balance/taxonomy';
import { t } from '../../i18n/en';
import { toast } from '../../state/toastStore';
import type { BalanceData } from './useBalance';

const tb = t.balance;

/** Opens a new workout for an area in the editor, unsaved until you say so. */
export function BuildButton({ b, d, area, main }: { b: BalanceData; d: Dimension; area?: TrainingArea; main?: boolean }) {
  const navigate = useNavigate();
  const build = async () => {
    const c = draftFor(tb.draftName(area ? tb.kinds[area] : tb.areas[d]), d, area, b.data.exMap.values(), b.available, b.profile);
    if (!c) { toast(tb.buildNone, { tone: 'error' }); return; }
    await db.circuits.add({ ...c, isDraft: true });
    navigate(`/circuits/${c.id}`);
  };
  return (
    <div>
      <button type="button" onClick={() => void build()} className={`min-h-12 w-full rounded-xl px-3 font-semibold ${main ? 'bg-accent text-on-accent' : 'bg-surface-2'}`}>{tb.build(d)}</button>
      <p className="mt-1 text-sm text-muted">{tb.buildHint}</p>
    </div>
  );
}
