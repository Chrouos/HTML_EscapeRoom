const { test, expect } = require('@playwright/test');
const {
  startGame, debug, waitChapter, answerTemptation, expectEnding, run, unlock, noHorizontalOverflow
} = require('./helpers');

async function openSoloRequest(game) {
  await debug(game.A, game.code, { op: 'jump', chapter: 6 });
  await waitChapter(game.A, 6);
  await waitChapter(game.B, 6);
  if (game.A.viewportSize().width < 1100) await game.A.locator('.os-tab[data-pane="comms"]').click();
  await answerTemptation(game.A, 'a3', 'accept-click');
  if (game.A.viewportSize().width < 1100) await game.A.locator('.os-tab[data-pane="term"]').click();
  expect(await unlock(game.A, 'MANUAL OVERRIDE')).toBe('waiting');
  expect(await unlock(game.B, 'MANUAL OVERRIDE')).toBe('correct');
  await expect(game.A.locator('#final')).toBeVisible({ timeout: 60000 });
  await game.A.locator('#final .final-option[data-choice="SOLO"]').click();
  await expect(game.B.locator('#final .final-route')).toBeVisible({ timeout: 20000 });
}

// The receiver is allowed to commit an ordinary choice first.  The later
// special-route request must ask for explicit consent without exposing which
// ordinary choice was committed to the requester.
async function openSoloRequestAfterOrdinary(game, { reloadReceiver = false } = {}) {
  await debug(game.A, game.code, { op: 'jump', chapter: 6 });
  await waitChapter(game.A, 6);
  await waitChapter(game.B, 6);
  if (game.A.viewportSize().width < 1100) await game.A.locator('.os-tab[data-pane="comms"]').click();
  await answerTemptation(game.A, 'a3', 'accept-click');
  if (game.A.viewportSize().width < 1100) await game.A.locator('.os-tab[data-pane="term"]').click();
  expect(await unlock(game.A, 'MANUAL OVERRIDE')).toBe('waiting');
  expect(await unlock(game.B, 'MANUAL OVERRIDE')).toBe('correct');
  await expect(game.B.locator('#final')).toBeVisible({ timeout: 60000 });
  await game.B.locator('#final .final-option[data-choice="COMPLY"]').click();
  await expect(game.B.locator('#final .final-option[data-choice="COMPLY"]')).toHaveAttribute('aria-pressed', 'true');
  await expect(game.A.locator('#final .final-option[data-choice="SOLO"]')).toBeEnabled();
  await game.A.locator('#final .final-option[data-choice="SOLO"]').click();
  await expect(game.B.locator('#final .final-route')).toBeVisible({ timeout: 20000 });
  if (reloadReceiver) {
    await game.B.reload();
    await expect(game.B.locator('#final .final-route')).toBeVisible({ timeout: 20000 });
  }
}

test('incoming ECHO route can be allowed without exposing the private request', async ({ browser }) => {
  const game = await startGame(browser);
  try {
    await openSoloRequest(game);
    await expect(game.A.locator('#final .final-route-action[data-route-decision="allow"]')).toHaveCount(0);
    await expect(game.A.locator('#final .final-route-action[data-route-decision="block"]')).toHaveCount(0);
    await expect(game.A.locator('#final .final-route-action[data-route-decision="withdraw"]')).toBeVisible();
    await expect(game.A.locator('#final .final-route')).toContainText('等待對方回覆');
    // Everything about the request is on screen at 1440x900, on both sides.
    await expect(game.A.locator('#final .final-partner')).toContainText('還沒回覆你的請求');
    await expect(game.B.locator('#final .final-partner')).toContainText('提出請求，等你回覆');
    await expect(game.B.locator('#final .final-wait')).toContainText('請求在等你回覆');
    for (const page of [game.A, game.B]) {
      await expect(page.locator('#final')).not.toContainText('已經選了');
      const [partner, foot] = [await page.locator('#final .final-partner').boundingBox(), await page.locator('#final .final-foot').boundingBox()];
      expect(partner.y + partner.height).toBeLessThanOrEqual(foot.y);
    }
    await expect(game.B.locator('#final .final-route')).toContainText('單人撤離路徑');
    await expect(game.B.locator('#final .final-route-choice')).toContainText('你還沒選出口');
    await expect(game.B.locator('#final .final-route-risk')).toContainText('你可能被留在裡面');
    await expect(game.B.locator('#final .final-route')).not.toContainText('你先出去');
    await game.B.locator('#final .final-route-action[data-route-decision="allow"]').click();
    await expectEnding(game.A, 'split');
    await expectEnding(game.B, 'split');
    await expect(game.B.locator('#ending .debrief')).toContainText('林澄提出單人撤離：對方允許');
  } finally {
    await Promise.all(game.contexts.map(context => context.close()));
  }
});

test('incoming ECHO route can be blocked from the terminal and restores final choices', async ({ browser }) => {
  const game = await startGame(browser);
  try {
    await openSoloRequest(game);
    await game.B.getByRole('button', { name: '[ 返回終端 ]' }).click();
    const output = await run(game.B, 'route block', { waitFor: line => /攔截|共同撤離/.test(line) });
    expect(output.join('\n')).toMatch(/攔截|共同撤離/);
    await expect(game.B.locator('#final .final-route')).toHaveCount(0);
    await expect(game.B.locator('#final .final-option[data-choice="COMPLY"]')).toBeEnabled();
    await expect(game.A.locator('#final .final-route')).toHaveCount(0);
  } finally {
    await Promise.all(game.contexts.map(context => context.close()));
  }
});

test('a receiver who chose an ordinary exit can block a later route without losing it', async ({ browser }) => {
  const game = await startGame(browser);
  try {
    await openSoloRequestAfterOrdinary(game, { reloadReceiver: true });
    await expect(game.B.locator('#final .final-route-choice')).toContainText('允許會取代你先前的選擇');
    await expect(game.A.locator('#final .final-route')).not.toContainText('你已經選了出口');
    await expect(game.A.locator('#final .final-route')).not.toContainText('COMPLY');
    await game.B.locator('#final .final-route-action[data-route-decision="block"]').click();
    await expect(game.B.locator('#final .final-route')).toHaveCount(0);
    await expect(game.A.locator('#final .final-route')).toHaveCount(0);
    await expect(game.B.locator('#final .final-msg')).toContainText('你原本選的出口還在');
    await expect(game.B.locator('#final .final-option[data-choice="COMPLY"]')).toHaveAttribute('aria-pressed', 'true');
    await expect(game.B.locator('#final .final-option[data-choice="COMPLY"]')).toBeDisabled();
  } finally {
    await Promise.all(game.contexts.map(context => context.close()));
  }
});

test('a receiver who chose an ordinary exit can explicitly allow a later route on mobile', async ({ browser }) => {
  const game = await startGame(browser, { width: 390, height: 844 });
  try {
    await openSoloRequestAfterOrdinary(game);
    await expect(game.B.locator('#final .final-route-choice')).toContainText('允許會取代你先前的選擇');
    await noHorizontalOverflow(game.B);
    await game.B.locator('#final .final-route-action[data-route-decision="allow"]').click();
    await expectEnding(game.A, 'split');
    await expectEnding(game.B, 'split');
    await expect(game.B.locator('#ending .debrief')).toContainText('周岑：ALLOW');
  } finally {
    await Promise.all(game.contexts.map(context => context.close()));
  }
});

test('phone: a blocked request and the wait for the partner are explained above the footer', async ({ browser }) => {
  const game = await startGame(browser, { width: 390, height: 780 });
  const inSight = async (page, selector) => {
    await page.locator('#final').evaluate(node => { node.scrollTop = 0; });
    const [text, foot] = [await page.locator(selector).boundingBox(), await page.locator('#final .final-foot').boundingBox()];
    expect(text.y + text.height).toBeLessThanOrEqual(foot.y);
  };
  try {
    await openSoloRequest(game);
    await game.B.locator('#final .final-route-action[data-route-decision="block"]').click();
    await expect(game.A.locator('#final .final-msg')).toContainText('對方攔截了你的出口請求');
    await inSight(game.A, '#final .final-msg');
    await game.A.waitForTimeout(900); // the exits hold still for a moment after a change
    await game.A.locator('#final [data-choice="RESIST"]').click();
    await expect(game.A.locator('#final .final-wait')).toContainText('你選了 RESIST，等待對方');
    await inSight(game.A, '#final .final-partner');
    if (process.env.SHOTS) await game.A.screenshot({ path: `${process.env.SHOTS}/exit-phone.png` });
  } finally {
    await Promise.all(game.contexts.map(context => context.close()));
  }
});

test('route initiator can withdraw from the UI and choose again', async ({ browser }) => {
  const game = await startGame(browser, { width: 390, height: 844 });
  try {
    await openSoloRequest(game);
    await expect(game.A.locator('#final .final-route-action[data-route-decision="withdraw"]')).toBeVisible();
    await noHorizontalOverflow(game.A);
    await game.A.reload();
    await expect(game.A.locator('#final .final-route-action[data-route-decision="withdraw"]')).toBeVisible();
    await game.A.locator('#final .final-route-action[data-route-decision="withdraw"]').click();
    await expect(game.A.locator('#final .final-route')).toHaveCount(0);
    await expect(game.B.locator('#final .final-route')).toHaveCount(0);
    await expect(game.A.locator('#final .final-option[data-choice="SOLO"]')).toBeEnabled();
  } finally {
    await Promise.all(game.contexts.map(context => context.close()));
  }
});

test('the edited-video investigation informs both players during route review', async ({ browser }) => {
  const game = await startGame(browser);
  try {
    await openSoloRequest(game);
    await expect(game.B.locator('#final .final-route')).not.toContainText('M-04 曾被剪接');
    await debug(game.A, game.code, { op: 'evidence', count: 1 });
    for (const page of [game.A, game.B]) {
      await expect(page.locator('#final .final-route')).toContainText('M-04 曾被剪接');
    }
    await expect(game.B.locator('#final .final-route-action[data-route-decision="allow"]')).toBeEnabled();
    await expect(game.B.locator('#final .final-route-action[data-route-decision="block"]')).toBeEnabled();
  } finally {
    await Promise.all(game.contexts.map(context => context.close()));
  }
});

