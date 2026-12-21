// Administration → Access settings. Security settings (🔒) need system.security (Super Admin);
// password rules and email confirmation are Supabase Auth settings set at deploy time.
import { useEffect, useState } from 'react';
import { getClient, rpc } from '../../access/client';
import { ADMIN_PERMISSIONS } from '../../access/permissions';
import { loadPublicConfig, useCan } from '../../access/session';
import { t } from '../../i18n/en';
import { AdminLayout } from './AdminLayout';
import { useRoles } from './adminApi';
import { Button, Field, Notice, Select, TextInput } from './ui';

const ta = t.access;
interface S {
  registration_mode: 'open' | 'approval' | 'invite_only'; default_role_id: string; guest_access: boolean; session_max_hours: number; idle_timeout_minutes: number;
  mfa_required_roles: string[]; max_failed_logins: number; lockout_minutes: number; inactivity_days: number; invitation_days: number;
  password_min_length: number; password_rule: string; email_verification: boolean;
}

export function AccessSettingsPage() {
  const sec = useCan('system.security');
  const gen = useCan('system.settings');
  const { roles } = useRoles();
  const [s, setS] = useState<S>();
  const [orig, setOrig] = useState<S>();
  const [msg, setMsg] = useState<{ text: string; error?: boolean }>();
  useEffect(() => {
    void (async () => {
      const c = await getClient();
      const { data } = await c.from('access_settings').select('*').single();
      setS(data as S); setOrig(data as S);
    })();
  }, []);
  if (!s || !orig) return <AdminLayout need={['system.settings', 'system.security']} title={ta.sections.settings}><p className="text-muted">{ta.loading}</p></AdminLayout>;

  const num = (k: keyof S, label: string, lock: boolean, min = 0, max = 100000) => (
    <Field label={`${lock ? '🔒 ' : ''}${label}`}>
      <TextInput type="number" min={min} max={max} disabled={lock ? !sec : !gen} value={s[k] as number} onChange={(e) => setS({ ...s, [k]: Number(e.target.value) })} />
    </Field>
  );
  const defaultRoles = roles.filter((r) => !r.permissions.some((p) => (ADMIN_PERMISSIONS as string[]).includes(p)));

  async function save() {
    const keys = (sec ? ['registration_mode', 'guest_access', 'session_max_hours', 'idle_timeout_minutes', 'mfa_required_roles', 'max_failed_logins', 'lockout_minutes'] : [])
      .concat(gen ? ['default_role_id', 'inactivity_days', 'invitation_days'] : []) as (keyof S)[];
    const patch = Object.fromEntries(keys.filter((k) => JSON.stringify(s![k]) !== JSON.stringify(orig![k])).map((k) => [k, s![k]]));
    if (!Object.keys(patch).length) return setMsg({ text: ta.saved });
    const r = await rpc('admin_update_settings', { p: patch });
    setMsg(r.ok ? { text: ta.saved } : { text: r.error ?? ta.error, error: true });
    if (r.ok) { setOrig(s); void loadPublicConfig(); }
  }

  return (
    <AdminLayout need={['system.settings', 'system.security']} title={ta.sections.settings} subtitle={ta.settingsHelp}>
      <div className="grid max-w-3xl gap-x-6 md:grid-cols-2">
        <section>
          <h2 className="mt-2 text-lg font-semibold">{ta.registration}</h2>
          <Field label={`🔒 ${ta.registration}`}>
            <Select label={ta.registration} disabled={!sec} value={s.registration_mode} onChange={(v) => setS({ ...s, registration_mode: v as S['registration_mode'] })} options={Object.entries(ta.regModes) as [string, string][]} />
          </Field>
          <Field label={ta.defaultRole}>
            <Select label={ta.defaultRole} disabled={!gen} value={s.default_role_id} onChange={(v) => setS({ ...s, default_role_id: v })} options={defaultRoles.map((r) => [r.id, r.name] as [string, string])} />
          </Field>
          {num('invitation_days', ta.invitationDays, false, 1, 30)}
          <label className="flex min-h-14 items-center justify-between gap-3">
            <span><span className="block">🔒 {ta.guestAccess}</span><span className="block text-sm text-muted">{ta.guestHelp}</span></span>
            <input type="checkbox" disabled={!sec} checked={s.guest_access} onChange={(e) => setS({ ...s, guest_access: e.target.checked })} className="size-7 shrink-0 accent-[var(--color-accent)]" />
          </label>
          {num('inactivity_days', ta.inactivity, false, 0, 3650)}
        </section>
        <section>
          <h2 className="mt-2 text-lg font-semibold">{t.access.tabs.security}</h2>
          {num('session_max_hours', ta.sessionMax, true, 0, 8760)}
          {num('idle_timeout_minutes', ta.idleTimeout, true, 0, 43200)}
          {num('max_failed_logins', ta.lockout, true, 3, 50)}
          {num('lockout_minutes', ta.lockoutMinutes, true, 1, 1440)}
          <fieldset className="py-2">
            <legend className="mb-1 text-sm font-semibold text-muted">🔒 {ta.mfaRoles}</legend>
            {roles.map((r) => (
              <label key={r.id} className="flex min-h-11 items-center gap-3">
                <input type="checkbox" disabled={!sec} checked={s.mfa_required_roles.includes(r.id)}
                  onChange={(e) => setS({ ...s, mfa_required_roles: e.target.checked ? [...s.mfa_required_roles, r.id] : s.mfa_required_roles.filter((x) => x !== r.id) })}
                  className="size-5 accent-[var(--color-accent)]" />
                {r.name}
              </label>
            ))}
          </fieldset>
        </section>
      </div>
      <section className="mt-4 max-w-3xl rounded-2xl bg-surface p-4">
        <h2 className="font-semibold">{ta.deploySettings}</h2>
        <p className="text-sm">{ta.passwordPolicy(s.password_min_length, ta.passwordRules[s.password_rule] ?? s.password_rule)}</p>
        <p className="text-sm">{ta.emailVerification(s.email_verification)}</p>
        <p className="mt-1 text-sm text-muted">{ta.deployHelp}</p>
      </section>
      <div className="mt-4 max-w-3xl"><Notice msg={msg?.text} kind={msg?.error ? 'error' : 'info'} /></div>
      <Button className="mt-3" onClick={save}>{ta.saveSettings}</Button>
    </AdminLayout>
  );
}
