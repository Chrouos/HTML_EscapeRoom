const { test, expect } = require('@playwright/test');
const { startGame, unlock, waitChapter, run } = require('./helpers');

test('both terminals must confirm the startup sequence', async ({ browser }) => {
  const game = await startGame(browser);
  try {
    expect(await unlock(game.A, 'ORPHEUS-17')).toBe('correct');
    expect(await unlock(game.A, 'AUX CORE EMERGENCY')).toBe('waiting');
    await expect(game.B.locator('#comms-log')).toContainText('等你覆核');
    expect(await unlock(game.B, 'AUX CORE EMERGENCY')).toBe('correct');
    await waitChapter(game.A, 2);
  } finally {
    await Promise.all(game.contexts.map(context => context.close()));
  }
});

test('early emergency isolates the panel until both players reset it', async ({ browser }) => {
  test.setTimeout(180000);
  const game = await startGame(browser);
  try {
    expect(await unlock(game.A, 'ORPHEUS-17')).toBe('correct');
    await run(game.B, 'unlock', { waitFor: line => line.includes('啟動順序') });
    await game.A.locator('.switchboard').last().getByRole('button', { name: '[ EMERGENCY ]' }).click();
    await expect(game.A.locator('.switchboard').last()).toContainText('你 已送出');
    await run(game.B, 'switch EMERGENCY', { waitFor: line => line.includes('順序錯誤') });
    await expect(game.A.locator('.switchboard').last()).toContainText('緊急繼電器斷開');
    await game.A.reload();
    await expect(game.A.locator('#os')).toBeVisible();
    await run(game.A, 'unlock', { waitFor: line => line.includes('緊急繼電器斷開') });
    await run(game.A, 'reset', { waitFor: line => line.includes('等待另一端') });
    await run(game.B, 'reset', { waitFor: line => line.includes('已重置') });
    for (const name of ['AUX', 'CORE', 'EMERGENCY']) {
      await run(game.A, `switch ${name}`, { waitFor: line => line.includes('等待另一端') });
      await run(game.B, `switch ${name}`, { waitFor: line => line.includes('已確認') || line.includes('配電盤啟動') });
    }
    await waitChapter(game.A, 2);
    expect(game.A.errors).toEqual([]);
    expect(game.B.errors).toEqual([]);
  } finally {
    await Promise.all(game.contexts.map(context => context.close()));
  }
});
