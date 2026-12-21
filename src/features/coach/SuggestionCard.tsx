import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { regionLabel } from '../../domain/calendar/regions';
import { isCaution, suggestToday, type Reason } from '../../domain/coach/suggest';
import { summarizeCircuit } from '../../domain/summary/summary';
import { t } from '../../i18n/en';
import { EquipmentRow, useEquipmentMap, WorkoutFacts } from '../workouts/WorkoutMeta';
import { fmtDay, type CalendarData } from '../calendar/calendarUI';

const ts = t.coach.suggest;
const list = (keys: string[]) => new Intl.ListFormat('en-GB', { type: 'conjunction' }).format(keys.map(regionLabel));

function reasonText(r: Reason): string {
  switch (r.kind) {
    case 'planned': return ts.planned;
    case 'missed': return ts.missed(fmtDay(r.date, { weekday: 'long' }));
    case 'behind': return ts.behind(r.journey, r.by);
    case 'journey': return ts.journey(r.journey, r.done, r.perWeek);
    case 'lastDone': return ts.lastDone(r.days);
    case 'favourite': return ts.favourite;
    case 'fresh': return ts.fresh(list(r.yesterday));
    case 'overlap': return ts.overlap(list(r.regions));
    case 'hardYesterday': return ts.hardYesterday(r.rpe);
    case 'match': return ts.match[r.when];
  }
}

function ReasonRow({ text, caution }: { text: string; caution: boolean }) {
  return (
    <li className="flex gap-2">
      <span aria-hidden className={`w-3 shrink-0 text-center font-bold ${caution ? 'text-ready' : 'text-done'}`}>{caution ? '!' : '✓'}</span>
      <span>{text}</span>
    </li>
  );
}

/**
 * The coach's pick for today and why. On Today (`onToday`) the calendar card above already offers
 * planned workouts, so then only reasons to be careful are shown.
 */
export function SuggestionCard({ data, onToday }: { data: CalendarData; onToday?: boolean }) {
  const eqByKey = useEquipmentMap();
  const [index, setIndex] = useState(0);
  const all = useMemo(() => suggestToday({
    today: data.today, timeZone: data.cal.timeZone, now: Date.now(), circuits: data.circuits, journeys: data.journeys,
    schedule: data.schedule, sessions: data.sessions, exMap: data.exMap, profile: data.settings.coach,
  }), [data]);
  const s = all[index % (all.length || 1)];
  if (!s) return null;
  if (onToday && s.reasons[0].kind === 'planned') {
    const cautions = [...new Set(all.flatMap((x) => x.reasons.filter(isCaution).map(reasonText)))];
    if (!cautions.length) return null;
    return (
      <section className="rounded-3xl border border-line bg-surface p-4" aria-labelledby="suggestion-title">
        <h2 id="suggestion-title" className="text-sm font-bold uppercase tracking-wide text-accent">{ts.heedTitle}</h2>
        <ul className="mt-2 space-y-1 text-[15px]">
          {cautions.map((text) => <ReasonRow key={text} text={text} caution />)}
        </ul>
      </section>
    );
  }

  const c = s.workoutId ? data.circuits.get(s.workoutId) : undefined;
  const summary = c && summarizeCircuit(c, (id) => data.exMap.get(id));
  const query = new URLSearchParams({ ...(s.scheduleId && { schedule: s.scheduleId }), ...(s.journeyId && data.journeys.has(s.journeyId) && { journey: s.journeyId }), from: 'today' });
  return (
    <section className="rounded-3xl border border-line bg-surface p-4" aria-labelledby="suggestion-title">
      <h2 id="suggestion-title" className="text-sm font-bold uppercase tracking-wide text-accent">{ts.title}</h2>
      <div aria-live="polite">
        {c && summary ? (
          <Link to={`/circuits/${c.id}`} className="mt-1 block">
            <span className="block text-xl font-bold leading-snug">{c.name}</span>
            <WorkoutFacts c={c} s={summary} exMap={data.exMap} className="mt-0.5" />
            <EquipmentRow keys={summary.equipmentKeys} eqByKey={eqByKey} />
          </Link>
        ) : <p className="mt-1 text-xl font-bold">{ts.rest}</p>}
        <ul className="mt-2 space-y-1 text-[15px]" aria-label={ts.why}>
          {s.reasons.map((r) => <ReasonRow key={r.kind} text={reasonText(r)} caution={isCaution(r)} />)}
        </ul>
      </div>
      <div className="mt-3 flex gap-2">
        {c && <Link to={`/circuits/${c.id}/play?${query}`} aria-label={`${t.player.start} ${c.name}`} className="flex min-h-12 flex-1 items-center justify-center rounded-xl bg-done px-3 font-bold text-on-done">▶ {t.player.start}</Link>}
        {!c && onToday && <Link to="/coach?focus=recovery" className="flex min-h-12 flex-1 items-center justify-center rounded-xl bg-surface-2 px-3 text-center font-semibold">{ts.easy}</Link>}
        {all.length > 1 && <button onClick={() => setIndex((index + 1) % all.length)} className="min-h-12 flex-1 rounded-xl bg-surface-2 px-3 font-semibold">{ts.other}</button>}
      </div>
    </section>
  );
}
