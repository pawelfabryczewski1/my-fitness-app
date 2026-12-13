import { db } from './db';
import { buildCircuitFile, isCircuitFile, planCircuitImport, type CircuitFile, type MissingExercise } from '../domain/circuit/circuitFile';

export async function exportCircuits(ids?: string[]): Promise<{ file: CircuitFile; count: number }> {
  const all = (await db.circuits.toArray()).filter((c) => !c.deletedAt && !c.isDraft && (!ids || ids.includes(c.id)));
  const exercises = new Map((await db.exercises.toArray()).map((e) => [e.id, e]));
  const folders = new Map((await db.folders.toArray()).map((f) => [f.id, f.name]));
  return { file: buildCircuitFile(all, exercises, folders), count: all.length };
}

export class MissingExercisesError extends Error {
  missing: MissingExercise[];
  constructor(missing: MissingExercise[]) { super('missing exercises'); this.missing = missing; }
}
export class NotACircuitFileError extends Error {}

/** All or nothing: if any exercise is missing, nothing is imported. */
export async function importCircuits(data: unknown): Promise<{ added: number; names: string[] }> {
  if (!isCircuitFile(data)) throw new NotACircuitFileError('not a circuits file');
  return db.transaction('rw', [db.circuits, db.folders, db.exercises], async () => {
    const existing = (await db.circuits.toArray()).filter((c) => !c.deletedAt);
    const plan = planCircuitImport(data, await db.exercises.toArray(), existing.map((c) => c.name));
    if (!plan.ok) throw new MissingExercisesError(plan.missing);
    const folders = (await db.folders.toArray()).filter((f) => !f.deletedAt);
    const now = Date.now();
    for (const { folderName, ...c } of plan.circuits) {
      let folderId: string | undefined;
      if (folderName) {
        let f = folders.find((x) => x.name.trim().toLowerCase() === folderName.trim().toLowerCase());
        if (!f) {
          f = { id: `fld_${now}_${folders.length}`, name: folderName, sortOrder: folders.length, createdAt: now, updatedAt: now };
          await db.folders.add(f);
          folders.push(f);
        }
        folderId = f.id;
      }
      await db.circuits.add({ ...c, folderId });
    }
    return { added: plan.circuits.length, names: plan.circuits.map((c) => c.name) };
  });
}
