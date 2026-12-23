const { test, expect } = require('@playwright/test');
const { startGame, debug, waitChapter, run } = require('./helpers');

test('the audio clue can be played and stopped in the browser', async ({ browser }) => {
  const game = await startGame(browser);
  try {
    await debug(game.A, game.code, { op: 'jump', chapter: 2 });
    await waitChapter(game.A, 2);
    await run(game.A, 'cat /private/emergency_signal.wav');
    const player = game.A.locator('.frame-player button').last();
    await player.click();
    await expect(player).toHaveText('[ ■ 停止 ]');
    await player.click();
    await expect(player).toHaveText('[ ▶ 播放 ]');
  } finally {
    await Promise.all(game.contexts.map(context => context.close()));
  }
});

test('a failed audio clue remains retryable and points to the transcript', async ({ browser }) => {
  const game = await startGame(browser);
  try {
    await debug(game.A, game.code, { op: 'jump', chapter: 2 });
    await waitChapter(game.A, 2);
    await game.A.addInitScript(() => {
      HTMLMediaElement.prototype.play = () => Promise.reject(new Error('test playback failure'));
    });
    await game.A.reload();
    await waitChapter(game.A, 2);
    await run(game.A, 'cat /private/emergency_signal.wav');
    const player = game.A.locator('.frame-player button').last();
    await player.click();
    await expect(game.A.locator('#term-out')).toContainText('音訊無法播放，請改看轉錄文字');
    await expect(player).toHaveText('[ ▶ 播放 ]');
    await expect(player).toBeEnabled();
    await expect(game.A.locator('.frame-body').last()).toContainText('.--.');
  } finally {
    await Promise.all(game.contexts.map(context => context.close()));
  }
});
