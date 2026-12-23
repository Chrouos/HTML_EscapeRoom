const { test, expect } = require('@playwright/test');
const { startGame, debug, waitChapter, answerTemptation, unlock, run, noHorizontalOverflow } = require('./helpers');

test('a deleted mirror can be recovered using both private paper cards', async ({ browser }) => {
  test.setTimeout(180000);
  const game = await startGame(browser, { width: 390, height: 844 });
  try {
    await debug(game.A, game.code, { op: 'jump', chapter: 3 });
    await waitChapter(game.A, 3);
    expect(await unlock(game.A, 'BETA ALPHA GAMMA')).toBe('correct');
    await game.A.locator('.os-tab[data-pane="comms"]').click();
    await answerTemptation(game.A, 'a2', 'accept-click');
    await game.A.locator('.os-tab[data-pane="term"]').click();
    await run(game.A, 'cat /private/local_mirror.tmp', { waitFor: line => line.includes('沒有這個檔案') });
    expect(await unlock(game.A, '2038-04-17')).toBe('correct');
    await waitChapter(game.A, 4);
    await waitChapter(game.B, 4);
    await expect(game.B.locator('.sb-mirror')).toBeHidden();
    await run(game.A, 'cat /private/mirror_check_a.txt');
    await run(game.B, 'cat /private/mirror_check_b.txt');
    await expect(game.A.locator('#term-out .frame-body').last()).toContainText('F41');
    await expect(game.B.locator('#term-out .frame-body').last()).toContainText('7C2');
    await run(game.A, 'say 紙本核對碼前半是 F41。');
    await expect(game.B.locator('#comms-log')).toContainText('F41');
    await run(game.B, 'say 後半是 7C2，用連字號接起來。');
    await expect(game.A.locator('#comms-log')).toContainText('7C2');
    const early = await run(game.B, 'mirror F41-7C2');
    expect(early.join('')).toContain('要由 A 端先提出');
    await run(game.A, 'mirror F41-7C2', { waitFor: line => line.includes('等待另一端') });
    await expect(game.B.locator('.sb-mirror')).toBeVisible();
    await noHorizontalOverflow(game.A);
    await noHorizontalOverflow(game.B);
    await run(game.B, 'mirror F41-7C2', { waitFor: line => line.includes('已恢復') });
    await run(game.A, 'cat /private/local_mirror.tmp');
    await expect(game.A.locator('#term-out .frame-body').last()).toContainText('02:17:41');
    expect(game.A.errors).toEqual([]);
    expect(game.B.errors).toEqual([]);
  } finally {
    await Promise.all(game.contexts.map(context => context.close()));
  }
});
