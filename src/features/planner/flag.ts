/**
 * The release switch of the planner. Building with VITE_PLANNER=off brings the earlier calendar and its place in the
 * navigation back; everything already planned stays stored and synced (docs/PLANNER.md).
 */
export const plannerOn = () => import.meta.env.VITE_PLANNER !== 'off';
