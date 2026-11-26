export const game = {
  gameName: 'Shooting War Game',

  onGameLoad(scene) {
    // Load assets here if needed
  },

  onGameCreate(scene) {
    scene.gameData = { score: 0 };

    scene.gameData.scoreText = scene.add.text(400, 90, "Score: 0 / 10", {
      fontSize: '22px', fill: '#ffffff',
    }).setOrigin(0.5);

    scene.gameData.instructionText = scene.add.text(400, 565, "Click enemies to shoot them!", {
      fontSize: '16px', fill: '#aaaaaa',
    }).setOrigin(0.5);

    scene.gameData.crosshair = scene.add.circle(400, 500, 12, 0x00ff00);

    const spawnEnemy = () => {
      if (!scene.gameData) return;

      const x = Phaser.Math.Between(100, 700);
      const y = Phaser.Math.Between(100, 450);

      const enemy = scene.add.circle(x, y, 20, 0xff3333).setInteractive();

      enemy.on("pointerdown", () => {
        if (!scene.gameData) return;
        scene.gameData.score += 1;
        scene.gameData.scoreText.setText("Score: " + scene.gameData.score + " / 10");
        
        enemy.destroy();

        if (scene.gameData.score >= 10) {
          scene.add.text(400, 320, "MISSION ACCOMPLISHED!", {
            fontSize: '32px', fill: '#00ff00', fontWeight: 'bold'
          }).setOrigin(0.5);
          
          scene.time.delayedCall(1500, () => {
            scene.exitGame();
          });
        } else {
          spawnEnemy();
          spawnEnemy();
        }
      });

      scene.tweens.add({
        targets: enemy,
        scaleX: 1.2,
        scaleY: 1.2,
        yoyo: true,
        repeat: -1,
        duration: 600
      });
    };

    spawnEnemy();
  },

  onGameUpdate(scene) {
    if (!scene.gameData) return;
    const pointer = scene.input.activePointer;
    if (pointer.y >= 65 && pointer.y <= 590) {
      scene.gameData.crosshair.setPosition(pointer.x, pointer.y);
    }
  },

  onGameExit(scene) {
    scene.gameData = null;
  },
};