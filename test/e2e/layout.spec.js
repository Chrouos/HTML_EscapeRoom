// Layout and keyboard checks: no horizontal page scroll from 360 px up, the
// right panes are reachable at each size, and the game is playable by keyboard.
const { test, expect } = require('@playwright/test');
const { content, newPlayer, startGame, settle, run, noHorizontalOverflow } = require('./helpers');

const WIDTHS = [360, 390, 768, 1440];

for (const width of WIDTHS) {
  test(`layout at ${width}px: no horizontal overflow, panes reachable`, async ({ browser }) => {
    const height = width >= 1100 ? 900 : 844;
    const { page, context } = await newPlayer(browser, { width, height });
    await page.goto('/');
    await expect(page.locator('#create-form button')).toBeVisible();
    await noHorizontalOverflow(page);
    await page.screenshot({ path: `test-results/v3-shots/e2e-layout-${width}-index.png` });
    await context.close();

    const game = await startGame(browser, { width, height });
    const { A } = game;
    await noHorizontalOverflow(A);
    await expect(A.locator('#os-top')).toBeVisible();
    await expect(A.locator('#os-status')).toBeVisible();

    if (width >= 1100) {
      for (const id of ['#pane-files', '#pane-term', '#pane-comms']) await expect(A.locator(id)).toBeVisible();
      await expect(A.locator('.os-tabs')).toBeHidden();
    } else {
      await expect(A.locator('.os-tabs')).toBeVisible();
      await expect(A.locator('#pane-term')).toBeVisible();
      await A.locator('.os-tab[data-pane="files"]').click();
      await expect(A.locator('#pane-files')).toBeVisible();
      await expect(A.locator('#pane-term')).toBeHidden();
      await noHorizontalOverflow(A);
      await A.locator('.os-tab[data-pane="comms"]').click();
      await expect(A.locator('#pane-comms')).toBeVisible();
      await expect(A.locator('#chat-input')).toBeVisible();
      await noHorizontalOverflow(A);
      await A.locator('.os-tab[data-pane="term"]').click();
    }

    // A long file and a seal prompt must not push the page sideways either.
    const seal = content.files.find(file => file.kind === 'lock' && file.sealFor === content.chapters[0].id);
    await run(A, `cat ${seal.path}`);
    await expect(A.locator('#term-prompt')).toHaveText('UNLOCK 01 ›');
    await noHorizontalOverflow(A);
    await A.screenshot({ path: `test-results/v3-shots/e2e-layout-${width}-os.png` });
    expect(A.errors).toEqual([]);
    await Promise.all(game.contexts.map(c => c.close()));
  });
}

test('waiting screen shows the room code and a copy button', async ({ browser }) => {
  const { page, context } = await newPlayer(browser, { width: 390, height: 844 });
  await page.goto('/');
  await page.keyboard.press('1');
  await page.waitForURL(/\/rooms\/\d{6}$/);
  const code = page.url().match(/rooms\/(\d{6})/)[1];
  await expect(page.locator('#waiting')).toBeVisible();
  await expect(page.locator('.w-code-plain')).toHaveText(code);
  await expect(page.getByRole('button', { name: '[ 複製房號 ]' })).toBeVisible();
  await noHorizontalOverflow(page);
  await context.close();
});

test('keyboard only: join, open the seal from the tree, unlock, leave with Esc', async ({ browser }) => {
  const a = await newPlayer(browser);
  const b = await newPlayer(browser);

  await a.page.goto('/');
  await a.page.keyboard.press('1');
  await a.page.waitForURL(/\/rooms\/\d{6}$/);
  const code = a.page.url().match(/rooms\/(\d{6})/)[1];

  await b.page.goto('/');
  await b.page.keyboard.press('2');
  await expect(b.page.locator('#room-code')).toBeFocused();
  await b.page.keyboard.type(code);
  await b.page.keyboard.press('Enter');
  await b.page.waitForURL(new RegExp(`/rooms/${code}$`));

  const page = a.page;
  await expect(page.locator('#os')).toBeVisible({ timeout: 20000 });
  // Any key skips the boot and the chapter card.
  for (let i = 0; i < 40 && (await page.locator('.fx-overlay').count() || await page.locator('body[data-fx="busy"]').count()); i += 1) {
    await page.keyboard.press('Escape');
    await page.waitForTimeout(150);
  }

  // Alt+1 jumps to the file tree; walk to the blinking seal and press Enter.
  await page.keyboard.press('Alt+1');
  await expect(page.locator('#tree [role="treeitem"]:focus')).toHaveCount(1);
  await page.keyboard.press('Home');
  for (let i = 0; i < 40; i += 1) {
    if (await page.locator('#tree .is-seal:focus').count()) break;
    await page.keyboard.press('ArrowDown');
  }
  await expect(page.locator('#tree .is-seal:focus')).toHaveCount(1);
  await page.keyboard.press('Enter');
  await expect(page.locator('#term-prompt')).toHaveText('UNLOCK 01 ›');
  await expect(page.locator('#term-input')).toBeFocused();

  const answer = content.chapters[0].steps[0].answers[0];
  await page.keyboard.type(answer);
  await page.keyboard.press('Enter');
  await expect(page.locator('#term-out')).toContainText('✔');
  await settle(page);
  await page.locator('#term-input').focus();
  await page.keyboard.press('Escape');
  await expect(page.locator('#term-prompt')).toContainText('A@orpheus');

  // Tab moves from the command line to the intercom input and back.
  await page.keyboard.press('Tab');
  let guard = 0;
  while (!(await page.locator('#chat-input:focus').count()) && guard < 10) {
    await page.keyboard.press('Tab');
    guard += 1;
  }
  await expect(page.locator('#chat-input')).toBeFocused();
  await page.keyboard.type('鍵盤也能用');
  await page.keyboard.press('Enter');
  await expect(b.page.locator('#comms-log')).toContainText('鍵盤也能用');

  expect(page.errors).toEqual([]);
  await a.context.close();
  await b.context.close();
});
