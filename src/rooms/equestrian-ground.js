export const name = 'Equestrian Championship Grounds';

export function onLoad(scene) {
}

export function onCreate(scene) {
scene.roomData = {};

const gfx = scene.add.graphics();

// Draw sky background
gfx.fillStyle(0x87CEEB, 1);
gfx.fillRect(0, 0, 1600, 300);

// Draw FULL grass floor covering the entire area (0 to 1200 y)
gfx.fillStyle(0x48BB78, 1);
gfx.fillRect(0, 300, 1600, 900);

// Silhouette mountains
gfx.fillStyle(0x4A5568, 1);
gfx.fillTriangle(0, 300, 200, 100, 400, 300);
gfx.fillTriangle(300, 300, 500, 50, 700, 300);
gfx.fillTriangle(600, 300, 800, 150, 1000, 300);
gfx.fillTriangle(900, 300, 1200, 100, 1500, 300);

// Draw circular racing track
const path = new Phaser.Curves.Path(800, 700);
path.ellipseTo(600, 400, 0, 360, false, 0);
gfx.lineStyle(100, 0xD69E2E, 1);
path.draw(gfx);
gfx.lineStyle(10, 0xFFFFFF, 0.3);
path.draw(gfx);

// Draw 5 larger stables placed near the gear area (center of the grass area)
for (let i = 0; i < 5; i++) {
const startX = 200 + (i * 90);
gfx.fillStyle(0x744210, 1);
gfx.fillRect(startX, 650, 70, 100);
gfx.fillStyle(0x975A16, 1);
gfx.fillTriangle(startX, 650, startX + 35, 580, startX + 70, 650);
gfx.fillStyle(0x4A2511, 1);
gfx.fillRect(startX + 20, 700, 30, 50);
}

// Gear area
gfx.fillStyle(0xED8936, 1);
gfx.fillRect(50, 700, 120, 80);
scene.add.text(60, 715, "GEAR & HELMETS", { fontSize: '14px', fill: '#FFF' });

// Pond
gfx.fillStyle(0x3182CE, 1);
gfx.fillCircle(1300, 900, 100);
scene.roomData.ripple = scene.add.circle(1300, 900, 50, 0x63B3ED, 0.6);

scene.player.body.reset(200, 500);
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
if (scene.roomData.ripple) {
scene.roomData.ripple.setScale(1 + Math.sin(scene.time.now / 500) * 0.5);
}
}

export function onExit(scene) {
scene.roomData = null;
}