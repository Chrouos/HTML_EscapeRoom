// Ways back to what a player lost sight of, found in blind play-tests.
const { test, expect } = require('@playwright/test');
const { startGame, run, unlock, debug, waitChapter, settle, noHorizontalOverflow } = require('./helpers');

const close = game => Promise.all(game.contexts.map(context => context.close()));
const gap = (page, id) => page.locator(id).evaluate(n => n.scrollHeight - n.scrollTop - n.clientHeight);
const phone = { width: 390, height: 844 };

test('COMMS and TERMINAL keep the newest line through resizes and tab switches', async ({ browser }) => {
  const game = await startGame(browser);
  try {
    const { A } = game;
    await debug(A, game.code, { op: 'jump', chapter: 5 });
    await waitChapter(A, 5);
    await run(A, 'cat /private/checksum_paper.txt');
    await settle(A);
    const both = async () => {
      for (const id of ['#term-out', '#comms-log']) await expect.poll(() => gap(A, id)).toBeLessThan(8);
    };
    await both();
    await A.setViewportSize({ width: 1200, height: 500 });
    await both();
    await A.setViewportSize(phone);
    for (const [tab, id] of [['comms', '#comms-log'], ['term', '#term-out'], ['files', null], ['comms', '#comms-log']]) {
      await A.locator(`.os-tab[data-pane="${tab}"]`).click();
      if (id) await expect.poll(() => gap(A, id)).toBeLessThan(8);
    }
    await A.setViewportSize({ width: 1440, height: 900 });
    await both();
    // A resize can lay the page out twice: wide enough to push the log up, then
    // narrow. The scroll event from the first is not the player scrolling up.
    for (const id of ['#term-out', '#comms-log']) {
      await A.locator(id).evaluate(async node => {
        node.style.width = '4000px';
        node.getBoundingClientRect();
        node.style.width = '260px';
        await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)));
      });
    }
    await both();
  } finally {
    await close(game);
  }
});

test('a player reading older messages is told about new ones, not pulled down', async ({ browser }) => {
  const game = await startGame(browser);
  try {
    const { A, B } = game;
    await debug(A, game.code, { op: 'jump', chapter: 5 });
    await waitChapter(A, 5);
    const notice = A.getByRole('button', { name: '[ ▼ 新訊息 ]' });
    await A.locator('#comms-log').hover();
    await A.mouse.wheel(0, -600);
    await expect.poll(() => gap(A, '#comms-log')).toBeGreaterThan(100);
    await run(B, 'say 你看到了嗎');
    await expect(notice).toBeVisible();
    expect(await gap(A, '#comms-log')).toBeGreaterThan(100);
    await notice.click();
    await expect.poll(() => gap(A, '#comms-log')).toBeLessThan(8);
    await expect(notice).toBeHidden();
  } finally {
    await close(game);
  }
});

for (const size of [{ width: 1440, height: 900 }, phone]) {
  test(`the line above the prompt brings the switch panel back at ${size.width}px`, async ({ browser }) => {
    const game = await startGame(browser, size);
    try {
      const { A, B } = game;
      await run(B, 'unlock');
      expect(await unlock(A, 'ORPHEUS-17')).toBe('correct');
      const now = B.locator('#term-now');
      await expect(now).toContainText('目前：啟動順序 0/3');
      await expect(B.locator('.seal-lamp')).toContainText('橘燈');
      await run(A, 'switch AUX', { waitFor: line => /等(待|對方)/.test(line) });
      await run(B, 'switch AUX');
      await expect(now).toContainText('啟動順序 1/3');
      for (const path of ['/private/startup_manual_p2.txt', '/staff/cafeteria_menu_0419.txt']) await run(B, `cat ${path}`);
      await B.locator('#term-input').fill('say 等我');
      await now.click();
      const panel = B.locator('.switchboard').last();
      await expect(panel.getByRole('button', { name: '[ CORE ]' })).toBeInViewport({ ratio: 1 });
      await expect(panel.locator('.lamp-green')).toHaveText('● 綠燈');
      await expect(B.locator('#term-input')).toHaveValue('say 等我');
      await noHorizontalOverflow(B);
      await now.click(); // the older copy must not keep live buttons
      await expect(B.locator('.switchboard').getByRole('button', { name: '[ CORE ]' })).toHaveCount(1);
    } finally {
      await close(game);
    }
  });
}

test('the terminal shows the way forward at the exit, and the panel shows the partner', async ({ browser }) => {
  const game = await startGame(browser);
  try {
    const { A, B } = game;
    await debug(A, game.code, { op: 'jump', chapter: 5 });
    await waitChapter(B, 5);
    await debug(A, game.code, { op: 'evidence', count: 4 });
    await expect(B.locator('#term-out')).toContainText('不要相信 ECHO。');
    await debug(A, game.code, { op: 'jump', chapter: 7 });
    const final = A.locator('#final');
    await expect(final).toBeVisible({ timeout: 20000 });
    await settle(A);
    await expect(final.locator('[data-choice="TRUTH"]')).toContainText('已經到齊');
    await expect(final).not.toContainText('M-04 曾被剪接');
    await expect(final.locator('.final-partner')).toHaveText(/周岑：在線上 · 還沒選/);
    await A.getByRole('button', { name: '[ 返回終端 ]' }).click();
    await expect(A.locator('#term-out')).toContainText('choose COMPLY 或 choose RESIST 或 choose TRUTH');
    expect((await run(A, 'unlock')).join('')).toContain('EXIT PROTOCOL');
    expect((await run(A, 'status')).join('')).toContain('EXIT 出口協定');
    await expect(A.locator('.sb-exit')).toBeVisible();

    await settle(B);
    await B.locator('#final [data-choice="RESIST"]').click();
    await A.locator('.sb-exit').click();
    await expect(final.locator('.final-partner')).toContainText('已經選了');
    await expect(final.locator('.final-partner')).not.toContainText('RESIST');
    await game.contexts[1].close();
    await expect(final.locator('.final-partner')).toContainText('離線中', { timeout: 60000 });
    expect(A.errors).toEqual([]);
  } finally {
    await close(game);
  }
});

test('new files list the seal and private papers apart from everyday files', async ({ browser }) => {
  const game = await startGame(browser);
  try {
    await debug(game.A, game.code, { op: 'jump', chapter: 2 });
    await waitChapter(game.A, 2);
    const items = game.A.locator('#term-out .ls-new-files .ls-item');
    await expect(items.first()).toHaveText('/case/02_backup_grid.lock');
    const kinds = await items.evaluateAll(nodes => nodes.map(n => [n.classList.contains('ls-key'), /^\/(case|private)\//.test(n.textContent)]));
    expect(kinds.every(([styled, key]) => styled === key)).toBe(true);
    expect(kinds.some(([, key]) => !key)).toBe(true);
  } finally {
    await close(game);
  }
});

test('the line above the prompt names the question it opens', async ({ browser }) => {
  const game = await startGame(browser);
  try {
    await debug(game.A, game.code, { op: 'jump', chapter: 3 });
    await waitChapter(game.A, 3);
    await settle(game.A);
    const now = game.A.locator('#term-now');
    await now.click();
    await game.A.locator('[data-parallel-step-id="ch3.record"]').last().click();
    await expect(now).toContainText('原始日期');
    await game.A.keyboard.press('Escape');
    const named = (await now.textContent()).match(/：(\S+)/)[1];
    await now.click();
    await expect(game.A.locator('.parallel-step[aria-pressed="true"]').last()).toContainText(named);
  } finally {
    await Promise.all(game.contexts.map(context => context.close()));
  }
});
