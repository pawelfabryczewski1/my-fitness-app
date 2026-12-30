import { create } from 'zustand';
import { cleanCode, isCode } from '../domain/tv/protocol';

/** The code from a TV's QR code (…/?tv=PCDFFM). It is read once and taken out of the address, so a reload doesn't ask again. */
function fromAddress(): string | undefined {
  if (typeof location === 'undefined') return undefined;
  const url = new URL(location.href);
  const given = url.searchParams.get('tv');
  if (given === null) return undefined;
  url.searchParams.delete('tv');
  history.replaceState(history.state, '', url);
  const code = cleanCode(given);
  return isCode(code) ? code : undefined;
}
export const useTvInvite = create<{ code?: string }>()(() => ({ code: fromAddress() }));
export const closeTvInvite = () => useTvInvite.setState({ code: undefined });
