const { test, expect } = require('@playwright/test');
const { startGame, debug, waitChapter, unlock, run, expectEnding, noHorizontalOverflow } = require('./helpers');

test('FOLLOW takes ECHO’s shortcut and two players can repair the source record', async ({ browser }) => {
  test.setTimeout(180000);
  const game = await startGame(browser, { width: 390, height: 844 });
  try {
    await debug(game.A, game.code, { op: 'jump', chapter: 4 });
    await waitChapter(game.A, 4);
    expect(await unlock(game.A, 'LANTERN-042')).toBe('correct');
    expect(await unlock(game.A, 'FOLLOW')).toBe('waiting');
    expect(await unlock(game.B, 'FOLLOW')).toBe('correct');
    await waitChapter(game.A, 5);
    const fragmentResult = await run(game.A, 'unlock 2 4 1 3', { waitFor: line => line.startsWith('✔') });
    expect(fragmentResult.join('\n')).toContain('ECHO 會在對講機報給你們');
    await expect(game.A.locator('#comms-log')).toContainText('2038-04-18', { timeout: 30000 });
    expect(await unlock(game.A, '2038-04-18')).toBe('waiting');
    expect(await unlock(game.B, '2038-04-18')).toBe('correct');
    await waitChapter(game.A, 6);
    await debug(game.A, game.code, { op: 'evidence', count: 4 });
    expect(await unlock(game.A, 'MANUAL OVERRIDE')).toBe('waiting');
    expect(await unlock(game.B, 'MANUAL OVERRIDE')).toBe('correct');
    const truth = game.A.locator('#final .final-option[data-choice="TRUTH"]');
    await expect(truth).toBeDisabled();
    await expect(truth).toContainText('校驗');
    await noHorizontalOverflow(game.A);
    await game.A.getByRole('button', { name: '[ 返回終端 ]' }).click();
    await game.B.getByRole('button', { name: '[ 返回終端 ]' }).click();
    await run(game.A, 'cat /private/checksum_paper.txt');
    await run(game.B, 'cat /private/current_version_diff.txt');
    await game.A.locator('.sb-exit').click();
    await expect(truth).toBeEnabled();
    await game.B.locator('.sb-exit').click();
    await game.A.locator('#final .final-option[data-choice="COMPLY"]').click();
    await game.B.locator('#final .final-option[data-choice="COMPLY"]').click();
    await expectEnding(game.A, 'comply');
    await expect(game.A.locator('#ending .debrief')).toContainText('之後兩端補看紙本校驗簿與版本差異');
  } finally {
    await Promise.all(game.contexts.map(context => context.close()));
  }
});

test('VERIFY asks both terminals to open their sources before the date is accepted', async ({ browser }) => {
  test.setTimeout(180000);
  const game = await startGame(browser);
  try {
    await debug(game.A, game.code, { op: 'jump', chapter: 4 });
    await waitChapter(game.A, 4);
    expect(await unlock(game.A, 'LANTERN-042')).toBe('correct');
    expect(await unlock(game.A, 'VERIFY')).toBe('waiting');
    expect(await unlock(game.B, 'VERIFY')).toBe('correct');
    await waitChapter(game.A, 5);
    expect(await unlock(game.A, '2 4 1 3')).toBe('correct');
    const blocked = await run(game.A, 'unlock 2038-04-18', { waitFor: line => line.startsWith('⚠') });
    expect(blocked.join('\n')).toContain('你還沒看 /private/checksum_paper.txt');
    await run(game.A, 'cat /private/checksum_paper.txt');
    await run(game.B, 'cat /private/current_version_diff.txt');
    expect(await unlock(game.A, '2038-04-18')).toBe('waiting');
    expect(await unlock(game.B, '2038-04-18')).toBe('correct');
    await waitChapter(game.A, 6);
  } finally {
    await Promise.all(game.contexts.map(context => context.close()));
  }
});

test('FOLLOW announces the shortcut with normal dialogue pacing', async ({ browser }) => {
  test.setTimeout(180000);
  const game = await startGame(browser, { fastText: false, reducedMotion: 'no-preference' });
  const clearBacklog = async page => {
    const button = page.locator('.comms-ff');
    if (await button.isVisible()) {
      await button.click();
      await expect(button).toBeHidden({ timeout: 30000 });
    }
  };
  try {
    await debug(game.A, game.code, { op: 'jump', chapter: 4 });
    await waitChapter(game.A, 4);
    await clearBacklog(game.A);
    await clearBacklog(game.B);
    expect(await unlock(game.A, 'LANTERN-042')).toBe('correct');
    expect(await unlock(game.A, 'FOLLOW')).toBe('waiting');
    expect(await unlock(game.B, 'FOLLOW')).toBe('correct');
    await waitChapter(game.A, 5);
    await clearBacklog(game.A);
    const result = await run(game.A, 'unlock 2 4 1 3', { waitFor: line => line.startsWith('✔') });
    expect(result.join('\n')).toContain('ECHO 會在對講機報給你們');
    await expect(game.A.locator('#comms-log')).toContainText('校驗日期是 2038-04-18', { timeout: 60000 });
  } finally {
    await Promise.all(game.contexts.map(context => context.close()));
  }
});
