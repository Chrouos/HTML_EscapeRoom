// What the player who acted first, or was looking at another tab, gets to see.
const { test, expect } = require('@playwright/test');
const { startGame, run, debug, waitChapter, newPlayer, createRoom, joinRoom } = require('./helpers');

const close = game => Promise.all(game.contexts.map(context => context.close()));

test('opening COMMS on a phone lands on the newest line', async ({ browser }) => {
  const game = await startGame(browser, { width: 390, height: 844 });
  try {
    await run(game.B, 'pwd'); // stay on TERM while the story plays
    await debug(game.A, game.code, { op: 'jump', chapter: 5 });
    await waitChapter(game.B, 5);
    await game.B.waitForTimeout(3000);
    await game.B.locator('.os-tab[data-pane="comms"]').click();
    const log = game.B.locator('#comms-log');
    expect(await log.evaluate(node => node.scrollHeight)).toBeGreaterThan(await log.evaluate(node => node.clientHeight));
    expect(await log.evaluate(node => node.scrollHeight - node.scrollTop - node.clientHeight)).toBeLessThan(4);
  } finally {
    await close(game);
  }
});

test('the first player to answer is told when the two answers disagree', async ({ browser }) => {
  const game = await startGame(browser, { width: 390, height: 844 });
  try {
    await debug(game.A, game.code, { op: 'jump', chapter: 4 });
    await waitChapter(game.A, 4);
    await waitChapter(game.B, 4);
    await run(game.A, 'unlock LANTERN-042', { waitFor: line => line.startsWith('✔') });
    await run(game.B, 'unlock FOLLOW', { waitFor: line => /等(待|對方)/.test(line) });
    await run(game.A, 'unlock VERIFY', { waitFor: line => line.includes('不一致') });
    await expect(game.B.locator('#term-out')).toContainText('你先前送出的答案已清除');
    await expect(game.A.locator('#term-out')).not.toContainText('你先前送出的答案已清除');
  } finally {
    await close(game);
  }
});

test('the first player at the breaker panel sees each step resolve', async ({ browser }) => {
  const game = await startGame(browser);
  try {
    await run(game.A, 'unlock ORPHEUS-17', { waitFor: line => line.startsWith('✔') });
    const term = game.A.locator('#term-out');
    await run(game.A, 'switch AUX', { waitFor: line => /等(待|對方)/.test(line) });
    await run(game.B, 'switch AUX');
    await expect(term).toContainText('AUX 已由兩端確認（1/3）');
    await run(game.A, 'switch EMERGENCY', { waitFor: line => /等(待|對方)/.test(line) });
    await run(game.B, 'switch EMERGENCY');
    await expect(term).toContainText('配電盤斷開了');
    await run(game.A, 'reset', { waitFor: line => /等(待|對方)/.test(line) });
    await run(game.B, 'reset');
    await expect(term).toContainText('配電盤已重置');
    // The same wrong switch on both sides is out of order, not a disagreement.
    await run(game.A, 'switch CORE', { waitFor: line => /等(待|對方)/.test(line) });
    await run(game.B, 'switch CORE');
    await expect(term).toContainText('CORE 不是這一格的開關');
    await run(game.A, 'aux core emergency', { waitFor: line => /等(待|對方)/.test(line) });
    await run(game.B, 'reset');
    await run(game.A, 'reset');
    await expect(game.B.locator('#term-out')).toContainText('配電盤已重置');
    await expect(term).not.toContainText('不一樣');
  } finally {
    await close(game);
  }
});

test('solving a side case yourself is not credited to the partner', async ({ browser }) => {
  const game = await startGame(browser);
  try {
    await debug(game.A, game.code, { op: 'jump', chapter: 4 });
    await waitChapter(game.A, 4);
    await waitChapter(game.B, 4);
    await run(game.B, 'submit s3');
    await run(game.A, 'submit s3');
    await run(game.A, '12', { waitFor: line => line.startsWith('✔') });
    await expect(game.B.locator('#term-out')).toContainText('支線 S3 已由對方解開');
    await expect(game.A.locator('#term-out')).not.toContainText('已由對方解開');
  } finally {
    await close(game);
  }
});

test('an ECHO card does not cover the newest line, and buttons stay reachable at the exit', async ({ browser }) => {
  const game = await startGame(browser, { width: 390, height: 844 });
  try {
    await debug(game.B, game.code, { op: 'jump', chapter: 2 });
    await waitChapter(game.B, 2);
    await game.B.locator('.os-tab[data-pane="comms"]').click();
    await expect(game.B.locator('#comms-tempt')).toBeVisible({ timeout: 30000 });
    await expect.poll(() => game.B.locator('#comms-log').evaluate(n => n.scrollHeight - n.scrollTop - n.clientHeight)).toBeLessThan(8);
    await debug(game.B, game.code, { op: 'jump', chapter: 7 });
    if (await game.A.locator('#final').isHidden()) await game.A.locator('.sb-exit').click();
    await expect(game.A.getByRole('button', { name: '[ 返回終端 ]' })).toBeInViewport({ ratio: 1 });
  } finally {
    await close(game);
  }
});

test('the boot logo fits a phone', async ({ browser }) => {
  const a = await newPlayer(browser);
  const b = await newPlayer(browser, { width: 390, height: 844, reducedMotion: 'no-preference' });
  try {
    await joinRoom(b.page, await createRoom(a.page));
    const right = await b.page.waitForFunction(() => {
      const line = document.querySelector('.b-logo .big-line');
      return line && Math.max(...[...line.querySelectorAll('i')].map(i => i.getBoundingClientRect().right));
    }, null, { polling: 50, timeout: 40000 });
    expect(await right.jsonValue()).toBeLessThanOrEqual(390);
  } finally {
    await Promise.all([a.context.close(), b.context.close()]);
  }
});

test('reading older lines is not interrupted by new ones', async ({ browser }) => {
  const game = await startGame(browser);
  try {
    await debug(game.A, game.code, { op: 'jump', chapter: 3 });
    await waitChapter(game.B, 3);
    await game.B.waitForTimeout(2500);
    const log = game.B.locator('#comms-log');
    const term = game.B.locator('#term-out');
    await run(game.B, 'help');
    for (const pane of [log, term]) {
      await pane.hover();
      await game.B.mouse.wheel(0, -5000);
      await expect.poll(() => pane.evaluate(n => n.scrollTop)).toBe(0);
    }
    await run(game.A, 'say 你看到了嗎');
    await expect(log).toContainText('你看到了嗎');
    expect(await log.evaluate(n => n.scrollTop)).toBe(0);
    await run(game.A, 'unlock 2038-04-17', { waitFor: line => line.startsWith('✔') });
    await game.B.waitForTimeout(1500);
    expect(await term.evaluate(n => n.scrollTop)).toBe(0);
    await game.B.locator('.comms-new').click();
    await expect.poll(() => log.evaluate(n => n.scrollHeight - n.scrollTop - n.clientHeight)).toBeLessThan(8);
    await expect(game.B.locator('.comms-new')).toBeHidden();
    await run(game.B, 'pwd'); // the player's own command goes back to the prompt
    await expect.poll(() => term.evaluate(n => n.scrollHeight - n.scrollTop - n.clientHeight)).toBeLessThan(8);
  } finally {
    await close(game);
  }
});

test('scrolling up wins against a line that is still being typed', async ({ browser }) => {
  const game = await startGame(browser, { fastText: false, reducedMotion: 'no-preference' });
  try {
    await debug(game.A, game.code, { op: 'jump', chapter: 3 });
    await waitChapter(game.B, 3);
    const log = game.B.locator('#comms-log');
    await game.B.locator('.comms-ff').click();
    await expect.poll(() => log.evaluate(n => n.scrollHeight - n.clientHeight), { timeout: 20000 }).toBeGreaterThan(300);
    await debug(game.A, game.code, { op: 'jump', chapter: 4 });
    await waitChapter(game.B, 4);
    await expect(game.B.locator('.msg-arrive')).toBeVisible({ timeout: 20000 });
    await log.hover();
    await game.B.mouse.wheel(0, -200);
    await game.B.waitForTimeout(4000);
    expect(await log.evaluate(n => n.scrollHeight - n.scrollTop - n.clientHeight)).toBeGreaterThan(100);
    await expect(game.B.locator('.comms-new')).toBeVisible({ timeout: 15000 });
  } finally {
    await close(game);
  }
});

test('phone: calling 老許 opens COMMS, and Morse code is not shortened', async ({ browser }) => {
  const game = await startGame(browser, { width: 390, height: 844 });
  try {
    await debug(game.A, game.code, { op: 'jump', chapter: 2 });
    await waitChapter(game.B, 2);
    await run(game.B, 'cat /private/morse_card.txt');
    const card = game.B.locator('.frame', { hasText: 'morse_card' }).last();
    await expect(card).toContainText('....', { timeout: 10000 });
    await expect(card).not.toContainText('…');
    await game.B.locator('.sb-radio').click();
    await expect(game.B.locator('#pane-comms')).toBeVisible({ timeout: 10000 });
    await expect(game.B.locator('#comms-log')).toContainText('老許');
  } finally {
    await close(game);
  }
});

test('playing the signal does not scroll its file away', async ({ browser }) => {
  const game = await startGame(browser, { width: 390, height: 844 });
  try {
    await debug(game.B, game.code, { op: 'jump', chapter: 2 });
    await waitChapter(game.A, 2);
    await run(game.A, 'cat /private/emergency_signal.wav');
    await run(game.A, 'help');
    const play = game.A.locator('.frame-player button').first();
    await play.scrollIntoViewIfNeeded();
    await play.click();
    await game.A.waitForTimeout(500);
    await expect(play).toBeInViewport();
  } finally {
    await close(game);
  }
});
