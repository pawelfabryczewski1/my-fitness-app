import { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useSettings } from '../../data/hooks';
import {
  askGemini, coachChatConfigured, coachServerStatus, copyToChatText, loadChat, saveChat, saveCoachProfile, CoachChatError, type ChatMessage,
} from '../../data/coachRepo';
import { parsePlan } from '../../domain/coach/plan';
import { defaultProfile, type CoachPlan, type CoachProfile } from '../../domain/coach/types';
import { needsDoctor } from '../../domain/coach/safety';
import { Chip } from '../../ui/Chip';
import { AreaView, RecoveryView } from './AreaViews';
import { CoachHome, CreateView } from './CreateView';
import type { CoachView } from './coachStore';
import { FindView, NextView } from './FindView';
import { GoalView } from './GoalView';
import { ChatPlan } from './PlanView';
import { ProfileForm } from './ProfileForm';
import { SafetyCard } from './SafetyCard';
import { PrivateScreen } from '../tv/Mirroring';
import { WeekView } from './WeekView';
import { t } from '../../i18n/en';
import { Loading } from '../../ui/Loading';
import { useFlushOnLeave } from '../../ui/useFlushOnLeave';
import { tour } from '../../ui/tour';

const tc = t.coach;
type Tab = 'plan' | 'chat' | 'profile';

const VIEWS = Object.keys(tc.views) as CoachView[];

export function CoachPage() {
  const settings = useSettings();
  // Each coach screen has its own address, so Back works and other screens can link to it.
  const [params, setParams] = useSearchParams();
  const view = VIEWS.find((v) => v === params.get('do'));
  const [tab, setTab] = useState<Tab>(() => (params.get('tab') === 'profile' ? 'profile' : view ? 'plan' : (localStorage.getItem('coach-tab') === 'chat' ? 'chat' : 'plan')));
  const [profile, setProfile] = useState<CoachProfile | null>(null);
  useEffect(() => { if (settings && !profile) setProfile(settings.coach ?? defaultProfile()); }, [settings, profile]);
  // Autosave the profile 400 ms after the last change, or at once when you leave.
  const pending = useRef<CoachProfile | null>(null);
  const timer = useRef<number | undefined>(undefined);
  const flush = () => { window.clearTimeout(timer.current); if (pending.current) void saveCoachProfile(pending.current); pending.current = null; };
  useFlushOnLeave(flush);
  const change = (p: CoachProfile) => {
    setProfile(p);
    pending.current = p;
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(flush, 400);
  };
  // A link to the profile from another screen, also while the coach is open.
  const wantsProfile = params.get('tab') === 'profile';
  useEffect(() => { if (wantsProfile) { setTab('profile'); setParams({}, { replace: true }); } }, [wantsProfile, setParams]);
  const go = (x: Tab) => { setTab(x); if (x !== 'profile') localStorage.setItem('coach-tab', x); if (view) setParams({}); };
  if (!profile) return <Loading />;

  const red = needsDoctor(profile);
  const props = { profile, onProfile: change, openProfile: () => go('profile') };
  return (
    <div className="flex h-full flex-col">
      <header className="pt-safe border-b border-line px-4 pb-3">
        <div className="flex gap-2">
          {(['plan', 'chat', 'profile'] as Tab[]).map((x) => <Chip key={x} {...(x === 'profile' ? tour('coach.profile') : x === 'plan' && tour('coach.tab-plan'))} active={tab === x} onClick={() => go(x)}>{tc.sections[x]}</Chip>)}
        </div>
      </header>
      <div key={`${tab}-${view}`} className="flex-1 overflow-y-auto">
        {tab === 'profile' && <PrivateScreen><ProfileForm profile={profile} onChange={change} /></PrivateScreen>}
        {red && tab === 'chat' && <SafetyCard onChange={() => go('profile')} className="mx-4 mt-4" />}
        {tab === 'chat' && <ChatTab profile={profile} setProfile={change} />}
        {tab === 'plan' && !view && (red ? <SafetyCard onChange={() => go('profile')} className="m-4" /> : <CoachHome {...props} />)}
        {tab === 'plan' && view && (
          <div className="space-y-4 px-4 pt-1 pb-6">
            <div className="flex min-h-12 items-center gap-1">
              <Link to="/coach" className="-ml-2 flex min-h-12 shrink-0 items-center px-2 text-lg text-accent">‹ {tc.back}</Link>
              <h1 className="min-w-0 flex-1 text-right text-lg font-bold leading-tight">{tc.views[view].title}</h1>
            </div>
            {red && <SafetyCard onChange={() => go('profile')} />}
            {!red && <>
            {view === 'create' && <CreateView {...props} />}
            {view === 'find' && <FindView {...props} />}
            {view === 'plan' && <WeekView {...props} />}
            {view === 'next' && <NextView {...props} />}
            {view === 'goal' && <GoalView {...props} />}
            {view === 'muscle' && <AreaView {...props} />}
            {view === 'recovery' && <RecoveryView {...props} />}
            </>}
          </div>
        )}
      </div>
    </div>
  );
}

// ---------- AI: copy to chat, paste back, Gemini ----------

function ChatTab({ profile, setProfile }: { profile: CoachProfile; setProfile: (p: CoachProfile) => void }) {
  const [question, setQuestion] = useState('');
  const [json, setJson] = useState(true);
  const [copyState, setCopyState] = useState<'idle' | 'copied' | 'failed'>('idle');
  const [fallback, setFallback] = useState('');
  const [pasted, setPasted] = useState('');
  const [pastedPlan, setPastedPlan] = useState<CoachPlan | null | 'bad'>(null);

  async function copy() {
    const text = await copyToChatText(question, json ? 'json' : 'text');
    try { await navigator.clipboard.writeText(text); setCopyState('copied'); setFallback(''); } catch { setCopyState('failed'); setFallback(text); }
  }

  return (
    <div className="space-y-4 px-4 py-4">
      <GeminiChat profile={profile} setProfile={setProfile} />

      <section className="space-y-3 rounded-2xl border border-line bg-surface p-4">
        <h2 className="text-lg font-bold">{tc.copyTitle}</h2>
        <p className="text-[15px] text-muted">{tc.copyHelp}</p>
        <textarea rows={2} className="w-full rounded-xl border border-line bg-bg p-3 text-[17px]" placeholder={tc.questionPlaceholder} value={question} onChange={(e) => setQuestion(e.target.value)} />
        <label className="flex min-h-11 items-center gap-3"><input type="checkbox" className="h-5 w-5" checked={json} onChange={(e) => setJson(e.target.checked)} /><span>{tc.wantPlan}</span></label>
        <button onClick={copy} className="min-h-14 w-full rounded-2xl bg-accent text-lg font-bold text-on-accent">{tc.copy}</button>
        {copyState === 'copied' && <p role="status" className="text-done">{tc.copied}</p>}
        {copyState === 'failed' && (<><p role="status" className="text-danger">{tc.copyFailed}</p><textarea readOnly rows={6} className="w-full rounded-xl border border-line bg-bg p-2 font-mono text-xs" value={fallback} /></>)}
        <div className="grid grid-cols-2 gap-2">
          <a href="https://claude.ai/new" target="_blank" rel="noreferrer" className="flex min-h-12 items-center justify-center rounded-2xl bg-surface-2 font-semibold">{tc.openClaude} ↗</a>
          <a href="https://chatgpt.com/" target="_blank" rel="noreferrer" className="flex min-h-12 items-center justify-center rounded-2xl bg-surface-2 font-semibold">{tc.openChatGpt} ↗</a>
        </div>
      </section>

      <section className="space-y-3 rounded-2xl border border-line bg-surface p-4">
        <h2 className="text-lg font-bold">{tc.pasteTitle}</h2>
        <p className="text-[15px] text-muted">{tc.pasteHelp}</p>
        <textarea rows={4} className="w-full rounded-xl border border-line bg-bg p-3 font-mono text-sm" placeholder={tc.pastePlaceholder} value={pasted} onChange={(e) => setPasted(e.target.value)} />
        <button onClick={() => setPastedPlan(parsePlan(pasted) ?? 'bad')} className="min-h-12 w-full rounded-2xl border border-accent font-semibold text-accent">{tc.readPlan}</button>
        {pastedPlan === 'bad' && <p role="alert" className="text-danger">{tc.notAPlan}</p>}
      </section>
      {pastedPlan && pastedPlan !== 'bad' && <ChatPlan key={pasted.length} plan={pastedPlan} />}
    </div>
  );
}

function GeminiChat({ profile, setProfile }: { profile: CoachProfile; setProfile: (p: CoachProfile) => void }) {
  const [status, setStatus] = useState<{ available: boolean; perDevice: number; needsCode: boolean } | null | 'loading'>('loading');
  const [chat, setChat] = useState<ChatMessage[]>(() => loadChat());
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [remaining, setRemaining] = useState<number | null>(null);
  const [shown, setShown] = useState<string | null>(null);
  useEffect(() => { void coachServerStatus().then(setStatus); }, []);

  if (!coachChatConfigured() || status === null || (status !== 'loading' && !status.available)) {
    return <section className="rounded-2xl border border-line bg-surface p-4"><h2 className="text-lg font-bold">{tc.geminiTitle}</h2><p className="mt-1 text-[15px] text-muted">{tc.geminiOff}</p></section>;
  }
  if (status === 'loading') return null;
  if (!profile.geminiAcceptedAt) {
    return (
      <section className="space-y-3 rounded-2xl border border-line bg-surface p-4">
        <h2 className="text-lg font-bold">{tc.geminiTitle}</h2>
        <p className="text-[15px]">{tc.geminiNotice}</p>
        <button onClick={() => setProfile({ ...profile, geminiAcceptedAt: Date.now() })} className="min-h-12 w-full rounded-2xl bg-accent font-bold text-on-accent">{tc.geminiAccept}</button>
      </section>
    );
  }

  async function send(mode: 'text' | 'json') {
    const text = input.trim() || (mode === 'json' ? 'Turn that into a plan I can import.' : '');
    if (!text || busy) return;
    const next = [...chat, { id: crypto.randomUUID(), role: 'user' as const, text, at: Date.now() }];
    setChat(next); saveChat(next); setInput(''); setBusy(true); setError('');
    try {
      const r = await askGemini(next, mode);
      const plan = mode === 'json' || r.text.trimStart().startsWith('{') ? parsePlan(r.text) : null;
      const done = [...next, { id: crypto.randomUUID(), role: 'model' as const, text: r.text, at: Date.now(), plan }];
      setChat(done); saveChat(done); setRemaining(r.remaining);
      if (plan) setShown(done[done.length - 1].id);
    } catch (e) {
      setError(e instanceof CoachChatError ? e.message : String(e));
    } finally { setBusy(false); }
  }

  return (
    <section className="space-y-3 rounded-2xl border border-line bg-surface p-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-bold">{tc.geminiTitle}</h2>
        {chat.length > 0 && <button onClick={() => { setChat([]); saveChat([]); }} className="min-h-11 text-sm text-muted">{tc.clearChat}</button>}
      </div>
      <ul className="space-y-2">
        {chat.map((m) => (
          <li key={m.id} className={`rounded-xl p-3 text-[15px] ${m.role === 'user' ? 'ml-8 bg-surface-2' : 'mr-4 border border-line'}`}>
            <div className="text-xs font-semibold uppercase text-muted">{m.role === 'user' ? tc.you : tc.coach}</div>
            {m.plan ? (
              shown === m.id ? <div className="mt-2"><ChatPlan plan={m.plan} /></div>
                : <><p className="whitespace-pre-line">{m.plan.summary}</p><button onClick={() => setShown(m.id)} className="mt-1 min-h-11 font-semibold text-accent">{tc.showPlan} ›</button></>
            ) : <p className="whitespace-pre-line">{m.text}</p>}
          </li>
        ))}
        {busy && <li className="text-muted">{tc.thinking}</li>}
      </ul>
      {error && <p role="alert" className="rounded-xl border border-danger/60 p-3 text-danger">{error}</p>}
      {status.needsCode && (
        <label className="block">
          <span className="mb-1 block text-sm font-semibold uppercase tracking-wide text-muted">{tc.accessCode}</span>
          <input className="h-12 w-full rounded-xl border border-line bg-bg px-3 text-[17px]" value={profile.accessCode ?? ''} onChange={(e) => setProfile({ ...profile, accessCode: e.target.value.trim() || undefined })} />
        </label>
      )}
      <textarea rows={2} className="w-full rounded-xl border border-line bg-bg p-3 text-[17px]" placeholder={tc.questionPlaceholder} value={input} onChange={(e) => setInput(e.target.value)} />
      <div className="grid grid-cols-2 gap-2">
        <button disabled={busy} onClick={() => send('text')} className="min-h-12 rounded-2xl bg-accent font-bold text-on-accent disabled:opacity-50">{tc.send}</button>
        <button disabled={busy} onClick={() => send('json')} className="min-h-12 rounded-2xl border border-accent font-semibold text-accent disabled:opacity-50">{tc.sendPlan}</button>
      </div>
      <p className="text-xs text-muted">{remaining !== null ? `${tc.remaining(remaining)} · ` : ''}{tc.geminiNotice}</p>
    </section>
  );
}
