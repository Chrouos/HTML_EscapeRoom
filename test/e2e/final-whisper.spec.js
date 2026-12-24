const { test, expect } = require('@playwright/test');
const { startGame, debug, waitChapter, unlock, settle, noHorizontalOverflow } = require('./helpers');

test('late private offers remain usable at the final screen', async ({ browser }) => {
  const game = await startGame(browser, { width: 390, height: 844 });
  try {
    await debug(game.A, game.code, { op: 'jump', chapter: 6 });
    await waitChapter(game.A, 6);
    expect(await unlock(game.A, 'MANUAL OVERRIDE')).toBe('waiting');
    expect(await unlock(game.B, 'MANUAL OVERRIDE')).toBe('correct');
    await expect(game.A.locator('#final .final-whisper')).toContainText('單人撤離');
    await expect(game.B.locator('#final .final-whisper')).toContainText('異常摘要');
    await expect(game.B.locator('#final .final-whisper')).not.toContainText('單人撤離');
    await noHorizontalOverflow(game.A);
    await noHorizontalOverflow(game.B);
    await game.A.locator('#final [data-temptation-choice="accept"]').click();
    await expect(game.A.locator('#final .final-option[data-choice="SOLO"]')).toBeVisible();
    await expect(game.A.locator('#final .final-whisper')).toHaveCount(0);
    await expect(game.B.locator('#final .final-option[data-choice="COMPLY"]')).toBeEnabled();
    await game.B.locator('#final .final-option[data-choice="COMPLY"]').click();
    await expect(game.A.locator('#final .final-option[data-choice="COMPLY"]')).toBeEnabled();
  } finally {
    await Promise.all(game.contexts.map(context => context.close()));
  }
});

for (const [width, height] of [[1280, 720], [390, 844]]) {
  for (const answer of ['accept', 'refuse']) {
    test(`a double click on ECHO's offer (${answer}) never picks an ending at ${width}px`, async ({ browser }) => {
      const game = await startGame(browser, { width, height });
      try {
        await debug(game.A, game.code, { op: 'jump', chapter: 6 });
        await waitChapter(game.A, 6);
        await unlock(game.A, 'MANUAL OVERRIDE');
        await unlock(game.B, 'MANUAL OVERRIDE');
        await game.B.locator('#final .final-option[data-choice="RESIST"]').click();
        const offer = game.A.locator(`#final [data-temptation-choice="${answer}"]`);
        await expect(game.A.locator('.final-partner')).toContainText('已經選了'); // the panel is redrawn for it
        await expect(offer).toBeEnabled();
        await offer.scrollIntoViewIfNeeded();
        const box = await offer.boundingBox();
        const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
        // Clicks every exit as soon as the offer closes and again for 600 ms.
        // Timed inside the page: a slow test machine would click too late.
        await game.A.evaluate(() => {
          window.__late = [];
          let closedAt = null;
          const tick = () => {
            if (!document.querySelector('#final .final-whisper')) {
              closedAt ??= performance.now();
              if (performance.now() - closedAt > 600) return;
              document.querySelectorAll('#final .final-option:not([disabled])').forEach(button => button.click());
              window.__late.push(Math.round(performance.now() - closedAt));
            }
            requestAnimationFrame(tick);
          };
          tick();
        });
        await game.A.mouse.click(x, y);
        await expect(game.A.locator('#final .final-whisper')).toHaveCount(0);
        await game.A.waitForTimeout(1000);
        expect(await game.A.evaluate(() => window.__late.length)).toBeGreaterThan(0);
        await expect(game.A.locator('#ending')).toBeHidden();
        await expect(game.A.locator('.final-option.is-chosen')).toHaveCount(0);
        // A stray double press must not leave the keyboard on an exit either.
        expect(await game.A.evaluate(() => Boolean(document.activeElement.closest('.final-option')))).toBe(false);
        // A deliberate click a moment later works.
        await game.A.locator('#final .final-option[data-choice="RESIST"]').click();
        await expect(game.A.locator('#ending')).toBeVisible({ timeout: 20000 });
      } finally {
        await Promise.all(game.contexts.map(context => context.close()));
      }
    });
  }
}

test('someone who keeps clicking is not locked out of the exits', async ({ browser }) => {
  const game = await startGame(browser, { width: 1280, height: 720 });
  try {
    await debug(game.A, game.code, { op: 'jump', chapter: 7 });
    const exit = game.A.locator('#final .final-option[data-choice="RESIST"]');
    await expect(exit).toBeVisible({ timeout: 20000 });
    await settle(game.A);
    // Reopening starts the wait; then a press every 200 ms, timed in the page.
    const acceptedAfter = await game.A.evaluate(async () => {
      document.querySelector('#final .final-foot .btn:last-child').click();
      document.querySelector('.sb-exit').click();
      const start = performance.now();
      while (performance.now() - start < 8000) {
        const button = document.querySelector('#final .final-option[data-choice="RESIST"]');
        if (button.disabled) return performance.now() - start;
        button.click();
        await new Promise(resolve => setTimeout(resolve, 200));
      }
      return Infinity;
    });
    expect(acceptedAfter).toBeGreaterThan(700);
    expect(acceptedAfter).toBeLessThan(5000);
  } finally {
    await Promise.all(game.contexts.map(context => context.close()));
  }
});
