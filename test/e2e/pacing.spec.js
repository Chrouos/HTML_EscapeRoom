// COMMS dialogue is spoken one line at a time, at real pacing (no fastText).
const { test, expect } = require('@playwright/test');
const { startGame, debug, noHorizontalOverflow } = require('./helpers');

test('opening lines appear one at a time after the boot and chapter card', async ({ browser }) => {
  test.setTimeout(3 * 60 * 1000);
  const game = await startGame(browser, { reducedMotion: 'no-preference', fastText: false });
  const page = game.A;
  const echo = page.locator('#comms-log .msg-echo');

  // Right after the effects close, the opening has barely started.
  expect(await echo.count()).toBeLessThanOrEqual(2);
  await expect(page.locator('.comms-typing')).not.toBeEmpty({ timeout: 5000 });

  // …and keeps arriving over time.
  const t0 = Date.now();
  await expect.poll(() => echo.count(), { timeout: 90000, intervals: [500] }).toBeGreaterThanOrEqual(3);
  const third = Date.now() - t0;
  expect(third).toBeGreaterThan(1500); // not dumped all at once

  // Chat still shows immediately even while NPC lines are pending.
  await game.B.locator('#chat-input').fill('先別管 ECHO');
  await game.B.locator('#chat-input').press('Enter');
  await expect(page.locator('#comms-log')).toContainText('先別管 ECHO', { timeout: 2000 });
  expect(page.errors).toEqual([]);
  await Promise.all(game.contexts.map(c => c.close()));
});

test('[ 快轉 ▸▸ ] finishes the backlog', async ({ browser }) => {
  const game = await startGame(browser, { reducedMotion: 'no-preference', fastText: false });
  const page = game.A;
  const ff = page.locator('.comms-ff');
  await expect(ff).toBeVisible({ timeout: 10000 });
  await ff.click();
  await expect(ff).toBeHidden({ timeout: 10000 });
  await expect.poll(() => page.locator('#comms-log .msg').count()).toBeGreaterThanOrEqual(3);
  await Promise.all(game.contexts.map(c => c.close()));
});

test('a new chapter card immediately shows its seal and how to continue', async ({ browser }) => {
  const game = await startGame(browser, { width: 360, height: 800, reducedMotion: 'no-preference' });
  try {
    await debug(game.A, game.code, { op: 'jump', chapter: 2 });
    const card = game.A.locator('.fx-card');
    await expect(card).toBeVisible({ timeout: 20000 });
    await expect(card.locator('.card-seal')).toHaveText('下一道封條：cat /case/02_backup_grid.lock');
    await expect(card.locator('.boot-skip')).toContainText('點擊繼續');
    await noHorizontalOverflow(game.A);
    await game.A.mouse.click(4, 4);
    await expect(card).toBeHidden({ timeout: 10000 });
  } finally {
    await Promise.all(game.contexts.map(context => context.close()));
  }
});
