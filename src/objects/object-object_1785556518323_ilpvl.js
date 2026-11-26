export function onLoad(scene) {
// Preload assets if needed
}

export function onCreate(scene, ctx) {
ctx.isDoorOpen = false;

// Smaller dimensions: 60x80 frame, 50x70 panel
ctx.doorContainer = scene.add.container(ctx.x, ctx.y);
const frame = scene.add.rectangle(0, 0, 60, 80, 0x5d4037).setStrokeStyle(4, 0x3e2723);

// Make the door container draggable
ctx.doorContainer.setInteractive(new Phaser.Geom.Rectangle(-30, -40, 60, 80), Phaser.Geom.Rectangle.Contains);
scene.input.setDraggable(ctx.doorContainer);

scene.input.on('drag', (pointer, gameObject, dragX, dragY) => {
if (gameObject === ctx.doorContainer) {
gameObject.x = dragX;
gameObject.y = dragY;
}
});

// Adjusted pivot/offset for smaller size
ctx.doorPanel = scene.add.container(-25, 0);

const wood = scene.add.rectangle(0, 0, 50, 70, 0x8d6e63).setOrigin(0, 0.5);
const line1 = scene.add.rectangle(0, -15, 50, 3, 0x5d4037).setOrigin(0, 0.5);
const line2 = scene.add.rectangle(0, 0, 50, 3, 0x5d4037).setOrigin(0, 0.5);
const line3 = scene.add.rectangle(0, 15, 50, 3, 0x5d4037).setOrigin(0, 0.5);

ctx.doorPanel.add([wood, line1, line2, line3]);
ctx.doorContainer.add([frame, ctx.doorPanel]);
}

export function onUpdate(scene, ctx) {
// Logic to detect player proximity
}

export function onInteract(scene, ctx) {
ctx.isDoorOpen = !ctx.isDoorOpen;

scene.tweens.add({
targets: ctx.doorPanel,
angle: ctx.isDoorOpen ? -90 : 0,
duration: 600,
ease: 'Back.out'
});
}

export function onRemove(scene, ctx) {
if (ctx.doorContainer) {
ctx.doorContainer.destroy();
}
}