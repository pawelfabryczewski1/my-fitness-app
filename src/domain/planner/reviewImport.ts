// Reviewed effort scores, as the review page exports them, checked against the proposed ones. Refused as a whole when anything doesn't fit.
import { isEffort } from './effort';

export const REVIEW_SCHEMA = 'levelapp.review.v1';
export interface RatingsFile { version: string; source: string; status: string; provisional: Record<string, string[]>; reviewed: Record<string, number>; workouts: Record<string, number> }
export interface ReviewResult { file: RatingsFile; reviewed: number; held: string[]; problems: string[] }

export function applyReview(have: RatingsFile, input: unknown, exerciseIds: ReadonlySet<string>): ReviewResult {
  const proposed = new Map(Object.entries(have.provisional).flatMap(([n, ids]) => ids.map((id) => [id, Number(n)] as const)));
  const data = input as { schema?: unknown; decisions?: unknown };
  const fail = (...problems: string[]): ReviewResult => ({ file: have, reviewed: 0, held: [], problems });
  if (data?.schema !== REVIEW_SCHEMA || !Array.isArray(data.decisions)) return fail('This is not an export of the effort review page.');
  const reviewed = { ...have.reviewed };
  const held: string[] = [], problems: string[] = [];
  const seen = new Set<unknown>();
  let n = 0;
  for (const d of data.decisions as Record<string, unknown>[]) {
    const id = d?.id;
    if (typeof id !== 'string' || !exerciseIds.has(id)) { problems.push(`${String(id)}: no such exercise in the app`); continue; }
    if (seen.has(id)) { problems.push(`${id}: twice in the file`); continue; }
    seen.add(id);
    if (proposed.get(id) !== d.proposal) { problems.push(`${id}: the proposed score is now ${proposed.get(id) ?? 'missing'}, the review saw ${String(d.proposal)}`); continue; }
    if (typeof d.reviewer !== 'string' || !d.reviewer.trim()) { problems.push(`${id}: nobody is named as the reviewer`); continue; }
    if (d.status === 'hold') { held.push(id); delete reviewed[id]; } else if (d.status === 'reviewed' && isEffort(d.rating)) { reviewed[id] = d.rating; n += 1; } else problems.push(`${id}: needs a whole number from 0 to 10`);
  }
  if (problems.length) return fail(...problems);
  const count = Object.keys(reviewed).length;
  return { file: { ...have, status: count >= exerciseIds.size ? 'reviewed' : count ? 'partly reviewed' : 'provisional', reviewed: Object.fromEntries(Object.entries(reviewed).sort(([a], [b]) => (a < b ? -1 : 1))) }, reviewed: n, held, problems: [] };
}
