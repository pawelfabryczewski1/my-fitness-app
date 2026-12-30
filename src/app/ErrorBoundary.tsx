import { Component, type ReactNode } from 'react';
import { t } from '../i18n/en';
import { EmptyState } from '../ui/EmptyState';
import { isMissingFile } from './launch/rescue';

interface Broken { failedAt?: string; error?: unknown }

/**
 * A page that breaks shows a way out instead of an empty screen. A new address (`resetKey`) tries again.
 * When only the page's file is missing, because a newer version came out, it gets that version by itself (D168).
 */
export class ErrorBoundary extends Component<{ resetKey: string; children: ReactNode }, Broken> {
  state: Broken = {};
  static getDerivedStateFromError(error: unknown) { return { failedAt: '', error }; }
  componentDidCatch(error: unknown) {
    this.setState({ failedAt: this.props.resetKey });
    if (isMissingFile(error)) window.levelappRescue?.();
  }
  componentDidUpdate() {
    if (this.state.failedAt && this.state.failedAt !== this.props.resetKey) this.setState({ failedAt: undefined, error: undefined });
  }
  render() {
    const { failedAt, error } = this.state;
    if (failedAt === undefined) return this.props.children;
    const reload = () => { if (!isMissingFile(error) || !window.levelappRescue?.(true)) window.location.reload(); };
    return (
      <div className="pt-safe" role="alert">
        <EmptyState page icon="train" title={t.ui.broken} text={t.ui.brokenText} actions={[{ label: t.ui.reload, onClick: reload }]} />
        <p className="px-6 text-center text-xs break-words text-muted">{t.ui.brokenDetail(this.props.resetKey, String(error).slice(0, 200))}</p>
      </div>
    );
  }
}
