import { Link } from 'react-router-dom';
import type { Exercise } from '../../domain/types';
import { t } from '../../i18n/en';

const td = t.coach.doctor;
export const PROFILE_URL = '/coach?tab=profile';

/** Chest pain, dizziness or fainting was reported: takes the place of anything the app would suggest. */
export function SafetyCard({ onChange, typed, className = '' }: { /** It was in the words just typed, so there is no answer to change. */ typed?: boolean; /** Opens the coach profile; without it a link does. */ onChange?: () => void; className?: string }) {
  const button = 'mt-3 flex min-h-12 w-full items-center justify-center rounded-xl bg-surface-2 px-3 text-center font-semibold';
  return (
    <section role="note" aria-labelledby="doctor-title" className={`rounded-2xl border border-danger/50 bg-danger/10 p-4 ${className}`}>
      <h2 id="doctor-title" className="text-xl leading-tight font-bold">{td.title}</h2>
      <p className="mt-2 text-[17px]">{typed ? td.typed : td.body}</p>
      <p className="mt-2 text-[17px] font-semibold">{td.now}</p>
      {!typed && (onChange ? <button onClick={onChange} className={button}>{td.change}</button> : <Link to={PROFILE_URL} className={button}>{td.change}</Link>)}
    </section>
  );
}

const NAMES = 3;
/** On the start screen: the exercises of this workout that load what the person goes easy on. */
export function CareNote({ list, className = '' }: { list: Exercise[]; className?: string }) {
  if (!list.length) return null;
  const names = list.slice(0, NAMES).map((e) => e.name);
  if (list.length > NAMES) names.push(t.coach.careMore(list.length - NAMES));
  return (
    <section role="note" className={`rounded-2xl border border-ready/60 bg-surface p-3 text-[15px] ${className}`}>
      <h2 className="font-semibold">{t.coach.careTitle}</h2>
      <p className="mt-1">{t.coach.careBody(names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names.at(-1)}` : names[0])}</p>
    </section>
  );
}
