export const name = 'Neon Horizon Plaza';

export const gameAnchorX = 1200;
export const gameAnchorY = 400;

export function onLoad(scene) {
}

export function onCreate(scene) {
scene.roomData = {};

scene.cameras.main.setBounds(0, 0, 1600, 1200);

// Background: Sky and Atmosphere
const bg = scene.add.graphics();
bg.fillStyle(0x87CEEB, 1);
bg.fillRect(0, 0, 1600, 300);

// Horizon mountains silhouettes
bg.fillStyle(0x4A5568, 1);
bg.fillTriangle(0, 300, 200, 150, 400, 300);
bg.fillTriangle(300, 300, 600, 100, 900, 300);
bg.fillTriangle(800, 300, 1200, 200, 1600, 300);

// City Floor
bg.fillStyle(0x2D3748, 1);
bg.fillRect(0, 300, 1600, 900);

// Buildings
for(let i = 0; i < 8; i++) {
const x = 100 + i * 200;
const h = 400 + Math.random() * 300;
const gfx = scene.add.graphics();
gfx.fillStyle(0x1A202C, 1);
gfx.fillRect(x, 600 - h, 100, h);
gfx.fillStyle(0x63B3ED, 0.6);
gfx.fillRect(x + 10, 610 - h, 80, h - 20);
}

// Floating Gardens
const garden = scene.add.graphics();
garden.fillStyle(0x48BB78, 1);
garden.fillCircle(400, 450, 50);

// Animated Focal Point (Glowing Orb)
scene.roomData.orb = scene.add.circle(1200, 400, 20, 0xF6E05E);
scene.tweens.add({
targets: scene.roomData.orb,
scale: 1.5,
alpha: 0.5,
yoyo: true,
repeat: -1,
duration: 1000
});

scene.player.body.reset(800, 800);
scene.cameras.main.startFollow(scene.player, true, 0.1, 0.1);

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
}

export function onExit(scene) {
scene.roomData = null;
}