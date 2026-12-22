import { useMemo } from 'react';
import { doneByWorkout, workoutFacets } from '../../domain/search/workoutFilters';
import { summarizeCircuit } from '../../domain/summary/summary';
import type { Category, Circuit, Exercise, Folder, Journey, WorkoutSession } from '../../domain/types';

/** Length, equipment and everything a workout can be filtered by, for each workout. Empty while loading. */
export function useWorkoutFacets({ circuits, exMap, categories, folders, journeys, sessions }: {
  circuits?: Circuit[]; exMap?: Map<string, Exercise>; categories?: Category[]; folders?: Folder[]; journeys: Journey[]; sessions?: WorkoutSession[];
}) {
  const summaries = useMemo(() => new Map((circuits ?? []).map((c) => [c.id, summarizeCircuit(c, (id) => exMap?.get(id))])), [circuits, exMap]);
  const facets = useMemo(() => {
    const ctx = { exMap: exMap ?? new Map(), categories: categories ?? [], folders: folders ?? [], journeys, done: doneByWorkout(sessions ?? []) };
    return new Map((circuits ?? []).map((c) => [c.id, workoutFacets(c, summaries.get(c.id)!, ctx)]));
  }, [circuits, summaries, exMap, categories, folders, journeys, sessions]);
  return { summaries, facets };
}
