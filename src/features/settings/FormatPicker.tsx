import type { FileFormat } from '../../data/tableTransfer';
import { t } from '../../i18n/en';

/** Excel / CSV / JSON choice for exports. Imports detect the format by themselves. */
export function FormatPicker({ value, onChange }: { value: FileFormat; onChange: (f: FileFormat) => void }) {
  return (
    <div className="mt-3">
      <div className="mb-1 text-sm text-muted">{t.fileFormat.label}</div>
      <div className="grid grid-cols-3 gap-1 rounded-xl bg-surface-2 p-1" role="radiogroup" aria-label={t.fileFormat.label}>
        {(['xlsx', 'csv', 'json'] as const).map((f) => (
          <button key={f} role="radio" aria-checked={value === f} onClick={() => onChange(f)}
            className={`min-h-11 rounded-lg font-semibold ${value === f ? 'bg-accent text-on-accent' : 'text-muted'}`}>
            {t.fileFormat[f]}
          </button>
        ))}
      </div>
      <p className="mt-1 text-xs text-muted">{t.fileFormat.hint[value]}</p>
    </div>
  );
}
