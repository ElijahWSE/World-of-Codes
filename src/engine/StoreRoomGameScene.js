// StoreRoomGameScene.js — the Store Room's game mode (Store Room M3).
//
// The player's own character walks around their private Store Room, drawn
// from one of several code-drawn backgrounds (src/storeRoom/backgrounds/).
// Objects from the preset library (src/storeRoom/presets.js) are placed in
// the room and hold posts: walk up to one and press E (or click it) to see
// its posts, put an unplaced post in, take one out, rename or delete it.
//
// Solo: no multiplayer connection. Desktop first (keyboard + mouse); phones
// keep scroll mode until the M5 phone pass, so the Game mode button there
// is hidden on touch-only devices.
//
// The room is one fixed 1280×720 screen. The game runs in RESIZE mode, so
// the camera zooms the room to fit under the HUD bar and centres it.
// Object positions are stored as fractions of the room's size and snapped
// into the background's placement zones (floor objects) or wall zones
// (wall items) whenever they're drawn, so switching backgrounds keeps the
// arrangement and moves anything that would land in the wrong place.
//
// Menus are plain HTML over the canvas, like scroll mode. Scroll mode and
// game mode read and edit the same posts; each loads fresh from the server
// when it opens.
import Phaser from 'phaser';
import { storeRoomApi } from '../storeRoom/api.js';
import { createCharacter, updateCharacter } from './CharacterRenderer.js';
import { createObject, sanitizeObjectConfig } from './ObjectRenderer.js';
import { BACKGROUNDS, backgroundById } from '../storeRoom/backgrounds/index.js';
import { PRESETS, PRESET_BY_KEY } from '../storeRoom/presets.js';
import { OBJECT_LIMITS, cleanLabel } from '../storeRoom/roomSchema.js';

const HUD_ID = 'woc-srgame';
const SPEED = 160;
const WALL_DEPTH = -10;
const floorDepth = y => 5 + y / 200;
const PLAYER_FEET = 20; // character art reaches 20px below its centre

function esc(s) {
  return String(s ?? '')
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

function formatDay(ymd) {
  if (!ymd) return '';
  const [y, m, d] = ymd.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
}

// Bounding box of a decorative config's shapes, in its local units.
function shapeBounds(config) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  const add = (x, y) => { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); };
  for (const s of config.shapes) {
    if (s.type === 'rect') { add(s.x, s.y); add(s.x + s.w, s.y + s.h); }
    else if (s.type === 'circle') { add(s.x - s.r, s.y - s.r); add(s.x + s.r, s.y + s.r); }
    else if (s.type === 'triangle') { add(s.x, s.y); add(s.x2, s.y2); add(s.x3, s.y3); }
    else if (s.type === 'polygon') for (const p of s.points) add(p.x, p.y);
  }
  if (!Number.isFinite(x0)) return { x: -20, y: -40, w: 40, h: 40 };
  const k = config.scale;
  return { x: x0 * k, y: y0 * k, w: (x1 - x0) * k, h: (y1 - y0) * k };
}

// Drawn bounds of a preset, worked out once.
const presetBoundsCache = new Map();
function presetBounds(preset) {
  if (!presetBoundsCache.has(preset.key)) presetBoundsCache.set(preset.key, shapeBounds(sanitizeObjectConfig(preset)));
  return presetBoundsCache.get(preset.key);
}

// A small picture of a preset for the Place object menu.
function presetThumb(preset, size = 72) {
  const config = sanitizeObjectConfig(preset);
  const b = shapeBounds(config);
  const canvas = document.createElement('canvas');
  const ratio = window.devicePixelRatio || 1;
  canvas.width = canvas.height = size * ratio;
  canvas.style.width = canvas.style.height = `${size}px`;
  const c = canvas.getContext('2d');
  const k = Math.min((size - 8) / b.w, (size - 8) / b.h) * ratio;
  c.translate(size * ratio / 2, size * ratio / 2);
  c.scale(k, k);
  c.translate(-(b.x + b.w / 2), -(b.y + b.h / 2));
  for (const s of config.shapes) {
    c.beginPath();
    c.fillStyle = s.color;
    if (s.type === 'rect') c.rect(s.x, s.y, s.w, s.h);
    else if (s.type === 'circle') c.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    else if (s.type === 'triangle') { c.moveTo(s.x, s.y); c.lineTo(s.x2, s.y2); c.lineTo(s.x3, s.y3); }
    else if (s.type === 'polygon') { c.moveTo(s.points[0].x, s.points[0].y); for (const p of s.points.slice(1)) c.lineTo(p.x, p.y); }
    c.closePath();
    c.fill();
  }
  return canvas;
}

function distToRect(px, py, r) {
  const dx = Math.max(r.x - px, 0, px - (r.x + r.w));
  const dy = Math.max(r.y - py, 0, py - (r.y + r.h));
  return Math.hypot(dx, dy);
}

function rectsOverlap(a, b) {
  return a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
}

const STYLE = `
#${HUD_ID}{position:fixed;inset:0;z-index:9999;pointer-events:none;font-family:'Nunito',system-ui,sans-serif;font-size:16px;color:#2D3047}
#${HUD_ID} *{box-sizing:border-box}
#${HUD_ID} .g-bar{pointer-events:auto;display:flex;align-items:center;gap:8px;padding:8px 12px;background:#FFF6E4;border-bottom:1px solid #F0E4C8;flex-wrap:wrap}
#${HUD_ID} h1{font-family:'Fredoka',system-ui,sans-serif;font-weight:600;font-size:1.25rem;color:#FF7A59;margin:0 8px 0 4px;white-space:nowrap}
#${HUD_ID} .g-grow{flex:1}
#${HUD_ID} .g-btn{min-height:40px;padding:0 14px;border-radius:10px;border:1px solid #F0E4C8;background:#fff;color:#2D3047;font:inherit;
  font-weight:700;font-size:15px;cursor:pointer;white-space:nowrap}
#${HUD_ID} .g-btn:disabled{opacity:.55;cursor:default}
#${HUD_ID} .g-btn.on{background:#2EC4B6;border-color:#2EC4B6;color:#fff}
#${HUD_ID} .g-primary{background:#FF7A59;border-color:#FF7A59;color:#fff}
#${HUD_ID} .g-teal{background:#2EC4B6;border-color:#2EC4B6;color:#fff}
#${HUD_ID} .g-danger{color:#B5401F;border-color:#F3C6B8}
#${HUD_ID} .g-small{min-height:34px;padding:0 10px;font-size:14px}
#${HUD_ID} .g-hint{position:absolute;left:50%;bottom:12px;transform:translateX(-50%);background:rgba(45,48,71,.82);color:#fff;
  padding:8px 16px;border-radius:999px;font-size:14px;white-space:nowrap}
#${HUD_ID} .g-hint b{color:#FFD84D}
#${HUD_ID} .g-shade{pointer-events:auto;position:absolute;inset:0;background:rgba(45,48,71,.35);display:flex;align-items:center;justify-content:center;padding:16px}
#${HUD_ID} .g-panel{background:#FFF6E4;border:2px solid #FFD84D;border-radius:18px;box-shadow:0 10px 30px rgba(45,48,71,.25);
  width:min(560px,100%);max-height:min(640px,100%);overflow-y:auto;padding:16px 18px}
#${HUD_ID} .g-panel h2{font-family:'Fredoka',system-ui,sans-serif;font-weight:600;font-size:1.35rem;margin:0;overflow-wrap:anywhere}
#${HUD_ID} .g-row{display:flex;align-items:center;gap:8px}
#${HUD_ID} .g-meta{color:#6E7191;font-size:14px}
#${HUD_ID} .g-sec{font-weight:700;font-size:14px;margin:16px 0 6px}
#${HUD_ID} .g-item{display:flex;align-items:center;gap:8px;background:#fff;border:1px solid #F0E4C8;border-radius:12px;padding:8px 10px;margin:6px 0}
#${HUD_ID} .g-item .g-t{flex:1;min-width:0;font-weight:700;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#${HUD_ID} input,#${HUD_ID} select{font:inherit;font-size:16px;color:#2D3047;background:#fff;border:1px solid #F0E4C8;border-radius:10px;
  padding:8px 10px;min-height:40px;min-width:0}
#${HUD_ID} input:focus,#${HUD_ID} select:focus{outline:2px solid #2EC4B6;outline-offset:1px}
#${HUD_ID} .g-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(112px,1fr));gap:10px;margin-top:12px}
#${HUD_ID} .g-card{display:flex;flex-direction:column;align-items:center;gap:6px;background:#fff;border:1px solid #F0E4C8;border-radius:14px;
  padding:10px 6px;font:inherit;font-size:13px;font-weight:700;color:#2D3047;cursor:pointer;text-align:center}
#${HUD_ID} .g-card:hover{border-color:#2EC4B6}
#${HUD_ID} .g-card.on{border:2px solid #2EC4B6}
#${HUD_ID} .g-bggrid{grid-template-columns:repeat(auto-fill,minmax(150px,1fr))}
#${HUD_ID} .g-bgthumb{display:block;width:100%;aspect-ratio:16/9;border-radius:10px;object-fit:cover}
#${HUD_ID} .g-error{color:#B5401F;font-size:14px;min-height:1em;margin-top:8px}
#${HUD_ID} .g-status{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);background:#FFF6E4;border-radius:12px;padding:14px 20px;
  pointer-events:auto;text-align:center}
`;

export default class StoreRoomGameScene extends Phaser.Scene {
  constructor() {
    super({ key: 'StoreRoomGameScene' });
  }

  init(data) {
    this._self = data?.self ?? {};
    this._profileData = data?.profileData ?? { self: this._self, targetUid: this._self.uid, entryMode: 'landing' };
    this._posts = [];
    this._objects = [];      // { data, preset, container, body, badge, label, bounds }
    this._backgroundId = null;
    this._ready = false;
    this._arranging = false;
    this._panel = null;      // { kind: 'object'|'place'|'background', id? }
    this._near = null;
    this._busy = false;
  }

  create() {
    this.scene.bringToTop(); // over a paused WorldScene (in-world My Profile entry)
    document.getElementById(HUD_ID)?.remove(); // stale copy from an earlier visit
    this._createHud();
    this._onDocKey = e => {
      if (e.key === 'Escape' && this._panel && !this._busy) this._closePanel();
    };
    document.addEventListener('keydown', this._onDocKey);
    this._onResize = () => this._fitCamera();
    this.scale.on('resize', this._onResize);
    this.events.once('shutdown', () => this._teardown());

    this._cursors = this.input.keyboard.createCursorKeys();
    this._wasd = this.input.keyboard.addKeys({
      up: Phaser.Input.Keyboard.KeyCodes.W, down: Phaser.Input.Keyboard.KeyCodes.S,
      left: Phaser.Input.Keyboard.KeyCodes.A, right: Phaser.Input.Keyboard.KeyCodes.D,
    });
    // On the key event itself, not polled per frame: a quick tap on a slow
    // device can go down and up between two frames.
    this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.E).on('down', () => {
      if (this._ready && !this._panel && this._near) this._openObjectPanel(this._near.data.id);
    });

    this._status('Opening your Store Room…');
    this._load();
  }

  _teardown() {
    document.removeEventListener('keydown', this._onDocKey);
    this.scale.off('resize', this._onResize);
    this._hud?.remove();
    this._hud = null;
    this.input.keyboard.enableGlobalCapture();
  }

  async _load() {
    try {
      const data = await storeRoomApi('GET', '/api/store-room');
      this._posts = data.posts ?? [];
      this._backgroundId = data.backgroundId;
      this._buildRoom(data.objects ?? []);
      this._status(null);
      this._ready = true;
      this._renderBar();
    } catch (e) {
      this._status(`${e.message}`, true);
    }
  }

  // ── Room ──────────────────────────────────────────────────────────────────
  _buildRoom(objectData) {
    const bg = backgroundById(this._backgroundId);
    this._bg = bg;
    const L = bg.layout;
    bg.createArt(this, L);
    this.cameras.main.setBackgroundColor(L.BACKDROP_COLOR);
    this.physics.world.setBounds(L.FLOOR.x, L.FLOOR.y, L.FLOOR.w, L.FLOOR.h);

    this.player = createCharacter(this, this._self.characterConfig, L.SPAWN.x, L.SPAWN.y);
    this.physics.add.existing(this.player);
    this.player.body.setSize(28, 28);
    this.player.body.setOffset(-14, -14);
    this.player.body.setCollideWorldBounds(true);
    this._shadow = this.add.ellipse(L.SPAWN.x, L.SPAWN.y + PLAYER_FEET - 2, 34, 10, 0x2D3047, 0.18).setDepth(-3);

    this._solid = this.physics.add.staticGroup();
    for (const b of L.BLOCKERS) this._solid.add(this.add.zone(b.x + b.w / 2, b.y + b.h / 2, b.w, b.h));
    this.physics.add.collider(this.player, this._solid);

    this._prompt = this.add.text(0, 0, '', {
      fontFamily: 'Nunito, system-ui, sans-serif', fontSize: '15px', fontStyle: 'bold', color: '#ffffff',
      backgroundColor: '#2D3047', padding: { x: 8, y: 4 },
    }).setOrigin(0.5, 1).setDepth(100).setVisible(false);

    for (const o of objectData) this._spawnObject(o);

    this.input.on('gameobjectdown', (pointer, go) => {
      if (this._arranging || this._panel) return;
      const entry = this._objects.find(x => x.container === go);
      if (entry) this._openObjectPanel(entry.data.id);
    });
    this.input.on('drag', (pointer, go, x, y) => {
      const entry = this._objects.find(e => e.container === go);
      if (entry) this._moveEntry(entry, x, y);
    });
    this.input.on('dragend', (pointer, go) => {
      const entry = this._objects.find(e => e.container === go);
      if (entry) this._saveEntryPosition(entry);
    });

    this._fitCamera();
  }

  // Swap the background in place: new art and bounds, every object re-snapped.
  _switchBackground(id) {
    this._backgroundId = id;
    const bg = backgroundById(id);
    this._bg = bg;
    const L = bg.layout;
    bg.createArt(this, L); // destroys the previous background's art itself
    this.cameras.main.setBackgroundColor(L.BACKDROP_COLOR);
    this.physics.world.setBounds(L.FLOOR.x, L.FLOOR.y, L.FLOOR.w, L.FLOOR.h);
    for (const entry of this._objects) {
      const { x, y } = this._snap(entry.preset, entry.data.fx * L.ROOM_W, entry.data.fy * L.ROOM_H);
      this._moveEntry(entry, x, y);
    }
    this._fitCamera();
  }

  _fitCamera() {
    if (!this._bg || !this._hud) return;
    const L = this._bg.layout;
    const top = this._hud.querySelector('.g-bar')?.offsetHeight ?? 0;
    const w = this.scale.width, h = Math.max(1, this.scale.height - top);
    const cam = this.cameras.main;
    cam.setViewport(0, top, w, h);
    cam.setZoom(Math.min(w / L.ROOM_W, h / L.ROOM_H));
    cam.centerOn(L.ROOM_W / 2, L.ROOM_H / 2);
    this._sharpenTexts();
  }

  // Phaser draws each text once, at its own size, as a small picture; the
  // camera zoom then stretches that picture and the letters go soft. Drawing
  // them at the zoomed size (times the screen's pixel density) keeps them crisp.
  _textResolution() {
    return Math.min(4, Math.max(1, this.cameras.main.zoom) * (window.devicePixelRatio || 1));
  }

  _sharpenTexts() {
    const r = this._textResolution();
    for (const t of [this._prompt, ...this._objects.flatMap(e => [e.badge, e.label])])
      if (t && t.style.resolution !== r) t.setResolution(r);
  }

  // Nearest legal origin for a preset: floor objects keep their whole
  // footprint inside a placement zone; wall items keep their whole picture
  // inside a wall zone (their origin is the hang point, at the top).
  _snap(preset, x, y) {
    const L = this._bg.layout;
    const zones = preset.mount === 'wall' ? L.WALL_ZONES : L.PLACEMENT_ZONES;
    let best = null, bestD = Infinity;
    for (const z of zones) {
      const d = distToRect(x, y, z);
      if (d < bestD) { bestD = d; best = z; }
    }
    if (!best) return { x, y };
    const clampTo = (v, lo, hi) => (lo > hi ? (lo + hi) / 2 : Math.min(hi, Math.max(lo, v)));
    if (preset.mount === 'wall') {
      const b = presetBounds(preset);
      return {
        x: Math.round(clampTo(x, best.x - b.x, best.x + best.w - (b.x + b.w))),
        y: Math.round(clampTo(y, best.y - b.y, best.y + best.h - (b.y + b.h))),
      };
    }
    const [fw, fh] = preset.footprint ?? [40, 12];
    return {
      x: Math.round(clampTo(x, best.x + fw / 2, best.x + best.w - fw / 2)),
      y: Math.round(clampTo(y, best.y + fh, best.y + best.h)),
    };
  }

  _footprintRect(preset, x, y) {
    const [fw, fh] = preset.footprint ?? [40, 12];
    return { x: x - fw / 2, y: y - fh, w: fw, h: fh };
  }

  _spawnObject(o) {
    const preset = PRESET_BY_KEY[o.preset];
    if (!preset) return null;
    const L = this._bg.layout;
    const { x, y } = this._snap(preset, o.fx * L.ROOM_W, o.fy * L.ROOM_H);
    const container = createObject(this, preset, x, y);
    const bounds = shapeBounds(container.objectConfig);
    container.setInteractive({
      hitArea: new Phaser.Geom.Rectangle(bounds.x, bounds.y, bounds.w, bounds.h),
      hitAreaCallback: Phaser.Geom.Rectangle.Contains,
      useHandCursor: true,
    });
    const entry = { data: { ...o }, preset, container, bounds, body: null };
    if (preset.mount !== 'wall') {
      const f = this._footprintRect(preset, x, y);
      entry.body = this.add.zone(f.x + f.w / 2, f.y + f.h / 2, f.w, f.h);
      this._solid.add(entry.body);
    }
    entry.badge = this.add.text(0, 0, '', {
      fontFamily: 'Nunito, system-ui, sans-serif', fontSize: '13px', fontStyle: 'bold', color: '#2D3047',
      backgroundColor: '#FFD84D', padding: { x: 6, y: 2 },
    }).setOrigin(0.5).setDepth(90);
    entry.label = this.add.text(0, 0, '', {
      fontFamily: 'Nunito, system-ui, sans-serif', fontSize: '13px', fontStyle: 'bold', color: '#2D3047',
      backgroundColor: '#FFF6E4', padding: { x: 6, y: 2 },
    }).setOrigin(0.5, 0).setDepth(90).setVisible(false);
    entry.badge.setResolution(this._textResolution());
    entry.label.setResolution(this._textResolution());
    this._objects.push(entry);
    if (this._arranging) this.input.setDraggable(container, true);
    this._moveEntry(entry, x, y);
    this._refreshEntry(entry);
    return entry;
  }

  _moveEntry(entry, rawX, rawY) {
    const { x, y } = this._snap(entry.preset, rawX, rawY);
    entry.container.setPosition(x, y);
    entry.container.setDepth(entry.preset.mount === 'wall' ? WALL_DEPTH : floorDepth(y));
    if (entry.body) {
      const f = this._footprintRect(entry.preset, x, y);
      entry.body.setPosition(f.x + f.w / 2, f.y + f.h / 2);
      entry.body.body.updateFromGameObject();
    }
    entry.badge.setPosition(x + entry.bounds.x + entry.bounds.w - 4, y + entry.bounds.y + 4);
    entry.label.setPosition(x, y + 4);
  }

  _refreshEntry(entry) {
    const n = this._posts.filter(p => p.objectId === entry.data.id).length;
    entry.badge.setText(String(n)).setVisible(n > 0);
    entry.label.setText(this._objectName(entry));
  }

  _objectName(entry) {
    return entry.data.label || entry.preset.name;
  }

  _entry(id) { return this._objects.find(e => e.data.id === id); }

  async _saveEntryPosition(entry) {
    const L = this._bg.layout;
    const fx = entry.container.x / L.ROOM_W, fy = entry.container.y / L.ROOM_H;
    if (Math.abs(fx - entry.data.fx) < 1e-4 && Math.abs(fy - entry.data.fy) < 1e-4) return;
    const before = { fx: entry.data.fx, fy: entry.data.fy };
    Object.assign(entry.data, { fx, fy });
    try {
      await storeRoomApi('POST', `/api/store-room/objects/${encodeURIComponent(entry.data.id)}`, { fx, fy });
    } catch (e) {
      Object.assign(entry.data, before);
      this._moveEntry(entry, before.fx * L.ROOM_W, before.fy * L.ROOM_H);
      this._flash(e.message);
    }
  }

  // A free spot for a new object: scan the zones for a place that doesn't
  // overlap another object or the player. Falls back to the first zone's centre.
  _freeSpot(preset) {
    const L = this._bg.layout;
    const wall = preset.mount === 'wall';
    const zones = wall ? L.WALL_ZONES : L.PLACEMENT_ZONES;
    // Whole drawn picture plus a small gap, so nothing lands behind
    // something taller or under the player.
    const box = (p, x, y) => {
      const b = presetBounds(p);
      return { x: x + b.x - 8, y: y + b.y - 8, w: b.w + 16, h: b.h + 16 };
    };
    const taken = this._objects
      .filter(e => (e.preset.mount === 'wall') === wall)
      .map(e => box(e.preset, e.container.x, e.container.y));
    if (!wall) taken.push({ x: this.player.x - 24, y: this.player.y - 48, w: 48, h: 48 + PLAYER_FEET });
    // Nearest the player first, so the new object appears where they're looking.
    const spots = [];
    for (const z of zones)
      for (let y = z.y; y <= z.y + z.h; y += 24)
        for (let x = z.x; x <= z.x + z.w; x += 24) spots.push(this._snap(preset, x, y));
    spots.sort((a, b) => Phaser.Math.Distance.Between(a.x, a.y, this.player.x, this.player.y)
      - Phaser.Math.Distance.Between(b.x, b.y, this.player.x, this.player.y));
    const free = spots.find(s => !taken.some(t => rectsOverlap(t, box(preset, s.x, s.y))));
    const z = zones[0];
    return free ?? this._snap(preset, z.x + z.w / 2, z.y + z.h / 2);
  }

  // ── Frame ─────────────────────────────────────────────────────────────────
  update(time, delta) {
    if (!this._ready) return;
    const body = this.player.body;
    body.setVelocity(0);
    if (!this._panel) {
      let vx = 0, vy = 0;
      if (this._cursors.left.isDown || this._wasd.left.isDown) vx -= 1;
      if (this._cursors.right.isDown || this._wasd.right.isDown) vx += 1;
      if (this._cursors.up.isDown || this._wasd.up.isDown) vy -= 1;
      if (this._cursors.down.isDown || this._wasd.down.isDown) vy += 1;
      body.setVelocity(vx, vy);
      body.velocity.normalize().scale(SPEED);
    }
    updateCharacter(this.player, { moving: body.velocity.lengthSq() > 0, facingX: body.velocity.x, delta });
    this.player.setDepth(floorDepth(this.player.y + PLAYER_FEET));
    this._shadow.setPosition(this.player.x, this.player.y + PLAYER_FEET - 2);
    this._bg.animateArt?.(this, time);

    this._near = this._panel || this._arranging ? null : this._nearestObject();
    for (const e of this._objects) e.label.setVisible(this._arranging || e === this._near);
    if (this._near) {
      const c = this._near.container;
      this._prompt.setText(`E  open ${this._objectName(this._near)}`)
        .setPosition(c.x, c.y + this._near.bounds.y - 8).setVisible(true);
      this._near.label.setVisible(false); // the prompt already names it
    } else {
      this._prompt.setVisible(false);
    }
  }

  // Floor objects: within reach of the footprint. Wall items: standing near
  // the back wall, below the item.
  _nearestObject() {
    const L = this._bg.layout;
    const px = this.player.x, py = this.player.y + PLAYER_FEET / 2;
    let best = null, bestD = Infinity;
    for (const e of this._objects) {
      const { x, y } = e.container;
      let d;
      if (e.preset.mount === 'wall') {
        if (py > L.FLOOR.y + 90) continue;
        d = Math.max(0, Math.abs(px - x) - e.bounds.w / 2);
        if (d > 30) continue;
      } else {
        d = distToRect(px, py, this._footprintRect(e.preset, x, y));
        if (d > 44) continue;
      }
      if (d < bestD) { bestD = d; best = e; }
    }
    return best;
  }

  // ── HUD ───────────────────────────────────────────────────────────────────
  _createHud() {
    const el = document.createElement('div');
    el.id = HUD_ID;
    el.innerHTML = `<style>${STYLE}</style><div class="g-bar"></div><div class="g-hint"></div><div class="g-layer"></div>`;
    document.body.appendChild(el);
    this._hud = el;
    el.addEventListener('click', e => {
      const a = e.target.closest('[data-act]');
      if (a && !a.disabled) this._action(a.dataset.act, a.dataset);
      else if (e.target.classList.contains('g-shade') && !this._busy) this._closePanel();
    });
    this._renderBar();
  }

  _renderBar() {
    if (!this._hud) return;
    const ready = this._ready;
    this._hud.querySelector('.g-bar').innerHTML = `
      <button class="g-btn" data-act="profile">‹ Profile</button>
      <h1>My Store Room</h1>
      <span class="g-grow"></span>
      <button class="g-btn" data-act="scroll">Scroll mode</button>
      <button class="g-btn g-primary" data-act="place" ${ready ? '' : 'disabled'}>+ Place object</button>
      <button class="g-btn ${this._arranging ? 'on' : ''}" data-act="arrange" ${ready ? '' : 'disabled'}>${this._arranging ? 'Done arranging' : 'Arrange'}</button>
      <button class="g-btn" data-act="background" ${ready ? '' : 'disabled'}>Background</button>`;
    const hint = this._hud.querySelector('.g-hint');
    hint.style.display = ready && !this._panel ? '' : 'none';
    hint.innerHTML = this._arranging
      ? 'Drag objects to move them · <b>Done arranging</b> when finished'
      : this._objects.length
        ? '<b>WASD</b> or arrows to walk · <b>E</b> near an object (or click it) to open it'
        : 'Your room is empty · <b>+ Place object</b> to add a shelf, a jar or a pinboard';
    this._fitCamera();
  }

  _status(msg, retry = false) {
    const layer = this._hud?.querySelector('.g-layer');
    if (!layer) return;
    layer.innerHTML = msg
      ? `<div class="g-status"><p style="margin:0 0 8px">${esc(msg)}</p>${retry ? '<button class="g-btn" data-act="retry">Try again</button>' : ''}</div>`
      : '';
  }

  _flash(msg) {
    const hint = this._hud?.querySelector('.g-hint');
    if (!hint) return;
    hint.style.display = '';
    hint.innerHTML = `⚠ ${esc(msg)}`;
    clearTimeout(this._flashTimer);
    this._flashTimer = setTimeout(() => this._renderBar(), 4000);
  }

  // ── Panels ────────────────────────────────────────────────────────────────
  _openPanel(panel) {
    this._panel = panel;
    // Let typed letters reach the panel's text fields instead of the game.
    this.input.keyboard.disableGlobalCapture();
    this.input.keyboard.enabled = false;
    this._renderPanel();
    this._renderBar();
  }

  _closePanel() {
    this._panel = null;
    this._hud.querySelector('.g-layer').innerHTML = '';
    this.input.keyboard.enabled = true;
    this.input.keyboard.enableGlobalCapture();
    this.input.keyboard.resetKeys(); // no key left "held" from before the panel opened
    this._renderBar();
  }

  _renderPanel() {
    const p = this._panel;
    const layer = this._hud.querySelector('.g-layer');
    if (!p) { layer.innerHTML = ''; return; }
    let html = '';
    if (p.kind === 'object') html = this._objectPanelHtml(this._entry(p.id));
    else if (p.kind === 'place') html = this._placePanelHtml();
    else if (p.kind === 'background') html = this._backgroundPanelHtml();
    layer.innerHTML = `<div class="g-shade"><div class="g-panel" role="dialog" aria-modal="true">${html}</div></div>`;
    if (p.kind === 'place') {
      layer.querySelectorAll('[data-thumb]').forEach(slot => slot.replaceWith(presetThumb(PRESET_BY_KEY[slot.dataset.thumb])));
    }
  }

  _openObjectPanel(id) {
    if (!this._entry(id)) return;
    this._openPanel({ kind: 'object', id });
  }

  _objectPanelHtml(entry) {
    if (!entry) return '';
    const id = entry.data.id;
    const held = this._posts.filter(p => p.objectId === id)
      .sort((a, b) => (b.happenedOn ?? '').localeCompare(a.happenedOn ?? ''));
    const unplaced = this._posts.filter(p => !p.objectId)
      .sort((a, b) => (b.happenedOn ?? '').localeCompare(a.happenedOn ?? ''));
    const items = held.length
      ? held.map(p => `<div class="g-item"><span class="g-t" title="${esc(p.title)}">${esc(p.title)}</span>
          <span class="g-meta">${esc(formatDay(p.happenedOn))}</span>
          <button class="g-btn g-small" data-act="openpost" data-id="${esc(p.id)}">Open</button>
          <button class="g-btn g-small" data-act="takeout" data-id="${esc(p.id)}">Take out</button></div>`).join('')
      : `<p class="g-meta" style="margin:4px 0">Nothing in here yet.</p>`;
    const add = !this._posts.length
      ? `<p class="g-meta">Write posts in scroll mode, then put them in here.</p>`
      : unplaced.length
        ? `<div class="g-row"><select id="g-addpost" style="flex:1">${unplaced.map(p =>
            `<option value="${esc(p.id)}">${esc(p.title)}${p.happenedOn ? ` (${esc(formatDay(p.happenedOn))})` : ''}</option>`).join('')}</select>
            <button class="g-btn g-teal" data-act="putin">Put in</button></div>`
        : `<p class="g-meta">Every post is already in an object. Take one out of another object first.</p>`;
    return `
      <div class="g-row"><h2 style="flex:1">${esc(this._objectName(entry))}</h2>
        <button class="g-btn g-small" data-act="close" aria-label="Close">✕</button></div>
      <div class="g-meta">${held.length} post${held.length === 1 ? '' : 's'} inside</div>
      <div class="g-sec">Posts in here</div>${items}
      <div class="g-sec">Put a post in</div>${add}
      <div class="g-sec">Label <span class="g-meta" style="font-weight:400">(shown when you walk up to it)</span></div>
      <div class="g-row"><input id="g-label" style="flex:1" maxlength="${OBJECT_LIMITS.LABEL_MAX}" value="${esc(entry.data.label)}" placeholder="${esc(entry.preset.name)}" />
        <button class="g-btn" data-act="rename">Save</button></div>
      <div class="g-error" id="g-error"></div>
      <div class="g-row" style="margin-top:12px"><span class="g-grow"></span>
        <button class="g-btn g-danger" data-act="deleteobj">Delete object</button></div>`;
  }

  _placePanelHtml() {
    const n = this._objects.length;
    const full = n >= OBJECT_LIMITS.OBJECTS_MAX;
    return `
      <div class="g-row"><h2 style="flex:1">Place an object</h2>
        <button class="g-btn g-small" data-act="close" aria-label="Close">✕</button></div>
      <div class="g-meta">${full ? `Your room is full (${OBJECT_LIMITS.OBJECTS_MAX} objects). Delete one to make space.`
        : `Pick one and it appears near you. Use Arrange to move it. ${n} of ${OBJECT_LIMITS.OBJECTS_MAX} placed.`}</div>
      <div class="g-grid">${PRESETS.map(p => `<button class="g-card" data-act="placepreset" data-key="${esc(p.key)}" ${full ? 'disabled' : ''}>
        <span data-thumb="${esc(p.key)}"></span>${esc(p.name)}<span class="g-meta" style="font-weight:400">${p.mount === 'wall' ? 'Hangs on the wall' : 'Stands on the floor'}</span></button>`).join('')}</div>
      <div class="g-error" id="g-error"></div>`;
  }

  // A miniature of a background for the picker. Its art module paints into
  // this scene's texture manager through a stand-in scene that places
  // nothing, then the painted canvas is scaled down to an image. Painted at
  // most once per background per visit.
  _backgroundThumb(bg) {
    this._bgThumbs ??= new Map();
    if (this._bgThumbs.has(bg.id)) return this._bgThumbs.get(bg.id);
    let url = '';
    try {
      let key = null;
      const stub = { setOrigin() { return stub; }, setDepth() { return stub; }, destroy() {} };
      const image = (x, y, k) => { key ??= k; return stub; }; // the art's first image is its shell
      bg.createArt({ textures: this.textures, add: { image }, storeRoomArt: null }, bg.layout);
      const src = key && this.textures.exists(key) && this.textures.get(key).getSourceImage();
      if (src) {
        const L = bg.layout;
        const c = document.createElement('canvas');
        c.width = 320; c.height = 180;
        const ctx = c.getContext('2d');
        ctx.fillStyle = L.BACKDROP_COLOR;
        ctx.fillRect(0, 0, c.width, c.height);
        ctx.drawImage(src, 0, 0, L.ROOM_W, L.ROOM_H, 0, 0, c.width, c.height);
        url = c.toDataURL('image/png');
      }
    } catch (e) {
      console.warn('[StoreRoom] background preview failed:', e);
    }
    this._bgThumbs.set(bg.id, url);
    return url;
  }

  _backgroundPanelHtml() {
    return `
      <div class="g-row"><h2 style="flex:1">Choose a background</h2>
        <button class="g-btn g-small" data-act="close" aria-label="Close">✕</button></div>
      <div class="g-meta">Your objects and posts stay where they are.</div>
      <div class="g-grid g-bggrid">${BACKGROUNDS.map(b => {
        const thumb = this._backgroundThumb(b);
        return `<button class="g-card ${b.id === this._bg.id ? 'on' : ''}" data-act="pickbg" data-id="${esc(b.id)}">
          ${thumb ? `<img class="g-bgthumb" src="${thumb}" alt="" />` : `<span class="g-bgthumb" style="background:${esc(b.layout.BACKDROP_COLOR)}"></span>`}
          ${esc(b.name)}${b.id === this._bg.id ? '<span class="g-meta" style="font-weight:400">Current</span>' : ''}</button>`;
      }).join('')}</div>
      <div class="g-error" id="g-error"></div>`;
  }

  _setArranging(on) {
    this._arranging = on;
    for (const e of this._objects) this.input.setDraggable(e.container, on);
    this._renderBar();
  }

  // ── Actions ───────────────────────────────────────────────────────────────
  async _action(act, d) {
    if (this._busy) return;
    const panelId = this._panel?.id;
    switch (act) {
      case 'profile': this.scene.start('ProfileScene', this._profileData); break;
      case 'scroll': this.scene.start('StoreRoomScene', { self: this._self, profileData: this._profileData }); break;
      case 'retry': this._status('Opening your Store Room…'); this._load(); break;
      case 'close': this._closePanel(); break;
      case 'place': this._setArranging(false); this._openPanel({ kind: 'place' }); break;
      case 'background': this._setArranging(false); this._openPanel({ kind: 'background' }); break;
      case 'arrange': this._setArranging(!this._arranging); break;

      case 'placepreset': {
        const preset = PRESET_BY_KEY[d.key];
        const L = this._bg.layout;
        const spot = this._freeSpot(preset);
        await this._run(async () => {
          const { object } = await storeRoomApi('POST', '/api/store-room/objects',
            { preset: d.key, fx: spot.x / L.ROOM_W, fy: spot.y / L.ROOM_H });
          this._spawnObject(object);
          this._closePanel();
        });
        break;
      }
      case 'pickbg': {
        if (d.id === this._bg.id) { this._closePanel(); break; }
        await this._run(async () => {
          await storeRoomApi('POST', '/api/store-room/background', { backgroundId: d.id });
          this._switchBackground(d.id);
          this._closePanel();
        });
        break;
      }
      case 'openpost':
        this.scene.start('StoreRoomScene', { self: this._self, profileData: this._profileData, openPostId: d.id, returnTo: 'game' });
        break;
      case 'putin':
      case 'takeout': {
        const postId = act === 'putin' ? this._hud.querySelector('#g-addpost')?.value : d.id;
        if (!postId) break;
        await this._run(async () => {
          const { post } = await storeRoomApi('POST', `/api/store-room/posts/${encodeURIComponent(postId)}/object`,
            { objectId: act === 'putin' ? panelId : null });
          const i = this._posts.findIndex(p => p.id === post.id);
          if (i >= 0) this._posts[i] = post;
          this._objects.forEach(e => this._refreshEntry(e));
          this._renderPanel();
        });
        break;
      }
      case 'rename': {
        const entry = this._entry(panelId);
        const label = cleanLabel(this._hud.querySelector('#g-label')?.value);
        await this._run(async () => {
          const { object } = await storeRoomApi('POST', `/api/store-room/objects/${encodeURIComponent(panelId)}`, { label });
          entry.data.label = object.label;
          this._refreshEntry(entry);
          this._renderPanel();
        });
        break;
      }
      case 'deleteobj': {
        const entry = this._entry(panelId);
        const n = this._posts.filter(p => p.objectId === panelId).length;
        const msg = n
          ? `Delete ${this._objectName(entry)}? The ${n} post${n === 1 ? '' : 's'} inside will be kept, just not in an object.`
          : `Delete ${this._objectName(entry)}?`;
        if (!window.confirm(msg)) return;
        await this._run(async () => {
          await storeRoomApi('POST', `/api/store-room/objects/${encodeURIComponent(panelId)}/delete`);
          for (const p of this._posts) if (p.objectId === panelId) p.objectId = null;
          entry.container.destroy();
          entry.badge.destroy();
          entry.label.destroy();
          if (entry.body) { this._solid.remove(entry.body, true, true); }
          this._objects = this._objects.filter(e => e !== entry);
          this._closePanel();
        });
        break;
      }
    }
  }

  // Runs one server action with the panel's buttons disabled; shows a failure in it.
  async _run(fn) {
    this._busy = true;
    const buttons = [...this._hud.querySelectorAll('.g-panel button')];
    buttons.forEach(b => { b.disabled = true; });
    try {
      await fn();
    } catch (e) {
      const errEl = this._hud?.querySelector('#g-error');
      if (errEl) errEl.textContent = e.message; else this._flash(e.message);
      buttons.forEach(b => { b.disabled = false; });
    } finally {
      this._busy = false;
    }
  }
}
