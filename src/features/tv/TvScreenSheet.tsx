import { useState } from 'react';
import { useSettings } from '../../data/hooks';
import { settingsRepo } from '../../data/repositories';
import { CODE_LENGTH, TV_DEFAULTS, cleanCode, isCode, newCode, type TvDisplay } from '../../domain/tv/protocol';
import type { Settings } from '../../domain/types';
import { t } from '../../i18n/en';
import { useToast } from '../../state/toastStore';
import { lastTv, phoneLink, tvPageUrl, useTvLink } from '../../tv/link/phone';
import { overNetwork } from '../../tv/link/transport';
import { Sheet } from '../../ui/Sheet';
import { usePc } from '../../app/pc';

function Choice<T extends string>({ label, value, options, onChange }: { label: string; value: T; options: readonly (readonly [T, string])[]; onChange: (v: T) => void }) {
  return (
    <div role="group" aria-label={label}>
      <div className="mb-1 font-semibold">{label}</div>
      <div className="flex gap-1 rounded-xl bg-bg p-1">
        {options.map(([k, text]) => (
          <button key={k} onClick={() => onChange(k)} aria-pressed={value === k} className={`min-h-11 flex-1 rounded-lg px-1 text-[15px] font-semibold ${value === k ? 'bg-accent text-on-accent' : 'text-muted'}`}>{text}</button>
        ))}
      </div>
    </div>
  );
}

export function Switch({ label, help, on, onChange }: { label: string; help?: string; on: boolean; onChange: (v: boolean) => void }) {
  return (
    <button type="button" role="switch" aria-checked={on} onClick={() => onChange(!on)} className="flex min-h-12 w-full items-center gap-3 text-left">
      <span className="min-w-0 flex-1"><span className="block font-semibold">{label}</span>{help && <span className="block text-sm text-muted">{help}</span>}</span>
      <span aria-hidden className={`flex h-8 w-14 shrink-0 items-center rounded-full p-1 ${on ? 'justify-end bg-accent' : 'justify-start bg-line'}`}><span className={`size-6 rounded-full ${on ? 'bg-on-accent' : 'bg-text'}`} /></span>
    </button>
  );
}

export const AutoNextSwitch = ({ settings }: { settings: Settings }) => (
  <Switch label={t.tvLink.autoNext} help={t.tvLink.autoNextHelp} on={settings.autoNext !== false} onChange={(v) => void settingsRepo.update({ autoNext: v })} />
);

/** What the TV shows. Changes appear on it at once. */
export function TvDisplaySettings({ settings }: { settings: Settings }) {
  const d = { ...TV_DEFAULTS, ...settings.tvDisplay };
  const set = (p: TvDisplay) => void settingsRepo.update({ tvDisplay: { ...d, ...p } });
  const { tvSound, status } = useTvLink();
  return (
    <div className="space-y-3">
      <Choice label={t.tvLink.demo} value={d.demo} options={[['small', t.tvLink.small], ['medium', t.tvLink.medium], ['large', t.tvLink.large]]} onChange={(demo) => set({ demo })} />
      <div>
        <Switch label={t.tvLink.timer} on={d.timer} onChange={(timer) => set({ timer })} />
        <Switch label={t.tvLink.progress} on={d.progress} onChange={(progress) => set({ progress })} />
        <Switch label={t.tvLink.steps} on={d.steps} onChange={(steps) => set({ steps })} />
        <AutoNextSwitch settings={settings} />
        <Switch label={t.tvLink.keys} help={t.tvLink.keysHelp} on={d.remote} onChange={(remote) => set({ remote })} />
      </div>
      <Choice label={t.tvLink.audio} value={d.audio} options={[['phone', t.tvLink.audioPhone], ['tv', t.tvLink.audioTv], ['both', t.tvLink.audioBoth]]} onChange={(audio) => set({ audio })} />
      <p className={`text-sm ${d.audio !== 'phone' && status === 'on' && !tvSound ? 'font-semibold text-ready' : 'text-muted'}`}>
        {d.audio !== 'phone' && status === 'on' && !tvSound ? t.tvLink.audioWaiting : t.tvLink.audioHelp}
      </p>
    </div>
  );
}

/** A computer can put the TV page in a second window; a phone can't. */
const canOpenWindow = () => typeof matchMedia !== 'undefined' && matchMedia('(hover: hover) and (pointer: fine)').matches;

function Connect() {
  const { status, slow, code: trying } = useTvLink();
  const [code, setCode] = useState('');
  const show = useToast((s) => s.show);
  const page = tvPageUrl();
  const busy = status === 'connecting';
  const last = overNetwork && !busy ? lastTv() : null;
  const go = (c: string) => { if (isCode(c)) phoneLink.connect(c); };
  const share = async () => {
    try {
      if (navigator.share) await navigator.share({ url: page });
      else { await navigator.clipboard.writeText(page); show(t.tvLink.copied); }
    } catch { /* closed */ }
  };
  const openHere = () => {
    const c = newCode((n) => crypto.getRandomValues(new Uint32Array(n)));
    if (window.open(`${page}?code=${c}`, 'levelapp-tv', 'popup,width=1280,height=720')) phoneLink.connect(c);
    else show(t.tvLink.blocked);
  };
  return (
    <>
      {last && <button onClick={() => go(last)} className="mb-4 min-h-14 w-full rounded-2xl bg-accent px-3 font-bold text-on-accent">{t.tvLink.again(`${last.slice(0, 3)} ${last.slice(3)}`)}</button>}
      {overNetwork ? (
        <ol className="space-y-4">
          <li>
            <p className="font-semibold">1. {t.tvLink.step1}</p>
            <p className="mt-1 rounded-xl bg-surface-2 p-3 text-lg font-bold break-all select-text">{page.replace(/^https?:\/\//, '')}</p>
            <button onClick={() => void share()} className="min-h-11 font-semibold text-accent">{t.tvLink.share}</button>
          </li>
          <li>
            <label htmlFor="tv-code" className="font-semibold">2. {t.tvLink.step2}</label>
            <form className="mt-1 flex gap-2" onSubmit={(e) => { e.preventDefault(); go(code); }}>
              <input id="tv-code" value={code} maxLength={CODE_LENGTH + 2} autoCapitalize="characters" autoCorrect="off" autoComplete="off" spellCheck={false} placeholder="······"
                onChange={(e) => { const c = cleanCode(e.target.value); setCode(c); go(c); }}
                className="min-h-14 min-w-0 flex-1 rounded-xl border border-line bg-bg px-3 text-center text-2xl font-black tracking-[.2em] uppercase" />
              <button disabled={!isCode(code)} className="min-h-14 rounded-xl bg-accent px-5 font-bold text-on-accent disabled:opacity-40">{t.tvLink.connect}</button>
            </form>
            {code.length === CODE_LENGTH && !isCode(code) && <p role="alert" className="mt-2 font-semibold text-ready">{t.tvLink.badCode}</p>}
          </li>
        </ol>
      ) : <p className="font-semibold text-ready">{t.tvLink.noServer}</p>}
      <div role="status" aria-live="polite" className="min-h-6">
        {busy && <p className={`mt-3 ${slow ? 'font-semibold text-ready' : 'text-muted'}`}>{slow ? t.tvLink.slow(trying ?? '') : t.tvLink.looking}</p>}
      </div>
      {busy && <button onClick={() => phoneLink.disconnect()} className="min-h-12 w-full rounded-xl border border-line font-semibold">{t.tvLink.cancel}</button>}
      {canOpenWindow() && <button onClick={openHere} className="mt-3 min-h-12 w-full rounded-xl border border-line px-3 font-semibold">{t.tvLink.openHere}</button>}
      <p className="mt-4 text-sm text-muted">{t.tvLink.notAirPlay}</p>
    </>
  );
}

/** The separate TV screen: connecting, what it shows, and letting go of it. */
export function TvScreenSheet({ onClose, onOther }: { onClose: () => void; /** A Mac: the ways with AirPlay, after this one. */ onOther?: () => void }) {
  const { status, plain } = useTvLink();
  const settings = useSettings();
  const linked = status === 'on' || status === 'lost';
  // On a PC the workout screen keeps its picture: there is room for both.
  const pc = usePc();
  return (
    <Sheet title={t.tvLink.title} onClose={onClose}>
      {!linked ? <><p className="-mt-1 mb-4 text-muted">{t.tvLink.intro}</p><Connect /></> : (
        <>
          <p role="status" className={`-mt-1 mb-4 font-semibold ${status === 'on' ? 'text-done' : 'text-ready'}`}>{status === 'on' ? t.tvLink.connected : t.tvLink.lost}</p>
          {!pc && <Switch label={t.tvLink.remote} help={t.tvLink.remoteHelp} on={!plain} onChange={(v) => useTvLink.setState({ plain: !v })} />}
          <h3 className="mt-3 mb-2 text-sm font-semibold tracking-wide text-muted uppercase">{t.tvLink.onTv}</h3>
          {settings && <TvDisplaySettings settings={settings} />}
          <button onClick={() => { phoneLink.disconnect(); onClose(); }} className="mt-4 min-h-12 w-full rounded-xl border border-line font-semibold text-danger">{t.tvLink.disconnect}</button>
        </>
      )}
      {onOther && !linked && <button onClick={onOther} className="mt-3 min-h-12 w-full rounded-xl border border-line font-semibold">{t.pc.airPlayInstead}</button>}
      <button onClick={onClose} className="mt-2 mb-3 min-h-12 w-full rounded-xl font-semibold text-accent">{t.tv.close}</button>
    </Sheet>
  );
}
