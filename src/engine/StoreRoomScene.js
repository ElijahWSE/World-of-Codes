// StoreRoomScene.js — the Store Room's scroll mode (Store Room M1).
//
// Each player's private scrapbook: posts with a title, text, tags, the date
// it happened and an optional place, plus timestamped reflections added
// later. Only the owner ever sees it (the server takes the uid from the
// verified ID token on every call — see /api/store-room/* in server/index.js).
//
// Scroll mode is a full-screen plain-HTML page over the canvas rather than
// Phaser UI, so it scrolls, zooms and types like a normal mobile website:
// single column, 16px text (iOS doesn't zoom inputs at 16px+), 44px tap
// targets, a sticky top bar, no hover-only controls. The Phaser scene itself
// only hosts the page and handles coming and going.
//
// Reached from the profile page (ProfileScene) in both of its modes:
//   'landing' — before the world is joined; Back returns to that profile.
//   'overlay' — WorldScene is paused underneath (never stopped), exactly as
//               it is while the profile is open; Back returns to the
//               profile, whose own Back then resumes the world.
// `profileData` is the ProfileScene init data to hand back on return.
//
// Views: 'list' (search, tag/photo/date filters, post cards), 'post' (one
// post, its photos and reflections), 'form' (create / edit). Photos (M2) are
// compressed and uploaded by src/storeRoom/photos.js; a full-screen viewer
// opens over any view.
//
// Game mode (M3, StoreRoomGameScene) shows the same posts inside objects in
// a room. Its button here is hidden on touch-only devices until the M5
// phone pass. Game mode opens a post here with `openPostId` and
// `returnTo: 'game'`, so leaving that post goes back to the room.
import Phaser from 'phaser';
import { storeRoomApi } from '../storeRoom/api.js';
import { PRESET_BY_KEY } from '../storeRoom/presets.js';
import { POST_LIMITS, cleanTag } from '../storeRoom/postSchema.js';
import { preparePhoto, uploadPhoto } from '../storeRoom/photos.js';

const OVERLAY_ID = 'woc-storeroom';

function esc(s) {
  return String(s ?? '')
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

function pad(n) { return String(n).padStart(2, '0'); }

function todayLocal() {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

// 'YYYY-MM-DD' → "3 Mar 2026", read as a local calendar date (no timezone shift).
function formatDay(ymd) {
  if (!ymd) return '';
  const [y, m, d] = ymd.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
}

function formatStamp(ms) {
  return ms ? new Date(ms).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' }) : '';
}

function sortPosts(posts) {
  return [...posts].sort((a, b) =>
    (b.happenedOn ?? '').localeCompare(a.happenedOn ?? '') || (b.createdAt ?? 0) - (a.createdAt ?? 0));
}

const STYLE = `
#${OVERLAY_ID}{position:fixed;inset:0;z-index:9999;background:#FFF6E4;color:#2D3047;overflow-y:auto;
  -webkit-overflow-scrolling:touch;overscroll-behavior:contain;font-family:'Nunito',system-ui,sans-serif;font-size:16px;line-height:1.45}
#${OVERLAY_ID} *{box-sizing:border-box}
#${OVERLAY_ID} .sr-wrap{max-width:720px;margin:0 auto;padding:0 16px calc(32px + env(safe-area-inset-bottom))}
#${OVERLAY_ID} .sr-top{position:sticky;top:0;z-index:2;background:rgba(255,246,228,0.96);
  padding:calc(12px + env(safe-area-inset-top)) 0 10px;border-bottom:1px solid #F0E4C8;margin:0 -16px;padding-left:16px;padding-right:16px}
#${OVERLAY_ID} .sr-row{display:flex;align-items:center;gap:8px}
#${OVERLAY_ID} .sr-grow{flex:1;min-width:0}
#${OVERLAY_ID} h1{font-family:'Fredoka',system-ui,sans-serif;font-weight:600;font-size:1.35rem;color:#FF7A59;margin:0;
  white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#${OVERLAY_ID} h2{font-family:'Fredoka',system-ui,sans-serif;font-weight:600;font-size:1.5rem;margin:16px 0 4px;overflow-wrap:anywhere}
#${OVERLAY_ID} h3{font-family:'Fredoka',system-ui,sans-serif;font-weight:600;font-size:1.1rem;margin:0 0 2px;overflow-wrap:anywhere}
#${OVERLAY_ID} .sr-btn{min-height:44px;padding:0 16px;border-radius:10px;border:1px solid transparent;font:inherit;font-weight:700;
  font-size:16px;cursor:pointer;white-space:nowrap;display:inline-flex;align-items:center;justify-content:center}
#${OVERLAY_ID} .sr-btn:disabled{opacity:0.55;cursor:default}
#${OVERLAY_ID} .sr-primary{background:#FF7A59;color:#fff}
#${OVERLAY_ID} .sr-teal{background:#2EC4B6;color:#fff}
#${OVERLAY_ID} .sr-ghost{background:#fff;color:#2D3047;border-color:#F0E4C8}
#${OVERLAY_ID} .sr-danger{background:#fff;color:#B5401F;border-color:#F3C6B8}
#${OVERLAY_ID} .sr-small{min-height:36px;padding:0 12px;font-size:14px}
#${OVERLAY_ID} input,#${OVERLAY_ID} textarea{width:100%;font:inherit;font-size:16px;color:#2D3047;background:#fff;
  border:1px solid #F0E4C8;border-radius:10px;padding:10px 12px}
#${OVERLAY_ID} input{min-height:44px}
#${OVERLAY_ID} textarea{resize:vertical;min-height:120px}
#${OVERLAY_ID} input:focus,#${OVERLAY_ID} textarea:focus{outline:2px solid #2EC4B6;outline-offset:1px}
#${OVERLAY_ID} label{display:block;font-weight:700;font-size:14px;margin:16px 0 6px}
#${OVERLAY_ID} .sr-hint{color:#6E7191;font-size:14px;font-weight:400}
#${OVERLAY_ID} .sr-chips{display:flex;gap:6px;overflow-x:auto;padding:10px 0 2px;scrollbar-width:none}
#${OVERLAY_ID} .sr-chips::-webkit-scrollbar{display:none}
#${OVERLAY_ID} .sr-chip{flex:0 0 auto;min-height:36px;padding:0 14px;border-radius:999px;border:1px solid #F0E4C8;background:#fff;
  font:inherit;font-size:14px;font-weight:600;color:#2D3047;cursor:pointer}
#${OVERLAY_ID} .sr-chip.on{background:#2EC4B6;border-color:#2EC4B6;color:#fff}
#${OVERLAY_ID} .sr-card{display:block;width:100%;text-align:left;background:#fff;border:1px solid #F0E4C8;border-radius:14px;
  padding:14px 16px;margin:12px 0 0;font:inherit;color:inherit;cursor:pointer}
#${OVERLAY_ID} .sr-meta{color:#6E7191;font-size:14px}
#${OVERLAY_ID} .sr-excerpt{margin:8px 0 0;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;
  white-space:pre-wrap;overflow-wrap:anywhere}
#${OVERLAY_ID} .sr-tag{display:inline-flex;align-items:center;gap:4px;background:#DCF7F1;color:#0f7a6c;border-radius:999px;
  padding:2px 10px;font-size:13px;font-weight:700;margin:8px 6px 0 0;border:none;font-family:inherit}
#${OVERLAY_ID} .sr-body{white-space:pre-wrap;overflow-wrap:anywhere;margin:16px 0}
#${OVERLAY_ID} .sr-box{background:#fff;border:1px solid #F0E4C8;border-radius:14px;padding:14px 16px;margin:12px 0}
#${OVERLAY_ID} .sr-error{color:#B5401F;font-size:14px;margin:8px 0 0;min-height:1em}
#${OVERLAY_ID} .sr-empty{text-align:center;color:#6E7191;padding:48px 8px}
#${OVERLAY_ID} details summary{cursor:pointer;color:#6E7191;font-size:14px;font-weight:700;padding:8px 0;min-height:36px}
#${OVERLAY_ID} .sr-dates{display:flex;gap:8px}
#${OVERLAY_ID} .sr-dates label{margin-top:0}
#${OVERLAY_ID} .sr-post{background:#fff;border:2px solid #FFD84D;border-radius:18px;padding:4px 18px 14px;margin:16px 0 0;
  box-shadow:0 6px 18px rgba(45,48,71,0.10)}
#${OVERLAY_ID} .sr-post h2{margin-top:12px}
#${OVERLAY_ID} .sr-reflections{margin:18px 4px 0}
#${OVERLAY_ID} .sr-reflections summary{color:#2D3047;font-size:15px;min-height:44px;display:flex;align-items:center;gap:6px;list-style:none}
#${OVERLAY_ID} .sr-reflections summary::-webkit-details-marker{display:none}
#${OVERLAY_ID} .sr-reflections summary::before{content:'▸';color:#6E7191;transition:transform .15s}
#${OVERLAY_ID} .sr-reflections[open] summary::before{transform:rotate(90deg)}
#${OVERLAY_ID} .sr-refl{border-left:3px solid #F0E4C8;padding:2px 0 10px 12px;margin:0 0 4px 4px}
#${OVERLAY_ID} .sr-refl-text{white-space:pre-wrap;overflow-wrap:anywhere;color:#4A4E69;font-size:15px}
#${OVERLAY_ID} .sr-link{background:none;border:none;font:inherit;font-size:13px;font-weight:700;color:#6E7191;cursor:pointer;
  min-height:36px;padding:0 6px}
#${OVERLAY_ID} .sr-link-danger{color:#B5401F}
#${OVERLAY_ID} .sr-strip{display:flex;gap:6px;margin-top:10px}
#${OVERLAY_ID} .sr-strip img{width:64px;height:64px;object-fit:cover;border-radius:8px;background:#F5ECD9}
#${OVERLAY_ID} .sr-photos{display:grid;grid-template-columns:repeat(2,1fr);gap:8px;margin:14px 0 0}
#${OVERLAY_ID} .sr-photo{padding:0;border:none;background:#F5ECD9;border-radius:12px;overflow:hidden;cursor:zoom-in;display:block;width:100%}
#${OVERLAY_ID} .sr-photo img{width:100%;aspect-ratio:1;object-fit:cover;display:block}
#${OVERLAY_ID} .sr-photo.one{grid-column:1 / -1}
#${OVERLAY_ID} .sr-photo.one img{aspect-ratio:auto;max-height:60vh;object-fit:contain}
#${OVERLAY_ID} .sr-ftiles{display:grid;grid-template-columns:repeat(4,1fr);gap:8px}
#${OVERLAY_ID} .sr-ftile{position:relative;aspect-ratio:1;border-radius:10px;overflow:hidden;background:#F5ECD9;display:flex;
  align-items:center;justify-content:center;color:#6E7191;font-size:13px;text-align:center}
#${OVERLAY_ID} .sr-ftile img{width:100%;height:100%;object-fit:cover}
#${OVERLAY_ID} .sr-ftile button{position:absolute;top:4px;right:4px;width:32px;height:32px;border-radius:50%;border:none;
  background:rgba(45,48,71,0.78);color:#fff;font-size:15px;cursor:pointer;line-height:1}
#${OVERLAY_ID} .sr-gamebtn{display:none}
@media (hover:hover) and (pointer:fine){#${OVERLAY_ID} .sr-gamebtn{display:inline-flex}}
#${OVERLAY_ID} .sr-drophint{display:none;color:#6E7191;font-size:14px;margin-left:10px}
@media (hover:hover) and (pointer:fine){#${OVERLAY_ID} .sr-drophint{display:inline}}
#${OVERLAY_ID} .sr-dropping #sr-formphotos{outline:3px dashed #2EC4B6;outline-offset:6px;border-radius:12px;background:rgba(46,196,182,0.08)}
#${OVERLAY_ID} .sr-dropmsg{display:none;position:fixed;left:50%;bottom:calc(24px + env(safe-area-inset-bottom));transform:translateX(-50%);
  background:#2EC4B6;color:#fff;font-weight:700;padding:12px 20px;border-radius:999px;box-shadow:0 6px 20px rgba(45,48,71,0.25);z-index:5;pointer-events:none}
#${OVERLAY_ID} .sr-dropping .sr-dropmsg{display:block}
#${OVERLAY_ID} .sr-addphoto{position:relative;overflow:hidden;margin-top:8px}
#${OVERLAY_ID} .sr-addphoto input{position:absolute;inset:0;opacity:0;cursor:pointer;min-height:0;padding:0}
#${OVERLAY_ID} .sr-lightbox{position:fixed;inset:0;z-index:10;background:rgba(20,22,34,0.95);display:flex;align-items:center;
  justify-content:center;padding:calc(56px + env(safe-area-inset-top)) 8px calc(56px + env(safe-area-inset-bottom))}
#${OVERLAY_ID} .sr-lightbox img{max-width:100%;max-height:100%;object-fit:contain;border-radius:6px}
#${OVERLAY_ID} .sr-lb-btn{position:absolute;min-width:48px;min-height:48px;border:none;border-radius:999px;background:rgba(255,255,255,0.18);
  color:#fff;font-size:24px;font-weight:700;cursor:pointer;display:flex;align-items:center;justify-content:center}
#${OVERLAY_ID} .sr-lb-count{position:absolute;bottom:calc(16px + env(safe-area-inset-bottom));left:0;right:0;text-align:center;color:#fff;font-size:14px}
#${OVERLAY_ID} hr{border:none;border-top:1px solid #F0E4C8;margin:20px 0}
`;

export default class StoreRoomScene extends Phaser.Scene {
  constructor() {
    super({ key: 'StoreRoomScene' });
  }

  init(data) {
    this._self = data?.self ?? {};
    this._profileData = data?.profileData ?? { self: this._self, targetUid: this._self.uid, entryMode: 'landing' };
    this._posts = [];
    this._objects = [];         // game-mode objects (M3), to name where a post sits
    this._returnTo = data?.returnTo === 'game' ? 'game' : null;
    this._loaded = false;
    this._loadError = '';
    this._view = data?.openPostId ? { name: 'post', id: data.openPostId } : { name: 'list' };
    this._filters = { q: '', tag: null, photos: false, unplaced: false, from: '', to: '' };
    this._listScroll = 0;
    this._form = null;          // { id|null, initial, tags[] } while the form is open
    this._editingReflection = null;
    this._reflOpen = false;     // reflections drop-down state on the open post
    this._lightbox = null;      // { photos, i } while the full-screen photo viewer is open
    this._photoSeq = 0;
    this._busy = false;
  }

  create() {
    this.cameras.main.setBackgroundColor('#FFF6E4');
    // The world (if paused underneath) captures WASD/E/etc. for movement;
    // with capture on, those letters would never reach the text fields.
    this.input.keyboard.disableGlobalCapture();

    document.getElementById(OVERLAY_ID)?.remove(); // stale copy from an earlier visit
    this._createOverlay();
    this._onKey = e => {
      if (this._lightbox) {
        if (e.key === 'Escape') this._closeLightbox();
        else if (e.key === 'ArrowLeft') this._stepLightbox(-1);
        else if (e.key === 'ArrowRight') this._stepLightbox(1);
        return;
      }
      if (e.key === 'Escape') this._goBack();
    };
    document.addEventListener('keydown', this._onKey);
    this.events.once('shutdown', () => this._teardown());

    this._render();
    this._load();
  }

  _teardown() {
    document.removeEventListener('keydown', this._onKey);
    this._releasePreviews();
    this._el?.remove();
    this._el = null;
    this.input.keyboard.enableGlobalCapture();
  }

  // ── Server ────────────────────────────────────────────────────────────────
  _api(method, path, body) {
    return storeRoomApi(method, path, body);
  }

  async _load() {
    try {
      const { posts, objects } = await this._api('GET', '/api/store-room');
      this._posts = posts;
      this._objects = objects ?? [];
      this._loadError = '';
    } catch (e) {
      this._loadError = e.message;
    }
    this._loaded = true;
    // A post opened from game mode renders once its data is here.
    if (this._view.name === 'list' || this._view.name === 'post') this._render();
  }

  _replacePost(post) {
    const i = this._posts.findIndex(p => p.id === post.id);
    if (i >= 0) this._posts[i] = post; else this._posts.push(post);
  }

  _post(id) { return this._posts.find(p => p.id === id); }

  // The name of the game-mode object a post sits in, or ''.
  _objectName(objectId) {
    const o = objectId && this._objects.find(x => x.id === objectId);
    return o ? (o.label || PRESET_BY_KEY[o.preset]?.name || 'an object') : '';
  }

  _toGame() {
    this.scene.start('StoreRoomGameScene', { self: this._self, profileData: this._profileData });
  }

  _allTags() {
    const counts = new Map();
    for (const p of this._posts) for (const t of p.tags ?? []) counts.set(t, (counts.get(t) ?? 0) + 1);
    return [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([t]) => t);
  }

  _filtered() {
    const { q, tag, photos, unplaced, from, to } = this._filters;
    const words = q.toLowerCase().split(/\s+/).filter(Boolean);
    return sortPosts(this._posts).filter(p => {
      if (tag && !(p.tags ?? []).includes(tag)) return false;
      if (photos && !(p.photos ?? []).length) return false;
      if (unplaced && this._objectName(p.objectId)) return false;
      if (from && (p.happenedOn ?? '') < from) return false;
      if (to && (p.happenedOn ?? '') > to) return false;
      if (!words.length) return true;
      const hay = [p.title, p.body, p.place, ...(p.tags ?? []), ...(p.reflections ?? []).map(r => r.text)]
        .join('\n').toLowerCase();
      return words.every(w => hay.includes(w));
    });
  }

  // ── Navigation ────────────────────────────────────────────────────────────
  _show(view) {
    if (this._view.name === 'list') this._listScroll = this._el.scrollTop;
    this._view = view;
    this._editingReflection = null;
    this._reflOpen = false;
    this._render();
    this._el.scrollTop = view.name === 'list' ? this._listScroll : 0;
  }

  _goBack() {
    if (this._busy) return;
    const v = this._view;
    if (v.name === 'form') {
      if (this._formDirty() && !window.confirm('Discard your changes?')) return;
      this._releasePreviews();
      this._form = null;
      this._show(v.id ? { name: 'post', id: v.id } : { name: 'list' });
    } else if (v.name === 'post') {
      if (this._returnTo === 'game') this._toGame();
      else this._show({ name: 'list' });
    } else {
      this.scene.start('ProfileScene', this._profileData);
    }
  }

  // ── DOM ───────────────────────────────────────────────────────────────────
  _createOverlay() {
    const el = document.createElement('div');
    el.id = OVERLAY_ID;
    el.innerHTML = `<style>${STYLE}</style><div class="sr-wrap"></div>`;
    document.body.appendChild(el);
    this._el = el;
    this._root = el.querySelector('.sr-wrap');
    // One delegated listener for every button the views render.
    el.addEventListener('click', e => {
      const a = e.target.closest('[data-act]');
      if (a && !a.disabled) this._action(a.dataset.act, a.dataset);
    });
    el.addEventListener('change', e => {
      if (e.target.id === 'sr-photoinput') { this._addFormPhotos(e.target.files); e.target.value = ''; }
    });
    // Drag and drop (laptops): files dropped anywhere on the post form are
    // added as photos. Elsewhere, a dropped file is ignored rather than
    // letting the browser navigate away from the game to show it.
    const hasFiles = e => [...(e.dataTransfer?.types ?? [])].includes('Files');
    let depth = 0;
    const setDropping = on => this._root.classList.toggle('sr-dropping', on);
    el.addEventListener('dragenter', e => {
      if (!hasFiles(e)) return;
      e.preventDefault();
      depth++;
      if (this._view.name === 'form' && this._canAddPhotos()) setDropping(true);
    });
    el.addEventListener('dragover', e => {
      if (!hasFiles(e)) return;
      e.preventDefault();
      e.dataTransfer.dropEffect = this._view.name === 'form' && this._canAddPhotos() ? 'copy' : 'none';
    });
    el.addEventListener('dragleave', e => {
      if (!hasFiles(e)) return;
      if (--depth <= 0) { depth = 0; setDropping(false); }
    });
    el.addEventListener('drop', e => {
      if (!hasFiles(e)) return;
      e.preventDefault();
      depth = 0; setDropping(false);
      if (this._view.name !== 'form' || this._busy) return;
      const images = [...e.dataTransfer.files].filter(f => f.type.startsWith('image/'));
      const errEl = this._root.querySelector('#sr-form-error');
      if (!images.length) { if (errEl) errEl.textContent = 'Only photos can be added here.'; return; }
      if (!this._canAddPhotos()) { if (errEl) errEl.textContent = `Only ${POST_LIMITS.PHOTOS_MAX} photos fit in a post.`; return; }
      this._addFormPhotos(images);
    });
  }

  _canAddPhotos() {
    return Boolean(this._form) && this._form.photos.length < POST_LIMITS.PHOTOS_MAX;
  }

  _render() {
    const v = this._view;
    if (v.name === 'post' && !this._loaded) this._root.innerHTML = '<p class="sr-empty">Loading…</p>';
    else if (v.name === 'post' && this._post(v.id)) this._root.innerHTML = this._postHtml(this._post(v.id));
    else if (v.name === 'form') this._root.innerHTML = this._formHtml();
    else { this._view = { name: 'list' }; this._root.innerHTML = this._listShellHtml(); this._renderList(); }
    this._wireInputs();
  }

  // List: the shell (top bar, search, filters) is rendered once per visit
  // and only the results re-render while typing, so the search box keeps
  // focus and the on-screen keyboard stays up on phones.
  _listShellHtml() {
    const f = this._filters;
    return `
      <div class="sr-top">
        <div class="sr-row">
          <button class="sr-btn sr-ghost" data-act="back" aria-label="Back to profile">‹ Profile</button>
          <h1 class="sr-grow">My Store Room</h1>
          <button class="sr-btn sr-ghost sr-gamebtn" data-act="game">Game mode</button>
          <button class="sr-btn sr-primary" data-act="new">+ New</button>
        </div>
        <div style="margin-top:10px"><input id="sr-search" type="search" placeholder="Search your posts" value="${esc(f.q)}" autocomplete="off" /></div>
        <div id="sr-tagchips"></div>
        <details id="sr-datefilter" ${f.from || f.to ? 'open' : ''}>
          <summary>Filter by date</summary>
          <div class="sr-dates">
            <div class="sr-grow"><label for="sr-from">From</label><input id="sr-from" type="date" value="${esc(f.from)}" /></div>
            <div class="sr-grow"><label for="sr-to">To</label><input id="sr-to" type="date" value="${esc(f.to)}" /></div>
          </div>
        </details>
      </div>
      <div id="sr-results"></div>`;
  }

  _renderList() {
    const tags = this._allTags();
    const anyPhotos = this._posts.some(p => (p.photos ?? []).length);
    const anyPlaced = this._posts.some(p => this._objectName(p.objectId));
    const chips = this._root.querySelector('#sr-tagchips');
    chips.className = tags.length || anyPhotos || anyPlaced ? 'sr-chips' : '';
    chips.innerHTML = tags.length || anyPhotos || anyPlaced
      ? [`<button class="sr-chip ${this._filters.tag ? '' : 'on'}" data-act="tag" data-tag="">All</button>`,
         anyPhotos ? `<button class="sr-chip ${this._filters.photos ? 'on' : ''}" data-act="photosfilter">With photos</button>` : '',
         anyPlaced || this._filters.unplaced ? `<button class="sr-chip ${this._filters.unplaced ? 'on' : ''}" data-act="unplacedfilter">Not in an object</button>` : '',
         ...tags.map(t => `<button class="sr-chip ${this._filters.tag === t ? 'on' : ''}" data-act="tag" data-tag="${esc(t)}">${esc(t)}</button>`)].join('')
      : '';

    const out = this._root.querySelector('#sr-results');
    if (!this._loaded) { out.innerHTML = '<p class="sr-empty">Loading your Store Room…</p>'; return; }
    if (this._loadError) {
      out.innerHTML = `<div class="sr-empty"><p>${esc(this._loadError)}</p><button class="sr-btn sr-ghost" data-act="retry">Try again</button></div>`;
      return;
    }
    if (!this._posts.length) {
      out.innerHTML = `<div class="sr-empty">
        <p style="font-size:1.1rem;color:#2D3047;font-weight:700;margin-bottom:4px">Your Store Room is empty</p>
        <p>Keep the ideas you collect in real life here: what you saw, what you thought, what you want to try. Only you can see it.</p>
        <button class="sr-btn sr-primary" data-act="new" style="margin-top:8px">Write your first post</button></div>`;
      return;
    }
    const list = this._filtered();
    const filtering = this._filters.q || this._filters.tag || this._filters.photos || this._filters.unplaced || this._filters.from || this._filters.to;
    const count = filtering
      ? `${list.length} of ${this._posts.length} post${this._posts.length === 1 ? '' : 's'} match`
      : `${this._posts.length} post${this._posts.length === 1 ? '' : 's'}`;
    out.innerHTML = `<p class="sr-meta" style="margin:12px 0 0">${count}${filtering ? ` · <button class="sr-chip" data-act="clear" style="min-height:32px">Clear filters</button>` : ''}</p>` +
      (list.length
        ? list.map(p => this._cardHtml(p)).join('')
        : '<p class="sr-empty">No posts match.</p>');
  }

  _cardHtml(p) {
    const meta = [formatDay(p.happenedOn), p.place].filter(Boolean).map(esc).join(' · ');
    const n = (p.reflections ?? []).length;
    return `<button class="sr-card" data-act="open" data-id="${esc(p.id)}">
      <h3>${esc(p.title)}</h3>
      <div class="sr-meta">${meta}${n ? ` · ${n} reflection${n === 1 ? '' : 's'}` : ''}</div>
      ${p.body ? `<p class="sr-excerpt">${esc(p.body)}</p>` : ''}
      ${(p.photos ?? []).length ? `<div class="sr-strip">${p.photos.map(ph => `<img src="${esc(ph.thumbUrl)}" alt="" loading="lazy" />`).join('')}</div>` : ''}
      ${(p.tags ?? []).length ? `<div>${p.tags.map(t => `<span class="sr-tag">${esc(t)}</span>`).join('')}</div>` : ''}
    </button>`;
  }

  // The post is the hero: a bordered card. Reflections sit underneath in a
  // quiet drop-down (closed by default, remembered while you stay on the
  // post) — a thin timeline line, no boxes, smaller muted text, text-style
  // buttons — so they read as notes on the post, not competing posts.
  _postHtml(p) {
    const stamps = `Posted ${esc(formatStamp(p.createdAt))}${p.editedAt ? ` · edited ${esc(formatStamp(p.editedAt))}` : ''}`;
    const list = p.reflections ?? [];
    const reflections = list.map(r => {
      if (this._editingReflection === r.id) {
        return `<div class="sr-refl">
          <textarea id="sr-refl-edit" maxlength="${POST_LIMITS.REFLECTION_MAX}" style="min-height:96px">${esc(r.text)}</textarea>
          <div class="sr-error" id="sr-refl-edit-error"></div>
          <div class="sr-row" style="justify-content:flex-end;margin-top:6px">
            <button class="sr-link" data-act="refl-cancel">Cancel</button>
            <button class="sr-btn sr-teal sr-small" data-act="refl-save" data-rid="${esc(r.id)}">Save</button>
          </div></div>`;
      }
      return `<div class="sr-refl">
        <div class="sr-row">
          <span class="sr-meta sr-grow" style="font-size:13px">${esc(formatStamp(r.createdAt))}${r.editedAt ? ` · edited` : ''}</span>
          <button class="sr-link" data-act="refl-edit" data-rid="${esc(r.id)}">Edit</button>
          <button class="sr-link sr-link-danger" data-act="refl-delete" data-rid="${esc(r.id)}">Delete</button>
        </div>
        <div class="sr-refl-text">${esc(r.text)}</div>
      </div>`;
    }).join('');
    const where = [formatDay(p.happenedOn), p.place].filter(Boolean).map(esc).join(' · ');
    const open = this._reflOpen || this._editingReflection;
    return `
      <div class="sr-top">
        <div class="sr-row">
          <button class="sr-btn sr-ghost" data-act="back">${this._returnTo === 'game' ? '‹ Back to room' : '‹ All posts'}</button>
          <span class="sr-grow"></span>
          <button class="sr-btn sr-ghost" data-act="edit" data-id="${esc(p.id)}">Edit</button>
          <button class="sr-btn sr-danger" data-act="delete" data-id="${esc(p.id)}">Delete</button>
        </div>
      </div>
      <article class="sr-post">
        <h2>${esc(p.title)}</h2>
        ${where ? `<div class="sr-meta">Happened ${where}</div>` : ''}
        ${this._objectName(p.objectId) ? `<div class="sr-meta">Kept in: ${esc(this._objectName(p.objectId))}</div>` : ''}
        ${(p.tags ?? []).length ? `<div>${p.tags.map(t => `<span class="sr-tag">${esc(t)}</span>`).join('')}</div>` : ''}
        ${this._postPhotosHtml(p)}
        ${p.body ? `<div class="sr-body">${esc(p.body)}</div>` : '<div style="height:8px"></div>'}
        <div class="sr-meta" style="font-size:13px;padding-top:10px;border-top:1px solid #F5ECD9">${stamps}</div>
      </article>
      <details class="sr-reflections" id="sr-reflections" ${open ? 'open' : ''}>
        <summary>${list.length ? `Reflections (${list.length})` : 'Add a reflection'}</summary>
        <p class="sr-hint" style="margin:4px 0 8px;font-size:13px">Come back later and add what you think now. Each one is dated.</p>
        ${reflections}
        <textarea id="sr-refl-new" maxlength="${POST_LIMITS.REFLECTION_MAX}" style="min-height:80px;margin-top:8px" placeholder="Looking back at this…" aria-label="Add a reflection"></textarea>
        <div class="sr-error" id="sr-refl-error"></div>
        <div class="sr-row" style="justify-content:flex-end;margin-top:6px">
          <button class="sr-btn sr-teal sr-small" data-act="refl-add" data-id="${esc(p.id)}">Add reflection</button>
        </div>
      </details>`;
  }

  // One photo shows whole and large (full copy); several show as square
  // thumbnails. Tapping any opens the full-screen viewer with full copies.
  _postPhotosHtml(p) {
    const ph = p.photos ?? [];
    if (!ph.length) return '';
    if (ph.length === 1)
      return `<div class="sr-photos"><button class="sr-photo one" data-act="viewphoto" data-i="0" aria-label="Open photo"><img src="${esc(ph[0].url)}" alt="" /></button></div>`;
    return `<div class="sr-photos">${ph.map((x, i) =>
      `<button class="sr-photo" data-act="viewphoto" data-i="${i}" aria-label="Open photo ${i + 1}"><img src="${esc(x.thumbUrl)}" alt="" /></button>`).join('')}</div>`;
  }

  _formHtml() {
    const f = this._form;
    const v = f.initial;
    const L = POST_LIMITS;
    const existing = this._allTags().filter(t => !f.tags.includes(t));
    return `
      <div class="sr-top">
        <div class="sr-row">
          <button class="sr-btn sr-ghost" data-act="back">Cancel</button>
          <h1 class="sr-grow" style="text-align:center">${f.id ? 'Edit post' : 'New post'}</h1>
          <button class="sr-btn sr-primary" data-act="save" id="sr-save">Save</button>
        </div>
      </div>
      <label for="sr-title">Title</label>
      <input id="sr-title" maxlength="${L.TITLE_MAX}" value="${esc(v.title)}" placeholder="What is this about?" />
      <label for="sr-bodytext">Your post <span class="sr-hint">(optional)</span></label>
      <textarea id="sr-bodytext" maxlength="${L.BODY_MAX}" style="min-height:180px" placeholder="What did you see, hear or think?">${esc(v.body)}</textarea>
      <label>Photos <span class="sr-hint">(up to ${L.PHOTOS_MAX})</span></label>
      <div id="sr-formphotos">${this._formPhotosHtml()}</div>
      <div class="sr-row">
        <div class="sr-grow"><label for="sr-date">Date it happened</label><input id="sr-date" type="date" value="${esc(v.happenedOn)}" /></div>
      </div>
      <label for="sr-place">Place <span class="sr-hint">(optional)</span></label>
      <input id="sr-place" maxlength="${L.PLACE_MAX}" value="${esc(v.place)}" placeholder="e.g. Botanic Gardens" />
      <label for="sr-taginput">Tags <span class="sr-hint">(up to ${L.TAGS_MAX})</span></label>
      <div id="sr-formtags">${f.tags.map(t => `<button class="sr-tag" data-act="untag" data-tag="${esc(t)}" aria-label="Remove tag ${esc(t)}">${esc(t)} ✕</button>`).join('')}</div>
      ${f.tags.length < L.TAGS_MAX ? `
        <div class="sr-row" style="margin-top:8px">
          <input id="sr-taginput" class="sr-grow" maxlength="${L.TAG_MAX}" placeholder="Type a tag and press Add" autocomplete="off" />
          <button class="sr-btn sr-ghost" data-act="addtag">Add</button>
        </div>
        ${existing.length ? `<div class="sr-chips">${existing.map(t => `<button class="sr-chip" data-act="picktag" data-tag="${esc(t)}">+ ${esc(t)}</button>`).join('')}</div>` : ''}` : ''}
      <div class="sr-error" id="sr-form-error"></div>
      <div class="sr-dropmsg">Drop to add photos</div>`;
  }

  _wireInputs() {
    const q = id => this._root.querySelector(id);
    if (this._view.name === 'list') {
      q('#sr-search').addEventListener('input', e => { this._filters.q = e.target.value; this._renderList(); });
      q('#sr-from').addEventListener('change', e => { this._filters.from = e.target.value; this._renderList(); });
      q('#sr-to').addEventListener('change', e => { this._filters.to = e.target.value; this._renderList(); });
    } else if (this._view.name === 'post') {
      q('#sr-reflections')?.addEventListener('toggle', e => { this._reflOpen = e.target.open; });
    } else if (this._view.name === 'form') {
      q('#sr-taginput')?.addEventListener('keydown', e => {
        if (e.key === 'Enter' || e.key === ',') { e.preventDefault(); this._addFormTag(e.target.value); }
      });
    }
  }

  // ── Form ──────────────────────────────────────────────────────────────────
  _openForm(post) {
    const initial = post
      ? { title: post.title, body: post.body, happenedOn: post.happenedOn ?? '', place: post.place, tags: [...(post.tags ?? [])] }
      : { title: '', body: '', happenedOn: todayLocal(), place: '', tags: [] };
    const photos = (post?.photos ?? []).map(ph => ({ kind: 'saved', key: ph.id, ...ph }));
    this._form = { id: post?.id ?? null, initial, tags: [...initial.tags], photos, initialPhotoIds: photos.map(x => x.key) };
    this._show({ name: 'form', id: post?.id ?? null });
    if (!post) this._root.querySelector('#sr-title')?.focus();
  }

  _formValues() {
    const q = id => this._root.querySelector(id);
    return {
      title: q('#sr-title').value,
      body: q('#sr-bodytext').value,
      happenedOn: q('#sr-date').value,
      place: q('#sr-place').value,
      tags: [...this._form.tags],
    };
  }

  _formDirty() {
    if (!this._form) return false;
    const now = this._formValues();
    const was = this._form.initial;
    return ['title', 'body', 'happenedOn', 'place'].some(k => (now[k] ?? '').trim() !== (was[k] ?? '').trim()) ||
      JSON.stringify(now.tags) !== JSON.stringify(was.tags) ||
      JSON.stringify(this._form.photos.map(x => x.key)) !== JSON.stringify(this._form.initialPhotoIds) ||
      Boolean(this._root.querySelector('#sr-taginput')?.value.trim());
  }

  // Re-render the form without losing what's been typed.
  _rerenderForm() {
    const typed = this._formValues();
    const pending = this._root.querySelector('#sr-taginput')?.value ?? '';
    const initial = this._form.initial;
    this._form.initial = { ...typed };
    this._render();
    this._form.initial = initial;
    const input = this._root.querySelector('#sr-taginput');
    if (input) { input.value = pending; }
  }

  _addFormTag(raw) {
    const tag = cleanTag(raw);
    const input = this._root.querySelector('#sr-taginput');
    if (input) input.value = '';
    if (!tag || this._form.tags.includes(tag) || this._form.tags.length >= POST_LIMITS.TAGS_MAX) return;
    this._form.tags.push(tag);
    this._rerenderForm();
    this._root.querySelector('#sr-taginput')?.focus();
  }

  // ── Form photos ───────────────────────────────────────────────────────────
  // Items: 'saved' (already on the post), 'preparing' (being compressed),
  // 'ready' (compressed, not uploaded), 'uploaded' (in Storage, not yet
  // attached — kept if a save fails partway so a retry doesn't re-upload).
  _formPhotosHtml() {
    const f = this._form;
    const tiles = f.photos.map(x => x.kind === 'preparing'
      ? `<div class="sr-ftile">Preparing…</div>`
      : `<div class="sr-ftile"><img src="${esc(x.previewUrl ?? x.thumbUrl)}" alt="" />
           <button data-act="unphoto" data-key="${esc(x.key)}" aria-label="Remove photo">✕</button></div>`).join('');
    const room = POST_LIMITS.PHOTOS_MAX - f.photos.length;
    return `${f.photos.length ? `<div class="sr-ftiles">${tiles}</div>` : ''}
      ${room > 0 ? `<label class="sr-btn sr-ghost sr-addphoto" style="margin-top:${f.photos.length ? 8 : 0}px">+ Add photo${room > 1 ? 's' : ''}
        <input id="sr-photoinput" type="file" accept="image/*" ${room > 1 ? 'multiple' : ''} /></label><span class="sr-drophint">or drag photos here</span>` : ''}`;
  }

  _renderFormPhotos() {
    const box = this._root.querySelector('#sr-formphotos');
    if (box && this._form) box.innerHTML = this._formPhotosHtml();
  }

  async _addFormPhotos(fileList) {
    const form = this._form;
    if (!form) return;
    const errEl = this._root.querySelector('#sr-form-error');
    errEl.textContent = '';
    const room = POST_LIMITS.PHOTOS_MAX - form.photos.length;
    const files = [...fileList].slice(0, room);
    if (fileList.length > room) errEl.textContent = `Only ${POST_LIMITS.PHOTOS_MAX} photos fit in a post.`;
    const items = files.map(() => ({ kind: 'preparing', key: `prep-${++this._photoSeq}` }));
    form.photos.push(...items);
    this._renderFormPhotos();
    // One at a time: decoding several large camera photos at once can run a phone out of memory.
    for (let i = 0; i < files.length; i++) {
      let next = null;
      try {
        const prepared = await preparePhoto(files[i]);
        next = { kind: 'ready', key: prepared.id, ...prepared };
      } catch (e) {
        if (this._form === form) errEl.textContent = e.message;
      }
      if (this._form !== form) { if (next) URL.revokeObjectURL(next.previewUrl); return; }
      const at = form.photos.indexOf(items[i]);
      if (at < 0) { if (next) URL.revokeObjectURL(next.previewUrl); continue; } // removed meanwhile
      if (next) form.photos[at] = next; else form.photos.splice(at, 1);
      this._renderFormPhotos();
    }
  }

  _removeFormPhoto(key) {
    const x = this._form.photos.find(p => p.key === key);
    if (!x) return;
    if (x.previewUrl) URL.revokeObjectURL(x.previewUrl);
    this._form.photos = this._form.photos.filter(p => p !== x);
    this._renderFormPhotos();
  }

  _releasePreviews() {
    for (const x of this._form?.photos ?? []) if (x.previewUrl) URL.revokeObjectURL(x.previewUrl);
  }

  // ── Photo viewer ──────────────────────────────────────────────────────────
  _openLightbox(photos, i) {
    this._lightbox = { photos, i };
    const lb = document.createElement('div');
    lb.className = 'sr-lightbox';
    lb.id = 'sr-lightbox';
    this._el.appendChild(lb);
    let x0 = null;
    lb.addEventListener('touchstart', e => { x0 = e.touches[0].clientX; }, { passive: true });
    lb.addEventListener('touchend', e => {
      if (x0 === null) return;
      const dx = e.changedTouches[0].clientX - x0;
      x0 = null;
      if (Math.abs(dx) > 50) this._stepLightbox(dx < 0 ? 1 : -1);
    });
    this._drawLightbox();
  }

  _drawLightbox() {
    const lb = this._el.querySelector('#sr-lightbox');
    const { photos, i } = this._lightbox;
    const many = photos.length > 1;
    lb.innerHTML = `<img src="${esc(photos[i].url)}" alt="" />
      <button class="sr-lb-btn" data-act="lb-close" aria-label="Close" style="top:calc(10px + env(safe-area-inset-top));right:10px">✕</button>
      ${many ? `<button class="sr-lb-btn" data-act="lb-prev" aria-label="Previous photo" style="left:8px;top:50%;transform:translateY(-50%)">‹</button>
        <button class="sr-lb-btn" data-act="lb-next" aria-label="Next photo" style="right:8px;top:50%;transform:translateY(-50%)">›</button>
        <div class="sr-lb-count">${i + 1} / ${photos.length}</div>` : ''}`;
  }

  _stepLightbox(d) {
    const n = this._lightbox.photos.length;
    this._lightbox.i = (this._lightbox.i + d + n) % n;
    this._drawLightbox();
  }

  _closeLightbox() {
    this._el.querySelector('#sr-lightbox')?.remove();
    this._lightbox = null;
  }

  async _saveForm() {
    // A tag typed but not added yet still counts.
    const pending = this._root.querySelector('#sr-taginput')?.value;
    if (pending?.trim()) this._addFormTag(pending);
    const values = this._formValues();
    const errEl = this._root.querySelector('#sr-form-error');
    if (!values.title.trim()) { errEl.textContent = 'Please give your post a title.'; this._root.querySelector('#sr-title').focus(); return; }

    const form = this._form;
    if (form.photos.some(x => x.kind === 'preparing')) { errEl.textContent = 'Wait a moment, photos are still being prepared.'; return; }

    const btn = this._root.querySelector('#sr-save');
    btn.disabled = true; btn.textContent = 'Saving…'; this._busy = true;
    try {
      // 1. The text. A new post is created first so its photos have a folder;
      //    from then on the form edits it, so a retry never makes a duplicate.
      let post;
      if (form.id) {
        ({ post } = await this._api('POST', `/api/store-room/posts/${encodeURIComponent(form.id)}`, values));
      } else {
        ({ post } = await this._api('POST', '/api/store-room/posts', values));
        form.id = post.id;
        form.createdNow = true;
      }
      this._replacePost(post);

      // 2. Photos, if they changed: upload new ones, then attach the list.
      const want = form.photos.map(x => x.key);
      if (JSON.stringify(want) !== JSON.stringify((post.photos ?? []).map(x => x.id))) {
        const pending = form.photos.filter(x => x.kind === 'ready');
        for (let i = 0; i < pending.length; i++) {
          btn.textContent = `Uploading ${i + 1} of ${pending.length}…`;
          const up = await uploadPhoto(this._self.uid, post.id, pending[i]);
          Object.assign(pending[i], { kind: 'uploaded', ...up });
        }
        btn.textContent = 'Saving…';
        const photos = form.photos.map(({ id, ext, w, h, url, thumbUrl }) => ({ id, ext, w, h, url, thumbUrl }));
        ({ post } = await this._api('POST', `/api/store-room/posts/${encodeURIComponent(post.id)}/photos`,
          { photos, fromCreate: Boolean(form.createdNow) }));
        this._replacePost(post);
      }

      this._releasePreviews();
      this._form = null;
      this._busy = false;
      this._show({ name: 'post', id: post.id });
    } catch (e) {
      this._busy = false;
      btn.disabled = false; btn.textContent = 'Save';
      errEl.textContent = form.createdNow
        ? `Your post was saved, but: ${e.message} Press Save to try again.`
        : e.message;
    }
  }

  // ── Actions ───────────────────────────────────────────────────────────────
  async _action(act, d) {
    if (this._busy) return;
    const id = this._view.id;
    switch (act) {
      case 'back': this._goBack(); break;
      case 'retry': this._loaded = false; this._loadError = ''; this._renderList(); this._load(); break;
      case 'new': this._openForm(null); break;
      case 'open': this._show({ name: 'post', id: d.id }); break;
      case 'edit': this._openForm(this._post(d.id)); break;
      case 'save': this._saveForm(); break;
      case 'tag': this._filters.tag = d.tag || null; this._renderList(); break;
      case 'photosfilter': this._filters.photos = !this._filters.photos; this._renderList(); break;
      case 'unplacedfilter': this._filters.unplaced = !this._filters.unplaced; this._renderList(); break;
      case 'game': this._toGame(); break;
      case 'unphoto': this._removeFormPhoto(d.key); break;
      case 'viewphoto': this._openLightbox(this._post(id)?.photos ?? [], Number(d.i)); break;
      case 'lb-close': this._closeLightbox(); break;
      case 'lb-prev': this._stepLightbox(-1); break;
      case 'lb-next': this._stepLightbox(1); break;
      case 'clear':
        this._filters = { q: '', tag: null, photos: false, unplaced: false, from: '', to: '' };
        this._render();
        break;
      case 'addtag': this._addFormTag(this._root.querySelector('#sr-taginput')?.value); break;
      case 'picktag': this._addFormTag(d.tag); break;
      case 'untag': this._form.tags = this._form.tags.filter(t => t !== d.tag); this._rerenderForm(); break;

      case 'delete': {
        if (!window.confirm('Delete this post and all its reflections? This cannot be undone.')) return;
        await this._run(async () => {
          await this._api('POST', `/api/store-room/posts/${encodeURIComponent(d.id)}/delete`);
          this._posts = this._posts.filter(p => p.id !== d.id);
          if (this._returnTo === 'game') this._toGame(); else this._show({ name: 'list' });
        }, null);
        break;
      }
      case 'refl-add': {
        const box = this._root.querySelector('#sr-refl-new');
        if (!box.value.trim()) { this._root.querySelector('#sr-refl-error').textContent = 'Write something first.'; return; }
        await this._run(async () => {
          const { post } = await this._api('POST', `/api/store-room/posts/${encodeURIComponent(id)}/reflections`, { text: box.value });
          this._replacePost(post);
          this._render();
        }, '#sr-refl-error');
        break;
      }
      case 'refl-edit': {
        const box = this._root.querySelector('#sr-refl-new');
        const draft = box?.value ?? '';
        this._editingReflection = d.rid;
        this._render();
        const nb = this._root.querySelector('#sr-refl-new');
        if (nb) nb.value = draft; // keep a half-written new reflection
        this._root.querySelector('#sr-refl-edit')?.focus();
        break;
      }
      case 'refl-cancel': this._editingReflection = null; this._render(); break;
      case 'refl-save': {
        const text = this._root.querySelector('#sr-refl-edit').value;
        if (!text.trim()) { this._root.querySelector('#sr-refl-edit-error').textContent = 'A reflection cannot be empty.'; return; }
        await this._run(async () => {
          const { post } = await this._api('POST', `/api/store-room/posts/${encodeURIComponent(id)}/reflections/${encodeURIComponent(d.rid)}`, { text });
          this._replacePost(post);
          this._editingReflection = null;
          this._render();
        }, '#sr-refl-edit-error');
        break;
      }
      case 'refl-delete': {
        if (!window.confirm('Delete this reflection?')) return;
        await this._run(async () => {
          const { post } = await this._api('POST', `/api/store-room/posts/${encodeURIComponent(id)}/reflections/${encodeURIComponent(d.rid)}/delete`);
          this._replacePost(post);
          this._render();
        }, '#sr-refl-error');
        break;
      }
    }
  }

  // Runs one server action with every button disabled; shows a failure in
  // `errSel` (or an alert when there's nowhere to put it).
  async _run(fn, errSel) {
    this._busy = true;
    this._root.querySelectorAll('button').forEach(b => { b.disabled = true; });
    try {
      await fn();
    } catch (e) {
      const errEl = errSel && this._root.querySelector(errSel);
      if (errEl) errEl.textContent = e.message; else window.alert(e.message);
      this._root.querySelectorAll('button').forEach(b => { b.disabled = false; });
    } finally {
      this._busy = false;
    }
  }
}
