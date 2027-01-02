// The effort scores of the exercise catalogue. `npm run effort:import -- <file>` puts reviewed ones in (docs/PLANNER-V2.md).
import data from '../../data/seed/effort/effortRatings.json';
import type { EffortRatings } from './effort';

const byScore = (x: Record<string, string[]>) => new Map(Object.entries(x).flatMap(([score, ids]) => ids.map((id) => [id, Number(score)] as const)));
export const RATINGS: EffortRatings = { provisional: byScore(data.provisional), reviewed: new Map(Object.entries(data.reviewed as Record<string, number>)), workouts: new Map(Object.entries(data.workouts as Record<string, number>)) };
