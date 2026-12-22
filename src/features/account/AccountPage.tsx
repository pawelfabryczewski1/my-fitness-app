// Self-service: My profile, Security (password, two-step verification, sessions), Preferences, Privacy.
import { ScrollRow } from '../../ui/ScrollRow';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { getClient, rpc } from '../../access/client';
import { refreshMe, signOut, useAccess, type Preferences } from '../../access/session';
import { isEmail } from '../../access/permissions';
import { t } from '../../i18n/en';
import { shareOrDownload } from '../../ui/shareFile';
import { Avatar, Button, Field, Notice, PageHeader, StatusBadge, TextInput, fullName, when } from '../admin/ui';
import { LegalSheet, MfaEnroll, PasswordFields, confirmPassword, passwordOk } from '../auth/AuthGate';

const ta = t.access;
type Tab = keyof typeof ta.tabs;

export function AccountPage() {
  const me = useAccess((s) => s.me);
  const gate = useAccess((s) => s.gate);
  const navigate = useNavigate();
  const [tab, setTab] = useState<Tab>('profile');
  if (gate !== 'ready' || !me) {
    return <div className="p-6"><h1 className="mb-2 text-2xl font-bold">{ta.account}</h1><p>{ta.guestBanner}</p><Button className="mt-3" onClick={() => navigate('/settings')}>{ta.back}</Button></div>;
  }
  return (
    <div className="h-full overflow-y-auto pb-10">
      <PageHeader title={ta.account} subtitle={ta.accountHelp(me.profile.email)} />
      <ScrollRow role="tablist" label={ta.account} className="pb-1">
        {(Object.keys(ta.tabs) as Tab[]).map((k) => (
          <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)}
            className={`min-h-11 shrink-0 rounded-full px-4 text-sm font-semibold ${tab === k ? 'bg-accent text-on-accent' : 'bg-surface-2'}`}>{ta.tabs[k]}</button>
        ))}
      </ScrollRow>
      <div className="mx-auto max-w-2xl px-4">
        {tab === 'profile' && <ProfileTab />}
        {tab === 'security' && <SecurityTab />}
        {tab === 'preferences' && <PreferencesTab />}
        {tab === 'privacy' && <PrivacyTab />}
      </div>
    </div>
  );
}

/** Shrinks a picture to 256 px WebP (or JPEG) as a data URL. */
async function resizeAvatar(file: File): Promise<string> {
  const bmp = await createImageBitmap(file);
  const s = Math.min(bmp.width, bmp.height);
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  c.getContext('2d')!.drawImage(bmp, (bmp.width - s) / 2, (bmp.height - s) / 2, s, s, 0, 0, 256, 256);
  const webp = c.toDataURL('image/webp', 0.8);
  return webp.startsWith('data:image/webp') ? webp : c.toDataURL('image/jpeg', 0.8);
}

function ProfileTab() {
  const me = useAccess((s) => s.me)!;
  const p = me.profile;
  const [f, setF] = useState({ first: p.first_name, last: p.last_name, display: p.display_name });
  const [msg, setMsg] = useState<{ text: string; error?: boolean }>();
  const [email, setEmail] = useState('');
  const [pw, setPw] = useState('');

  async function save(patch: Record<string, unknown>) {
    const c = await getClient();
    const { error } = await c.from('profiles').update(patch).eq('id', p.id);
    setMsg(error ? { text: ta.error, error: true } : { text: ta.saved });
    if (!error) await refreshMe();
  }
  async function changeEmail() {
    if (!isEmail(email)) return setMsg({ text: 'Enter a valid email address.', error: true });
    const bad = await confirmPassword(pw);
    if (bad) return setMsg({ text: bad, error: true });
    const c = await getClient();
    const { error } = await c.auth.updateUser({ email: email.trim() }, { emailRedirectTo: location.origin + import.meta.env.BASE_URL });
    setMsg(error ? { text: error.message, error: true } : { text: ta.emailSent });
    if (!error) { setEmail(''); setPw(''); }
  }

  return (
    <div className="space-y-4 pt-2">
      <section className="flex items-center gap-4">
        <Avatar src={p.avatar} name={fullName(p)} size={72} />
        <div className="flex flex-wrap gap-2">
          <label className="flex min-h-12 cursor-pointer items-center rounded-xl bg-surface-2 px-4 font-semibold">
            {ta.changePicture}
            <input type="file" accept="image/*" className="hidden" onChange={async (e) => {
              const file = e.target.files?.[0]; e.target.value = '';
              if (file) await save({ avatar: await resizeAvatar(file) });
            }} />
          </label>
          {p.avatar && <Button kind="secondary" onClick={() => save({ avatar: null })}>{ta.removePicture}</Button>}
        </div>
      </section>
      <section>
        <div className="grid grid-cols-2 gap-2">
          <Field label={ta.firstName}><TextInput value={f.first} maxLength={80} onChange={(e) => setF({ ...f, first: e.target.value })} /></Field>
          <Field label={ta.lastName}><TextInput value={f.last} maxLength={80} onChange={(e) => setF({ ...f, last: e.target.value })} /></Field>
        </div>
        <Field label={ta.displayName}><TextInput value={f.display} maxLength={80} onChange={(e) => setF({ ...f, display: e.target.value })} /></Field>
        <Button onClick={() => save({ first_name: f.first.trim(), last_name: f.last.trim(), display_name: f.display.trim() })}>{ta.save}</Button>
      </section>
      <Notice msg={msg?.text} kind={msg?.error ? 'error' : 'info'} />
      <section className="rounded-2xl bg-surface p-4">
        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
          <dt className="text-muted">{ta.email}</dt><dd>{p.email}</dd>
          <dt className="text-muted">{ta.role}</dt><dd>{me.role.name}</dd>
          <dt className="text-muted">{ta.status}</dt><dd><StatusBadge status={p.status} /></dd>
          <dt className="text-muted">{ta.memberSince}</dt><dd>{when(p.created_at)}</dd>
        </dl>
      </section>
      <section>
        <h2 className="text-lg font-semibold">{ta.changeEmail}</h2>
        <p className="text-sm text-muted">{ta.changeEmailHelp}</p>
        <Field label={ta.email}><TextInput type="email" autoCapitalize="none" value={email} onChange={(e) => setEmail(e.target.value)} /></Field>
        <Field label={ta.currentPassword}><TextInput type="password" autoComplete="current-password" value={pw} onChange={(e) => setPw(e.target.value)} /></Field>
        <Button kind="secondary" disabled={!email || !pw} onClick={changeEmail}>{ta.changeEmail}</Button>
      </section>
    </div>
  );
}

interface SessionRow { id: string; created_at: string; last_seen_at: string; user_agent: string | null; current: boolean }

function deviceName(ua: string | null): string {
  if (!ua) return 'Unknown device';
  const os = /iPhone/.test(ua) ? 'iPhone' : /iPad/.test(ua) ? 'iPad' : /Android/.test(ua) ? 'Android' : /Mac OS X/.test(ua) ? 'Mac' : /Windows/.test(ua) ? 'Windows' : /Linux/.test(ua) ? 'Linux' : 'Device';
  const br = /Edg\//.test(ua) ? 'Edge' : /CriOS|Chrome\//.test(ua) ? 'Chrome' : /FxiOS|Firefox\//.test(ua) ? 'Firefox' : /Safari\//.test(ua) ? 'Safari' : 'Browser';
  return `${br} on ${os}`;
}

function SecurityTab() {
  const me = useAccess((s) => s.me)!;
  const [cur, setCur] = useState('');
  const [pw, setPw] = useState('');
  const [pw2, setPw2] = useState('');
  const [msg, setMsg] = useState<{ text: string; error?: boolean }>();
  const [factors, setFactors] = useState<{ id: string; friendly_name?: string; status: string }[]>([]);
  const [enrolling, setEnrolling] = useState(false);
  const [sessions, setSessions] = useState<SessionRow[]>([]);

  async function load() {
    const c = await getClient();
    const { data } = await c.auth.mfa.listFactors();
    setFactors((data?.totp ?? []).filter((f) => f.status === 'verified'));
    const { data: s } = await c.rpc('my_sessions');
    setSessions((s as SessionRow[]) ?? []);
  }
  useEffect(() => { void load(); }, []);

  async function changePassword() {
    if (!passwordOk(pw, pw2)) return;
    const bad = await confirmPassword(cur);
    if (bad) return setMsg({ text: bad, error: true });
    const c = await getClient();
    const { error } = await c.auth.updateUser({ password: pw });
    setMsg(error ? { text: error.message, error: true } : { text: ta.passwordChanged });
    if (!error) { setCur(''); setPw(''); setPw2(''); }
  }

  return (
    <div className="space-y-6 pt-2">
      <section>
        <h2 className="text-lg font-semibold">{ta.changePassword}</h2>
        <input type="email" autoComplete="username" value={me.profile.email} readOnly hidden />
        <Field label={ta.currentPassword}><TextInput type="password" autoComplete="current-password" value={cur} onChange={(e) => setCur(e.target.value)} /></Field>
        <PasswordFields value={pw} onChange={setPw} repeat={pw2} onRepeat={setPw2} />
        <Button disabled={!cur || !passwordOk(pw, pw2)} onClick={changePassword}>{ta.changePassword}</Button>
      </section>
      <Notice msg={msg?.text} kind={msg?.error ? 'error' : 'info'} />

      <section>
        <h2 className="text-lg font-semibold">{ta.mfa}: {factors.length ? ta.mfaOn : ta.mfaOff}</h2>
        {me.mfa_required && <p className="text-sm text-muted">{ta.mfaRequiredNote}</p>}
        {enrolling ? <MfaEnroll onDone={() => { setEnrolling(false); void load(); void refreshMe(); }} onCancel={() => setEnrolling(false)} />
          : factors.length === 0 ? <Button className="mt-2" onClick={() => setEnrolling(true)}>{ta.mfaTurnOn}</Button>
          : !me.mfa_required && factors.map((f) => (
            <Button key={f.id} kind="secondary" className="mt-2" onClick={async () => {
              const c = await getClient();
              const { error } = await c.auth.mfa.unenroll({ factorId: f.id });
              setMsg(error ? { text: error.message, error: true } : undefined);
              void load();
            }}>{ta.mfaTurnOff} ({f.friendly_name ?? 'TOTP'})</Button>
          ))}
      </section>

      <section>
        <h2 className="text-lg font-semibold">{ta.sessions}</h2>
        <ul>
          {sessions.map((s) => (
            <li key={s.id} className="flex min-h-14 items-center gap-3 border-b border-line">
              <span className="flex-1">
                <span className="block">{deviceName(s.user_agent)} {s.current && <span className="ml-1 rounded-full bg-done px-2 text-xs font-semibold text-on-done">{ta.thisDevice}</span>}</span>
                <span className="block text-sm text-muted">{ta.lastSeen(when(s.last_seen_at, true))}</span>
              </span>
              {!s.current && <button className="min-h-11 px-3 text-danger" onClick={async () => { await rpc('revoke_my_sessions', { p_session: s.id }); void load(); }}>{ta.signOutDevice}</button>}
            </li>
          ))}
        </ul>
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          <Button kind="secondary" onClick={async () => {
            const r = await rpc<{ ok: boolean; revoked?: number }>('revoke_my_sessions', { p_session: null });
            setMsg({ text: r.ok ? ta.signedOutOthers(r.revoked ?? 0) : ta.error, error: !r.ok });
            void load();
          }}>{ta.signOutOthers}</Button>
          <Button kind="danger" onClick={() => void signOut()}>{ta.signOut}</Button>
        </div>
      </section>
    </div>
  );
}

function PreferencesTab() {
  const me = useAccess((s) => s.me)!;
  const [prefs, setPrefs] = useState<Preferences>(me.preferences ?? { language: 'en', notifications: { product: false, security: true, reminders: true }, app: {} });
  const [msg, setMsg] = useState<string>();
  const navigate = useNavigate();
  async function save(next: Preferences) {
    setPrefs(next);
    const c = await getClient();
    const { error } = await c.from('user_preferences').upsert({ user_id: me.profile.id, language: next.language, notifications: next.notifications, updated_at: new Date().toISOString() });
    setMsg(error ? ta.error : ta.saved);
  }
  return (
    <div className="space-y-4 pt-2">
      <p className="text-sm text-muted">{ta.appPrefs}</p>
      <Button kind="secondary" onClick={() => navigate('/settings')}>{t.tabs.settings} ›</Button>
      <Field label={ta.language}>
        <select value={prefs.language} onChange={(e) => save({ ...prefs, language: e.target.value as 'en' })} className="h-12 w-full rounded-xl border border-line bg-surface px-3">
          <option value="en">{ta.languages.en}</option>
          <option value="pl" disabled>{ta.languages.pl}</option>
        </select>
      </Field>
      <section>
        <h2 className="text-lg font-semibold">{ta.notifications}</h2>
        {(Object.keys(ta.notif) as (keyof typeof ta.notif)[]).map((k) => (
          <label key={k} className="flex min-h-14 items-center justify-between gap-3 border-b border-line">
            <span>{ta.notif[k]}</span>
            <input type="checkbox" checked={!!prefs.notifications[k]} onChange={(e) => save({ ...prefs, notifications: { ...prefs.notifications, [k]: e.target.checked } })} className="size-7 shrink-0 accent-[var(--color-accent)]" />
          </label>
        ))}
      </section>
      <Notice msg={msg} />
    </div>
  );
}

interface PrivacyRequest { id: string; kind: 'export' | 'delete'; status: string; created_at: string }

function PrivacyTab() {
  const me = useAccess((s) => s.me)!;
  const [requests, setRequests] = useState<PrivacyRequest[]>([]);
  const [note, setNote] = useState('');
  const [msg, setMsg] = useState<string>();
  const [legal, setLegal] = useState<'privacy' | 'terms'>();
  async function load() {
    const c = await getClient();
    const { data } = await c.from('privacy_requests').select('id, kind, status, created_at').eq('user_id', me.profile.id).order('created_at', { ascending: false });
    setRequests((data as PrivacyRequest[]) ?? []);
  }
  useEffect(() => { void load(); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const openDelete = requests.find((r) => r.kind === 'delete' && r.status === 'open');
  return (
    <div className="space-y-5 pt-2">
      <section>
        <p className="leading-relaxed">{ta.privacyText}</p>
        <div className="mt-2 flex gap-4">
          <button className="text-accent underline" onClick={() => setLegal('privacy')}>{ta.readPrivacy}</button>
          <button className="text-accent underline" onClick={() => setLegal('terms')}>{ta.readTerms}</button>
        </div>
      </section>
      <section>
        <h2 className="text-lg font-semibold">{ta.exportData}</h2>
        <p className="text-sm text-muted">{ta.exportHelp}</p>
        <Button className="mt-2" onClick={async () => {
          const data = await rpc('export_my_data');
          if (data) await shareOrDownload(data, `levelapp-my-data-${new Date().toISOString().slice(0, 10)}.json`);
        }}>{ta.exportData}</Button>
      </section>
      <section>
        <h2 className="text-lg font-semibold">{ta.deleteRequest}</h2>
        <p className="text-sm text-muted">{ta.deleteHelp}</p>
        {openDelete ? (
          <>
            <Notice msg={ta.deleteRequested} />
            <Button kind="secondary" className="mt-2" onClick={async () => { await rpc('cancel_privacy_request', { p_id: openDelete.id }); void load(); }}>{ta.cancelRequest}</Button>
          </>
        ) : (
          <>
            <Field label={ta.deleteNote}><TextInput value={note} maxLength={500} onChange={(e) => setNote(e.target.value)} /></Field>
            <Button kind="danger" onClick={async () => {
              const r = await rpc('request_privacy', { p_kind: 'delete', p_note: note || null });
              setMsg(r.ok ? ta.deleteRequested : ta.error);
              void load();
            }}>{ta.deleteRequest}</Button>
          </>
        )}
        <Notice msg={msg} />
      </section>
      {legal && <LegalSheet which={legal} onClose={() => setLegal(undefined)} />}
    </div>
  );
}
