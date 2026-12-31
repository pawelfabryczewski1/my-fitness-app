import type { FitnessDB } from '../db';
import { PRESET_TEMPLATES } from '../../domain/templates/presets';
import { ROAD_TEMPLATES } from '../../domain/templates/roads';
import { MOBILITY_TEMPLATES } from '../../domain/templates/mobility';
import { GOAL_KICK_TEMPLATES } from '../../domain/templates/goalKickTemplates';
import { SPEED_POWER_TEMPLATES } from '../../domain/templates/speedPower';
import { HIP_MOBILITY_TEMPLATES } from '../../domain/templates/hipMobility';
import { DAILY_GAME_DAY_TEMPLATES } from '../../domain/templates/dailyGameDay';
import { BASE_TEMPLATES, circuitFromTemplate } from '../../domain/templates/templates';
import { GUIDED_TEMPLATES } from '../../domain/templates/guided';
import { DESCRIPTIONS } from '../../domain/templates/descriptions';
import { CATEGORY_COLORS_KEY, FORMER_COLORS, JOURNEY_UPDATES, ROAD_JOURNEYS } from '../../domain/journey/roads';
import { addDays, createJourney } from '../../domain/journey/journey';
import { dayKey } from '../../domain/history/stats';
import { DEFAULT_SETTINGS } from './seedDb';

export const PRESET_FOLDER = 'Ready-made';
export const ALL_PRESETS = [...PRESET_TEMPLATES, ...ROAD_TEMPLATES, ...MOBILITY_TEMPLATES, ...GOAL_KICK_TEMPLATES, ...SPEED_POWER_TEMPLATES, ...HIP_MOBILITY_TEMPLATES, ...DAILY_GAME_DAY_TEMPLATES];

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
    const updatesDone = new Set(settings.journeyUpdatesDone ?? []);
    const todoUpdates = JOURNEY_UPDATES.filter((u) => !updatesDone.has(u.key));
    const recolor = !updatesDone.has(CATEGORY_COLORS_KEY);
    if (!todo.length && !todoJourneys.length && !todoUpdates.length && !recolor) return;

    if (recolor) {
      for (const j of await db.journeys.toArray()) {
        if (!j.templateKey || j.color !== FORMER_COLORS[j.templateKey]) continue;
        await db.journeys.update(j.id, { color: 'category', ...(j.templateKey === 'road-elite-agility' && j.icon === '🎯' && { icon: '🔀' }), updatedAt: now });
      }
      updatesDone.add(CATEGORY_COLORS_KEY);
    }

    const folders = (await db.folders.toArray()).filter((f) => !f.deletedAt);
    const folderId = async (name: string) => {
      let f = folders.find((x) => x.name === name);
      if (!f) {
        const id = `fld_${name.toLowerCase().replace(/\W+/g, '_')}`;
        f = { id: (await db.folders.get(id)) ? `${id}_${now}` : id, name, sortOrder: folders.length, createdAt: now, updatedAt: now };
        await db.folders.add(f);
        folders.push(f);
      }
      return f.id;
    };
    const exercises = new Map((await db.exercises.toArray()).map((e) => [e.id, e]));
    // The same id in every browser, so the ready-made content of two browsers is one in the account (D164).
    for (const [i, p] of todo.entries()) {
      done.add(p.key);
      const id = `tpl_${p.key}`;
      if (await db.circuits.get(id)) continue; // came with the account
      const c = circuitFromTemplate(p, (id) => exercises.get(id), now + todo.length - i); // newest first, so the list reads in order
      await db.circuits.add({ ...c, id, folderId: await folderId(p.folder ?? PRESET_FOLDER) });
    }

    const circuits = (await db.circuits.toArray()).filter((c) => !c.deletedAt);
    for (const [i, tpl] of todoJourneys.entries()) {
      journeysDone.add(tpl.key);
      const id = `jny_${tpl.key}`;
      if (await db.journeys.get(id)) continue;
      const ids: string[] = [];
      const perWeek: Record<string, number> = {};
      for (const w of tpl.workouts) {
        const c = circuits.find((x) => x.templateKey === w.templateKey);
        if (c) { ids.push(c.id); perWeek[c.id] = w.perWeek; }
      }
      const start = dayKey(now);
      await db.journeys.add(createJourney({ id, name: tpl.name, objective: tpl.objective, goal: tpl.goal, color: tpl.color, icon: tpl.icon, target: tpl.target,
        startDate: start, endDate: addDays(start, tpl.weeks * 7 - 1), workoutIds: ids, perWeek, templateKey: tpl.key, status: 'paused' }, now + todoJourneys.length - i));
    }
    // Add new workouts to ready-made journeys you already have (never re-adds one you removed later).
    const allCircuits = (await db.circuits.toArray()).filter((c) => !c.deletedAt);
    for (const u of todoUpdates) {
      for (const j of (await db.journeys.toArray()).filter((x) => x.templateKey === u.journeyKey && !x.deletedAt)) {
        const ids = [...j.workoutIds];
        const perWeek = { ...(j.perWeek ?? {}) };
        for (const w of u.workouts) {
          const c = allCircuits.find((x) => x.templateKey === w.templateKey);
          if (c && !ids.includes(c.id)) { ids.push(c.id); perWeek[c.id] = w.perWeek; }
        }
        if (ids.length !== j.workoutIds.length) await db.journeys.update(j.id, { workoutIds: ids, perWeek, updatedAt: now });
      }
      updatesDone.add(u.key);
    }
    await db.settings.put({ ...DEFAULT_SETTINGS, ...settings, presetsAdded: [...done], journeysAdded: [...journeysDone], journeyUpdatesDone: [...updatesDone] });
  });
}

/** In `settings.presetsAdded` once the older ready-made workouts have their descriptions. */
const TEXTS_KEY = 'texts-1';

/**
 * Gives ready-made workouts that are here already the description they came without (D176). Once, and only where there is none
 * and the exercises are still the original ones. The date stays: nobody changed the workout by hand.
 */
export async function describePresets(db: FitnessDB): Promise<void> {
  await db.transaction('rw', [db.settings, db.circuits], async () => {
    const settings = await db.settings.get('settings');
    if (!settings || settings.presetsAdded?.includes(TEXTS_KEY)) return;
    const defs = new Map([...BASE_TEMPLATES, ...ALL_PRESETS, ...GUIDED_TEMPLATES].map((d) => [d.key, d.blocks.flatMap((b) => b.items.map((x) => x.id)).join()]));
    for (const c of await db.circuits.toArray()) {
      const text = c.templateKey && DESCRIPTIONS[c.templateKey];
      if (!text || c.description || c.deletedAt || defs.get(c.templateKey!) !== c.blocks.flatMap((b) => b.exercises.map((x) => x.exerciseId)).join()) continue;
      await db.circuits.update(c.id, { description: text });
    }
    await db.settings.put({ ...settings, presetsAdded: [...(settings.presetsAdded ?? []), TEXTS_KEY] });
  });
}
