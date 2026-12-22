import { useEffect, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../../../data/db';
import { t } from '../../../i18n/en';
import { Sheet } from '../../../ui/Sheet';

/** The photo or video kept with a result. */
export function EvidenceView({ blob, className = '' }: { blob: Blob; className?: string }) {
  const [url, setUrl] = useState<string>();
  useEffect(() => { const u = URL.createObjectURL(blob); setUrl(u); return () => URL.revokeObjectURL(u); }, [blob]);
  if (!url) return null;
  return blob.type.startsWith('video/') ? <video data-private src={url} controls playsInline className={className} /> : <img data-private src={url} alt={t.guided.evidence.alt} className={className} />;
}

export function EvidenceSheet({ mediaId, onClose }: { mediaId: string; onClose: () => void }) {
  const asset = useLiveQuery(async () => (await db.media.get(mediaId)) ?? null, [mediaId]);
  return (
    <Sheet title={t.guided.evidence.title} onClose={onClose}>
      <div className="pb-4">{asset ? <EvidenceView blob={asset.blob} className="max-h-[65vh] w-full rounded-2xl object-contain" /> : asset === null && <p className="text-muted">{t.guided.evidence.gone}</p>}</div>
    </Sheet>
  );
}
