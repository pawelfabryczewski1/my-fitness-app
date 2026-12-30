import { t } from '../../i18n/en';
import { Sheet } from '../../ui/Sheet';

const d = t.pc.does;
const WORKOUT: [string, string][] = [[t.pc.keys.space, d.pause], ['→', d.next], ['←', d.previous], ['R', d.repeat], [t.pc.keys.enter, d.done], ['+', d.more], ['−', d.less], ['F', d.fullScreen]];
const ALWAYS: [string, string][] = [['/', d.search], ['?', d.list], [t.pc.keys.esc, d.close]];

const List = ({ title, rows }: { title: string; rows: [string, string][] }) => (
  <section className="mb-5">
    <h3 className="mb-1 text-sm font-semibold tracking-wide text-muted uppercase">{title}</h3>
    <dl className="divide-y divide-line">
      {rows.map(([key, what]) => (
        <div key={what} className="flex min-h-11 flex-row-reverse items-center justify-between gap-4">
          <dt><kbd className="inline-flex h-8 min-w-8 items-center justify-center rounded-lg border border-line bg-bg px-2 font-sans text-[15px] font-semibold">{key}</kbd></dt>
          <dd>{what}</dd>
        </div>
      ))}
    </dl>
  </section>
);

export function ShortcutsSheet({ onClose }: { onClose: () => void }) {
  return (
    <Sheet title={t.pc.shortcutsTitle} onClose={onClose}>
      <p className="-mt-1 mb-4 text-muted">{t.pc.shortcutsHelp}</p>
      <List title={t.pc.inWorkout} rows={WORKOUT} />
      <List title={t.pc.everywhere} rows={ALWAYS} />
    </Sheet>
  );
}
