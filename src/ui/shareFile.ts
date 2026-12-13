/** iPhone: opens the share sheet (Save to Files, AirDrop, Mail…); elsewhere downloads the file. */
export async function shareOrDownload(data: unknown, name: string): Promise<void> {
  const blob = new Blob([JSON.stringify(data)], { type: 'application/json' });
  const asFile = new File([blob], name, { type: 'application/json' });
  if (navigator.canShare?.({ files: [asFile] })) {
    try { await navigator.share({ files: [asFile] }); return; } catch { /* cancelled: fall back to download */ }
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}
