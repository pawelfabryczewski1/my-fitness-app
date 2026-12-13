import type { Difficulty, Exercise } from '../types';
import type { Cell } from '../table/xlsx';
import { columnIndex, num, splitHeader, TableError, yes } from '../table/headers';
import { blankExercise } from './custom';
import type { LibraryFile } from './libraryFile';

export interface Lookups {
  regions: { key: string; label: string }[];
  types: { key: string; label: string }[];
  muscles: { key: string; label: string }[];
  equipment: { key: string; label: string }[];
}

export const LIBRARY_COLUMNS = [
  'ID', 'Name', 'Aliases', 'Body regions', 'Types', 'Primary muscles', 'Secondary muscles', 'Equipment', 'Level',
  'Mode', 'Time (s)', 'Reps', 'Per side', 'Steps', 'Form cues', 'Common mistakes', 'Favourite', 'Custom',
] as const;
export const LIBRARY_WIDTHS = [26, 28, 24, 16, 22, 20, 20, 18, 12, 7, 8, 6, 8, 50, 40, 40, 9, 8];

const LEVEL: Record<Difficulty, string> = { beginner: 'Beginner', intermediate: 'Intermediate', advanced: 'Advanced' };
const labelOf = (list: { key: string; label: string }[], k: string) => list.find((x) => x.key === k)?.label ?? k;

export function exercisesToRows(exercises: Exercise[], lk: Lookups): Cell[][] {
  const regionKeys = new Set(lk.regions.map((r) => r.key));
  return [
    [...LIBRARY_COLUMNS],
    ...exercises.filter((e) => !e.deletedAt).sort((a, b) => a.name.localeCompare(b.name)).map((e) => [
      e.id, e.name, e.aliases.join(', '),
      e.categoryKeys.filter((k) => regionKeys.has(k)).map((k) => labelOf(lk.regions, k)).join(', '),
      e.categoryKeys.filter((k) => !regionKeys.has(k)).map((k) => labelOf(lk.types, k)).join(', '),
      e.primaryMuscles.map((k) => labelOf(lk.muscles, k)).join(', '),
      e.secondaryMuscles.map((k) => labelOf(lk.muscles, k)).join(', '),
      e.equipmentKeys.map((k) => labelOf(lk.equipment, k)).join(', '),
      LEVEL[e.difficulty], e.defaultMode === 'time' ? 'Time' : 'Reps', e.defaultDurationSec ?? '', e.defaultReps ?? '',
      e.isUnilateral ? 'yes' : 'no', e.instructions.join('\n'), e.formCues.join('\n'), e.commonMistakes.join('\n'),
      e.isFavorite ? 'yes' : 'no', e.isCustom ? 'yes' : 'no',
    ]),
  ];
}

const norm = (s: string) => s.trim().toLowerCase();
const list = (s: string) => s.split(/[,;]/).map((x) => x.trim()).filter(Boolean);
const lines = (s: string) => (s.includes('\n') ? s.split(/\r?\n/) : s.split(/\s\|\s/)).map((x) => x.trim()).filter(Boolean);

/**
 * Sheet → library file. Your own exercises are added or updated (all fields from the row);
 * built-in exercises only take the Favourite column. Labels or keys both work for categories,
 * muscles and equipment. Any unknown label stops the import and is listed.
 */
export function rowsToLibraryFile(rows: string[][], existing: Exercise[], lk: Lookups, now = Date.now()): LibraryFile {
  const { header, body } = splitHeader(rows);
  const col = columnIndex(header, {
    id: ['ID'], name: ['Name', 'Exercise'], aliases: ['Aliases'], regions: ['Body regions', 'Body region', 'Region'], types: ['Types', 'Type', 'Category'],
    primary: ['Primary muscles', 'Primary'], secondary: ['Secondary muscles', 'Secondary'], equipment: ['Equipment'], level: ['Level', 'Difficulty'],
    mode: ['Mode'], time: ['Time', 'Duration'], reps: ['Reps'], perSide: ['Per side', 'Unilateral'], steps: ['Steps', 'Instructions', 'Description'],
    cues: ['Form cues', 'Cues'], mistakes: ['Common mistakes', 'Mistakes'], favourite: ['Favourite', 'Favorite'],
  });
  if (col.name < 0) throw new TableError(['Missing a "Name" column.']);
  const cell = (r: string[], k: string) => (col[k] >= 0 ? (r[col[k]] ?? '').trim() : '');
  const has = (k: string) => col[k] >= 0;

  const live = existing.filter((e) => !e.deletedAt);
  const byId = new Map(live.map((e) => [e.id, e]));
  const byName = new Map(live.map((e) => [norm(e.name), e]));
  const resolver = (items: { key: string; label: string }[], what: string, problems: string[], line: number) => (v: string) => {
    const hit = items.find((x) => norm(x.label) === norm(v) || norm(x.key) === norm(v));
    if (!hit) problems.push(`Row ${line}: unknown ${what} "${v}".`);
    return hit?.key ?? '';
  };

  const problems: string[] = [];
  const custom: Exercise[] = [];
  const favoriteIds: string[] = [];
  const seen = new Set<string>();
  for (const { row, line } of body) {
    const name = cell(row, 'name');
    if (!name) { problems.push(`Row ${line}: the Name is empty.`); continue; }
    const cur = byId.get(cell(row, 'id')) ?? byName.get(norm(name));
    if (has('favourite') && yes(cell(row, 'favourite')) && cur) favoriteIds.push(cur.id);
    if (cur && !cur.isCustom) continue; // built-in: only the favourite flag is taken
    const base = cur ?? blankExercise(now);
    if (seen.has(base.id)) { problems.push(`Row ${line}: "${name}" appears twice.`); continue; }
    seen.add(base.id);
    const regionOf = resolver(lk.regions, 'body region', problems, line);
    const typeOf = resolver(lk.types, 'type', problems, line);
    const muscleOf = resolver(lk.muscles, 'muscle', problems, line);
    const equipOf = resolver(lk.equipment, 'equipment', problems, line);
    const lvl = norm(cell(row, 'level'));
    const time = num(cell(row, 'time'));
    const reps = num(cell(row, 'reps'));
    const mode = /rep/i.test(cell(row, 'mode')) || (!cell(row, 'mode') && reps !== undefined && time === undefined) ? 'reps' : 'time';
    const ex: Exercise = {
      ...base,
      name,
      aliases: has('aliases') ? list(cell(row, 'aliases')) : base.aliases,
      categoryKeys: has('regions') || has('types')
        ? [...list(cell(row, 'regions')).map(regionOf), ...list(cell(row, 'types')).map(typeOf)].filter(Boolean)
        : base.categoryKeys,
      primaryMuscles: has('primary') ? list(cell(row, 'primary')).map(muscleOf).filter(Boolean) : base.primaryMuscles,
      secondaryMuscles: has('secondary') ? list(cell(row, 'secondary')).map(muscleOf).filter(Boolean) : base.secondaryMuscles,
      equipmentKeys: has('equipment') ? (list(cell(row, 'equipment')).map(equipOf).filter(Boolean).length ? list(cell(row, 'equipment')).map(equipOf).filter(Boolean) : ['bodyweight']) : base.equipmentKeys,
      difficulty: lvl.startsWith('adv') ? 'advanced' : lvl.startsWith('int') ? 'intermediate' : lvl.startsWith('beg') ? 'beginner' : base.difficulty,
      defaultMode: has('mode') || has('time') || has('reps') ? mode : base.defaultMode,
      defaultDurationSec: time ?? base.defaultDurationSec,
      defaultReps: reps !== undefined ? Math.round(reps) : base.defaultReps,
      isUnilateral: has('perSide') ? yes(cell(row, 'perSide')) : base.isUnilateral,
      instructions: has('steps') ? lines(cell(row, 'steps')) : base.instructions,
      formCues: has('cues') ? lines(cell(row, 'cues')) : base.formCues,
      commonMistakes: has('mistakes') ? lines(cell(row, 'mistakes')) : base.commonMistakes,
      isCustom: true,
      updatedAt: now,
    };
    custom.push(ex);
  }
  if (problems.length) throw new TableError(problems);
  return { app: 'my-fitness-app', kind: 'library', version: 1, exportedAt: new Date(now).toISOString(), customExercises: custom, favoriteIds, media: [] };
}

export const LIBRARY_HELP: Cell[][] = [
  ['How to use this sheet'],
  ['Every exercise in the app is listed. Edit or add rows, then import the file in Settings.'],
  ['Your own exercises (Custom = yes) and new rows are added or updated with everything in the row.'],
  ['Built-in exercises cannot be changed, but their Favourite column is used (yes = add to favourites).'],
  ['Lists (aliases, regions, types, muscles, equipment) are separated by commas. Steps, form cues and mistakes: one per line (Alt+Enter in Excel).'],
  ['Use the names you see in the app, e.g. Body regions: Core, Glutes; Types: Strength, Abs; Equipment: Dumbbell, Kettlebell; Level: Beginner, Intermediate or Advanced.'],
  ['A new exercise can leave ID empty. Any unknown name for a region, type, muscle or equipment stops the import and is listed.'],
];
