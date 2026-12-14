import type { ExplainerEdit } from '../domain/types';

/** File you export from Settings → Admin → Export explainer edits. */
export interface ExplainerEditsFile {
  app: 'levelapp';
  kind: 'explainer-edits';
  version: 1;
  exportedAt: string;
  edits: ExplainerEdit[];
}

export function isExplainerEditsFile(x: unknown): x is ExplainerEditsFile {
  const f = x as ExplainerEditsFile;
  return !!f && f.app === 'levelapp' && f.kind === 'explainer-edits' && Array.isArray(f.edits);
}
