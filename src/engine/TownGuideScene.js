// TownGuideScene.js — screen-space HUD drawn over the town square (Codex
// redesign, 2026-11-26; "FieldGuide" in the prototype): a title card, a
// mini town map with a "you are here" pin, a bottom key-hint bar, and the
// dusk colour wash. Launched by WorldScene and slept/woken alongside it, so
// it never shows over rooms, mini-games or the profile overlay.
//
// Reads from WorldScene (this.town): portals [{ p: slot, name }] for the map,
// player for the pin, dusk for lighting, guideAction for the hint bar.
// Placement leaves room for WorldScene's DOM buttons (Main World badge
// top-left; Sign Out / My Profile / Players Online top-right).

import Phaser from 'phaser';
import { CITY_W, CITY_H, CITY_X0, CITY_Y0, HUB_BOUNDS, ROAD_LOOPS } from '../shared/townSquareLayout.js';
import { ART as A, tint, phaserText, createEmblem } from './townSquareArt.js';

const TOP_CLEARANCE   = 40; // below the "Main World" badge
const RIGHT_CLEARANCE = 92; // below the top-right DOM buttons

export default class TownGuideScene extends Phaser.Scene {
  constructor() { super({ key: 'TownGuideScene' }); }

  create() {
    this.town = this.scene.get('WorldScene');
    this.nightWash = this.add.rectangle(0, 0, 1, 1, tint(A.night), 0).setOrigin(0);
    createEmblem(this);
    this.panel = this.add.graphics();
    this.badge = this.add.image(0, 0, 'garden-emblem');
    this.title = phaserText(this, 0, 0, 'World of Codes', 27, A.deep, A.paper).setFontStyle('bold').setOrigin(0, .5);
    this.location = phaserText(this, 0, 0, 'Dragon Playground', 14, A.teal, A.paper).setOrigin(0, .5);
    this.mapInk = this.add.graphics(); this.pin = this.add.graphics();
    this.mapTitle = phaserText(this, 0, 0, 'Town map', 14, A.ink, A.paper).setOrigin(0, .5);
    this.north = phaserText(this, 0, 0, 'N', 12, A.teal, A.paper);
    this.hints = phaserText(this, 0, 0, '', 15, A.cream, A.deep);
    this.lastPrompt = ''; this.lastPin = '';

    const onMapChange = () => this.drawMap();
    const onLighting = dusk => {
      this.tweens.killTweensOf(this.nightWash);
      this.tweens.add({ targets: this.nightWash, fillAlpha: dusk ? .32 : 0, duration: 550 });
    };
    this.town.events.on('map-change', onMapChange);
    this.town.events.on('lighting', onLighting);
    this.scale.on('resize', this.layout, this);
    this.events.once('shutdown', () => {
      this.town.events.off('map-change', onMapChange);
      this.town.events.off('lighting', onLighting);
      this.scale.off('resize', this.layout, this);
    });
    this.layout();
  }

  layout() {
    const { width: w, height: h } = this.scale, small = w < 620, m = small ? 9 : 20;
    this.nightWash.setDisplaySize(w, h);
    const g = this.panel; g.clear();
    const tagW = small ? Math.min(236, w - 126) : 310, tagH = small ? 55 : 74;
    const card = (x, y, ww, hh) => {
      g.fillStyle(tint(A.deep), .16).fillRoundedRect(x + 2, y + 4, ww, hh, 9);
      g.fillStyle(tint(A.paper), .98).fillRoundedRect(x, y, ww, hh, 9);
      g.lineStyle(1.7, tint(A.ink), .9).strokeRoundedRect(x, y, ww, hh, 9);
      g.lineStyle(1, tint(A.ochre), .63).strokeRoundedRect(x + 4, y + 4, ww - 8, hh - 8, 6);
    };
    const top = m + TOP_CLEARANCE;
    card(m, top, tagW, tagH);
    this.badge.setPosition(m + (small ? 27 : 39), top + tagH / 2).setScale(small ? .64 : .9);
    const tx = m + (small ? 52 : 75);
    this.title.setFontSize(small ? 20 : 27).setPosition(tx, top + tagH * .39);
    this.title.setScale(Math.min(1, (m + tagW - tx - 11) / this.title.width));
    this.location.setFontSize(small ? 12 : 14).setPosition(tx + 1, top + tagH * .71);
    this.mapGeom = { x: w - m - (small ? 100 : 155), y: m + RIGHT_CLEARANCE, w: small ? 100 : 155, h: small ? 83 : 120 };
    const b = this.mapGeom; card(b.x, b.y, b.w, b.h);
    this.mapTitle.setPosition(b.x + 10, b.y + 15).setFontSize(small ? 12 : 14); this.north.setPosition(b.x + b.w - 17, b.y + 15).setVisible(!small);
    this.drawMap(); this.lastPin = '';
    const bw = Math.min(w - 2 * m, 680), bh = small ? 57 : 38;
    g.fillStyle(tint(A.deep), .94).fillRoundedRect((w - bw) / 2, h - m - bh, bw, bh, 11);
    g.lineStyle(1, tint(A.butter), .82).strokeRoundedRect((w - bw) / 2 + 3, h - m - bh + 3, bw - 6, bh - 6, 8);
    this.hints.setFontSize(small ? 13 : 15).setAlign('center').setPosition(w / 2, h - m - bh / 2);
    this.lastPrompt = '';
  }

  mapPoint(x, y) {
    const b = this.mapGeom; return [b.x + 10 + (x - CITY_X0) / CITY_W * (b.w - 20), b.y + 26 + (y - CITY_Y0) / CITY_H * (b.h - 35)];
  }

  drawMap() {
    if (!this.mapGeom) return;
    const g = this.mapInk, b = this.mapGeom; g.clear();
    g.fillStyle(tint(A.paving), .65).fillRoundedRect(b.x + 9, b.y + 25, b.w - 18, b.h - 33, 3);
    for (const portal of this.town.portals ?? []) {
      const p = portal.p;
      const shape = p.points.map(pt => { const [x, y] = this.mapPoint(...pt); return { x, y }; });
      g.fillStyle(portal.name ? p.color : tint(A.stoneShade), portal.name ? .95 : .53).fillPoints(shape, true);
    }
    for (const loop of ROAD_LOOPS) {
      const shape = loop.map(pt => { const [x, y] = this.mapPoint(...pt); return { x, y }; });
      g.lineStyle(1, tint(A.tar), .7).strokePoints(shape, true);
    }
    const [x, y] = this.mapPoint(HUB_BOUNDS.x, HUB_BOUNDS.y);
    const [xx, yy] = this.mapPoint(HUB_BOUNDS.x + HUB_BOUNDS.w, HUB_BOUNDS.y + HUB_BOUNDS.h);
    g.fillStyle(tint(A.grass)).fillRoundedRect(x, y, xx - x, yy - y, 2);
  }

  update() {
    const s = this.town; if (!s.player) return;
    const { x, y } = s.player, small = this.scale.width < 620, h = HUB_BOUNDS;
    const place = (x >= h.x && x <= h.x + h.w && y >= h.y && y <= h.y + h.h) ? 'Dragon Playground' : 'Town streets';
    const loc = place + '  ·  ' + (s.dusk ? 'Dusk' : 'Day');
    if (this.location.text !== loc) this.location.setText(loc);
    const action = s.guideAction || 'Walk up to a portal';
    const msg = (small ? 'WASD / arrows  Move\n' : 'WASD / arrows  Move      ·    ') + action + '    ·    N  ' + (s.dusk ? 'Daylight' : 'Dusk');
    if (this.lastPrompt !== msg) { this.hints.setText(msg); this.lastPrompt = msg; }
    const [px, py] = this.mapPoint(x, y), pos = px.toFixed(1) + ',' + py.toFixed(1);
    if (pos !== this.lastPin) {
      this.pin.clear().fillStyle(tint(A.paper)).fillCircle(px, py, 4.5).fillStyle(tint(A.deep)).fillCircle(px, py, 3.2).fillStyle(tint(A.gold)).fillCircle(px, py, 1.7); this.lastPin = pos;
    }
  }
}
