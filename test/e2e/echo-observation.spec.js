const { test, expect } = require('@playwright/test');
const { startGame } = require('./helpers');

test('ECHO observes both idle terminals without a player action', async ({ browser }) => {
  test.setTimeout(200000);
  const game = await startGame(browser);
  try {
    const line = '你那邊好一陣子沒動靜了';
    // No commands, clicks, or API actions after the room starts. The live
    // ticker advances the room and nextEventAt also points each client at the
    // same private deadline.
    await expect(game.A.locator('#comms-log')).toContainText(line, { timeout: 140000 });
    await expect(game.B.locator('#comms-log')).toContainText(line, { timeout: 10000 });
    await expect(game.A.locator('#comms-log')).toContainText('ECHO', { timeout: 5000 });
    await expect(game.B.locator('#comms-log')).toContainText('ECHO', { timeout: 5000 });
    expect(game.A.errors).toEqual([]);
    expect(game.B.errors).toEqual([]);
  } finally {
    await Promise.all(game.contexts.map(context => context.close()));
  }
});
