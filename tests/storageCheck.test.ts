// The connection to the saved data is lost while the app is in the background (iPhone), and planner saves with it.
import 'fake-indexeddb/auto';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { db } from '../src/data/db';
import { planContext } from '../src/data/plannerRepo';
import { ensurePresetCircuits } from '../src/data/seed/presetCircuits';
import { ensureSeeded } from '../src/data/seed/seedDb';
import { checkStorage, isStorageError, useStorageLost } from '../src/data/storageCheck';
import { withIds } from '../src/domain/planner/changes';
import { applyOps } from '../src/features/planner/plannerUI';
import { useToast } from '../src/state/toastStore';

const lostError = () => new DOMException('Connection to Indexed Database server lost. Refresh the page to try again', 'UnknownError');
const original = IDBDatabase.prototype.transaction;
/** `all`: also connections opened from now on. */
function lose(all = false) {
  const old = db.backendDB();
  const fake = function (this: IDBDatabase, ...a: Parameters<typeof original>) { if (all || this === old) throw lostError(); return original.apply(this, a); };
  IDBDatabase.prototype.transaction = fake;
  // Dexie holds on to the function of a connection it opened.
  (old as { transaction: unknown }).transaction = fake;
  const core = db as unknown as { core: { transaction: unknown } };
  core.core.transaction = () => { throw lostError(); };
}
const add = async () => { const w = (await db.circuits.toCollection().first())!; return { ctx: await planContext([w.id]), ops: withIds([{ action: 'add', workoutId: w.id, localStart: '2030-01-05T10:00' }]) }; };

beforeEach(async () => { await db.delete(); await db.open(); await ensureSeeded(db); await ensurePresetCircuits(db); useStorageLost.setState({ lost: false }); useToast.getState().hide(); vi.spyOn(console, 'error').mockImplementation(() => undefined); });
afterEach(() => { IDBDatabase.prototype.transaction = original; db.close({ disableAutoOpen: false }); vi.restoreAllMocks(); });

describe('a lost connection to the saved data', () => {
  it('says nothing while all is well', async () => {
    expect(await checkStorage()).toBe('ok');
    expect(useStorageLost.getState().lost).toBe(false);
  });
  it('is opened again, and the save goes through once', async () => {
    const { ctx, ops } = await add();
    lose();
    expect(await applyOps(ctx, ops, 'Added')).toBe(true);
    expect((await db.schedule.toArray()).map((e) => e.date)).toEqual(['2030-01-05']);
    expect(useStorageLost.getState().lost).toBe(false);
  });
  it('shows the notice when it stays away, and the button is free again', async () => {
    const { ctx, ops } = await add();
    lose(true);
    expect(await applyOps(ctx, ops, 'Added')).toBe(false);
    expect(useStorageLost.getState().lost).toBe(true);
    expect(useToast.getState().text).toBeNull();
  });
  it('is told from other mistakes', () => {
    expect(isStorageError(lostError())).toBe(true);
    expect(isStorageError(new TypeError('undefined is not an object'))).toBe(false);
  });
});
