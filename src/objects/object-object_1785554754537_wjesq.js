export function onLoad(scene) {
  // No assets needed
}

export function onCreate(scene, ctx) {
  // Create a container to hold the horse parts
  ctx.container = scene.add.container(ctx.x, ctx.y);
  
  // Body
  const body = scene.add.rectangle(0, 0, 100, 60, 0x8B4513);
  // Head
  const head = scene.add.rectangle(40, -40, 40, 40, 0x8B4513);
  // Legs
  const leg1 = scene.add.rectangle(-40, 40, 10, 30, 0x5D2E0A);
  const leg2 = scene.add.rectangle(40, 40, 10, 30, 0x5D2E0A);

  ctx.container.add([body, head, leg1, leg2]);
  ctx.container.setSize(100, 100);
  ctx.container.setInteractive();
  scene.input.setDraggable(ctx.container);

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
}

export function onInteract(scene, ctx) {
  if (!ctx.isDragging) {
    const relX = Phaser.Math.Between(-40, 40);
    const relY = Phaser.Math.Between(-20, 20);
    const gear = scene.add.circle(ctx.container.x + relX, ctx.container.y + relY, 10, 0xFFD700);
    gear.setStrokeStyle(2, 0x000000);
    ctx.gears.push({ sprite: gear, relX, relY });
  }
}