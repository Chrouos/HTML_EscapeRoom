// Round 3 of the blind play-tests: ECHO answers in time, COMMS keeps following,
// and the exit panel says what a split vote does.
const { test, expect } = require('@playwright/test');
const { content, startGame, run, unlock, debug, waitChapter, settle, noHorizontalOverflow } = require('./helpers');

const close = game => Promise.all(game.contexts.map(context => context.close()));
const lines = page => page.locator('#comms-log .msg').evaluateAll(nodes => nodes.map(n => n.querySelector('.msg-text')?.textContent || ''));

test('COMMS keeps following when the partner’s name appears and shortens old lines', async ({ browser }) => {
  const game = await startGame(browser, { width: 1280, height: 720 });
  try {
    const { A, B } = game;
    // Lengths around the wrap point: some lose a line when 受試者 A becomes 林澄.
    for (let i = 0; i < 14; i += 1) await run(A, `say ${'字'.repeat(12 + i)}`);
    await unlock(A, 'ORPHEUS-17');
    await unlock(A, 'AUX CORE EMERGENCY');
    await run(B, 'unlock AUX CORE EMERGENCY');
    await waitChapter(B, 2);
    await expect(B.locator('#comms-log .msg-partner .msg-who').first()).toHaveText('林澄');
    await B.waitForTimeout(2000);
    expect(await B.locator('#comms-log').evaluate(n => n.scrollHeight - n.scrollTop - n.clientHeight)).toBeLessThan(8);
    await expect(B.locator('.comms-new')).toBeHidden();
  } finally {
    await close(game);
  }
});

test('ECHO answers ahead of waiting story lines, but not in the middle of 老許’s apology', async ({ browser }) => {
  const game = await startGame(browser, { fastText: false });
  try {
    const { A, B } = game;
    const answer = id => content.npc.chatReactions.find(entry => entry.id === id).lines.at(-1);
    await debug(A, game.code, { op: 'jump', chapter: 5 });
    await waitChapter(B, 5);
    await expect(B.locator('.comms-ff')).toBeVisible({ timeout: 20000 });
    await run(B, 'say ECHO，你會害怕嗎？');
    await expect(B.locator('#comms-log')).toContainText(answer('echo-fear'), { timeout: 30000 });
    await expect(B.locator('.comms-ff'), 'story lines are still waiting').toBeVisible();

    const apology = content.sides.find(side => side.id === 's4').onSolve.map(line => line.text);
    await B.locator('.comms-ff').click();
    await expect(B.locator('.comms-ff')).toBeHidden({ timeout: 60000 });
    await run(A, 'submit s4 許守仁');
    await expect(B.locator('#comms-log')).toContainText(apology[0], { timeout: 60000 });
    await run(B, 'say ECHO，你在嗎');
    await expect(B.locator('#comms-log')).toContainText(answer('echo-here'), { timeout: 90000 });
    const said = (await lines(B)).filter(text => apology.includes(text) || text === answer('echo-here'));
    expect(said).toEqual([...apology, answer('echo-here')]);
  } finally {
    await close(game);
  }
});

for (const size of [{ width: 1440, height: 900 }, { width: 1280, height: 720 }, { width: 390, height: 844 }]) {
  test(`the exit panel explains TRUTH and a split vote at ${size.width}px`, async ({ browser }) => {
    const game = await startGame(browser, size);
    try {
      const { A } = game;
      await debug(A, game.code, { op: 'jump', chapter: 5 });
      await waitChapter(A, 5);
      await debug(A, game.code, { op: 'evidence', count: 4 });
      await debug(A, game.code, { op: 'jump', chapter: 7 });
      const final = A.locator('#final');
      await expect(final).toBeVisible({ timeout: 60000 });
      await settle(A);
      await expect(final.locator('[data-choice="TRUTH"]')).toContainText('兩扇門一起開');
      await expect(final.locator('.final-rule')).toContainText('照 RESIST 手動撤離，紀錄不會公開');
      await noHorizontalOverflow(A);
      await A.screenshot({ path: test.info().outputPath(`exit-${size.width}.png`) });
      // The options and the rule can be read without scrolling on a desktop.
      if (size.width > 1000) {
        for (const part of ['[data-choice="COMPLY"]', '[data-choice="TRUTH"]', '.final-rule']) {
          await expect(final.locator(part)).toBeInViewport({ ratio: 1 });
        }
      }
      await final.locator('.final-rule').scrollIntoViewIfNeeded();
      await expect(final.locator('.final-rule')).toBeInViewport({ ratio: 1 });
    } finally {
      await close(game);
    }
  });
}
