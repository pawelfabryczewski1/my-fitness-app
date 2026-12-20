import { GK, goalKickWorkout } from './goalKick';

/** Level-1 versions of the five Goal Kick workouts: these are added as ready-made workouts (D104). */
export const GOAL_KICK_TEMPLATES = Object.values(GK).map((k) => goalKickWorkout(k, 1));
