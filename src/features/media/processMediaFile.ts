import { fitWithin } from '../../domain/media/exerciseMedia';
import type { NewMedia } from '../../data/exerciseMedia';

/** Videos are stored as they are (≈5 s demos are small); anything bigger is refused. */
export const MAX_VIDEO_MB = 40;
export const MAX_IMAGE_MB = 40;
/** Long edge of stored illustrations: sharp on phones and laptops, ~10× smaller than a 4K PNG. */
const ILLUSTRATION_EDGE = 1920;

export class MediaFileError extends Error {}

function canvasBlob(canvas: HTMLCanvasElement, type: string, quality: number): Promise<Blob | null> {
  return new Promise((res) => canvas.toBlob(res, type, quality));
}

async function loadImage(file: Blob): Promise<HTMLImageElement> {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.decoding = 'async';
    img.src = url;
    await img.decode();
    return img;
  } finally {
    // decode() has the pixels; the object URL is no longer needed.
    setTimeout(() => URL.revokeObjectURL(url), 0);
  }
}

/** Shrinks large illustrations to 1920 px (WebP, or JPEG where the browser can't write WebP). Keeps the aspect ratio. */
export async function processIllustration(file: File): Promise<NewMedia> {
  if (file.size > MAX_IMAGE_MB * 1024 * 1024) throw new MediaFileError('tooBig');
  const img = await loadImage(file);
  const { w, h } = fitWithin(img.naturalWidth, img.naturalHeight, ILLUSTRATION_EDGE);
  if (w === img.naturalWidth && file.size < 700_000) return { blob: file, mime: file.type || 'image/png', width: w, height: h, fileName: file.name };
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new MediaFileError('canvas');
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, 0, 0, w, h);
  let blob = await canvasBlob(canvas, 'image/webp', 0.85);
  if (!blob || blob.type !== 'image/webp') blob = await canvasBlob(canvas, 'image/jpeg', 0.88);
  if (!blob) throw new MediaFileError('encode');
  return { blob, mime: blob.type, width: w, height: h, fileName: file.name };
}

export async function readVideoMeta(file: Blob): Promise<{ width: number; height: number; durationMs: number }> {
  const url = URL.createObjectURL(file);
  try {
    const v = document.createElement('video');
    v.muted = true;
    v.preload = 'metadata';
    v.src = url;
    await new Promise<void>((res, rej) => { v.onloadedmetadata = () => res(); v.onerror = () => rej(new MediaFileError('video')); });
    return { width: v.videoWidth, height: v.videoHeight, durationMs: Math.round(v.duration * 1000) };
  } finally {
    URL.revokeObjectURL(url);
  }
}

export async function processVideo(file: File): Promise<NewMedia> {
  if (file.size > MAX_VIDEO_MB * 1024 * 1024) throw new MediaFileError('tooBig');
  const meta = await readVideoMeta(file);
  return { blob: file, mime: file.type || 'video/mp4', width: meta.width, height: meta.height, durationMs: meta.durationMs, fileName: file.name };
}

export const processMediaFile = (file: File, kind: 'video' | 'illustration') => (kind === 'video' ? processVideo(file) : processIllustration(file));

export const MEDIA_ACCEPT = { illustration: 'image/png,image/jpeg,image/webp,.png,.jpg,.jpeg,.webp', video: 'video/mp4,.mp4,.m4v,.mov' } as const;
