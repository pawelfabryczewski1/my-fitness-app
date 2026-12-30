// Shown instead of the app until the user is signed in (when this build has accounts).
// Sign in, register, forgot password, set password (invitation / reset links), two-step
// verification, waiting for approval, suspended. Without accounts it renders the app directly.
import { lazy, Suspense, useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { accessCall, appUrl, getClient, rpc } from '../../access/client';
import { clearFlow, continueAsGuest, loadPublicConfig, refreshMe, signIn, signOut, useAccess, useAccessGate } from '../../access/session';
import { useSync } from '../../data/sync/sync';
import { isEmail, passwordProblems } from '../../access/permissions';
import { LogoLockup } from '../../brand/Logo';
import { t } from '../../i18n/en';
import { Button, Field, Notice, TextInput } from '../admin/ui';
import { Sheet } from '../../ui/Sheet';
import { useTvInvite } from '../../tv/invite';

const SafariHint = lazy(() => import('../tv/TvInvite').then((m) => ({ default: m.SafariHint })));

const ta = t.access;

export function AuthGate({ children }: { children: ReactNode }) {
  const gate = useAccessGate();
  const first = useSync((s) => s.first);
  const invited = useTvInvite((s) => s.code);
  const fetching = gate === 'ready' && first;
  if (!fetching && (gate === 'local' || gate === 'ready' || gate === 'guest')) return <>{children}</>;
  return (
    <div className="pt-safe pb-safe h-full overflow-y-auto">
      <div className="mx-auto flex min-h-full w-full max-w-md flex-col justify-center px-5 py-8">
        <div className="mb-6 flex justify-center"><LogoLockup height={36} /></div>
        {fetching && <p className="text-center text-muted" role="status">{t.sync.first}</p>}
        {gate === 'loading' && <p className="text-center text-muted" role="status">{ta.loading}</p>}
        {gate === 'signedOut' && invited && <Suspense><SafariHint code={invited} /></Suspense>}
        {gate === 'signedOut' && <SignedOut />}
        {gate === 'setPassword' && <SetPassword />}
        {gate === 'mfa' && <MfaChallenge />}
        {gate === 'mfaEnroll' && <MfaEnroll required onDone={() => void refreshMe()} />}
        {gate === 'pending' && <Waiting />}
        {gate === 'blocked' && <Blocked />}
      </div>
    </div>
  );
}

function Card({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="rounded-3xl bg-surface p-5">
      <h1 className="mb-3 text-2xl font-bold">{title}</h1>
      {children}
    </section>
  );
}

function SignedOut() {
  const [view, setView] = useState<'signin' | 'register' | 'forgot' | { sent: string }>('signin');
  const config = useAccess((s) => s.config);
  const linkError = useAccess((s) => s.linkError);
  useEffect(() => { void loadPublicConfig().catch(() => undefined); }, []);
  if (typeof view === 'object') {
    return <Card title={ta.checkEmailTitle}><p>{ta.checkEmailBody(view.sent)}</p><Button kind="secondary" className="mt-4 w-full" onClick={() => setView('signin')}>{ta.back}</Button></Card>;
  }
  if (view === 'register') return <Register onSent={(e) => setView({ sent: e })} onBack={() => setView('signin')} />;
  if (view === 'forgot') return <Forgot onSent={(e) => setView({ sent: e })} onBack={() => setView('signin')} />;
  return (
    <>
      {linkError && <div className="mb-3"><Notice kind="error" msg={ta.linkFailed(linkError)} /></div>}
      <SignIn />
      <div className="mt-4 grid gap-2">
        <button onClick={() => setView('forgot')} className="min-h-12 text-accent">{ta.forgot}</button>
        {config && config.registration_mode !== 'invite_only' && <Button kind="secondary" onClick={() => setView('register')}>{ta.register}</Button>}
        {config?.guest_access && <button onClick={continueAsGuest} className="min-h-12 text-muted underline">{ta.guest}</button>}
      </div>
    </>
  );
}

function SignIn() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string>();
  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!isEmail(email)) return setErr('Enter a valid email address.');
    setBusy(true); setErr(undefined);
    const r = await signIn(email.trim(), password);
    setBusy(false);
    if (r.error) { setErr(r.error); setPassword(''); }
  }
  return (
    <Card title={ta.signInTitle}>
      <form onSubmit={submit} noValidate>
        <Field label={ta.email}><TextInput type="email" autoComplete="username" inputMode="email" autoCapitalize="none" value={email} onChange={(e) => setEmail(e.target.value)} required /></Field>
        <Field label={ta.password}><TextInput type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required /></Field>
        <Notice kind="error" msg={err} />
        <Button type="submit" disabled={busy} className="mt-3 w-full">{busy ? ta.signingIn : ta.signIn}</Button>
      </form>
    </Card>
  );
}

export function PasswordFields({ value, onChange, repeat, onRepeat, label = ta.newPassword }: { value: string; onChange: (v: string) => void; repeat: string; onRepeat: (v: string) => void; label?: string }) {
  const config = useAccess((s) => s.config);
  const problems = passwordProblems(value, config?.password_min_length ?? 10, config?.password_rule ?? 'lower_upper_digits');
  return (
    <>
      <Field label={label} hint={value ? (problems.length ? ta.passwordNeeds(problems) : `✓ ${ta.passwordStrong}`) : ta.passwordNeeds(passwordProblems('', config?.password_min_length ?? 10, config?.password_rule ?? 'lower_upper_digits'))}>
        <TextInput type="password" autoComplete="new-password" value={value} onChange={(e) => onChange(e.target.value)} />
      </Field>
      <Field label={ta.repeatPassword} hint={repeat && repeat !== value ? ta.passwordsDiffer : undefined}>
        <TextInput type="password" autoComplete="new-password" value={repeat} onChange={(e) => onRepeat(e.target.value)} />
      </Field>
    </>
  );
}
export function passwordOk(pw: string, repeat: string) {
  const c = useAccess.getState().config;
  return pw === repeat && passwordProblems(pw, c?.password_min_length ?? 10, c?.password_rule ?? 'lower_upper_digits').length === 0;
}

function Register({ onSent, onBack }: { onSent: (email: string) => void; onBack: () => void }) {
  const config = useAccess((s) => s.config);
  const [f, setF] = useState({ first: '', last: '', email: '', pw: '', pw2: '', terms: false, privacy: false });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string>();
  const [legal, setLegal] = useState<'terms' | 'privacy'>();
  const ready = f.first.trim() && isEmail(f.email) && passwordOk(f.pw, f.pw2) && f.terms && f.privacy;
  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!ready) return;
    setBusy(true); setErr(undefined);
    const c = await getClient();
    // The role is never sent: the server gives the default role (never an administrative one).
    const { error } = await c.auth.signUp({
      email: f.email.trim(), password: f.pw,
      options: { emailRedirectTo: appUrl(), data: { first_name: f.first.trim(), last_name: f.last.trim(), terms_accepted: true, privacy_accepted: true } },
    });
    setBusy(false);
    if (error) return setErr(error.message);
    onSent(f.email.trim());
  }
  return (
    <Card title={ta.registerTitle}>
      {config?.registration_mode === 'approval' && <p className="mb-2 text-sm text-muted">{ta.registerApproval}</p>}
      <form onSubmit={submit} noValidate>
        <div className="grid grid-cols-2 gap-2">
          <Field label={ta.firstName}><TextInput autoComplete="given-name" value={f.first} onChange={(e) => setF({ ...f, first: e.target.value })} maxLength={80} /></Field>
          <Field label={ta.lastName}><TextInput autoComplete="family-name" value={f.last} onChange={(e) => setF({ ...f, last: e.target.value })} maxLength={80} /></Field>
        </div>
        <Field label={ta.email}><TextInput type="email" autoComplete="email" autoCapitalize="none" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></Field>
        <PasswordFields value={f.pw} onChange={(pw) => setF({ ...f, pw })} repeat={f.pw2} onRepeat={(pw2) => setF({ ...f, pw2 })} label={ta.password} />
        <Check checked={f.terms} onChange={(terms) => setF({ ...f, terms })} label={ta.acceptTerms} onRead={() => setLegal('terms')} readLabel={ta.readTerms} />
        <Check checked={f.privacy} onChange={(privacy) => setF({ ...f, privacy })} label={ta.acceptPrivacy} onRead={() => setLegal('privacy')} readLabel={ta.readPrivacy} />
        <Notice kind="error" msg={err} />
        <Button type="submit" disabled={!ready || busy} className="mt-3 w-full">{ta.createAccount}</Button>
      </form>
      <button onClick={onBack} className="mt-3 min-h-12 w-full text-accent">{ta.haveAccount}</button>
      {legal && <LegalSheet which={legal} onClose={() => setLegal(undefined)} />}
    </Card>
  );
}

function Check({ checked, onChange, label, onRead, readLabel }: { checked: boolean; onChange: (v: boolean) => void; label: string; onRead: () => void; readLabel: string }) {
  return (
    <div className="flex min-h-12 items-center gap-3">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} aria-label={label} className="size-6 shrink-0 accent-[var(--color-accent)]" />
      <span className="flex-1">{label}</span>
      <button type="button" onClick={onRead} className="text-sm text-accent underline">{readLabel}</button>
    </div>
  );
}

export function LegalSheet({ which, onClose }: { which: 'terms' | 'privacy'; onClose: () => void }) {
  return (
    <Sheet title={which === 'terms' ? ta.readTerms : ta.readPrivacy} onClose={onClose}>
      <p className="pb-4 leading-relaxed">{which === 'terms' ? ta.termsText : ta.privacyText}</p>
      <Button kind="secondary" className="mb-4 w-full" onClick={onClose}>{ta.back}</Button>
    </Sheet>
  );
}

function Forgot({ onSent, onBack }: { onSent: (email: string) => void; onBack: () => void }) {
  const [email, setEmail] = useState('');
  const [err, setErr] = useState<string>();
  const [busy, setBusy] = useState(false);
  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!isEmail(email)) return setErr('Enter a valid email address.');
    setBusy(true);
    const c = await getClient();
    const { error } = await c.auth.resetPasswordForEmail(email.trim(), { redirectTo: appUrl() });
    setBusy(false);
    // Same answer whether or not the address has an account.
    if (error && error.status === 429) return setErr('Too many attempts. Wait a few minutes and try again.');
    onSent(email.trim());
  }
  return (
    <Card title={ta.resetTitle}>
      <p className="mb-2 text-sm text-muted">{ta.resetHelp}</p>
      <form onSubmit={submit} noValidate>
        <Field label={ta.email}><TextInput type="email" autoComplete="username" autoCapitalize="none" value={email} onChange={(e) => setEmail(e.target.value)} /></Field>
        <Notice kind="error" msg={err} />
        <Button type="submit" disabled={busy} className="mt-3 w-full">{ta.sendLink}</Button>
      </form>
      <button onClick={onBack} className="mt-3 min-h-12 w-full text-accent">{ta.back}</button>
    </Card>
  );
}

function SetPassword() {
  const me = useAccess((s) => s.me);
  const flow = useAccess((s) => s.flow);
  const [pw, setPw] = useState('');
  const [pw2, setPw2] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string>();
  const invite = me?.profile.status === 'pending' && me.profile.pending_reason === 'invitation';
  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!passwordOk(pw, pw2)) return;
    setBusy(true); setErr(undefined);
    const c = await getClient();
    const { error } = await c.auth.updateUser({ password: pw });
    if (error) { setBusy(false); return setErr(error.message); }
    if (invite) {
      const r = await rpc('complete_invitation');
      if (!r.ok) { setBusy(false); return setErr(r.error); }
    }
    clearFlow();
    await refreshMe();
    setBusy(false);
  }
  return (
    <Card title={ta.setPasswordTitle}>
      <p className="mb-2 text-muted">{invite || flow === 'invite' ? ta.setPasswordInvite(me?.profile.first_name ?? '') : ta.setPasswordRecovery}</p>
      {me && <p className="mb-2 text-sm text-muted">{me.profile.email}</p>}
      <form onSubmit={submit} noValidate>
        <input type="email" autoComplete="username" value={me?.profile.email ?? ''} readOnly hidden />
        <PasswordFields value={pw} onChange={setPw} repeat={pw2} onRepeat={setPw2} />
        <Notice kind="error" msg={err} />
        <Button type="submit" disabled={busy || !passwordOk(pw, pw2)} className="mt-3 w-full">{ta.savePassword}</Button>
      </form>
      <button onClick={() => void signOut()} className="mt-3 min-h-12 w-full text-muted">{ta.signOut}</button>
    </Card>
  );
}

function MfaChallenge() {
  const [code, setCode] = useState('');
  const [err, setErr] = useState<string>();
  const [busy, setBusy] = useState(false);
  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true); setErr(undefined);
    const c = await getClient();
    const { data } = await c.auth.mfa.listFactors();
    const factor = data?.totp.find((f) => f.status === 'verified');
    if (!factor) { setBusy(false); return setErr(ta.error); }
    const { error } = await c.auth.mfa.challengeAndVerify({ factorId: factor.id, code: code.trim() });
    setBusy(false);
    if (error) return setErr(error.message);
    await refreshMe();
  }
  return (
    <Card title={ta.mfaTitle}>
      <p className="mb-2 text-muted">{ta.mfaHelp}</p>
      <form onSubmit={submit}>
        <Field label={ta.mfaCode}><TextInput inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]*" maxLength={6} value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))} /></Field>
        <Notice kind="error" msg={err} />
        <Button type="submit" disabled={busy || code.length !== 6} className="mt-3 w-full">{ta.verify}</Button>
      </form>
      <button onClick={() => void signOut()} className="mt-3 min-h-12 w-full text-muted">{ta.signOut}</button>
    </Card>
  );
}

/** Enrol a TOTP authenticator (Supabase Auth MFA). Used at sign-in when required, and in Account → Security. */
export function MfaEnroll({ required, onDone, onCancel }: { required?: boolean; onDone: () => void; onCancel?: () => void }) {
  const [factor, setFactor] = useState<{ id: string; qr: string; secret: string }>();
  const [code, setCode] = useState('');
  const [err, setErr] = useState<string>();
  useEffect(() => {
    let live = true;
    void (async () => {
      const c = await getClient();
      // Remove half-finished factors from earlier tries, then start a new one.
      const { data: list } = await c.auth.mfa.listFactors();
      for (const f of list?.all ?? []) if (f.status !== 'verified') await c.auth.mfa.unenroll({ factorId: f.id });
      const { data, error } = await c.auth.mfa.enroll({ factorType: 'totp', friendlyName: `LevelApp ${new Date().toISOString().slice(0, 10)}` });
      if (!live) return;
      if (error || !data) return setErr(error?.message ?? ta.error);
      setFactor({ id: data.id, qr: data.totp.qr_code, secret: data.totp.secret });
    })();
    return () => { live = false; };
  }, []);
  async function verify(e: FormEvent) {
    e.preventDefault();
    if (!factor) return;
    const c = await getClient();
    const { error } = await c.auth.mfa.challengeAndVerify({ factorId: factor.id, code: code.trim() });
    if (error) return setErr(error.message);
    onDone();
  }
  const body = (
    <>
      <p className="mb-3 text-muted">{ta.mfaEnrollRequired}</p>
      {factor && <img src={factor.qr} alt="QR code" className="mx-auto size-48 rounded-xl bg-white p-2" />}
      {factor && <p className="mt-2 break-all text-center text-xs text-muted">{ta.mfaSecret(factor.secret)}</p>}
      <form onSubmit={verify}>
        <Field label={ta.mfaCode}><TextInput inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))} /></Field>
        <Notice kind="error" msg={err} />
        <Button type="submit" disabled={!factor || code.length !== 6} className="mt-3 w-full">{ta.verify}</Button>
      </form>
      {required ? <button onClick={() => void signOut()} className="mt-3 min-h-12 w-full text-muted">{ta.signOut}</button>
        : onCancel && <button onClick={onCancel} className="mt-3 min-h-12 w-full text-muted">{ta.cancel}</button>}
    </>
  );
  return required ? <Card title={ta.mfaEnrollTitle}>{body}</Card> : <div>{body}</div>;
}

function Waiting() {
  return (
    <Card title={ta.pendingTitle}>
      <p>{ta.pendingBody}</p>
      <div className="mt-4 grid gap-2">
        <Button onClick={() => void refreshMe()}>{ta.checkAgain}</Button>
        <Button kind="secondary" onClick={() => void signOut()}>{ta.signOut}</Button>
      </div>
    </Card>
  );
}

function Blocked() {
  const me = useAccess((s) => s.me);
  const status = me?.profile.status === 'inactive' ? 'inactive' : 'suspended';
  return (
    <Card title={ta.blockedTitle[status]}>
      {me?.profile.status_reason && <p className="mb-2">{me.profile.status_reason}</p>}
      <p className="text-muted">{ta.blockedBody}</p>
      <Button kind="secondary" className="mt-4 w-full" onClick={() => void signOut()}>{ta.signOut}</Button>
    </Card>
  );
}

/** Re-check the password before a sensitive change (password, email). */
export async function confirmPassword(password: string): Promise<string | null> {
  const r = await accessCall({ action: 'check_password', password });
  return r.ok ? null : r.error ?? ta.error;
}
