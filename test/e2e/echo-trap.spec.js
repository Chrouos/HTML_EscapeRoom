const { test, expect } = require('@playwright/test');
const { startGame, debug, waitChapter, answerTemptation, run, unlock } = require('./helpers');

test('ECHO’s private mirror request holds B until the other player verifies', async ({ browser }) => {
  test.setTimeout(180000);
  const game = await startGame(browser);
  try {
    await debug(game.A, game.code, { op: 'jump', chapter: 4 });
    await waitChapter(game.A, 4);
    await answerTemptation(game.B, 'b2', 'accept-click');
    await expect(game.B.locator('#comms-log')).toContainText('鏡像接收已暫停');
    await expect(game.B.locator('#comms-log')).not.toContainText('ECHO 已暫停這端的授權');
    expect(await unlock(game.A, 'LANTERN-042')).toBe('correct');

    const outdated = await run(game.B, 'unlock LANTERN-042', { waitFor: line => line.includes('憑證已確認') });
    expect(outdated.join('\n')).toContain('FOLLOW 或 VERIFY');
    const blocked = await run(game.B, 'unlock VERIFY', { waitFor: line => line.startsWith('⚠') });
    expect(blocked.join('\n')).toContain('對方先');
    await expect(game.A.locator('#comms-log')).toContainText('另一端的授權正等待來源核對');
    expect(await unlock(game.A, 'VERIFY')).toBe('waiting');
    expect(await unlock(game.B, 'VERIFY')).toBe('correct');
    await waitChapter(game.A, 5);
    await expect(game.A.locator('#comms-log')).not.toContainText('這端被 ECHO 暫停');
    expect(game.A.errors).toEqual([]);
    expect(game.B.errors).toEqual([]);
  } finally {
    await Promise.all(game.contexts.map(context => context.close()));
  }
});

test('the S3 investigation offers an alternative way to clear the hold', async ({ browser }) => {
  test.setTimeout(180000);
  const game = await startGame(browser);
  try {
    await debug(game.A, game.code, { op: 'jump', chapter: 4 });
    await waitChapter(game.B, 4);
    await answerTemptation(game.B, 'b2', 'accept-click');
    await run(game.A, 'cat /logs/restored_msg_17_0216.hdr');
    await run(game.B, 'cat /logs/restored_audio_17_ch1.txt');
    await expect(game.A.locator('#term-out .frame-body').last()).toContainText('02:16:43');
    await expect(game.B.locator('#term-out .frame-body').last()).toContainText('02:16:55');
    await run(game.A, 'say 紀錄是 02:16:43，你那邊呢？');
    await expect(game.B.locator('#comms-log')).toContainText('02:16:43');
    await run(game.B, 'say 錄音是 02:16:55，早了十二秒。');
    await expect(game.A.locator('#comms-log')).toContainText('早了十二秒');
    const result = await run(game.B, 'submit s3 12', { waitFor: line => line.startsWith('✔') });
    expect(result.join('\n')).toContain('✔');
    expect(await unlock(game.A, 'LANTERN-042')).toBe('correct');
    expect(await unlock(game.B, 'VERIFY')).toBe('waiting');
    expect(await unlock(game.A, 'VERIFY')).toBe('correct');
    await waitChapter(game.B, 5);
  } finally {
    await Promise.all(game.contexts.map(context => context.close()));
  }
});

test('the combined mirror trap can be cleared by the paper recovery route', async ({ browser }) => {
  test.setTimeout(180000);
  const game = await startGame(browser);
  try {
    await debug(game.A, game.code, { op: 'jump', chapter: 4 });
    await waitChapter(game.B, 4);
    await answerTemptation(game.A, 'a2', 'accept-click');
    await answerTemptation(game.B, 'b2', 'accept-click');
    expect(await unlock(game.A, 'LANTERN-042')).toBe('correct');
    const blocked = await run(game.B, 'unlock VERIFY', { waitFor: line => line.startsWith('⚠') });
    expect(blocked.join('\n')).toContain('S3');
    expect((await run(game.A, 'mirror F41-7C2', { waitFor: line => line.includes('等待另一端') })).join('\n')).toContain('等待另一端');
    expect((await run(game.B, 'mirror F41-7C2', { waitFor: line => line.includes('恢復') })).join('\n')).toContain('恢復');
    expect(await unlock(game.B, 'VERIFY')).toBe('waiting');
    expect(await unlock(game.A, 'VERIFY')).toBe('correct');
    await waitChapter(game.A, 5);
  } finally {
    await Promise.all(game.contexts.map(context => context.close()));
  }
});

test('a mirror pause revokes B’s earlier unconfirmed authorization', async ({ browser }) => {
  test.setTimeout(180000);
  const game = await startGame(browser);
  try {
    await debug(game.A, game.code, { op: 'jump', chapter: 4 });
    await waitChapter(game.B, 4);
    expect(await unlock(game.A, 'LANTERN-042')).toBe('correct');
    expect(await unlock(game.B, 'VERIFY')).toBe('waiting');
    await answerTemptation(game.A, 'a2', 'accept-click');
    await answerTemptation(game.B, 'b2', 'accept-click');
    await expect(game.B.locator('#comms-log')).toContainText('尚未完成的授權已撤回');
    await expect(game.A.locator('#comms-log')).toContainText('先前待覆核的授權已撤回');
    expect(await unlock(game.A, 'VERIFY')).toBe('waiting');
    const blocked = await run(game.B, 'unlock VERIFY', { waitFor: line => line.startsWith('⚠') });
    expect(blocked.join('\n')).toContain('S3');
    await run(game.B, 'submit s3 12', { waitFor: line => line.startsWith('✔') });
    expect(await unlock(game.B, 'VERIFY')).toBe('correct');
    await waitChapter(game.A, 5);
  } finally {
    await Promise.all(game.contexts.map(context => context.close()));
  }
});
