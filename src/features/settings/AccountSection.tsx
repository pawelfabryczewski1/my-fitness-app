// Top of Settings: who is signed in, links to Account and Administration, or sign in (guests).
import { useNavigate } from 'react-router-dom';
import { hasAdminAccess } from '../../access/permissions';
import { leaveGuest, useAccess, usePermissions } from '../../access/session';
import { t } from '../../i18n/en';
import { Avatar, fullName } from '../admin/ui';

export function AccountSection() {
  const gate = useAccess((s) => s.gate);
  const me = useAccess((s) => s.me);
  const perms = usePermissions();
  const navigate = useNavigate();
  if (gate === 'local') return null;
  if (gate === 'guest') {
    return (
      <section className="mx-4 mb-3 rounded-2xl bg-surface p-4">
        <p className="text-sm text-muted">{t.access.guestBanner}</p>
        <button onClick={leaveGuest} className="mt-2 min-h-12 w-full rounded-xl bg-accent font-semibold text-on-accent">{t.access.signIn}</button>
      </section>
    );
  }
  if (!me) return null;
  return (
    <section className="mx-4 mb-3 overflow-hidden rounded-2xl bg-surface">
      <button data-private onClick={() => navigate('/account')} className="flex min-h-16 w-full items-center gap-3 px-4 py-3 text-left">
        <Avatar src={me.profile.avatar} name={fullName(me.profile)} size={44} />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-lg font-semibold">{fullName(me.profile)}</span>
          <span className="block truncate text-sm text-muted">{me.profile.email} · {me.role.name}</span>
        </span>
        <span aria-hidden className="text-muted">›</span>
      </button>
      {hasAdminAccess((p) => perms.has(p)) && (
        <button onClick={() => navigate('/admin')} className="flex min-h-14 w-full items-center gap-3 border-t border-line px-4 text-left">
          <span className="flex-1"><span className="block font-semibold">{t.access.admin}</span><span className="block text-sm text-muted">{t.access.adminHelp}</span></span>
          <span aria-hidden className="text-muted">›</span>
        </button>
      )}
    </section>
  );
}
