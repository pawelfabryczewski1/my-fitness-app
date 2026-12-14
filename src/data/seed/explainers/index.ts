import type { SeedExplainerExtras } from '../../../domain/explainer/explainer';
import type { ExerciseExplainer } from '../../../domain/types';
import { EXERCISE_SEEDS } from '../exercises';
import { familyDefaults } from './families';
import { FIXES, fixFor } from './fixes';
import { LINKS } from './links';
import { summaryFor } from './summary';
import { SHIPPED_EDITS } from './shippedEdits';

/**
 * Built-in explainer content, loaded as its own chunk (see data/explainers.ts).
 * Steps, cues and mistakes stay on the exercise records; this adds the rest.
 * Admin edits that were shipped to everyone live in shippedEdits.ts.
 */
function build(): Record<string, SeedExplainerExtras> {
  const out: Record<string, SeedExplainerExtras> = {};
  for (const s of EXERCISE_SEEDS) {
    const fam = familyDefaults(s);
    out[s.id] = {
      summary: summaryFor(s),
      fixes: s.commonMistakes.map((m) => fixFor(m)),
      breathing: fam.breathing,
      tempo: fam.tempo,
      safetyNote: fam.safetyNote,
      ...LINKS[s.id],
    };
  }
  return out;
}

export const SEED_EXPLAINERS = build();
export { FIXES };
export const SHIPPED: Record<string, ExerciseExplainer> = Object.fromEntries(SHIPPED_EDITS.map((e) => [e.id, e.explainer]));
