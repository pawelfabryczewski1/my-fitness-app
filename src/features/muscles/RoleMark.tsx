import type { Role } from '../../domain/muscles/taxonomy';
import { STRIPES } from './fills';
import { t } from '../../i18n/en';

/** Main = filled square, helper = striped one, beside its name. */
export function RoleMark({ role, label = t.muscles.roles[role] }: { role: Role; label?: string }) {
  return (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap text-[13px] font-semibold">
      <span aria-hidden className="size-3 shrink-0 rounded-[3px]"
        style={{ background: role === 'primary' ? 'var(--color-accent)' : STRIPES }} />
      {label}
    </span>
  );
}
