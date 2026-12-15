import { describe, expect, it } from 'vitest';
import { PRESET_TEMPLATES } from '../src/domain/templates/presets';
import { ROAD_TEMPLATES } from '../src/domain/templates/roads';
import { MOBILITY_TEMPLATES } from '../src/domain/templates/mobility';
import { EXERCISE_SEEDS } from '../src/data/seed/exercises';
import { SHIPPED_EDITS } from '../src/data/seed/explainers/shippedEdits';
import { validateExplainer } from '../src/domain/explainer/explainer';

/** Content sprint (Dec 2026): hand-written explainers for every exercise in the library. */
const words = (s: string) => s.trim().split(/\s+/).length;
const shipped = new Map(SHIPPED_EDITS.map((e) => [e.id, e.explainer]));
const ids = new Set(EXERCISE_SEEDS.map((s) => s.id));

describe('shipped explainer content', () => {
  it('covers every exercise used in a ready-made workout or journey workout', () => {
    const used = new Set([...PRESET_TEMPLATES, ...ROAD_TEMPLATES, ...MOBILITY_TEMPLATES].flatMap((t) => t.blocks.flatMap((b) => b.items.map((i) => i.id))));
    const missing = [...used].filter((id) => !shipped.has(id));
    expect(missing).toEqual([]);
  });

  it('covers every exercise in the library', () => {
    const missing = [...ids].filter((id) => !shipped.has(id));
    expect(missing).toEqual([]);
  });

  it('follows the style rules and links only to built-in exercises', () => {
    for (const { id, explainer: e } of SHIPPED_EDITS) {
      expect(ids.has(id), id).toBe(true);
      expect(validateExplainer(e), id).toEqual([]);
      expect(words(e.summary ?? ''), `${id} summary`).toBeLessThanOrEqual(20);
      expect(e.steps.length, `${id} steps`).toBeGreaterThanOrEqual(3);
      expect(e.steps.length, `${id} steps`).toBeLessThanOrEqual(5);
      for (const s of e.steps) expect(words(s), `${id}: ${s}`).toBeLessThanOrEqual(15);
      expect(e.cues.length, `${id} cues`).toBeGreaterThanOrEqual(2);
      expect(e.cues.length, `${id} cues`).toBeLessThanOrEqual(4);
      for (const c of e.cues) expect(words(c), `${id}: ${c}`).toBeLessThanOrEqual(5);
      expect(e.mistakes.length, `${id} mistakes`).toBeGreaterThanOrEqual(2);
      for (const m of e.mistakes) expect(m.fix, `${id}: ${m.mistake}`).not.toBe('');
      expect(e.diagramFrames?.length, id).toBe(3);
      for (const f of e.diagramFrames ?? []) expect(words(f.caption), `${id}: ${f.caption}`).toBeLessThanOrEqual(6);
      for (const link of [e.regressionId, e.progressionId]) if (link) expect(ids.has(link), `${id} → ${link}`).toBe(true);
    }
  });
});
