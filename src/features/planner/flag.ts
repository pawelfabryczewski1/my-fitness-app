/**
 * The release switch of the planner. Building with VITE_PLANNER=off brings the earlier calendar and its place in the
 * navigation back; everything already planned stays stored and synced (docs/PLANNER.md).
 */
export const plannerOn = () => import.meta.env.VITE_PLANNER !== 'off';

/**
 * The second edition: effort and training load, week preferences, Review week, four weeks, groups and the muscle map.
 * VITE_PLANNER_V2=off takes it away again. What was planned with it stays on the plan, because it is saved like any other workout.
 */
export const plannerV2On = () => plannerOn() && import.meta.env.VITE_PLANNER_V2 !== 'off';

/**
 * Load levels, targets and logging training done elsewhere. VITE_LOAD_LEVELS=off brings the earlier Training load window back,
 * with every minute counted; levels, targets and logged training stay stored and synced.
 */
export const loadLevelsOn = () => plannerV2On() && import.meta.env.VITE_LOAD_LEVELS !== 'off';
