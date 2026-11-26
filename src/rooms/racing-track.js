export const name = 'The Infinite White Void';

export function onLoad(scene) {
}

export function onCreate(scene) {
scene.roomData = {};

scene.cameras.main.setBackgroundColor('#ffffff');
scene.physics.world.setBounds(0, 0, 1600, 1200);

const bgGfx = scene.add.graphics();
bgGfx.lineStyle(2, 0xffffff, 1);
bgGfx.beginPath();
bgGfx.moveTo(0, 300);
bgGfx.lineTo(1600, 300);
bgGfx.strokePath();

bgGfx.fillStyle(0xffffff, 1);
bgGfx.lineStyle(2, 0xffffff, 1);
bgGfx.fillTriangle(100, 300, 300, 100, 500, 300);
bgGfx.strokePath();
bgGfx.fillTriangle(400, 300, 600, 150, 800, 300);
bgGfx.strokePath();
bgGfx.fillTriangle(700, 300, 950, 80, 1200, 300);
bgGfx.strokePath();

const house = scene.add.graphics();
house.fillStyle(0xffffff, 1);
house.lineStyle(2, 0xffffff, 1);
house.fillRect(1000, 400, 200, 150);
house.strokeRect(1000, 400, 200, 150);
house.fillPoints([{x:1200, y:400}, {x:1250, y:350}, {x:1250, y:500}, {x:1200, y:550}], true);
house.strokePath();

scene.orb = scene.add.graphics();
scene.orb.x = 800;
scene.orb.y = 600;

scene.tweens.add({
targets: scene.orb,
scale: { from: 1, to: 1.2 },
yoyo: true,
repeat: -1,
duration: 1500
});

scene.player.body.reset(800, 600);
scene.cameras.main.startFollow(scene.player, true, 0.1, 0.1);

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

scene.orb.clear();
scene.orb.fillStyle(0xffffff, 1);
scene.orb.fillCircle(0, 0, 20);
}

export function onExit(scene) {
scene.roomData = null;
}