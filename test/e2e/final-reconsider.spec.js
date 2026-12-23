const { test, expect } = require('@playwright/test');
const { startGame, debug, waitChapter, unlock, chooseFinal, expectEnding } = require('./helpers');

test('a player can change their exit choice while the other player is deciding', async ({ browser }) => {
  const game = await startGame(browser);
  try {
    await debug(game.A, game.code, { op: 'jump', chapter: 6 });
    await waitChapter(game.A, 6);
    expect(await unlock(game.A, 'MANUAL OVERRIDE')).toBe('waiting');
    expect(await unlock(game.B, 'MANUAL OVERRIDE')).toBe('correct');
    await game.A.route('**/api/rooms/*/action', async route => {
      await route.fulfill({ status: 503, contentType: 'application/json', body: JSON.stringify({ message: '連線中斷，請再試一次。' }) });
    }, { times: 1 });
    await game.A.locator('#final .final-option[data-choice="RESIST"]').click();
    await expect(game.A.locator('#final .final-msg')).toContainText('連線中斷');
    await expect(game.A.locator('#final .final-option[data-choice="RESIST"]')).toBeEnabled();
    await chooseFinal(game.A, 'RESIST');
    await expect(game.A.locator('#final .final-wait')).toContainText('仍可更改');
    await game.A.locator('#final .final-option[data-choice="COMPLY"]').click();
    await expect(game.A.locator('#final .final-wait')).toContainText('COMPLY');
    await chooseFinal(game.B, 'RESIST');
    await expectEnding(game.A, 'split');
    await expectEnding(game.B, 'split');
  } finally {
    await Promise.all(game.contexts.map(context => context.close()));
  }
});
