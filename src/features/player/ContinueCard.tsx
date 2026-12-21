import { Link } from 'react-router-dom';
import { t } from '../../i18n/en';
import type { CalendarData } from '../calendar/calendarUI';
import { canResume, readSaved } from './savedWorkout';

/** The unfinished workout, if there is one that can still be continued. */
export function ContinueCard({ data }: { data: CalendarData }) {
  const saved = readSaved();
  const c = saved ? data.circuits.get(saved.circuitId) : undefined;
  if (!c || !canResume(saved, c, Date.now())) return null;
  return (
    <section className="rounded-3xl border-2 border-accent bg-surface p-4">
      <h2 className="text-sm font-bold uppercase tracking-wide text-accent">{t.today.continueTitle}</h2>
      <p className="mt-1 truncate text-xl font-bold">{c.name}</p>
      <p className="text-[15px] text-muted">{t.today.continueHint}</p>
      <Link to={`/circuits/${c.id}/play${saved.query ? `?${saved.query}` : ''}`} className="mt-3 flex min-h-14 items-center justify-center rounded-2xl bg-accent text-lg font-bold text-on-accent">▶ {t.today.continue}</Link>
    </section>
  );
}
