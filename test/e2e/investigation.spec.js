const { test, expect } = require('@playwright/test');
const { startGame, debug, waitChapter, settle, noHorizontalOverflow } = require('./helpers');

test('players can discover and open an optional investigation from the status bar', async ({ browser }) => {
  const game = await startGame(browser, { width: 390, height: 844 });
  try {
    await debug(game.A, game.code, { op: 'jump', chapter: 2 });
    await waitChapter(game.A, 2);
    const evidence = game.A.locator('.sb-evidence');
    await expect(evidence).toHaveAttribute('aria-label', /1 個疑點可調查/);
    await evidence.click();
    const caseButton = game.A.locator('.evidence-case').filter({ hasText: 'S2' });
    await expect(caseButton).toBeVisible();
    await caseButton.click();
    await settle(game.A);
    await expect(game.A.locator('#term-prompt')).toHaveText('CASE S2 ›');
    await expect(game.A.locator('#term-out')).toContainText('研究員的暗號');
    await noHorizontalOverflow(game.A);
  } finally {
    await Promise.all(game.contexts.map(context => context.close()));
  }
});
