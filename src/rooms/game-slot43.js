export const game = {
  gameName: 'No-Blue Bounce',

  onGameLoad(scene) {
    // No external assets required for this simple game
  },

  onGameCreate(scene) {
    scene.gameData = {
      score: 0,
      // Create a ball using a circle shape (No Blue Allowed!)
      ball: scene.add.circle(400, 300, 30, 0xff4757).setInteractive(),
    };

    // Enable physics for the ball
    scene.physics.add.existing(scene.gameData.ball);
    scene.gameData.ball.body.setCollideWorldBounds(true, 1, 1);
    scene.gameData.ball.body.setVelocity(250, 250);
    
    // Set game bounds (x: 0-800, y: 65-590)
    scene.physics.world.setBounds(0, 65, 800, 525);

    // Score display
    scene.gameData.scoreText = scene.add.text(400, 40, "Bounces: 0", {
      fontSize: '24px', fill: '#ffffff',
    }).setOrigin(0.5);

    scene.gameData.ball.on("pointerdown", () => {
      scene.gameData.score += 1;
      scene.gameData.scoreText.setText("Bounces: " + scene.gameData.score);
      
      // Randomize velocity on click
      scene.gameData.ball.body.setVelocity(
        Phaser.Math.Between(-400, 400),
        Phaser.Math.Between(-400, 400)
      );
      
      // Change color (No Blue!)
      const colors = [0xff4757, 0xff9f43, 0x8c62c2, 0xff6b6b];
      scene.gameData.ball.setFillStyle(colors[Math.floor(Math.random() * colors.length)]);

      // Exit game condition
      if (scene.gameData.score >= 15) {
        scene.exitGame();
      }
    });
  },

  onGameUpdate(scene) {
    // Physics handles the bouncing, we just need to keep the game running
    // The engine's arcade physics system will automatically handle the world collision
  },

  onGameExit(scene) {
    scene.gameData = null;
  },
};