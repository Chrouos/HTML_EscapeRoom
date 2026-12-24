// Shared UI helpers for the ORPHEUS e2e specs. Everything here drives the
// game the way a player would: clicks, the command line and the chat box.
const { expect } = require('@playwright/test');
const content = require('../../game/content');

const filesById = new Map(content.files.map(file => [file.id, file]));
const ALL_STEPS = content.chapters.flatMap(chapter => chapter.steps.map(step => ({ ...step, chapter: chapter.number })));

// fastText: test-only switch that makes COMMS lines near-instant
// (localStorage['orpheus.fastText'] = '1'). One test keeps real pacing.
async function newPlayer(browser, { width = 1440, height = 900, reducedMotion = 'reduce', fastText = true } = {}) {
  const context = await browser.newContext({ viewport: { width, height }, reducedMotion });
  // Font delivery is optional for the game and must not make local tests
  // depend on an external network or an unrelated font service outage.
  await context.route(/^https:\/\/fonts\.(?:googleapis|gstatic)\.com\//, route => route.abort());
  if (fastText) {
    await context.addInitScript(() => {
      try {
        localStorage.setItem('orpheus.fastText', '1');
      } catch {
        // ignore
      }
    });
  }
  const page = await context.newPage();
  page.errors = [];
  page.on('pageerror', error => page.errors.push(error.message));
  return { context, page };
}

async function createRoom(page) {
  await page.goto('/');
  await page.locator('#create-form button').click();
  await page.waitForURL(/\/rooms\/\d{6}$/);
  return page.url().match(/rooms\/(\d{6})/)[1];
}

async function joinRoom(page, code) {
  await page.goto('/');
  await page.locator('#join-open').click();
  await page.locator('#room-code').fill(code);
  await page.locator('#room-code').press('Enter');
  await page.waitForURL(new RegExp(`/rooms/${code}$`));
}

// Skip boot / chapter cards / ACCESS GRANTED until the effect queue is idle.
async function settle(page, { timeout = 30000 } = {}) {
  const deadline = Date.now() + timeout;
  for (;;) {
    const overlays = await page.locator('.fx-overlay').count();
    const busy = await page.locator('body[data-fx="busy"]').count();
    if (!overlays && !busy) return;
    if (Date.now() > deadline) throw new Error('effects never settled');
    // Not while it fades out: the click could land on the page and move the focus.
    if (await page.locator('.fx-overlay:not(.fx-fade-out)').count()) await page.mouse.click(4, 4);
    await page.waitForTimeout(150);
  }
}

async function startGame(browser, options = {}) {
  const a = await newPlayer(browser, options);
  const b = await newPlayer(browser, options);
  const code = await createRoom(a.page);
  await expect(a.page.locator('#waiting')).toBeVisible();
  await joinRoom(b.page, code);
  for (const { page } of [a, b]) {
    await expect(page.locator('#os')).toBeVisible({ timeout: 20000 });
    await settle(page);
  }
  return { code, A: a.page, B: b.page, contexts: [a.context, b.context] };
}

async function lastLineNumber(page) {
  const last = page.locator('#term-out > [data-n]').last();
  if (!(await last.count())) return 0;
  return Number(await last.getAttribute('data-n'));
}

// Types a command and returns the terminal lines it produced.
async function run(page, command, { waitFor = null, timeout = 15000 } = {}) {
  await settle(page);
  const before = await lastLineNumber(page);
  const input = page.locator('#term-input');
  await input.fill(command);
  await input.press('Enter');
  // An effect that started in the same moment takes this Enter and keeps the
  // command in the field; like a player, press it again once the screen is back.
  const covered = await page.evaluate(() => document.body.dataset.fx === 'busy');
  if (covered && await input.inputValue() === command) {
    await settle(page);
    await input.press('Enter');
  }
  const deadline = Date.now() + timeout;
  for (;;) {
    const lines = await page.locator('#term-out > [data-n]').evaluateAll(
      (nodes, after) => nodes.filter(n => Number(n.dataset.n) > after).map(n => n.textContent),
      before
    );
    // lines[0] is the echo of the command itself
    const output = lines.slice(1);
    if (!waitFor && output.length) return output;
    if (waitFor && output.some(line => waitFor(line))) return output;
    if (Date.now() > deadline) throw new Error(`no expected output for "${command}": ${JSON.stringify(output)}`);
    await page.waitForTimeout(120);
  }
}

const isResult = line => line.startsWith('✔') || line.startsWith('✖') || line.includes('已送出') || line.includes('等待') || line.includes('等對方');

async function unlock(page, answer) {
  const output = await run(page, `unlock ${answer}`, { waitFor: isResult });
  if (output.some(line => line.startsWith('✔'))) return 'correct';
  if (output.some(line => line.startsWith('✖'))) return 'wrong';
  return 'waiting';
}

function snippet(body) {
  const line = String(body || '').split('\n').map(l => l.trim()).find(l => l.replace(/[\s─═│|_\-.]/g, '').length >= 4) || '';
  return line.slice(0, 14);
}

// Open a file through the UI and assert that its text is on screen.
async function expectFileReadable(page, file, { viaTree = false } = {}) {
  await settle(page);
  if (viaTree) {
    const item = page.locator(`#tree [data-file-id="${file.id}"]`);
    if (await item.count()) {
      await item.click();
    } else {
      await run(page, `cat ${file.path}`);
    }
  } else {
    await run(page, `cat ${file.path}`);
  }
  const frame = page.locator(`#term-out .frame[data-file-id="${file.id}"]`).last();
  await expect(frame).toBeVisible();
  await expect(frame.locator('.frame-body')).toContainText(snippet(file.body));
  // Opening a seal or case switches the prompt; get back to the shell.
  await page.locator('#term-input').press('Escape');
}

// The other role must not be able to see or open a private file.
async function expectFileHidden(page, file) {
  await expect(page.locator(`[data-file-id="${file.id}"]`)).toHaveCount(0);
  const output = await run(page, `cat ${file.path}`, { waitFor: line => /沒有這個檔案|權限不足/.test(line) });
  expect(output.join('\n')).toMatch(/沒有這個檔案|權限不足/);
}

async function answerTemptation(page, id, how) {
  const box = page.locator(`#comms-tempt[data-temptation-id="${id}"]`);
  await expect(box).toBeVisible({ timeout: 90000 });
  if (how.endsWith('click')) {
    await settle(page);
    await box.locator(how.startsWith('accept') ? '.tempt-accept' : '.tempt-refuse').click();
  } else {
    await run(page, how.startsWith('accept') ? 'accept' : 'refuse');
  }
  await expect(box).toBeHidden();
}

async function waitChapter(page, number) {
  await expect(page.locator('.sb-ch')).toContainText(`CH${number} `, { timeout: 20000 });
  await settle(page);
}

async function debug(page, code, op) {
  const result = await page.evaluate(async ({ code, op }) => {
    const response = await fetch(`/api/rooms/${code}/debug`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(op)
    });
    return response.status;
  }, { code, op });
  expect(result).toBe(200);
}

async function chooseFinal(page, choice, { by = 'click' } = {}) {
  const overlay = page.locator('#final');
  await expect(overlay).toBeVisible({ timeout: 20000 });
  await settle(page);
  if (by === 'click') {
    await overlay.locator(`.final-option[data-choice="${choice}"]`).click();
  } else {
    await overlay.getByRole('button', { name: '[ 返回終端 ]' }).click();
    await run(page, `choose ${choice}`);
  }
}

async function expectEnding(page, endingId) {
  const ending = content.endings[endingId];
  await expect(page.locator('#ending')).toBeVisible({ timeout: 30000 });
  await expect(page.locator('#ending .ending-title')).toHaveText(ending.title, { timeout: 30000 });
  await expect(page.locator('#ending .debrief')).toBeVisible({ timeout: 60000 });
  await expect(page.locator('#ending .debrief')).toContainText('你不知道的事');
  await expect(page.locator('#ending a[href="/"]')).toBeVisible();
}

async function noHorizontalOverflow(page) {
  const overflow = await page.evaluate(() => ({
    doc: document.documentElement.scrollWidth - window.innerWidth,
    body: document.body.scrollWidth - window.innerWidth
  }));
  expect(overflow.doc).toBeLessThanOrEqual(0);
  expect(overflow.body).toBeLessThanOrEqual(0);
}

module.exports = {
  content,
  filesById,
  ALL_STEPS,
  newPlayer,
  createRoom,
  joinRoom,
  settle,
  startGame,
  run,
  unlock,
  snippet,
  expectFileReadable,
  expectFileHidden,
  answerTemptation,
  waitChapter,
  debug,
  chooseFinal,
  expectEnding,
  noHorizontalOverflow
};
