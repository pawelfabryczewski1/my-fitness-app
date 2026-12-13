import type { Circuit, Exercise } from '../types';
import { duplicateCircuit } from './factory';

/** A shareable file of workouts. Exercises are referenced by id, with the name kept for matching and error messages. */
export interface CircuitFile {
  app: 'my-fitness-app';
  kind: 'circuits';
  version: 1;
  exportedAt: string;
  circuits: (Circuit & { folderName?: string })[];
  exerciseNames: Record<string, string>;
}

export function isCircuitFile(x: unknown): x is CircuitFile {
  const f = x as CircuitFile;
  return !!f && f.app === 'my-fitness-app' && f.kind === 'circuits' && f.version === 1 && Array.isArray(f.circuits) && typeof f.exerciseNames === 'object';
}

export function buildCircuitFile(circuits: Circuit[], exercises: Map<string, Exercise>, folderNames: Map<string, string>, now = new Date()): CircuitFile {
  const exerciseNames: Record<string, string> = {};
  for (const c of circuits) for (const b of c.blocks) for (const x of b.exercises) exerciseNames[x.exerciseId] = exercises.get(x.exerciseId)?.name ?? x.exerciseId;
  return {
    app: 'my-fitness-app',
    kind: 'circuits',
    version: 1,
    exportedAt: now.toISOString(),
    circuits: circuits.map((c) => ({ ...c, isDraft: undefined, folderName: c.folderId ? folderNames.get(c.folderId) : undefined })),
    exerciseNames,
  };
}

export interface MissingExercise { name: string; circuits: string[] }
export type CircuitImportPlan =
  | { ok: true; circuits: (Circuit & { folderName?: string })[] }
  | { ok: false; missing: MissingExercise[] };

const norm = (s: string) => s.trim().toLowerCase();

/**
 * Checks every exercise in the file against this library (by id, then by name).
 * If any is missing, nothing is imported and the missing ones are listed.
 * Otherwise returns fresh copies (new ids, exercise ids remapped, names kept unique).
 */
export function planCircuitImport(file: CircuitFile, library: Exercise[], existingNames: string[], now = Date.now()): CircuitImportPlan {
  const live = library.filter((e) => !e.deletedAt);
  const byId = new Map(live.map((e) => [e.id, e]));
  // Names win over aliases; aliases let a sheet say "kb swing" or "farmers walk".
  const byName = new Map<string, Exercise>();
  for (const e of live) for (const a of e.aliases ?? []) if (!byName.has(norm(a))) byName.set(norm(a), e);
  for (const e of live) byName.set(norm(e.name), e);
  const resolve = (id: string) => byId.get(id) ?? byName.get(norm(file.exerciseNames[id] ?? ''));

  const missing = new Map<string, MissingExercise>();
  for (const c of file.circuits) {
    for (const b of c.blocks) for (const x of b.exercises) {
      if (resolve(x.exerciseId)) continue;
      const name = file.exerciseNames[x.exerciseId] ?? x.exerciseId;
      const m = missing.get(name) ?? { name, circuits: [] };
      if (!m.circuits.includes(c.name)) m.circuits.push(c.name);
      missing.set(name, m);
    }
  }
  if (missing.size) return { ok: false, missing: [...missing.values()] };

  const taken = new Set(existingNames.map(norm));
  const circuits = file.circuits.map((c, i) => {
    const copy = duplicateCircuit(c, now + i);
    let name = c.name;
    for (let n = 2; taken.has(norm(name)); n++) name = `${c.name} (${n})`;
    taken.add(norm(name));
    return {
      ...copy,
      name,
      folderId: undefined,
      isDraft: undefined,
      folderName: c.folderName,
      blocks: copy.blocks.map((b) => ({ ...b, exercises: b.exercises.map((x) => ({ ...x, exerciseId: resolve(x.exerciseId)!.id })) })),
    };
  });
  return { ok: true, circuits };
}
