// roomSchema.js — Store Room game-mode data rules (isomorphic, Store Room M3).
//
// Pure data, no Phaser, no DOM: the server uses it to clean every object
// write, the browser for the same limits. Placed objects live at
// storeRooms/{uid}/objects/{objectId} as
//   { preset, label, fx, fy, createdAt }
// where fx/fy are the object's origin as fractions of the room's size, so a
// background of another size keeps the arrangement.
import { PRESET_BY_KEY } from './presets.js';

export const STORE_ROOM_BACKGROUND_IDS = ['nordic', 'industrial', 'neon'];
export const DEFAULT_BACKGROUND_ID = 'nordic';

export const OBJECT_LIMITS = {
  OBJECTS_MAX: 40, // per player
  LABEL_MAX:   40,
};

export function cleanBackgroundId(v) {
  return STORE_ROOM_BACKGROUND_IDS.includes(v) ? v : null;
}

export function cleanFraction(v) {
  const n = Number(v);
  return Number.isFinite(n) ? Math.min(1, Math.max(0, n)) : null;
}

export function cleanLabel(v) {
  return String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, OBJECT_LIMITS.LABEL_MAX);
}

export function isPresetKey(v) {
  return typeof v === 'string' && Object.hasOwn(PRESET_BY_KEY, v);
}
