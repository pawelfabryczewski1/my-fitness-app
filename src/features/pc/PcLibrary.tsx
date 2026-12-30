import { useParams } from 'react-router-dom';
import { t } from '../../i18n/en';
import { ExerciseDetailPage } from '../library/ExerciseDetailPage';
import { LibraryPage } from '../library/LibraryPage';

/** Exercises on a PC: the list stays, the chosen exercise opens beside it. Its address is the same as on a phone. */
export function PcLibrary() {
  const { id } = useParams();
  return (
    <div className="grid h-full grid-cols-[minmax(420px,5fr)_minmax(0,6fr)] min-[1500px]:grid-cols-[minmax(640px,1fr)_minmax(0,1fr)]">
      <section aria-label={t.library.title} className="min-h-0 min-w-0"><LibraryPage selectedId={id ?? null} /></section>
      <section aria-label={t.pc.selectedExercise} className="min-h-0 min-w-0 border-l border-line">
        {id ? <ExerciseDetailPage key={id} panel /> : (
          <div className="flex h-full flex-col items-center justify-center gap-2 px-10 text-center">
            <p className="text-xl font-bold">{t.pc.pickExercise}</p>
            <p className="max-w-sm text-muted">{t.pc.pickExerciseHelp}</p>
          </div>
        )}
      </section>
    </div>
  );
}
