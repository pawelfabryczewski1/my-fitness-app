/** iPhone: opens the share sheet (Save to Files, AirDrop, Mail…); elsewhere downloads the file. */
export async function shareBlob(blob: Blob, name: string): Promise<void> {
  const asFile = new File([blob], name, { type: blob.type });
  if (navigator.canShare?.({ files: [asFile] })) {
    try { await navigator.share({ files: [asFile] }); return; } catch (e) {
      if ((e as Error).name === 'AbortError') return; // closed the share sheet: nothing more to do
    }
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}

export function shareOrDownload(data: unknown, name: string): Promise<void> {
  return shareBlob(new Blob([JSON.stringify(data)], { type: 'application/json' }), name);
}
