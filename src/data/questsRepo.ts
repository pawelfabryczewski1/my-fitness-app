import { ulid } from 'ulid';
import { DEFAULT_TZ } from '../domain/calendar/time';
import { isPaused, restarted, resumed } from '../domain/quests/progress';
import { READY_MADE } from '../domain/quests/readyMade';
import type { Activity, Quest, QuestDef } from '../domain/quests/types';
import { db } from './db';

const isReadyMade = (id: string) => READY_MADE.some((d) => d.id === id);
const touch = (id: string, patch: Partial<Quest>) => db.quests.update(id, { ...patch, updatedAt: Date.now() });
const timeZone = async () => (await db.settings.get('settings'))?.calendar?.timeZone ?? DEFAULT_TZ;
const clean = (d: QuestDef): QuestDef => ({ ...d, name: d.name.trim(), description: d.description?.trim() || undefined });

/** Challenges and quests. History is only ever read: nothing here changes or removes a workout. */
export const questsRepo = {
  async join(defId: string, dates: Pick<Quest, 'startDate' | 'endDate' | 'countFrom'>): Promise<string> {
    const now = Date.now();
    const q: Quest = { id: ulid(), defId, ...dates, createdAt: now, updatedAt: now };
    await db.quests.add(q);
    return q.id;
  },
  async pause(id: string, now = Date.now()) {
    const q = await db.quests.get(id);
    if (q && !isPaused(q)) await touch(id, { pauses: [...(q.pauses ?? []), { from: now }] });
  },
  /** Counts again from now on; an end date moves by the days you paused. Returns the end date. */
  async resume(id: string, now = Date.now()): Promise<string | undefined> {
    const q = await db.quests.get(id);
    if (!q) return undefined;
    const patch = resumed(q, now, await timeZone());
    await touch(id, patch);
    return patch.endDate;
  },
  async leave(id: string) { await touch(id, { deletedAt: Date.now() }); },
  async rejoin(id: string) { await touch(id, { deletedAt: undefined }); },
  async extend(id: string, endDate: string) { await touch(id, { endDate }); },
  /** From the beginning, today, with the days it had. */
  async restart(id: string, today: string) {
    const q = await db.quests.get(id);
    if (q) await touch(id, restarted(q, today, await timeZone()));
  },

  /** Saves your own one, new or changed, with its dates when you take part. Changing a ready-made one makes your own copy. Returns the id of the page to show. */
  async save(def: QuestDef, quest?: Quest): Promise<string> {
    const now = Date.now();
    const own: QuestDef = isReadyMade(def.id) ? { ...clean(def), id: ulid(), basedOn: def.id, createdAt: now, updatedAt: now } : { ...clean(def), updatedAt: now };
    await db.transaction('rw', db.questDefs, db.quests, async () => {
      await db.questDefs.put(own);
      if (quest) await db.quests.put({ ...quest, defId: own.id, updatedAt: now });
    });
    return quest?.id ?? own.id;
  },
  async duplicate(def: QuestDef, name: string): Promise<QuestDef> {
    const now = Date.now();
    const copy: QuestDef = { ...def, id: ulid(), name, basedOn: undefined, deletedAt: undefined, createdAt: now, updatedAt: now };
    await db.questDefs.add(copy);
    return copy;
  },
  /** Deletes your own one and leaves it. */
  async remove(defId: string, now = Date.now()) {
    await db.transaction('rw', db.questDefs, db.quests, async () => {
      await db.questDefs.update(defId, { deletedAt: now, updatedAt: now });
      await db.quests.where('defId').equals(defId).filter((q) => !q.deletedAt).modify({ deletedAt: now, updatedAt: now });
    });
  },
  async restore(defId: string) {
    await db.transaction('rw', db.questDefs, db.quests, async () => {
      const at = (await db.questDefs.get(defId))?.deletedAt;
      await db.questDefs.update(defId, { deletedAt: undefined, updatedAt: Date.now() });
      if (at) await db.quests.where('defId').equals(defId).filter((q) => q.deletedAt === at).modify({ deletedAt: undefined, updatedAt: Date.now() });
    });
  },

  async saveActivity(a: Omit<Activity, 'id' | 'createdAt' | 'updatedAt'> & Partial<Pick<Activity, 'id' | 'createdAt'>>) {
    const now = Date.now();
    await db.activities.put({ ...a, id: a.id ?? ulid(), createdAt: a.createdAt ?? now, updatedAt: now });
  },
  async removeActivity(id: string) { await db.activities.update(id, { deletedAt: Date.now(), updatedAt: Date.now() }); },
  async restoreActivity(id: string) { await db.activities.update(id, { deletedAt: undefined, updatedAt: Date.now() }); },
};

