/** Header matching that ignores case, units in brackets and punctuation, so people can retype or reorder columns. */
export const headerKey = (h: string) => h.toLowerCase().replace(/\(.*?\)/g, '').replace(/[^a-z0-9]/g, '');

export function columnIndex(header: string[], names: Record<string, string[]>): Record<string, number> {
  const keys = header.map(headerKey);
  const out: Record<string, number> = {};
  for (const [field, alts] of Object.entries(names)) out[field] = keys.findIndex((k) => alts.map(headerKey).includes(k));
  return out;
}

export const num = (s: string | undefined): number | undefined => {
  if (s === undefined) return undefined;
  const t = s.trim().replace(',', '.');
  if (!t) return undefined;
  const n = Number(t);
  return Number.isFinite(n) ? n : undefined;
};
export const yes = (s: string | undefined) => /^(y|yes|true|1|x|tak|✓)$/i.test((s ?? '').trim());

/** First non-empty row is the header; blank rows are dropped. */
export function splitHeader(rows: string[][]): { header: string[]; body: { row: string[]; line: number }[] } {
  const start = rows.findIndex((r) => r.some((c) => (c ?? '').trim()));
  if (start < 0) return { header: [], body: [] };
  const body = rows.slice(start + 1).map((row, i) => ({ row, line: start + i + 2 })).filter((x) => x.row.some((c) => (c ?? '').trim()));
  return { header: rows[start], body };
}

export class TableError extends Error {
  problems: string[];
  constructor(problems: string[]) { super(problems[0] ?? 'table error'); this.problems = problems; }
}
