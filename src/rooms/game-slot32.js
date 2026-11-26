export const game = {
  gameName: 'World Cup Tic-Tac-Toe',

  onGameLoad(scene) {},

  onGameCreate(scene) {
    scene.gameData = {
      board: Array(9).fill(null),
      currentPlayer: '🏆',
      gameOver: false,
      cells: []
    };

    scene.add.text(400, 40, "WORLD CUP FINALS", { fontSize: '32px', color: '#ffffff' }).setOrigin(0.5);
    scene.gameData.statusText = scene.add.text(400, 560, "Player 🏆's Turn", { fontSize: '24px', color: '#fbbf24' }).setOrigin(0.5);

    const cellSize = 100;
    const startX = 250;
    const startY = 150;

    for (let i = 0; i < 9; i++) {
      const row = Math.floor(i / 3);
      const col = i % 3;
      const x = startX + col * cellSize;
      const y = startY + row * cellSize;

      const rect = scene.add.rectangle(x, y, cellSize - 10, cellSize - 10, 0x065f46).setStrokeStyle(2, 0xffffff);
      rect.setInteractive();
      rect.on("pointerdown", () => {
        if (scene.gameData.board[i] || scene.gameData.gameOver) return;

        scene.gameData.board[i] = scene.gameData.currentPlayer;
        scene.add.text(x, y, scene.gameData.currentPlayer, { fontSize: '48px' }).setOrigin(0.5);

        if (this.checkWin(scene.gameData.board, scene.gameData.currentPlayer)) {
          scene.gameData.statusText.setText(`Winner: ${scene.gameData.currentPlayer}!`);
          scene.gameData.gameOver = true;
          setTimeout(() => scene.exitGame(), 2000);
        } else if (!scene.gameData.board.includes(null)) {
          scene.gameData.statusText.setText("It's a Draw!");
          scene.gameData.gameOver = true;
          setTimeout(() => scene.exitGame(), 2000);
        } else {
          scene.gameData.currentPlayer = scene.gameData.currentPlayer === '🏆' ? '⚽' : '🏆';
          scene.gameData.statusText.setText(`Player ${scene.gameData.currentPlayer}'s Turn`);
        }
      });
    }
  },

  checkWin(board, player) {
    const wins = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
    return wins.some(cond => cond.every(idx => board[idx] === player));
  },

  onGameUpdate(scene) {},

  onGameExit(scene) {
    scene.gameData = null;
  },
};