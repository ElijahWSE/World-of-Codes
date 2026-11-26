export const name = 'Aetherial Crystal Glade';

export const gameAnchorX = 800;
export const gameAnchorY = 600;

export function onLoad(scene) {
}

export function onCreate(scene) {
scene.roomData = {};

// Background base
const bg = scene.add.graphics();
bg.fillStyle(0x0f172a, 1);
bg.fillRect(0, 0, 1600, 1200);

// Sky & Horizon
const sky = scene.add.graphics();
sky.fillStyle(0x1e293b, 1);
sky.fillRect(0, 0, 1600, 300);

const horizon = scene.add.graphics();
horizon.fillStyle(0x334155, 1);
horizon.beginPath();
horizon.moveTo(0, 300);
horizon.lineTo(400, 200);
horizon.lineTo(800, 250);
horizon.lineTo(1200, 180);
horizon.lineTo(1600, 300);
horizon.closePath();
horizon.fillPath();

// Ground
const ground = scene.add.graphics();
ground.fillStyle(0x312e81, 1);
ground.fillRect(0, 300, 1600, 900);

// Bioluminescent plants
for(let i=0; i<20; i++){
const g = scene.add.graphics();
g.fillStyle(0x8b5cf6, 0.6);
g.fillCircle(Math.random()*1600, 300 + Math.random()*800, 10 + Math.random()*20);
}

// Decorative Trees
const drawTree = (x, y) => {
const g = scene.add.graphics();
g.fillStyle(0x5b21b6, 1);
g.fillRect(x, y, 40, 150);
g.fillStyle(0x7c3aed, 1);
g.fillCircle(x+20, y, 40);
};
drawTree(200, 400);
drawTree(1400, 500);

// Floating Orb (Game Anchor)
scene.roomData.orb = scene.add.graphics();
scene.roomData.orb.fillStyle(0x22d3ee, 1);
scene.roomData.orb.fillCircle(800, 600, 20);
scene.tweens.add({ targets: scene.roomData.orb, y: -50, duration: 2000, yoyo: true, repeat: -1 });

scene.player.body.reset(800, 600);
scene.cameras.main.setBounds(0, 0, 1600, 1200);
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