import { Component, type ReactNode } from 'react';

/** Guides are an extra: if they break, they disappear and the app goes on. */
export class SilentBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch(e: unknown) { console.error('guides', e); }
  render() { return this.state.failed ? null : this.props.children; }
}
