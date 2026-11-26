export const name = 'The Trenches: 2145 - Refurbished';

export const gameAnchorX = 800;
export const gameAnchorY = 150;

export function onLoad(scene) {
}

export function onCreate(scene) {
scene.roomData = {};

// Brighter Sky
const sky = scene.add.graphics();
sky.fillStyle(0x87CEEB, 1);
sky.fillRect(0, 0, 1600, 300);

// Arena Floor
const floor = scene.add.graphics();
floor.fillStyle(0x4a4a4a, 1);
floor.fillRect(0, 300, 1600, 900);

// Safe Haven Zone
const safeZone = scene.add.rectangle(200, 500, 200, 200, 0x00ff00, 0.2);
scene.add.text(120, 420, "SAFE HAVEN", { color: '#00ff00', fontSize: '20px' });

// Enterable Buildings
const buildDetails = [
{ x: 500, y: 700, w: 200, h: 150, color: 0x8b4513 },
{ x: 1000, y: 500, w: 250, h: 200, color: 0x555555 }
];

buildDetails.forEach(b => {
scene.add.rectangle(b.x, b.y, b.w, b.h, b.color).setDepth(1);
scene.add.circle(b.x - 50, b.y + 20, 15, 0x333333).setDepth(2); // Barrel
scene.add.rectangle(b.x + 40, b.y - 20, 40, 20, 0x222222).setDepth(2); // Table
});

// Trench Obstacles
for(let i=0; i<8; i++) {
const x = 300 + (i % 4) * 300;
const y = 800 + Math.floor(i / 4) * 200;
scene.add.rectangle(x, y, 150, 60, 0x333333).setDepth(1);
}

// Glowing Orb Focal Point
const orb = scene.add.circle(800, 150, 40, 0xff00ff);
scene.tweens.add({ targets: orb, alpha: 0.2, duration: 1000, yoyo: true, repeat: -1 });

// ── exit trigger (keep this block exactly as-is) ──────────────────
scene.add.rectangle(800, 1160, 120, 30, 0x333333);
scene.add.text(800, 1160, 'EXIT', { fontSize: '16px', fill: '#ffffff' }).setOrigin(0.5);
const exitZone = scene.add.zone(800, 1155, 120, 40);
scene.physics.world.enable(exitZone, Phaser.Physics.Arcade.STATIC_BODY);
scene.roomData.exitZone = exitZone;
scene.roomData.player = scene.player;
}

export function onUpdate(scene) {
// ── exit check (keep this block exactly as-is) ────────────────────
const d = scene.roomData;
if (d.player && d.exitZone) {
const hit = Phaser.Geom.Intersects.RectangleToRectangle(
d.player.getBounds(), d.exitZone.getBounds()
);
if (hit) scene.exitRoom();
}

// ── per-frame animation logic goes here ───────────────────────────
// Handled by base game logic
}

export function onExit(scene) {
scene.roomData = null;
}