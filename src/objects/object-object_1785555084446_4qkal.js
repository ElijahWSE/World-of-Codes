export function onLoad(scene) {
}

export function onCreate(scene, ctx) {
ctx.container = scene.add.container(ctx.x, ctx.y);
ctx.container.setScale(0.6);

const body = scene.add.rectangle(0, 0, 100, 60, 0x8B4513);
const head = scene.add.rectangle(40, -40, 40, 40, 0x8B4513);
const leg1 = scene.add.rectangle(-30, 40, 10, 30, 0x5D2E0A);
const leg2 = scene.add.rectangle(30, 40, 10, 30, 0x5D2E0A);

ctx.container.add([body, head, leg1, leg2]);
ctx.container.setSize(100, 100);
ctx.container.setInteractive();
scene.input.setDraggable(ctx.container);

ctx.velocity = new Phaser.Math.Vector2(2, 1);
ctx.isMoving = true;
ctx.isDragging = false;
ctx.gears = [];
ctx.clickCount = 0;
ctx.clickTimer = 0;

scene.input.on('dragstart', (pointer, gameObject) => {
if (gameObject === ctx.container) {
ctx.isDragging = true;
ctx.isMoving = false;
}
});

scene.input.on('drag', (pointer, gameObject, dragX, dragY) => {
if (gameObject === ctx.container) {
ctx.container.x = dragX;
ctx.container.y = dragY;
}
});

scene.input.on('dragend', (pointer, gameObject) => {
if (gameObject === ctx.container) {
ctx.isDragging = false;
}
});
}

export function onUpdate(scene, ctx) {
if (ctx.isMoving && !ctx.isDragging) {
ctx.container.x += ctx.velocity.x;
ctx.container.y += ctx.velocity.y;

if (ctx.container.x < 50 || ctx.container.x > scene.cameras.main.width - 50) ctx.velocity.x *= -1;
if (ctx.container.y < 50 || ctx.container.y > scene.cameras.main.height - 50) ctx.velocity.y *= -1;

ctx.gears.forEach(g => {
  g.sprite.x = ctx.container.x + (g.relX * 0.6);
  g.sprite.y = ctx.container.y + (g.relY * 0.6);
});
}
}

export function onInteract(scene, ctx) {
if (ctx.isDragging) return;

ctx.clickCount++;

if (ctx.clickCount === 1) {
ctx.clickTimer = scene.time.now;
// Single tap: Stop movement
ctx.isMoving = false;

// Add gear
const relX = Phaser.Math.Between(-40, 40);
const relY = Phaser.Math.Between(-20, 20);
const gear = scene.add.circle(ctx.container.x + (relX * 0.6), ctx.container.y + (relY * 0.6), 8, 0xFFD700);
gear.setStrokeStyle(2, 0x000000);
ctx.gears.push({ sprite: gear, relX, relY });
} else if (ctx.clickCount === 2) {
if (scene.time.now - ctx.clickTimer < 300) {
// Double tap: Resume movement
ctx.isMoving = true;
}
ctx.clickCount = 0;
}
}