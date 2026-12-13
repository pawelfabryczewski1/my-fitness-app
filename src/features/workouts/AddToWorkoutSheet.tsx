import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { db } from '../../data/db';
import { useCircuits } from '../../data/hooks';
import { circuitsRepo } from '../../data/repositories';
import { createCircuit } from '../../domain/circuit/factory';
import type { Circuit } from '../../domain/types';
import { Sheet, SheetButton } from '../../ui/Sheet';
import { t } from '../../i18n/en';

/**
 * "Add N exercises to…": pick a new workout or an existing one (and a block, when it has more than one).
 * `apply` puts the exercises into the chosen workout; the sheet saves it.
 */
export function AddToWorkoutSheet({ count, excludeId, apply, onClose, onAdded }: {
  count: number;
  excludeId?: string;
  apply: (c: Circuit, blockId?: string) => Circuit;
  onClose: () => void;
  onAdded?: () => void;
}) {
  const navigate = useNavigate();
  const circuits = useCircuits();
  const [query, setQuery] = useState('');
  const [blockFor, setBlockFor] = useState<Circuit | null>(null);
  const [added, setAdded] = useState<Circuit | null>(null);

  const list = useMemo(
    () => (circuits ?? []).filter((c) => c.id !== excludeId && !c.isDraft && (!query.trim() || c.name.toLowerCase().includes(query.trim().toLowerCase()))),
    [circuits, excludeId, query],
  );

  const toNew = async () => {
    const c = { ...apply(createCircuit()), isDraft: true };
    await db.circuits.add(c);
    onAdded?.();
    navigate(`/circuits/${c.id}`);
  };
  const toExisting = async (c: Circuit, blockId?: string) => {
    const next = apply(c, blockId);
    await circuitsRepo.save(next);
    onAdded?.();
    setBlockFor(null);
    setAdded(next);
  };
  const choose = (c: Circuit) => (c.blocks.length > 1 ? setBlockFor(c) : toExisting(c));

  if (added) {
    return (
      <Sheet title={t.multi.addedTo(count, added.name)} onClose={onClose}>
        <p className="mb-3 font-semibold text-done" role="status">✓ {t.multi.addedTo(count, added.name)}</p>
        <SheetButton onClick={() => navigate(`/circuits/${added.id}`)}>{t.multi.openWorkout}</SheetButton>
        <SheetButton onClick={onClose}>{t.multi.done}</SheetButton>
      </Sheet>
    );
  }

  if (blockFor) {
    return (
      <Sheet title={t.multi.whichBlock(blockFor.name)} onClose={() => setBlockFor(null)}>
        {blockFor.blocks.map((b) => (
          <SheetButton key={b.id} onClick={() => toExisting(blockFor, b.id)}>
            <span className="flex-1">{b.name}</span>
            <span className="text-sm text-muted">{t.multi.exerciseCount(b.exercises.length)}</span>
          </SheetButton>
        ))}
        <SheetButton onClick={() => setBlockFor(null)}>‹ {t.multi.back}</SheetButton>
      </Sheet>
    );
  }

  return (
    <Sheet title={t.multi.addTitle(count)} onClose={onClose}>
      <SheetButton onClick={toNew}><span className="font-semibold text-accent">＋ {t.multi.newWorkout}</span></SheetButton>
      <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t.multi.searchWorkouts} aria-label={t.multi.searchWorkouts}
        className="mb-2 h-12 w-full rounded-xl border border-line bg-bg px-4 text-[17px] outline-none placeholder:text-muted focus:border-accent" />
      {list.length === 0 && <p className="px-1 py-3 text-muted">{t.multi.noWorkouts}</p>}
      {list.map((c) => (
        <SheetButton key={c.id} onClick={() => choose(c)}>
          <span className="min-w-0 flex-1 truncate">{c.name}</span>
          <span className="shrink-0 text-sm text-muted">{t.multi.exerciseCount(c.blocks.reduce((n, b) => n + b.exercises.length, 0))}</span>
        </SheetButton>
      ))}
    </Sheet>
  );
}
