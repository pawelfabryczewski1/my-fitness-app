import { ConfirmDialog } from '../../ui/Sheet';
import { toast } from '../../state/toastStore';
import { categoryValue } from '../../domain/categories';
import { useMemo, useState } from 'react';
import { useCategories, useExercises } from '../../data/hooks';
import { categoriesRepo } from '../../data/repositories';
import type { Category, CategoryGroup } from '../../domain/types';
import { t } from '../../i18n/en';

function Row({ item, usedBy }: { item: Category; usedBy: number }) {
  const [editing, setEditing] = useState(false);
  const [label, setLabel] = useState(item.label);
  const [ask, setAsk] = useState(false);
  return (
    <li className="flex min-h-14 items-center gap-2 border-b border-line px-4 py-1.5">
      {editing ? (
        <form className="flex flex-1 gap-2" onSubmit={(e) => { e.preventDefault(); void categoriesRepo.rename(item.id, label); setEditing(false); if (label.trim() && label.trim() !== item.label) toast(t.ui.done.listRenamed(label.trim())); }}>
          <input autoFocus aria-label={t.settings.rename} value={label} onChange={(e) => setLabel(e.target.value)} className="h-11 min-w-0 flex-1 rounded-xl border border-line bg-surface px-3" />
          <button className="min-h-11 rounded-xl bg-accent px-4 font-semibold text-on-accent">{t.settings.save}</button>
        </form>
      ) : (
        <>
          <div className="min-w-0 flex-1">
            <div className="text-[17px]">{item.label}</div>
            <div className="text-sm text-muted">{t.settings.usedBy(usedBy)}</div>
          </div>
          <button onClick={() => setEditing(true)} aria-label={`${t.settings.rename}: ${item.label}`} className="min-h-11 rounded-xl px-3 text-accent">{t.settings.rename}</button>
          {item.isCustom && <button onClick={() => setAsk(true)} aria-label={`${t.settings.remove}: ${item.label}`} className="min-h-11 rounded-xl px-3 text-danger">{t.settings.remove}</button>}
        </>
      )}
      {ask && <ConfirmDialog title={t.ui.removeListTitle(item.label)} body={t.ui.removeListBody(usedBy)} confirmLabel={t.settings.remove} onCancel={() => setAsk(false)}
        onConfirm={async () => { setAsk(false); await categoriesRepo.remove(item.id); toast(t.ui.done.listRemoved(item.label)); }} />}
    </li>
  );
}

/** Add, rename and remove body regions, types or muscles. */
export function CategoryListEditor({ group, placeholder }: { group: CategoryGroup; placeholder: string }) {
  const categories = useCategories();
  const exercises = useExercises();
  const [label, setLabel] = useState('');
  const items = (categories ?? []).filter((c) => c.group === group);
  const usage = useMemo(() => {
    const m = new Map<string, number>();
    for (const ex of exercises ?? []) {
      if (ex.deletedAt) continue;
      const keys = group === 'muscle' ? [...ex.primaryMuscles, ...ex.secondaryMuscles] : ex.categoryKeys;
      for (const k of new Set(keys)) m.set(k, (m.get(k) ?? 0) + 1);
    }
    return m;
  }, [exercises, group]);
  return (
    <div>
      <ul className="border-t border-line">{items.map((c) => <Row key={c.id} item={c} usedBy={usage.get(categoryValue(c)) ?? 0} />)}</ul>
      <form className="flex gap-2 px-4 pt-4" onSubmit={async (e) => { e.preventDefault(); const added = await categoriesRepo.add(group, label); setLabel(''); if (added) toast(t.ui.done.listAdded(added.label)); }}>
        <input value={label} onChange={(e) => setLabel(e.target.value)} placeholder={placeholder} aria-label={placeholder}
          className="h-12 min-w-0 flex-1 rounded-xl border border-line bg-surface px-3 placeholder:text-muted" />
        <button disabled={!label.trim()} className="min-h-12 rounded-xl bg-accent px-5 font-semibold text-on-accent disabled:opacity-40">{t.settings.add}</button>
      </form>
    </div>
  );
}
