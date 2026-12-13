import { db } from './db';
import { exportCircuits, importCircuits } from './circuitTransfer';
import { exportLibrary, importLibrary } from './libraryTransfer';
import { CIRCUIT_HELP, CIRCUIT_WIDTHS, circuitsToRows, rowsToCircuitFile } from '../domain/circuit/circuitTable';
import { exercisesToRows, LIBRARY_HELP, LIBRARY_WIDTHS, rowsToLibraryFile, type Lookups } from '../domain/exercise/libraryTable';
import { toCsv, parseCsv } from '../domain/table/csv';
import { looksLikeZip, readXlsx, writeXlsx, type SheetOut } from '../domain/table/xlsx';
import { headerKey } from '../domain/table/headers';
import { MUSCLES } from '../domain/types';
import { muscleLabel } from '../ui/labels';

export type FileFormat = 'xlsx' | 'csv' | 'json';
export const MIME: Record<FileFormat, string> = {
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  csv: 'text/csv;charset=utf-8',
  json: 'application/json',
};
export const ACCEPT = '.json,.xlsx,.csv,application/json,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

const stamp = () => new Date().toISOString().slice(0, 10);
const safe = (s: string) => s.replace(/[^\w-]+/g, '_');

/** Reads a picked file as rows (xlsx or csv) or JSON. The sheet whose header has `mustHave` is used. */
async function readPicked(f: File, mustHave: string): Promise<{ kind: 'json'; data: unknown } | { kind: 'rows'; rows: string[][] }> {
  const bytes = new Uint8Array(await f.arrayBuffer());
  if (looksLikeZip(bytes)) {
    const sheets: SheetOut[] = readXlsx(bytes);
    const want = headerKey(mustHave);
    const hit = sheets.find((s) => s.rows.slice(0, 5).some((r) => r.some((c) => headerKey(c ?? '') === want))) ?? sheets[0];
    return { kind: 'rows', rows: hit?.rows ?? [] };
  }
  const text = new TextDecoder().decode(bytes);
  if (/\.csv$/i.test(f.name) || !/^\s*[{[]/.test(text)) return { kind: 'rows', rows: parseCsv(text) };
  try { return { kind: 'json', data: JSON.parse(text) }; } catch { throw new Error('json'); }
}

// ---------- workouts ----------
export async function exportCircuitsFile(format: FileFormat, ids: string[], singleName?: string): Promise<{ blob: Blob; name: string; count: number }> {
  const { file, count } = await exportCircuits(ids);
  const base = count === 1 && singleName ? `workout-${safe(singleName)}` : `fitness-workouts-${stamp()}`;
  if (format === 'json') return { blob: new Blob([JSON.stringify(file)], { type: MIME.json }), name: `${base}.json`, count };
  const rows = circuitsToRows(file);
  if (format === 'csv') return { blob: new Blob([toCsv(rows)], { type: MIME.csv }), name: `${base}.csv`, count };
  const bytes = writeXlsx([{ name: 'Workouts', rows, widths: CIRCUIT_WIDTHS }, { name: 'How to use', rows: CIRCUIT_HELP, widths: [120] }]);
  return { blob: new Blob([bytes as BlobPart], { type: MIME.xlsx }), name: `${base}.xlsx`, count };
}

export async function importCircuitsFile(f: File) {
  const got = await readPicked(f, 'Workout');
  return importCircuits(got.kind === 'json' ? got.data : rowsToCircuitFile(got.rows));
}

// ---------- library ----------
async function lookups(): Promise<Lookups> {
  const cats = (await db.categories.toArray()).filter((c) => !c.deletedAt);
  const eq = (await db.equipment.toArray()).filter((e) => !e.deletedAt);
  return {
    regions: cats.filter((c) => c.group === 'bodyRegion'),
    types: cats.filter((c) => c.group === 'type'),
    muscles: MUSCLES.map((m) => ({ key: m, label: muscleLabel(m) })),
    equipment: eq,
  };
}

/** JSON: your own exercises + favourites + photos (for moving phones). Excel/CSV: every exercise as a table you can read and edit. */
export async function exportLibraryFile(format: FileFormat): Promise<{ blob: Blob; name: string; count: number }> {
  const base = `fitness-library-${stamp()}`;
  if (format === 'json') {
    const { file, count } = await exportLibrary();
    return { blob: new Blob([JSON.stringify(file)], { type: MIME.json }), name: `${base}.json`, count };
  }
  const all = (await db.exercises.toArray()).filter((e) => !e.deletedAt);
  const rows = exercisesToRows(all, await lookups());
  const count = rows.length - 1;
  if (format === 'csv') return { blob: new Blob([toCsv(rows)], { type: MIME.csv }), name: `${base}.csv`, count };
  const bytes = writeXlsx([{ name: 'Exercises', rows, widths: LIBRARY_WIDTHS }, { name: 'How to use', rows: LIBRARY_HELP, widths: [120] }]);
  return { blob: new Blob([bytes as BlobPart], { type: MIME.xlsx }), name: `${base}.xlsx`, count };
}

export async function importLibraryFile(f: File) {
  const got = await readPicked(f, 'Name');
  if (got.kind === 'json') return importLibrary(got.data);
  return importLibrary(rowsToLibraryFile(got.rows, await db.exercises.toArray(), await lookups()));
}
