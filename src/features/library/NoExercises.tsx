import { t } from '../../i18n/en';
import { EmptyState, type EmptyAction } from '../../ui/EmptyState';

const te = t.ui.empty;

/** Why a list of exercises is empty, and the way back to a full one. */
export function NoExercises({ query, favorites, onClear, create }: { query: string; favorites: boolean; onClear: () => void; create?: EmptyAction }) {
  const q = query.trim();
  if (!q && favorites) return <EmptyState icon="exercises" title={te.favoriteExercises} text={te.favoriteExercisesText} actions={[{ label: te.allExercises, onClick: onClear }]} />;
  return <EmptyState icon="search" title={q ? te.exercises(q) : te.exercisesFiltered} text={te.exercisesText} actions={[{ label: te.allExercises, onClick: onClear }, create]} />;
}
