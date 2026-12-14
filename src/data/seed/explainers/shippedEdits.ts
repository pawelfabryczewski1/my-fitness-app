import type { ExplainerEdit } from '../../../domain/types';

/**
 * Admin edits that are now part of the built-in library for everyone.
 * To publish edits: Settings → Admin → Export explainer edits, then paste the
 * file's "edits" array here (or run `npm run explainers:ship -- <file>`).
 * An admin edit on the phone still wins over these when it is newer.
 */
export const SHIPPED_EDITS: ExplainerEdit[] = [];
