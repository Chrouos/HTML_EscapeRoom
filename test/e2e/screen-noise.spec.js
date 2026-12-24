// The background: a steady old TV at first, breaking up as the story does.
const { test, expect } = require('@playwright/test');
const { startGame, debug, waitChapter } = require('./helpers');

// How many different pictures the noise shows in a while.
const pictures = (page, ms) => page.evaluate(async duration => {
  const canvas = document.getElementById('crt-noise');
  const seen = new Set();
  const start = performance.now();
  while (performance.now() - start < duration) {
    seen.add(canvas.toDataURL());
    await new Promise(resolve => setTimeout(resolve, 100));
  }
  return seen.size;
}, ms);
const flickers = page => page.evaluate(() => getComputedStyle(document.querySelector('.crt-scan')).animationName.includes('crt-flicker'));

test('the picture is steady until chapter 5, and stops settling in chapter 6', async ({ browser }) => {
  const game = await startGame(browser, { reducedMotion: 'no-preference' });
  try {
    expect(await pictures(game.A, 1500)).toBe(1);
    expect(await flickers(game.A)).toBe(false);

    await debug(game.A, game.code, { op: 'jump', chapter: 5 });
    await waitChapter(game.A, 5);
    await expect(game.A.locator('body')).toHaveClass(/crt-live/, { timeout: 16000 });
    await expect(game.A.locator('body')).not.toHaveClass(/crt-live/, { timeout: 5000 });

    await debug(game.A, game.code, { op: 'jump', chapter: 6 });
    await waitChapter(game.A, 6);
    await expect(game.A.locator('body')).toHaveClass(/crt-live/, { timeout: 5000 });
    expect(await pictures(game.A, 1500)).toBeGreaterThan(3);
    expect(await flickers(game.A)).toBe(true);
  } finally {
    await Promise.all(game.contexts.map(context => context.close()));
  }
});
