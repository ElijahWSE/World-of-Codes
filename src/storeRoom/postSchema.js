// postSchema.js — Store Room post + reflection validation (isomorphic).
//
// Pure data, no Phaser, no DOM: imported by server/index.js to clean every
// write before it reaches Firestore, and by the browser (StoreRoomScene) for
// the same limits on its form fields — one source of truth, same pattern as
// CharacterRenderer's sanitizeConfig / ObjectRenderer's sanitizeObjectConfig.
//
// Store Room posts are private to their owner (never shown to other players
// or in the admin panel), so there is no review step — only shape/size
// cleaning.

export const POST_LIMITS = {
  TITLE_MAX:       80,
  BODY_MAX:        5000,
  PLACE_MAX:       80,
  TAGS_MAX:        5,
  TAG_MAX:         24,
  REFLECTION_MAX:  2000,
  REFLECTIONS_MAX: 200,
  PHOTOS_MAX:        4,   // per post (M2)
  PLAYER_PHOTOS_MAX: 200, // per player, across all posts (M2)
};

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function cleanText(v, max) {
  return String(v ?? '').replace(/\r\n/g, '\n').trim().slice(0, max);
}

// Lowercase, single spaces, letters/digits/spaces/hyphens only.
export function cleanTag(v) {
  return String(v ?? '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N} -]/gu, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, POST_LIMITS.TAG_MAX);
}

// A real calendar date in YYYY-MM-DD form, or null.
export function cleanDate(v) {
  if (typeof v !== 'string' || !DATE_RE.test(v)) return null;
  const [y, m, d] = v.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== m - 1 || dt.getUTCDate() !== d) return null;
  if (y < 1900 || y > 2200) return null;
  return v;
}

// The editable fields of a post. Returns { ok, value } or { ok: false, error }.
export function sanitizePostFields(raw) {
  const title = cleanText(raw?.title, POST_LIMITS.TITLE_MAX);
  if (!title) return { ok: false, error: 'A title is required.' };

  const tags = [];
  for (const t of Array.isArray(raw?.tags) ? raw.tags : []) {
    const tag = cleanTag(t);
    if (tag && !tags.includes(tag)) tags.push(tag);
    if (tags.length >= POST_LIMITS.TAGS_MAX) break;
  }

  return {
    ok: true,
    value: {
      title,
      body:       cleanText(raw?.body, POST_LIMITS.BODY_MAX),
      tags,
      happenedOn: cleanDate(raw?.happenedOn),
      place:      cleanText(raw?.place, POST_LIMITS.PLACE_MAX),
    },
  };
}

export function sanitizeReflectionText(raw) {
  const text = cleanText(raw, POST_LIMITS.REFLECTION_MAX);
  return text ? { ok: true, value: text } : { ok: false, error: 'A reflection cannot be empty.' };
}
