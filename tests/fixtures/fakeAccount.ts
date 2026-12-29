// The account's side of the sync in memory, with the same rules as supabase/migrations/20261229000000_sync.sql.
import type { Change, Pulled, Remote } from '../../src/data/sync/engine';
import type { Data } from '../../src/data/sync/records';

export class FakeAccount implements Remote {
  rows = new Map<string, Pulled>();
  rev = 0;
  online = true;
  pushes = 0;
  /** Runs once before the next push is handled, as if another browser was faster. */
  before?: () => Promise<unknown>;
  room = Infinity;
  pageSize = 50;

  private up() { if (!this.online) throw new Error('Failed to fetch'); }
  async pull(after: number) {
    this.up();
    const all = [...this.rows.values()].filter((r) => r.r > after).sort((a, b) => a.r - b.r);
    const rows = all.slice(0, this.pageSize).map((r) => structuredClone(r.s === 'media' && r.d ? { ...r, d: { ...r.d, b64: undefined } } : r));
    return { rows: JSON.parse(JSON.stringify(rows)) as Pulled[], last: rows.at(-1)?.r ?? after, head: this.rev };
  }
  async push(list: Change[]) {
    this.up();
    const first = this.before;
    this.before = undefined;
    await first?.();
    this.pushes += 1;
    const out = { before: this.rev, head: 0, done: [] as { s: string; i: string; r: number }[], stale: [] as { s: string; i: string }[], refused: [] as { s: string; i: string }[], full: false };
    for (const c of JSON.parse(JSON.stringify(list)) as Change[]) {
      const key = `${c.s}|${c.i}`;
      const ref = { s: c.s, i: c.i };
      if ((this.rows.get(key)?.r ?? 0) !== c.b) { out.stale.push(ref); continue; }
      if (JSON.stringify(c.d).length > this.room) { out.refused.push(ref); out.full = true; continue; }
      this.rev += 1;
      this.rows.set(key, { s: c.s, i: c.i, d: c.d, r: this.rev });
      out.done.push({ ...ref, r: this.rev });
    }
    return { ...out, head: this.rev };
  }
  async file(id: string) { this.up(); return this.rows.get(`media|${id}`)?.d ?? null; }
  of(s: string): Data[] { return [...this.rows.values()].filter((r) => r.s === s && r.d).map((r) => r.d!); }
}
