export const name = 'Twilight Ember Grove';

export const gameAnchorX = 1400;
export const gameAnchorY = 900;

export function onLoad(scene) {
}

export function onCreate(scene) {
scene.roomData = {};

const gfx = scene.add.graphics();

gfx.fillStyle(0x2d1b10, 1);
gfx.fillRect(0, 0, 1600, 300);

gfx.fillStyle(0x1a0f08, 1);
gfx.beginPath();
gfx.moveTo(0, 300);
gfx.lineTo(200, 200);
gfx.lineTo(400, 280);
gfx.lineTo(600, 150);
gfx.lineTo(800, 250);
gfx.lineTo(1000, 180);
gfx.lineTo(1200, 270);
gfx.lineTo(1600, 220);
gfx.lineTo(1600, 300);
gfx.closePath();
gfx.fillPath();

scene.roomData.dots = [];
for(let i=0; i<25; i++) {
const dot = scene.add.circle(
Math.random() * 1600,
Math.random() * 250,
1 + Math.random() * 2,
0xffd700
);
scene.tweens.add({
targets: dot,
alpha: { from: 0.2, to: 1 },
duration: 1000 + Math.random() * 2000,
yoyo: true,
repeat: -1
});
scene.roomData.dots.push(dot);
}

gfx.fillStyle(0x3e2723, 1);
gfx.fillRect(0, 300, 1600, 900);

gfx.fillStyle(0x5d4037, 1);
for(let i=0; i<10; i++) {
gfx.fillRect(100 + i * 150, 400 + (i%2)*100, 40, 150);
}

const orb = scene.add.circle(1400, 900, 40, 0xffa000);
orb.setBlendMode(Phaser.BlendModes.ADD);
scene.tweens.add({
targets: orb,
scale: { from: 1, to: 1.5 },
alpha: { from: 0.5, to: 1 },
duration: 2000,
yoyo: true,
repeat: -1
});

scene.player.body.reset(800, 800);
scene.cameras.main.startFollow(scene.player, true, 0.1, 0.1);
scene.cameras.main.setBounds(0, 0, 1600, 1200);

scene.add.rectangle(800, 1160, 120, 30, 0x333333);
scene.add.text(800, 1160, 'EXIT', { fontSize: '16px', fill: '#ffffff' }).setOrigin(0.5);
const exitZone = scene.add.zone(800, 1155, 120, 40);
scene.physics.world.enable(exitZone, Phaser.Physics.Arcade.STATIC_BODY);
scene.roomData.exitZone = exitZone;
scene.roomData.player = scene.player;
}

export function onUpdate(scene) {
const d = scene.roomData;
if (d.player && d.exitZone) {
const hit = Phaser.Geom.Intersects.RectangleToRectangle(
d.player.getBounds(), d.exitZone.getBounds()
);
if (hit) scene.exitRoom();
}
}

export function onExit(scene) {
scene.roomData = null;
}