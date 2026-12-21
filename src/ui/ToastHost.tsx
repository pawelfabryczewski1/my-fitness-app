import { useEffect } from 'react';
import { useToast } from '../state/toastStore';

/** Mounted once in App. Messages clear themselves. */
export function ToastHost() {
  const { text, hide } = useToast();
  useEffect(() => { if (!text) return; const id = window.setTimeout(hide, 4000); return () => window.clearTimeout(id); }, [text, hide]);
  return (
    <div role="status" className="pointer-events-none fixed inset-x-4 bottom-24 z-40 mx-auto max-w-md md:bottom-6">
      {text && <p className="rounded-2xl border border-line bg-surface-2 px-4 py-3 text-center font-semibold text-done">{text}</p>}
    </div>
  );
}
