// The screen must never act on keys the player meant for something else, and an
// answer must reach the question it is shown under.
const { test, expect } = require('@playwright/test');
const { startGame, run, debug, waitChapter, settle, chooseFinal } = require('./helpers');

const close = game => Promise.all(game.contexts.map(context => context.close()));

async function atLastStep(game) {
  await debug(game.A, game.code, { op: 'jump', chapter: 6 });
  await waitChapter(game.A, 6);
  await waitChapter(game.B, 6);
  await run(game.A, 'unlock MANUAL OVERRIDE');
}

test('typing in the intercom while the exit screen opens never picks an exit', async ({ browser }) => {
  const game = await startGame(browser);
  try {
    await atLastStep(game);
    const chat = game.A.locator('#chat-input');
    await chat.click();
    await chat.pressSequentially('wait for ');
    await run(game.B, 'unlock MANUAL OVERRIDE');
    await expect(game.A.locator('#final')).toBeVisible({ timeout: 60000 });
    await chat.page().keyboard.type('me ok ');
    await expect(chat).toHaveValue('wait for me ok ');
    // While ACCESS GRANTED covers the page, Enter would only close it.
    await game.A.waitForFunction(() => document.body.dataset.fx !== 'busy');
    await expect(chat).toBeFocused();
    await game.A.keyboard.press('Enter');
    await expect(game.B.locator('#comms-log')).toContainText('wait for me ok');
    await expect(game.A.locator('.final-option.is-chosen')).toHaveCount(0);
    await expect(game.A.locator('.final-wait')).not.toContainText('你選了');
  } finally {
    await close(game);
  }
});

test('desktop players can talk beside the exit screen; Esc returns to the terminal', async ({ browser }) => {
  const game = await startGame(browser);
  try {
    await atLastStep(game);
    await run(game.B, 'unlock MANUAL OVERRIDE');
    await expect(game.B.locator('#final')).toBeVisible({ timeout: 60000 });
    await settle(game.B);
    // settle() may click the empty margin, so check what matters: no exit has the keyboard.
    await expect(game.B.locator('.final-option:focus')).toHaveCount(0);
    await game.B.keyboard.press(' ');
    await game.B.keyboard.press('Enter');
    await expect(game.B.locator('.final-option.is-chosen')).toHaveCount(0);
    await game.B.locator('#chat-input').click(); // fails if the overlay covers it
    await game.B.keyboard.type('先講好');
    await game.B.keyboard.press('Enter');
    await expect(game.A.locator('#comms-log')).toContainText('先講好');
    await game.B.locator('#final-title').focus();
    await game.B.keyboard.press('Escape');
    await expect(game.B.locator('#final')).toBeHidden();
    await expect(game.B.locator('#term-input')).toBeFocused();
    await expect(game.B.locator('.sb-exit')).toBeVisible();
  } finally {
    await close(game);
  }
});

test('phones show the closing dialogue before the exit screen covers it', async ({ browser }) => {
  const game = await startGame(browser, { width: 390, height: 844, fastText: false });
  try {
    await atLastStep(game);
    await run(game.B, 'unlock MANUAL OVERRIDE');
    await expect(game.B.locator('.sb-exit')).toBeVisible();
    await expect(game.B.locator('#pane-comms')).toBeVisible();
    await expect(game.B.locator('#final')).toBeHidden();
    // At reading speed: skipping ahead would hide a screen that opens in a pause.
    await expect(game.B.locator('#final')).toBeVisible({ timeout: 60000 });
    await expect(game.B.locator('#comms-log')).toContainText('你們兩個先講好再按', { timeout: 1 });
    await game.B.getByRole('button', { name: '[ 對講機 ]' }).click();
    await expect(game.B.locator('#chat-input')).toBeFocused();
    await game.B.locator('.sb-exit').click();
    await game.B.getByRole('button', { name: '[ 返回終端 ]' }).click();
    await expect(game.B.locator('#term-input')).toBeVisible();
  } finally {
    await close(game);
  }
});

test('after unlock from the shell, the next question takes a plain answer or a click', async ({ browser }) => {
  const game = await startGame(browser);
  try {
    await run(game.A, 'unlock ORPHEUS-17', { waitFor: line => line.startsWith('✔') });
    await run(game.A, 'aux core emergency', { waitFor: line => line.includes('等對方') });
    await debug(game.A, game.code, { op: 'jump', chapter: 4 });
    await waitChapter(game.A, 4);
    await waitChapter(game.B, 4);
    await run(game.A, 'unlock LANTERN-042', { waitFor: line => line.startsWith('✔') });
    await settle(game.A);
    await game.A.locator('.seal-choices button', { hasText: 'VERIFY' }).last().click();
    await expect(game.A.locator('#term-out')).toContainText('等對方送出一樣的');
  } finally {
    await close(game);
  }
});

test('a choice button answers its own question even with a side case open', async ({ browser }) => {
  const game = await startGame(browser);
  try {
    await debug(game.A, game.code, { op: 'jump', chapter: 4 });
    await waitChapter(game.A, 4);
    await run(game.A, 'unlock LANTERN-042', { waitFor: line => line.startsWith('✔') });
    await run(game.A, 'submit s3');
    await expect(game.A.locator('#term-prompt')).toContainText('CASE S3');
    await game.A.locator('.seal-choices button', { hasText: 'VERIFY' }).last().click();
    await expect(game.A.locator('#term-out')).toContainText('等對方送出一樣的');
    await expect(game.A.locator('#term-out')).not.toContainText('答案不符');
  } finally {
    await close(game);
  }
});

test('the chapter 3 date is accepted while the drive question is still open', async ({ browser }) => {
  const game = await startGame(browser);
  try {
    await debug(game.A, game.code, { op: 'jump', chapter: 3 });
    await waitChapter(game.A, 3);
    const output = await run(game.A, 'unlock 2038年4月17日', { waitFor: line => /^[✔✖]/.test(line) });
    expect(output.join('\n')).toContain('答對了：原始日期');
    await expect(game.B.locator('#comms-log')).toContainText('已解開：原始日期');
  } finally {
    await close(game);
  }
});

test('input-method keys do not reach the command line history or leave a prompt', async ({ browser }) => {
  const game = await startGame(browser);
  try {
    await run(game.A, 'pwd');
    await run(game.A, 'unlock');
    const input = game.A.locator('#term-input');
    await input.fill('許守');
    for (const key of ['ArrowDown', 'ArrowUp', 'Escape']) {
      await input.dispatchEvent('keydown', { key, isComposing: true, bubbles: true });
    }
    await expect(input).toHaveValue('許守');
    await expect(game.A.locator('#term-prompt')).toContainText('UNLOCK');
  } finally {
    await close(game);
  }
});

test('a new tab shows old story at once instead of speaking it again', async ({ browser }) => {
  const game = await startGame(browser, { fastText: false });
  try {
    await debug(game.A, game.code, { op: 'jump', chapter: 5 });
    await game.A.waitForTimeout(23000);
    const tab = await game.contexts[1].newPage();
    await game.B.close();
    await tab.goto(`/rooms/${game.code}`);
    await expect.poll(() => tab.locator('#comms-log .msg').count(), { timeout: 10000 }).toBeGreaterThan(40);
  } finally {
    await close(game);
  }
});

test('Enter on a chapter card closes the card and keeps the unsent line', async ({ browser }) => {
  const game = await startGame(browser, { reducedMotion: 'no-preference' });
  try {
    const chat = game.A.locator('#chat-input');
    await chat.fill('這句還沒打完');
    await debug(game.B, game.code, { op: 'jump', chapter: 3 });
    await expect(game.A.locator('.fx-overlay').first()).toBeVisible({ timeout: 15000 });
    await chat.focus();
    await game.A.keyboard.press('Enter');
    await game.A.waitForTimeout(150);
    await game.A.keyboard.press('Enter'); // still fading
    await settle(game.A);
    await expect(chat).toHaveValue('這句還沒打完');
    await chat.press('Enter');
    await expect(game.B.locator('#comms-log')).toContainText('這句還沒打完');
  } finally {
    await close(game);
  }
});

test('the ending prompt still opens the record after a long wait', async ({ browser }) => {
  const game = await startGame(browser);
  try {
    await debug(game.A, game.code, { op: 'jump', chapter: 7 });
    await chooseFinal(game.A, 'RESIST');
    await chooseFinal(game.B, 'RESIST');
    await expect(game.A.locator('.debrief')).toBeAttached({ timeout: 80000 });
    await expect(game.A.locator('.ending-more')).toBeVisible();
    await game.A.keyboard.press('Control+c'); // copying a line is not "go on"
    await expect(game.A.locator('.ending-more')).toBeVisible();
    await game.A.keyboard.press('Enter');
    await expect(game.A.locator('.debrief')).toBeInViewport();
    await expect(game.A.locator('.ending-more')).toHaveCount(0);

    // A reload keeps the keyboard on the ending, not on the terminal behind it.
    await game.A.setViewportSize({ width: 1280, height: 500 });
    await game.A.reload();
    await expect(game.A.locator('.debrief')).toBeAttached({ timeout: 20000 });
    await game.A.waitForTimeout(400);
    await expect(game.A.locator('#term-input')).not.toBeFocused();
    await game.A.keyboard.press('End');
    await expect(game.A.locator('.ending-actions')).toBeInViewport();
  } finally {
    await close(game);
  }
});

test('the last ending paragraph stays until the player moves on', async ({ browser }) => {
  const game = await startGame(browser, { reducedMotion: 'no-preference' });
  try {
    await debug(game.A, game.code, { op: 'jump', chapter: 7 });
    await chooseFinal(game.A, 'RESIST');
    await chooseFinal(game.B, 'RESIST');
    const more = game.A.locator('.ending-more');
    for (let i = 0; i < 40 && !(await more.count()); i += 1) {
      await game.A.keyboard.press('x'); // finishes one paragraph at a time
      await game.A.waitForTimeout(400);
      if (i === 3) expect(await game.A.locator('.ending-lines p').count()).toBeLessThan(9);
    }
    await expect(more).toBeVisible({ timeout: 30000 });
    await game.A.waitForTimeout(4000);
    await game.A.keyboard.press('Control+c'); // copying a line is not "go on"
    await game.A.waitForTimeout(500);
    await expect(more).toBeVisible();
    await expect(game.A.locator('.debrief')).toHaveCount(0);
    await game.A.keyboard.press('x');
    await expect(game.A.locator('.debrief')).toBeInViewport();
  } finally {
    await close(game);
  }
});
