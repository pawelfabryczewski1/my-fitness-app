import type { FitnessDB } from '../db';
import { PRESET_TEMPLATES } from '../../domain/templates/presets';
import { ROAD_TEMPLATES } from '../../domain/templates/roads';
import { MOBILITY_TEMPLATES } from '../../domain/templates/mobility';
import { circuitFromTemplate } from '../../domain/templates/templates';
import { ROAD_JOURNEYS } from '../../domain/journey/roads';
import { addDays, createJourney } from '../../domain/journey/journey';
import { dayKey } from '../../domain/history/stats';
import { DEFAULT_SETTINGS } from './seedDb';

export const PRESET_FOLDER = 'Ready-made';
const ALL_PRESETS = [...PRESET_TEMPLATES, ...ROAD_TEMPLATES, ...MOBILITY_TEMPLATES];

/**
 * Adds each ready-made workout once (into its folder) and each ready-made journey once (paused until you start it).
 * Deleted ones are never re-added.
 */
export async function ensurePresetCircuits(db: FitnessDB, now = Date.now()): Promise<void> {
  await db.transaction('rw', [db.settings, db.circuits, db.folders, db.exercises, db.journeys], async () => {
    const settings = (await db.settings.get('settings')) ?? { ...DEFAULT_SETTINGS };
    const done = new Set(settings.presetsAdded ?? []);
    const journeysDone = new Set(settings.journeysAdded ?? []);
    const todo = ALL_PRESETS.filter((p) => !done.has(p.key));
    const todoJourneys = ROAD_JOURNEYS.filter((j) => !journeysDone.has(j.key));
    if (!todo.length && !todoJourneys.length) return;

    const folders = (await db.folders.toArray()).filter((f) => !f.deletedAt);
    const folderId = async (name: string) => {
      let f = folders.find((x) => x.name === name);
      if (!f) {
        f = { id: `fld_${name.toLowerCase().replace(/\W+/g, '_')}_${now}`, name, sortOrder: folders.length, createdAt: now, updatedAt: now };
        await db.folders.add(f);
        folders.push(f);
      }
      return f.id;
    };
    const exercises = new Map((await db.exercises.toArray()).map((e) => [e.id, e]));
    for (const [i, p] of todo.entries()) {
      const c = circuitFromTemplate(p, (id) => exercises.get(id), now + todo.length - i); // newest first, so the list reads in order
      await db.circuits.add({ ...c, folderId: await folderId(p.folder ?? PRESET_FOLDER) });
      done.add(p.key);
    }

    const circuits = (await db.circuits.toArray()).filter((c) => !c.deletedAt);
    for (const [i, tpl] of todoJourneys.entries()) {
      const ids: string[] = [];
      const perWeek: Record<string, number> = {};
      for (const w of tpl.workouts) {
        const c = circuits.find((x) => x.templateKey === w.templateKey);
        if (c) { ids.push(c.id); perWeek[c.id] = w.perWeek; }
      }
      const start = dayKey(now);
      await db.journeys.add(createJourney({ name: tpl.name, objective: tpl.objective, goal: tpl.goal, color: tpl.color, icon: tpl.icon, target: tpl.target,
        startDate: start, endDate: addDays(start, tpl.weeks * 7 - 1), workoutIds: ids, perWeek, templateKey: tpl.key, status: 'paused' }, now + todoJourneys.length - i));
      journeysDone.add(tpl.key);
    }
    await db.settings.put({ ...DEFAULT_SETTINGS, ...settings, presetsAdded: [...done], journeysAdded: [...journeysDone] });
  });
}
