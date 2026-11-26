export const name = 'Tropical Island';
export const gameAnchorX = 350;
export const gameAnchorY = 750;

export function onLoad(scene) {
}

export function onCreate(scene) {
    scene.roomData = {};
    scene.roomData.tweensList = [];

    // World Dimensions: 1600 x 1200, No sky (entire viewport is ground/sea)
    // Sea border (3-layer gradient from deep to shallow)
    const seaGfx = scene.add.graphics();
    seaGfx.setDepth(0);

    // Outer Deep Sea
    seaGfx.fillStyle(0x0f2c59, 1);
    seaGfx.fillRect(0, 0, 1600, 1200);
    // Mid Sea
    seaGfx.fillStyle(0x1d5b99, 1);
    seaGfx.fillRect(25, 25, 1550, 1150);
    // Shallow Water border
    seaGfx.fillStyle(0x3895d3, 1);
    seaGfx.fillRect(50, 50, 1500, 1100);

    // Sandy Beach strip
    seaGfx.fillStyle(0xedd196, 1);
    seaGfx.fillRect(90, 90, 1420, 1020);

    // Jungle Interior (largest zone)
    seaGfx.fillStyle(0x2d6a4f, 1);
    seaGfx.fillRect(150, 150, 1300, 900);

    // Sea fins (swaying triangles along water edges)
    for (let i = 0; i < 12; i++) {
        const fx = 70 + (i * 130);
        const fy = (i % 2 === 0) ? 60 : 1140;
        const fin = scene.add.graphics();
        fin.setDepth(1);
        fin.fillStyle(0x113f67, 0.9);
        fin.fillTriangle(0, 0, 8, -16, 16, 0);
        fin.x = fx; fin.y = fy;
        const tw = scene.tweens.add({
            targets: fin,
            angle: { from: -20, to: 20 },
            duration: 700 + (i * 50),
            yoyo: true,
            repeat: -1
        });
        scene.roomData.tweensList.push(tw);
    }

    // Sea shells (scattered on beach with pulsing glow)
    for (let i = 0; i < 8; i++) {
        const sx = 110 + (i * 180);
        const sy = (i % 2 === 0) ? 110 : 1080;
        const shell = scene.add.circle(sx, sy, 7, i % 2 === 0 ? 0xffb703 : 0xf72585);
        shell.setDepth(2);
        shell.setBlendMode(Phaser.BlendModes.ADD);
        const tw = scene.tweens.add({
            targets: shell,
            scale: { from: 0.7, to: 1.4 },
            alpha: { from: 0.4, to: 1 },
            duration: 900,
            yoyo: true,
            repeat: -1
        });
        scene.roomData.tweensList.push(tw);
    }

    // Grass tufts across jungle
    for (let i = 0; i < 30; i++) {
        const gx = 200 + Math.random() * 1200;
        const gy = 200 + Math.random() * 800;
        const grass = scene.add.graphics();
        grass.setDepth(3);
        grass.lineStyle(2, 0x52b788, 1);
        grass.beginPath();
        grass.moveTo(0, 0); grass.lineTo(-6, -18);
        grass.moveTo(0, 0); grass.lineTo(6, -20);
        grass.strokePath();
        grass.x = gx; grass.y = gy;

        const tw = scene.tweens.add({
            targets: grass,
            angle: { from: -12, to: 12 },
            duration: 500 + (i * 30) % 300,
            yoyo: true,
            repeat: -1
        });
        scene.roomData.tweensList.push(tw);
    }

    // Animals with advanced animation (Sheep, Cow, Chicken)
    const sheep = scene.add.container(400, 400);
    sheep.setDepth(5);
    const sBody = scene.add.rectangle(0, 0, 36, 24, 0xffffff);
    const sHead = scene.add.circle(18, -6, 9, 0xffffff);
    sheep.add([sBody, sHead]);
    const sheepTw = scene.tweens.add({
        targets: sheep,
        x: 550,
        duration: 3000,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
        onYoyo: () => sheep.scaleX *= -1,
        onRepeat: () => sheep.scaleX *= -1
    });
    scene.roomData.tweensList.push(sheepTw);

    const cow = scene.add.container(1100, 700);
    cow.setDepth(5);
    const cBody = scene.add.rectangle(0, 0, 50, 32, 0xdcdcdc);
    const cHead = scene.add.circle(26, -8, 12, 0xaaaaaa);
    cow.add([cBody, cHead]);
    const cowTw = scene.tweens.add({
        targets: cow,
        y: 780,
        duration: 4000,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut'
    });
    scene.roomData.tweensList.push(cowTw);

    // Trees with oblique perspective
    const treePositions = [
        { x: 300, y: 300 }, { x: 1300, y: 300 },
        { x: 300, y: 900 }, { x: 1300, y: 900 },
        { x: 600, y: 250 }, { x: 1000, y: 250 }
    ];
    treePositions.forEach(tp => {
        const tree = scene.add.graphics();
        tree.setDepth(tp.y + 10);
        tree.fillStyle(0x5c4033, 1);
        tree.fillRect(tp.x - 10, tp.y - 70, 20, 70);
        tree.lineStyle(1, 0x3e2723, 1);
        tree.beginPath();
        tree.moveTo(tp.x - 3, tp.y - 65); tree.lineTo(tp.x - 3, tp.y - 10);
        tree.moveTo(tp.x + 3, tp.y - 60); tree.lineTo(tp.x + 3, tp.y - 15);
        tree.strokePath();
        tree.fillStyle(0x1b4332, 1);
        tree.fillCircle(tp.x, tp.y - 85, 40);
        tree.fillStyle(0x2d6a4f, 1);
        tree.fillCircle(tp.x - 20, tp.y - 75, 25);
        tree.fillCircle(tp.x + 20, tp.y - 75, 25);
    });

    // Café Exterior
    const cafeX = 750, cafeY = 550;
    const cafeGfx = scene.add.graphics();
    cafeGfx.setDepth(6);
    cafeGfx.fillStyle(0xd4a373, 1);
    cafeGfx.fillRect(cafeX - 100, cafeY - 60, 200, 120);
    cafeGfx.fillStyle(0x9c6644, 1);
    cafeGfx.fillTriangle(cafeX - 120, cafeY - 60, cafeX, cafeY - 130, cafeX + 120, cafeY - 60);
    cafeGfx.fillStyle(0x2b1d0c, 1);
    cafeGfx.fillRect(cafeX - 25, cafeY + 10, 50, 50);

    const sign = scene.add.text(cafeX, cafeY - 80, "JUNGLE CAFÉ", {
        fontSize: '14px', fill: '#fff', backgroundColor: '#000', padding: { x: 4, y: 2 }
    });
    sign.setOrigin(0.5);
    sign.setDepth(7);

    const cafeZone = scene.add.zone(cafeX, cafeY + 35, 60, 50);
    scene.physics.world.enable(cafeZone, Phaser.Physics.Arcade.STATIC_BODY);
    scene.roomData.cafeZone = cafeZone;

    const orb = scene.add.circle(cafeX + 130, cafeY, 18, 0x00f5d4, 1);
    orb.setDepth(7);
    orb.setBlendMode(Phaser.BlendModes.ADD);
    const orbTw = scene.tweens.add({
        targets: orb,
        scale: { from: 1, to: 1.6 },
        alpha: { from: 0.5, to: 1 },
        duration: 1000,
        yoyo: true,
        repeat: -1
    });
    scene.roomData.tweensList.push(orbTw);

    const chest = scene.add.rectangle(350, 750, 28, 20, 0xffb703);
    chest.setDepth(6);
    scene.add.text(330, 725, "CHEST", { fontSize: '10px', fill: '#ffb703' }).setDepth(6);

    if (scene.player && scene.player.body) {
        scene.player.body.reset(800, 1050);
        scene.cameras.main.startFollow(scene.player, true, 0.1, 0.1);
        scene.cameras.main.setBounds(0, 0, 1600, 1200);
    }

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
    if (d.player && d.cafeZone) {
        const hitCafe = Phaser.Geom.Intersects.RectangleToRectangle(
            d.player.getBounds(), d.cafeZone.getBounds()
        );
        if (hitCafe && typeof scene.switchRoom === 'function' && typeof cafeInteriorRoom !== 'undefined') {
            scene.switchRoom(cafeInteriorRoom);
        }
    }
}

export function onExit(scene) {
    if (scene.roomData && scene.roomData.tweensList) {
        scene.roomData.tweensList.forEach(tw => tw.stop());
    }
    scene.roomData = null;
}