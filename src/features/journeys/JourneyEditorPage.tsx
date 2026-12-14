import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { db } from '../../data/db';
import { journeysRepo } from '../../data/repositories';
import { COLORS, GOALS, ICONS, addDays, createJourney, daysBetween } from '../../domain/journey/journey';
import type { Journey } from '../../domain/types';
import { Chip } from '../../ui/Chip';
import { Stepper } from '../../ui/Stepper';
import { colorVar } from './parts';
import { t } from '../../i18n/en';

const field = 'h-12 w-full rounded-xl border border-line bg-bg px-3 text-[17px]';
const label = 'mb-1 block text-sm font-semibold uppercase tracking-wide text-muted';

export function JourneyEditorPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [j, setJ] = useState<Journey | null>(id ? null : createJourney({ name: '' }));
  useEffect(() => { if (id) void db.journeys.get(id).then((x) => setJ(x ?? null)); }, [id]);
  if (!j) return <div className="p-6 text-muted">Loading…</div>;

  const set = (patch: Partial<Journey>) => setJ({ ...j, ...patch });
  const weeks = j.endDate ? Math.max(1, Math.round((daysBetween(j.startDate, j.endDate) + 1) / 7)) : 0;
  const setWeeks = (w: number) => set({ endDate: w ? addDays(j.startDate, w * 7 - 1) : undefined });
  const save = async () => {
    await journeysRepo.save({ ...j, name: j.name.trim() || t.journeys.namePlaceholder.replace('e.g. ', ''), objective: j.objective.trim(),
      target: j.target?.metric.trim() ? { ...j.target, metric: j.target.metric.trim() } : undefined });
    navigate(`/journeys/${j.id}${j.workoutIds.length ? '?plan=1' : ''}`, { replace: true });
  };

  return (
    <div className="flex h-full flex-col">
      <header className="pt-safe flex items-center gap-2 border-b border-line px-2 pb-2">
        <button onClick={() => navigate(-1)} className="min-h-12 px-2 text-lg text-accent">{t.journeys.cancel}</button>
        <h1 className="min-w-0 flex-1 truncate text-center text-lg font-bold">{id ? t.journeys.edit : t.journeys.newTitle}</h1>
        <button onClick={save} className="min-h-12 rounded-xl bg-accent px-4 font-bold text-on-accent">{t.journeys.save.split(' ')[0]}</button>
      </header>
      <div className="flex-1 space-y-5 overflow-y-auto px-4 py-4">
        <div>
          <label className={label} htmlFor="jn">{t.journeys.name}</label>
          <input id="jn" className={field} value={j.name} onChange={(e) => set({ name: e.target.value })} placeholder={t.journeys.namePlaceholder} />
        </div>
        <div>
          <label className={label} htmlFor="jo">{t.journeys.objective}</label>
          <textarea id="jo" rows={2} className="w-full rounded-xl border border-line bg-bg p-3 text-[17px]" value={j.objective} onChange={(e) => set({ objective: e.target.value })} placeholder={t.journeys.objectivePlaceholder} />
        </div>
        <div>
          <span className={label}>{t.journeys.goalType}</span>
          <div className="flex flex-wrap gap-2">{GOALS.map((g) => <Chip key={g} active={j.goal === g} onClick={() => set({ goal: g })}>{t.journeys.goal[g]}</Chip>)}</div>
        </div>
        <div>
          <span className={label}>{t.journeys.targetMetric}</span>
          <div className="grid grid-cols-[1fr_6rem_5rem] gap-2">
            <input className={field} aria-label={t.journeys.targetMetric} placeholder={t.journeys.metricPlaceholder} value={j.target?.metric ?? ''}
              onChange={(e) => set({ target: { value: j.target?.value ?? 0, unit: j.target?.unit, metric: e.target.value } })} />
            <input className={field} aria-label={t.journeys.value} type="number" inputMode="decimal" value={j.target?.value ?? ''}
              onChange={(e) => set({ target: { metric: j.target?.metric ?? '', unit: j.target?.unit, value: Number(e.target.value) } })} />
            <input className={field} aria-label={t.journeys.unit} placeholder="kg" value={j.target?.unit ?? ''}
              onChange={(e) => set({ target: { metric: j.target?.metric ?? '', value: j.target?.value ?? 0, unit: e.target.value || undefined } })} />
          </div>
        </div>
        <div>
          <label className={label} htmlFor="js">{t.journeys.start}</label>
          <input id="js" type="date" className={field} value={j.startDate}
            onChange={(e) => { if (!e.target.value) return; const w = weeks; setJ({ ...j, startDate: e.target.value, endDate: w ? addDays(e.target.value, w * 7 - 1) : undefined }); }} />
        </div>
        <div>
          <div className="flex items-center gap-3">
            <div className="flex-1"><Stepper label={t.journeys.duration} value={weeks} min={0} max={52} onChange={setWeeks} format={(w) => (w ? t.journeys.weeks(w) : t.journeys.noEnd)} /></div>
          </div>
          {j.endDate && <p className="mt-1 text-sm text-muted">{t.journeys.ends(j.endDate)}</p>}
        </div>
        <div>
          <span className={label}>{t.journeys.color}</span>
          <div className="flex flex-wrap gap-3">
            {COLORS.map((c) => (
              <button key={c} onClick={() => set({ color: c })} aria-label={c} aria-pressed={j.color === c}
                className={`size-12 rounded-full border-4 ${j.color === c ? 'border-text' : 'border-transparent'}`} style={{ background: colorVar(c) }} />
            ))}
          </div>
        </div>
        <div>
          <span className={label}>{t.journeys.icon}</span>
          <div className="flex flex-wrap gap-2">
            {ICONS.map((ic) => (
              <button key={ic} onClick={() => set({ icon: ic })} aria-pressed={j.icon === ic}
                className={`size-12 rounded-xl text-2xl ${j.icon === ic ? 'bg-accent' : 'bg-surface-2'}`}>{ic}</button>
            ))}
          </div>
        </div>
        <button onClick={save} className="min-h-14 w-full rounded-2xl bg-accent text-lg font-bold text-on-accent">{t.journeys.save}</button>
      </div>
    </div>
  );
}
