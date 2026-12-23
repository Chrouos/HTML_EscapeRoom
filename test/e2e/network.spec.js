// Bad connections must not cost a player their seat, their progress or a choice.
const { test, expect } = require('@playwright/test');
const { startGame, run, unlock, debug, waitChapter, createRoom, newPlayer, settle } = require('./helpers');

const close = contexts => Promise.all(contexts.map(context => context.close()));

test('pressing Enter twice on a slow link still seats player B', async ({ browser }) => {
  const a = await newPlayer(browser);
  const b = await newPlayer(browser);
  try {
    const code = await createRoom(a.page);
    await b.page.goto('/');
    await b.page.locator('#join-open').click();
    await b.page.route('**/rooms/**', async route => {
      await new Promise(resolve => setTimeout(resolve, 300));
      await route.continue();
    });
    await b.page.locator('#room-code').fill(code);
    await b.page.keyboard.press('Enter');
    await b.page.waitForTimeout(120);
    await b.page.keyboard.press('Enter').catch(() => {});
    await expect(b.page.locator('#os')).toBeVisible({ timeout: 20000 });
    await expect(b.page.locator('.top-title')).toContainText('B');
  } finally {
    await close([a.context, b.context]);
  }
});

test('a document read while offline still counts once the connection is back', async ({ browser }) => {
  const game = await startGame(browser);
  try {
    await debug(game.A, game.code, { op: 'jump', chapter: 4 });
    await waitChapter(game.A, 4);
    expect(await unlock(game.A, 'LANTERN-042')).toBe('correct');
    await unlock(game.A, 'VERIFY');
    await unlock(game.B, 'VERIFY');
    await waitChapter(game.A, 5);
    expect(await unlock(game.A, '2 4 1 3')).toBe('correct');
    await game.contexts[0].setOffline(true);
    await run(game.A, 'cat /private/checksum_paper.txt');
    await expect(game.A.locator('#term-out .frame[data-file-id="main.a.checksum"]')).toBeVisible();
    await game.contexts[0].setOffline(false);
    await run(game.B, 'cat /private/current_version_diff.txt');
    await expect.poll(() => unlock(game.B, '2038-04-18').catch(() => 'blocked'), { timeout: 40000 }).toBe('waiting');
  } finally {
    await close(game.contexts);
  }
});

test('accept answers only an offer whose words are on screen', async ({ browser }) => {
  const game = await startGame(browser, { fastText: false });
  try {
    await debug(game.B, game.code, { op: 'jump', chapter: 2 });
    await expect.poll(() => game.B.evaluate(async code => {
      const view = await (await fetch(`/api/rooms/${code}/view`)).json();
      return Boolean(view.temptation);
    }, game.code), { timeout: 30000 }).toBe(true);
    await settle(game.B);
    // Type and look in one step: on a busy machine the offer could finish
    // appearing between two separate calls.
    const hidden = await game.B.evaluate(() => {
      const input = document.querySelector('#term-input');
      input.value = 'accept';
      const before = document.querySelector('#comms-tempt').hidden;
      document.querySelector('#term-form').requestSubmit();
      return before;
    });
    expect(hidden).toBe(true); // still being spoken
    await expect(game.B.locator('#term-out')).toContainText('目前沒有需要回應的私訊');
  } finally {
    await close(game.contexts);
  }
});

test('a request that never returns does not freeze the terminal', async ({ browser }) => {
  const game = await startGame(browser);
  try {
    let hang = true;
    await game.B.route('**/view', route => {
      if (hang) {
        hang = false; // this one never answers
        return undefined;
      }
      return route.continue();
    });
    await run(game.A, 'say 第一句');
    await run(game.A, 'say 第二句');
    await expect(game.B.locator('#comms-log')).toContainText('第二句', { timeout: 20000 });
    await expect(game.B.locator('.top-link')).toHaveAttribute('data-status', 'live', { timeout: 20000 });
  } finally {
    await close(game.contexts);
  }
});

test('a slow phone link still delivers the late game', async ({ browser }) => {
  const game = await startGame(browser);
  try {
    await debug(game.B, game.code, { op: 'jump', chapter: 6 });
    await waitChapter(game.A, 6);
    const cdp = await game.contexts[0].newCDPSession(game.A);
    await cdp.send('Network.enable');
    await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 100, downloadThroughput: 128000 / 8, uploadThroughput: 128000 / 8 });
    await run(game.B, 'say 慢慢來');
    await expect(game.A.locator('#comms-log')).toContainText('慢慢來', { timeout: 20000 });
    expect(await unlock(game.A, 'MANUAL OVERRIDE')).toBe('waiting');
    await run(game.B, 'unlock MANUAL OVERRIDE');
    await expect(game.A.locator('#final')).toBeVisible({ timeout: 25000 });
  } finally {
    await close(game.contexts);
  }
});

test('on a phone, accept waits for the last offer to be shown too', async ({ browser }) => {
  const game = await startGame(browser, { width: 390, height: 844, fastText: false });
  try {
    await debug(game.B, game.code, { op: 'jump', chapter: 6 });
    await expect.poll(() => game.A.evaluate(async code => {
      const view = await (await fetch(`/api/rooms/${code}/view`)).json();
      return view.temptation && view.temptation.id;
    }, game.code), { timeout: 30000 }).toBe('a3');
    await run(game.A, 'unlock MANUAL OVERRIDE');
    await run(game.B, 'unlock MANUAL OVERRIDE');
    await expect(game.A.locator('.sb-exit')).toBeVisible();
    await game.A.locator('.os-tab[data-pane="term"]').click();
    expect((await run(game.A, 'accept')).join('')).toContain('目前沒有需要回應的私訊');
    await game.A.locator('.sb-exit').click(); // the exit screen prints the offer
    await game.A.getByRole('button', { name: '[ 返回終端 ]' }).click();
    expect((await run(game.A, 'refuse')).join('')).not.toContain('目前沒有需要回應的私訊');
  } finally {
    await close(game.contexts);
  }
});

test('a failing server is not hammered with file reports', async ({ browser }) => {
  const game = await startGame(browser);
  try {
    let posts = 0;
    await game.A.route('**/action', route => {
      posts += 1;
      return route.abort();
    });
    await run(game.A, 'cat /private/employee_card.txt');
    await game.A.waitForTimeout(5000);
    expect(posts).toBeLessThan(5);
  } finally {
    await close(game.contexts);
  }
});

test('a short outage that answers 404 does not end the game', async ({ browser }) => {
  const game = await startGame(browser);
  try {
    let answers = 1;
    await game.B.route('**/view', route => (answers-- > 0 ? route.fulfill({ status: 404, body: '{}' }) : route.continue()));
    await run(game.A, 'say 還在嗎');
    await expect(game.B.locator('#os')).toBeVisible({ timeout: 25000 });
    await expect(game.B.locator('#comms-log')).toContainText('還在嗎', { timeout: 25000 });
  } finally {
    await close(game.contexts);
  }
});
