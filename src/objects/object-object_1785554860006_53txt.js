export function onLoad(scene) {
}

export function onCreate(scene, ctx) {
// Create a container for the horse and set it to a smaller scale
ctx.container = scene.add.container(ctx.x, ctx.y);
ctx.container.setScale(0.6);

// Body (reduced size)
const body = scene.add.rectangle(0, 0, 100, 60, 0x8B4513);
const head = scene.add.rectangle(40, -40, 40, 40, 0x8B4513);
const leg1 = scene.add.rectangle(-30, 40, 10, 30, 0x5D2E0A);
const leg2 = scene.add.rectangle(30, 40, 10, 30, 0x5D2E0A);

ctx.container.add([body, head, leg1, leg2]);
ctx.container.setSize(100, 100);
ctx.container.setInteractive();
scene.input.setDraggable(ctx.container);

// Auto-movement properties
ctx.velocity = new Phaser.Math.Vector2(1, 0.5);
ctx.speed = 50;
ctx.gears = [];
ctx.isDragging = false;

scene.input.on('dragstart', (pointer, gameObject) => {
if (gameObject === ctx.container) ctx.isDragging = true;
});

scene.input.on('drag', (pointer, gameObject, dragX, dragY) => {
if (gameObject === ctx.container) {
ctx.container.x = dragX;
ctx.container.y = dragY;
}
});

scene.input.on('dragend', (pointer, gameObject) => {
if (gameObject === ctx.container) ctx.isDragging = false;
});
}

export function onUpdate(scene, ctx) {
// Move automatically if not currently being dragged
if (!ctx.isDragging) {
ctx.container.x += ctx.velocity.x * 0.5;
ctx.container.y += ctx.velocity.y * 0.5;

// Bounce off world bounds
if (ctx.container.x < 50 || ctx.container.x > scene.cameras.main.width - 50) {
  ctx.velocity.x *= -1;
}
if (ctx.container.y < 50 || ctx.container.y > scene.cameras.main.height - 50) {
  ctx.velocity.y *= -1;
}
}
}

export function onInteract(scene, ctx) {
if (!ctx.isDragging) {
const relX = Phaser.Math.Between(-40, 40);
const relY = Phaser.Math.Between(-20, 20);
const gear = scene.add.circle(ctx.container.x + relX, ctx.container.y + relY, 8, 0xFFD700);
gear.setStrokeStyle(2, 0x000000);
ctx.gears.push({ sprite: gear, relX, relY });
}
}