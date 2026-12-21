import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useSettings } from '../../data/hooks';
import {
  askGemini, availableEquipment, coachChatConfigured, coachServerStatus, copyToChatText, exerciseLinks, liveExercises,
  loadChat, saveChat, saveCoachProfile, today, CoachChatError, type ChatMessage,
} from '../../data/coachRepo';
import { parsePlan } from '../../domain/coach/plan';
import { todayPlan, weekPlan, type SessionKind } from '../../domain/coach/rules';
import { defaultProfile, type CoachPlan, type CoachProfile, type Readiness } from '../../domain/coach/types';
import { Chip } from '../../ui/Chip';
import { useCalendarData } from '../calendar/calendarUI';
import { PlanView } from './PlanView';
import { ProfileForm } from './ProfileForm';
import { SuggestionCard } from './SuggestionCard';
import { t } from '../../i18n/en';

const tc = t.coach;
type Tab = 'plan' | 'chat' | 'profile';
const KINDS = Object.keys(tc.kinds) as SessionKind[];
const READY = Object.keys(tc.readiness) as Readiness[];

export function CoachPage() {
  const settings = useSettings();
  // Today can open the planner with a focus already picked, e.g. /coach?focus=recovery.
  const [params] = useSearchParams();
  const focus = KINDS.find((k) => k === params.get('focus'));
  const [tab, setTab] = useState<Tab>(() => (focus ? 'plan' : localStorage.getItem('coach-tab') as Tab) || 'plan');
  const [profile, setProfile] = useState<CoachProfile | null>(null);
  useEffect(() => { if (settings && !profile) setProfile(settings.coach ?? defaultProfile()); }, [settings, profile]);
  // Autosave the profile 400 ms after the last change.
  const first = useRef(true);
  useEffect(() => {
    if (!profile) return;
    if (first.current) { first.current = false; return; }
    const id = setTimeout(() => void saveCoachProfile(profile), 400);
    return () => clearTimeout(id);
  }, [profile]);
  const go = (x: Tab) => { setTab(x); localStorage.setItem('coach-tab', x); };
  if (!profile) return <div className="p-6 text-muted">Loading…</div>;

  return (
    <div className="flex h-full flex-col">
      <header className="pt-safe border-b border-line px-4 pb-3">
        <div className="flex gap-2">
          {(['plan', 'chat', 'profile'] as Tab[]).map((x) => <Chip key={x} active={tab === x} onClick={() => go(x)}>{tc.sections[x]}</Chip>)}
        </div>
      </header>
      <div className="flex-1 overflow-y-auto">
        {tab === 'profile' && <ProfileForm profile={profile} onChange={setProfile} />}
        {tab === 'plan' && <PlanTab profile={profile} focus={focus} openProfile={() => go('profile')} />}
        {tab === 'chat' && <ChatTab profile={profile} setProfile={setProfile} />}
      </div>
    </div>
  );
}

// ---------- rule planner ----------

function PlanTab({ profile, focus, openProfile }: { profile: CoachProfile; focus?: SessionKind; openProfile: () => void }) {
  const data = useCalendarData();
  const [kind, setKind] = useState<SessionKind | 'auto'>(focus ?? 'auto');
  const [minutes, setMinutes] = useState(profile.sessionMinutes);
  const [readiness, setReadiness] = useState<Readiness>('normal');
  const [plan, setPlan] = useState<CoachPlan | null>(null);
  const [runs, setRuns] = useState(0);
  const [shuffle, setShuffle] = useState(0);
  const [last, setLast] = useState<'today' | 'week' | null>(null);

  async function run(what: 'today' | 'week', bump = 0) {
    const [lib, eq, d] = await Promise.all([liveExercises(), availableEquipment(), today()]);
    const links = await exerciseLinks(lib);
    const seed = `${d.date}:${shuffle + bump}`;
    if (what === 'week') setPlan(weekPlan(lib, eq, profile, d.date, seed, links));
    else {
      // "From my week": today's slot of the weekly plan, else a full-body session.
      const week = kind === 'auto' ? weekPlan(lib, eq, profile, d.date, seed, links).sessions.find((s) => s.date === d.date && s.blocks.length) : undefined;
      const k: SessionKind = kind !== 'auto' ? kind : week ? kindFromTitle(week.title) : 'fullBodyA';
      setPlan(todayPlan(lib, eq, profile, { kind: k, minutes, readiness, seed, power: profile.goal === 'sport', why: week?.focus, date: d.date }, links));
    }
    setLast(what);
    setRuns((n) => n + 1);
    if (bump) setShuffle(shuffle + bump);
  }

  const incomplete = !profile.screen || !profile.freeDays.length;
  return (
    <div className="space-y-4 px-4 py-4">
      {incomplete && (
        <div className="rounded-xl border border-line bg-surface-2 p-3">
          <p>{tc.setupFirst}</p>
          <button onClick={openProfile} className="mt-2 min-h-11 font-semibold text-accent">{tc.openProfile} ›</button>
        </div>
      )}
      {data && <SuggestionCard data={data} />}
      <section className="space-y-3 rounded-2xl border border-line bg-surface p-4">
        <h2 className="text-lg font-bold">{tc.today}</h2>
        <div>
          <span className="mb-1 block text-sm font-semibold uppercase tracking-wide text-muted">{tc.readinessQ}</span>
          <div className="flex flex-wrap gap-2">{READY.map((r) => <Chip key={r} active={readiness === r} onClick={() => setReadiness(r)}>{tc.readiness[r]}</Chip>)}</div>
        </div>
        <div>
          <span className="mb-1 block text-sm font-semibold uppercase tracking-wide text-muted">{tc.focus}</span>
          <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
            <Chip active={kind === 'auto'} onClick={() => setKind('auto')}>{tc.auto}</Chip>
            {KINDS.map((k) => <Chip key={k} active={kind === k} onClick={() => setKind(k)}>{tc.kinds[k]}</Chip>)}
          </div>
        </div>
        <label className="flex items-center gap-3">
          <span className="text-sm font-semibold uppercase tracking-wide text-muted">{tc.minutes}</span>
          <input type="number" inputMode="numeric" min={10} max={180} value={minutes} onChange={(e) => setMinutes(Math.max(10, Math.min(180, Number(e.target.value) || 30)))}
            className="h-12 w-24 rounded-xl border border-line bg-bg px-3 text-[17px]" />
        </label>
        <div className="grid grid-cols-2 gap-2">
          <button onClick={() => run('today')} className="min-h-14 rounded-2xl bg-accent text-lg font-bold text-on-accent">{tc.buildToday}</button>
          <button onClick={() => run('week')} className="min-h-14 rounded-2xl border border-accent text-lg font-bold text-accent">{tc.planWeek}</button>
        </div>
      </section>
      {plan && (
        <>
          <PlanView key={runs} plan={plan} note={tc.ruleNote} />
          {last && plan.sessions.length > 0 && <button onClick={() => run(last, 1)} className="min-h-12 w-full rounded-2xl bg-surface-2 font-semibold">{tc.shuffle}</button>}
        </>
      )}
    </div>
  );
}

const TITLE_TO_KIND: [RegExp, SessionKind][] = [
  [/^Full body A/, 'fullBodyA'], [/^Full body B/, 'fullBodyB'], [/^Upper body \+ core/, 'upperCore'], [/^Upper/, 'upper'], [/^Lower/, 'lower'],
  [/^Conditioning/, 'conditioning'], [/^Active recovery/, 'recovery'], [/^Activation/, 'activation'], [/^Mobility/, 'mobility'],
];
const kindFromTitle = (title: string): SessionKind => TITLE_TO_KIND.find(([r]) => r.test(title))?.[1] ?? 'fullBodyA';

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
      {pastedPlan && pastedPlan !== 'bad' && <PlanView key={pasted.length} plan={pastedPlan} />}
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
              shown === m.id ? <div className="mt-2"><PlanView plan={m.plan} /></div>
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
