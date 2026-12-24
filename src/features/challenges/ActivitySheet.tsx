import { useMemo, useState } from 'react';
import { questsRepo } from '../../data/questsRepo';
import type { Dimension } from '../../domain/balance/taxonomy';
import { DIMENSIONS } from '../../domain/balance/taxonomy';
import { BY_EXERCISE, countedIds } from '../../domain/quests/count';
import type { Activity, Measure } from '../../domain/quests/types';
import type { Exercise, ID } from '../../domain/types';
import { t } from '../../i18n/en';
import { toast } from '../../state/toastStore';
import { Chip } from '../../ui/Chip';
import { ConfirmDialog, Sheet } from '../../ui/Sheet';
import { ExercisePicker } from '../builder/ExercisePicker';
import { field, label, main, NumberInput } from './parts';

const tq = t.quests;

/** Something you did without the player: one exercise with its number, or a whole workout with its minutes. */
export function ActivitySheet({ m, exMap, today, edit, onClose }: { m: Measure; exMap: Map<ID, Exercise>; today: string; edit?: Activity; onClose: () => void }) {
  const byExercise = edit ? !!edit.exerciseId : BY_EXERCISE.includes(m.kind);
  const choices = useMemo(() => {
    const ids = new Set(countedIds(m) ?? []);
    if (edit?.exerciseId) ids.add(edit.exerciseId);
    return [...ids].flatMap((id) => exMap.get(id) ?? []).sort((a, b) => a.name.localeCompare(b.name));
  }, [m, exMap, edit]);
  const [date, setDate] = useState(edit?.date ?? today);
  // The plain version first in the family is the likely one.
  const [exerciseId, setExercise] = useState(edit?.exerciseId ?? (countedIds(m) ? [...countedIds(m)!].find((id) => exMap.has(id)) : undefined));
  const [reps, setReps] = useState(edit?.reps);
  const [min, setMin] = useState(edit?.exerciseId ? edit.sec && Math.floor(edit.sec / 60) : edit?.minutes);
  const [sec, setSec] = useState(edit?.sec === undefined ? undefined : edit.sec % 60);
  const [sets, setSets] = useState(edit?.sets);
  const [kg, setKg] = useState(edit?.kg);
  const areas = m.areas?.length ? DIMENSIONS.filter((d) => m.areas!.includes(d)) : DIMENSIONS;
  const [area, setArea] = useState<Dimension | undefined>(edit?.area ?? (m.areas?.length ? areas[0] : undefined));
  const [note, setNote] = useState(edit?.note ?? '');
  const [error, setError] = useState<string>();
  const [picking, setPicking] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const has = (k: 'reps' | 'time' | 'sets' | 'weight') => m.kind === k || !!(edit && (k === 'reps' ? edit.reps : k === 'time' ? edit.sec : k === 'sets' ? edit.sets : edit.kg));
  const showReps = byExercise && (has('reps') || has('weight'));

  const save = async () => {
    const seconds = has('time') ? (min ?? 0) * 60 + (sec ?? 0) || undefined : undefined;
    const enough = !byExercise ? !!min : m.kind === 'time' ? seconds : m.kind === 'sets' ? sets : m.kind === 'weight' ? reps && kg : m.kind === 'reps' ? reps : reps || seconds || sets;
    if (!date || date > today) return setError(tq.needDate);
    if (byExercise && !exerciseId) return setError(tq.needExercise);
    if (!enough) return setError(tq.needAmount);
    await questsRepo.saveActivity({
      id: edit?.id, createdAt: edit?.createdAt, date, note: note.trim() || undefined,
      ...(byExercise ? { exerciseId, reps: reps || undefined, sec: seconds, sets: sets || undefined, kg: kg || undefined } : { minutes: min, area }),
    });
    toast(tq.toast.activity);
    onClose();
  };
  const number = (id: string, name: string, value: number | undefined, set: (n: number | undefined) => void, max?: number) => (
    <div className="min-w-0 flex-1"><label className={label} htmlFor={id}>{name}</label><NumberInput id={id} value={value} onChange={set} max={max} /></div>
  );
  return (
    <Sheet title={edit ? tq.handEdit : tq.handTitle} onClose={onClose} footer={<div className="mb-3 space-y-2">{error && <p role="alert" className="font-semibold text-danger">{error}</p>}<button onClick={() => void save()} className={main}>{tq.save}</button></div>}>
      <div className="space-y-4 pb-4">
        <p className="text-[15px] text-muted">{tq.handHint}</p>
        {byExercise && (
          <div>
            <label className={label} htmlFor="ha-ex">{tq.exercise}</label>
            {choices.length > 0
              ? <select id="ha-ex" value={exerciseId} onChange={(e) => setExercise(e.target.value)} className={field}>{choices.map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}</select>
              : <button id="ha-ex" onClick={() => setPicking(true)} className={`${field} text-left`}>{exMap.get(exerciseId ?? '')?.name ?? tq.chooseExercise}</button>}
          </div>
        )}
        <div className="flex gap-3">
          {showReps && number('ha-reps', tq.amount.reps, reps, setReps, 10_000)}
          {byExercise && has('weight') && number('ha-kg', tq.amount.kg, kg, setKg, 1000)}
          {(!byExercise || has('time')) && number('ha-min', tq.amount.min, min, setMin, 1440)}
          {byExercise && has('time') && number('ha-sec', tq.amount.sec, sec, setSec, 59)}
          {byExercise && has('sets') && number('ha-sets', tq.amount.sets, sets, setSets, 200)}
        </div>
        {!byExercise && (
          <div role="group" aria-label={tq.area}>
            <span className={label}>{tq.area}</span>
            <div className="flex flex-wrap gap-2">{areas.map((d) => <Chip key={d} active={area === d} onClick={() => setArea(area === d && !m.areas?.length ? undefined : d)}>{t.balance.areas[d]}</Chip>)}</div>
          </div>
        )}
        <div><label className={label} htmlFor="ha-date">{tq.date}</label><input id="ha-date" type="date" max={today} value={date} onChange={(e) => setDate(e.target.value)} className={field} /></div>
        <div><label className={label} htmlFor="ha-note">{tq.note}</label><input id="ha-note" data-private value={note} onChange={(e) => setNote(e.target.value)} className={field} /></div>
        {edit && <button onClick={() => setConfirm(true)} className="min-h-12 w-full rounded-xl bg-surface-2 font-semibold text-danger">{tq.handDelete}</button>}
      </div>
      {picking && <ExercisePicker onCancel={() => setPicking(false)} onAdd={([e]) => { setPicking(false); if (e) setExercise(e.id); }} />}
      {confirm && edit && <ConfirmDialog title={tq.handDeleteTitle} body={tq.handDeleteBody} confirmLabel={t.ui.delete} onCancel={() => setConfirm(false)} onConfirm={async () => {
        await questsRepo.removeActivity(edit.id);
        toast(tq.toast.activityDeleted, { action: { label: t.ui.undo, run: () => questsRepo.restoreActivity(edit.id) } });
        onClose();
      }} />}
    </Sheet>
  );
}
