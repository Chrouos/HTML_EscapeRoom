const { test, expect } = require('@playwright/test');
const { startGame, debug, waitChapter, run, answerTemptation, noHorizontalOverflow } = require('./helpers');

test('chapter 3 lets both players choose independent questions without stealing input', async ({ browser }) => {
  test.setTimeout(180000);
  const game = await startGame(browser, { width: 390, height: 844 });
  try {
    await debug(game.A, game.code, { op: 'jump', chapter: 3 });
    await waitChapter(game.A, 3);
    await waitChapter(game.B, 3);

    const seal = '/case/03_cold_storage.lock';
    await run(game.A, `cat ${seal}`);
    await run(game.B, `cat ${seal}`);
    await expect(game.A.locator('.parallel-seal')).toBeVisible();
    await expect(game.A.locator('.parallel-step')).toHaveCount(2);

    // B deliberately starts the hard-drive question first and leaves an
    // unfinished answer in the terminal. A can then solve the date question
    // without changing B's selection or input.
    await game.B.locator('[data-parallel-step-id="ch3.timeline"]').click();
    await game.B.locator('#term-input').fill('BETA ALPHA');
    await game.A.locator('[data-parallel-step-id="ch3.record"]').click();
    await run(game.A, '2038-04-17', { waitFor: line => line.startsWith('✔') });
    await expect(game.B.locator('#term-input')).toHaveValue('BETA ALPHA');
    await expect(game.B.locator('[data-parallel-step-id="ch3.timeline"]')).toHaveAttribute('aria-pressed', 'true');

    // Finish the other branch; the end of CH3 should be reachable and the
    // A-only ECHO mirror offer must appear after the timeline is solved.
    await run(game.B, 'BETA ALPHA GAMMA', { waitFor: line => line.startsWith('✔') });
    await waitChapter(game.A, 4);
    await waitChapter(game.B, 4);
    // The a2 offer must be actionable, not just present in the chat history.
    await expect(game.A.locator('#comms-log')).toContainText('/private/local_mirror.tmp', { timeout: 30000 });
    await game.A.locator('.os-tab[data-pane="comms"]').click();
    await answerTemptation(game.A, 'a2', 'refuse-click');
    await noHorizontalOverflow(game.A);
    await noHorizontalOverflow(game.B);
    expect(game.A.errors).toEqual([]);
    expect(game.B.errors).toEqual([]);
  } finally {
    await Promise.all(game.contexts.map(context => context.close()));
  }
});

test('chapter 3 keeps a separate draft for each manually selected question', async ({ browser }) => {
  const game = await startGame(browser, { width: 390, height: 844 });
  try {
    await debug(game.A, game.code, { op: 'jump', chapter: 3 });
    await waitChapter(game.A, 3);
    await run(game.A, 'cat /case/03_cold_storage.lock');
    await expect(game.A.locator('.parallel-step')).toHaveCount(2);

    await game.A.locator('[data-parallel-step-id="ch3.timeline"]').click();
    await game.A.locator('#term-input').fill('BETA ALPHA');
    await game.A.locator('[data-parallel-step-id="ch3.record"]').click();
    await expect(game.A.locator('#term-input')).toHaveValue('');

    await game.A.locator('#term-input').fill('2038-04-17');
    await game.A.locator('[data-parallel-step-id="ch3.timeline"]').click();
    await expect(game.A.locator('#term-input')).toHaveValue('BETA ALPHA');
    await game.A.locator('[data-parallel-step-id="ch3.record"]').click();
    await expect(game.A.locator('#term-input')).toHaveValue('2038-04-17');
    await expect(game.A.locator('.parallel-step[aria-pressed="true"]')).toContainText('原始日期');
    expect(game.A.errors).toEqual([]);
  } finally {
    await Promise.all(game.contexts.map(context => context.close()));
  }
});

test('chapter 3 clears the selected draft when the partner solves that question', async ({ browser }) => {
  const game = await startGame(browser, { width: 390, height: 844 });
  try {
    await debug(game.A, game.code, { op: 'jump', chapter: 3 });
    await waitChapter(game.A, 3);
    await waitChapter(game.B, 3);
    const seal = '/case/03_cold_storage.lock';
    await run(game.A, `cat ${seal}`);
    await run(game.B, `cat ${seal}`);

    await game.A.locator('[data-parallel-step-id="ch3.timeline"]').click();
    await game.A.locator('#term-input').fill('BETA ALPHA');
    await game.B.locator('[data-parallel-step-id="ch3.timeline"]').click();
    await run(game.B, 'BETA ALPHA GAMMA', { waitFor: line => line.startsWith('✔') });

    await expect(game.A.locator('[data-parallel-step-id="ch3.record"]')).toHaveAttribute('aria-pressed', 'true');
    await expect(game.A.locator('#term-input')).toHaveValue('');
    await expect(game.A.locator('#term-out')).toContainText('未送出的舊草稿已清除，避免誤送');
    const output = await run(game.A, '2038-04-17', { waitFor: line => line.startsWith('✔') });
    expect(output.some(line => line.startsWith('✖'))).toBe(false);
    await waitChapter(game.A, 4);
    expect(game.A.errors).toEqual([]);
    expect(game.B.errors).toEqual([]);
  } finally {
    await Promise.all(game.contexts.map(context => context.close()));
  }
});

test('chapter 3 preserves characters typed while a stale submit is waiting', async ({ browser }) => {
  const game = await startGame(browser, { width: 390, height: 844 });
  const actionUrl = `**/api/rooms/${game.code}/action`;
  let releaseRequest;
  let markRequestHeld;
  const requestArrived = new Promise(resolve => {
    markRequestHeld = resolve;
  });
  const requestHeld = new Promise(resolve => {
    releaseRequest = resolve;
  });
  try {
    await debug(game.A, game.code, { op: 'jump', chapter: 3 });
    await waitChapter(game.A, 3);
    await waitChapter(game.B, 3);
    const seal = '/case/03_cold_storage.lock';
    await run(game.A, `cat ${seal}`);
    await run(game.B, `cat ${seal}`);
    await game.A.locator('[data-parallel-step-id="ch3.timeline"]').click();
    await game.B.locator('[data-parallel-step-id="ch3.timeline"]').click();

    // Hold A's request after the form has cleared its old input.  Any text
    // entered during this wait is a new local draft and must survive the
    // partner's completion update.
    await game.A.route(actionUrl, async route => {
      const body = route.request().postDataJSON();
      if (body?.type === 'submit' && body.stepId === 'ch3.timeline') {
        markRequestHeld();
        await requestHeld;
      }
      await route.continue();
    });
    const pending = run(game.A, 'BETA ALPHA GAMMA', { waitFor: line => line.startsWith('✔') || line.includes('已經被解開') || line.includes('不是目前的進度') });
    await requestArrived;
    await expect(game.A.locator('#term-input')).toHaveValue('');
    await game.A.locator('#term-input').fill('NEW DRAFT');

    await run(game.B, 'BETA ALPHA GAMMA', { waitFor: line => line.startsWith('✔') });
    releaseRequest();
    await pending;
    await expect(game.A.locator('[data-parallel-step-id="ch3.record"]')).toHaveAttribute('aria-pressed', 'true');
    await expect(game.A.locator('#term-input')).toHaveValue('NEW DRAFT');
    await expect(game.A.locator('#term-out')).toContainText('草稿已保留');
    expect(game.A.errors).toEqual([]);
    expect(game.B.errors).toEqual([]);
  } finally {
    releaseRequest();
    await game.A.unroute(actionUrl).catch(() => {});
    await Promise.all(game.contexts.map(context => context.close()));
  }
});

test('direct unlock enters the remaining parallel question as an answer prompt', async ({ browser }) => {
  const game = await startGame(browser);
  try {
    await debug(game.A, game.code, { op: 'jump', chapter: 3 });
    await waitChapter(game.A, 3);
    await run(game.A, 'unlock BETA ALPHA GAMMA', { waitFor: line => line.startsWith('✔') });
    await expect(game.A.locator('#term-prompt')).toHaveText('UNLOCK 03 ›');
    await expect(game.A.locator('.parallel-step[aria-pressed="true"]')).toContainText('原始日期');
    await run(game.A, '2038-04-17', { waitFor: line => line.startsWith('✔') });
    await waitChapter(game.A, 4);
  } finally {
    await Promise.all(game.contexts.map(context => context.close()));
  }
});

test('an answer the partner has just given is reported as solved, not denied', async ({ browser }) => {
  const game = await startGame(browser);
  try {
    await debug(game.A, game.code, { op: 'jump', chapter: 3 });
    await waitChapter(game.B, 3);
    await run(game.B, 'cat /case/03_cold_storage.lock');
    await run(game.A, 'unlock BETA ALPHA GAMMA', { waitFor: line => line.startsWith('✔') });
    await expect(game.B.locator('.parallel-step[aria-pressed="true"]')).toContainText('原始日期');
    const late = await run(game.B, 'BETA ALPHA GAMMA', { waitFor: line => line.includes('對方已經解開了') });
    expect(late.some(line => line.startsWith('✖'))).toBe(false);
    const words = await run(game.B, 'GAMMA ALPHA BETA', { waitFor: line => line.startsWith('✖') });
    expect(words.join('')).toContain('YYYY-MM-DD');
    await expect(game.A.locator('#comms-log')).not.toContainText('解鎖失敗');
  } finally {
    await Promise.all(game.contexts.map(context => context.close()));
  }
});
