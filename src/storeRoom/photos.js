// photos.js — Store Room photos in the browser (M2): shrink, then upload.
//
// Every photo is compressed here before it leaves the device, to keep the
// Firebase bill small: a full copy (longest side 1280 px) and a thumbnail
// (longest side 320 px), WebP where the browser can encode it, JPEG where it
// can't (Safari). Redrawing through a canvas also strips EXIF data,
// including any GPS tag the camera added.
//
// Uploads go straight from the browser to Firebase Storage (never through
// the game server), under storeRooms/{uid}/{postId}/. storage.rules only
// lets the signed-in owner write there, and only small images; the server
// re-checks each photo before attaching it to a post.
import { getStorage, ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { app } from '../auth/firebase.js';

const FULL_EDGE  = 1280;
const THUMB_EDGE = 320;
const MAX_BYTES  = 380 * 1024; // storage.rules allows < 400 KB

async function decode(file) {
  try {
    return await createImageBitmap(file, { imageOrientation: 'from-image' });
  } catch {
    // Older browsers: fall back to an <img> element.
    const url = URL.createObjectURL(file);
    try {
      const img = new Image();
      img.src = url;
      await img.decode();
      return img;
    } finally {
      URL.revokeObjectURL(url);
    }
  }
}

function toBlob(canvas, type, quality) {
  return new Promise(resolve => canvas.toBlob(resolve, type, quality));
}

// Draw `src` so its longest side is at most `edge`, then encode — WebP if
// this browser supports encoding it, otherwise JPEG — lowering quality and
// then size until it fits under MAX_BYTES.
async function encode(src, edge) {
  const w0 = src.width, h0 = src.height;
  for (const scale of [1, 0.8, 0.64]) {
    const k = Math.min(1, (edge * scale) / Math.max(w0, h0));
    const w = Math.max(1, Math.round(w0 * k)), h = Math.max(1, Math.round(h0 * k));
    const canvas = document.createElement('canvas');
    canvas.width = w; canvas.height = h;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#ffffff'; // transparent PNGs get a white background, not black
    ctx.fillRect(0, 0, w, h);
    ctx.drawImage(src, 0, 0, w, h);
    for (const q of [0.75, 0.62, 0.5]) {
      let blob = await toBlob(canvas, 'image/webp', q);
      if (!blob || blob.type !== 'image/webp') blob = await toBlob(canvas, 'image/jpeg', q);
      if (blob && blob.size <= MAX_BYTES) return { blob, w, h };
    }
  }
  throw new Error('This photo could not be made small enough.');
}

// File from an <input type=file> → { id, ext, contentType, blob, thumbBlob, w, h, previewUrl }.
export async function preparePhoto(file) {
  if (!file.type.startsWith('image/')) throw new Error(`"${file.name}" is not a photo.`);
  let src;
  try {
    src = await decode(file);
  } catch {
    throw new Error(`"${file.name}" can't be opened. Try a JPEG or PNG.`);
  }
  const full  = await encode(src, FULL_EDGE);
  const thumb = await encode(src, THUMB_EDGE);
  src.close?.();
  const contentType = full.blob.type; // thumbnail matches: same browser, same encoder
  return {
    id: crypto.randomUUID(),
    ext: contentType === 'image/webp' ? 'webp' : 'jpg',
    contentType,
    blob: full.blob,
    thumbBlob: thumb.blob.type === contentType ? thumb.blob : full.blob,
    w: full.w, h: full.h,
    previewUrl: URL.createObjectURL(thumb.blob),
  };
}

// Upload a prepared photo for one post; returns what the server attaches.
export async function uploadPhoto(uid, postId, photo) {
  const storage = getStorage(app);
  const base = `storeRooms/${uid}/${postId}/${photo.id}`;
  const meta = { contentType: photo.contentType, cacheControl: 'private, max-age=31536000' };
  const fullRef  = ref(storage, `${base}.${photo.ext}`);
  const thumbRef = ref(storage, `${base}_thumb.${photo.ext}`);
  await Promise.all([uploadBytes(fullRef, photo.blob, meta), uploadBytes(thumbRef, photo.thumbBlob, meta)]);
  const [url, thumbUrl] = await Promise.all([getDownloadURL(fullRef), getDownloadURL(thumbRef)]);
  return { id: photo.id, ext: photo.ext, w: photo.w, h: photo.h, url, thumbUrl };
}
