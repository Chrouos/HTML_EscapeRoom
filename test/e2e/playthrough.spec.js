// Full two-player playthroughs through the UI only (terminal commands, clicks,
// chat). Answers come from the real content modules, read here in Node.
const { test, expect } = require('@playwright/test');
const {
  content, filesById, startGame, settle, run, unlock, expectFileReadable, expectFileHidden,
  answerTemptation, waitChapter, debug, chooseFinal, expectEnding
} = require('./helpers');

const TEMPTATION_PLAN = {
  a1: 'refuse-click',
  b1: 'accept-click',
  a2: 'refuse-command',
  b2: 'refuse-click',
  a3: 'accept-click',
  b3: 'refuse-command'
};

function chapterOf(condition) {
  return condition && Number.isFinite(condition.chapter) ? condition.chapter : null;
}

async function solveSide(pages, side, { viaCaseFile = false } = {}) {
  const answer = side.answers[0];
  if (viaCaseFile) {
    const caseFile = content.files.find(file => file.kind === 'case' && file.caseFor === side.id);
    const page = pages.B;
    await run(page, `cat ${caseFile.path}`);
    await expect(page.locator('#term-prompt')).toHaveText(`CASE ${side.id.toUpperCase()} ›`);
    const output = await run(page, answer, { waitFor: line => line.startsWith('✔') || line.startsWith('✖') });
    expect(output.join('\n')).toContain('✔');
  } else {
    const output = await run(pages.A, `submit ${side.id} ${answer}`, { waitFor: line => line.startsWith('✔') || line.startsWith('✖') });
    expect(output.join('\n')).toContain('✔');
  }
}

async function solveStep(pages, step, solver) {
  const answer = step.kind === 'choice' ? 'VERIFY' : step.answers[0];
  if (step.mode === 'joint') {
    expect(await unlock(pages.A, answer)).toBe('waiting');
    expect(await unlock(pages.B, answer)).toBe('correct');
  } else {
    expect(await unlock(pages[solver], answer)).toBe('correct');
  }
}

test('primary: both players play all six chapters through the UI and reach TRUTH', async ({ browser }) => {
  test.setTimeout(12 * 60 * 1000);
  const game = await startGame(browser);
  const pages = { A: game.A, B: game.B };
  const other = { A: pages.B, B: pages.A };

  // Commands work before any file has been opened, in any case.
  const firstSeal = content.files.find(file => file.kind === 'lock' && file.sealFor === content.chapters[0].id);
  expect((await run(pages.A, 'LS /CASE')).join(' ')).toContain(firstSeal.path.split('/').pop());
  expect((await run(pages.A, 'help')).join('\n')).toContain(`cat ${firstSeal.path}`);

  // Intercom chat reaches the other room.
  await pages.B.locator('#chat-input').fill('我是 B，聽得到嗎？');
  await pages.B.locator('#chat-input').press('Enter');
  await expect(pages.A.locator('#comms-log')).toContainText('聽得到嗎');
  await run(pages.A, 'say 聽得到，我這邊是 A。');
  await expect(pages.B.locator('#comms-log')).toContainText('我這邊是 A');

  // ECHO's offers arrive after the chapter's opening lines (tens of seconds),
  // so they are answered at the end of the chapter that triggered them.
  const offered = [];
  async function answerOffers() {
    while (offered.length) {
      const temptation = offered.shift();
      await answerTemptation(pages[temptation.role], temptation.id, TEMPTATION_PLAN[temptation.id] || 'refuse-click');
    }
  }

  let firstClue = true;
  for (const chapter of content.chapters) {
    await waitChapter(pages.A, chapter.number);
    await waitChapter(pages.B, chapter.number);

    offered.push(...content.temptations.filter(t => chapterOf(t.trigger) === chapter.number));
    for (const side of content.sides.filter(s => chapterOf(s.available) === chapter.number)) {
      await solveSide(pages, side, { viaCaseFile: side.id === 's2' });
    }

    for (const [index, step] of chapter.steps.entries()) {
      // Every clue is readable by its owner and invisible to the other room.
      for (const id of step.clueFiles) {
        const file = filesById.get(id);
        const owner = file.audience === 'B' ? 'B' : 'A';
        await expectFileReadable(pages[owner], file, { viaTree: firstClue });
        firstClue = false;
        if (file.audience !== 'both') await expectFileHidden(other[owner], file);
      }

      if (index === chapter.steps.length - 1) await answerOffers();

      if (chapter.number === 1 && index === 0) {
        // Seal prompt flow, including one wrong answer.
        const seal = content.files.find(file => file.kind === 'lock' && file.sealFor === chapter.id);
        await run(pages.A, `cat ${seal.path}`);
        await expect(pages.A.locator('#term-prompt')).toHaveText('UNLOCK 01 ›');
        const wrong = await run(pages.A, 'ORPHEUS-00', { waitFor: line => line.startsWith('✖') });
        expect(wrong.join('\n')).toContain('✖');
        const right = await run(pages.A, step.answers[0].toLowerCase(), { waitFor: line => line.startsWith('✔') });
        expect(right.join('\n')).toContain('✔');
        await pages.A.locator('#term-input').press('Escape');
        await expect(pages.A.locator('#term-prompt')).toContainText('A@orpheus');
      } else {
        await solveStep(pages, step, chapter.number % 2 ? 'A' : 'B');
      }

      offered.push(...content.temptations.filter(t => t.trigger && t.trigger.solved === step.id));
    }
  }
  await answerOffers();

  // Sides that did not open on a chapter boundary.
  for (const side of content.sides.filter(s => chapterOf(s.available) === null)) {
    await solveSide(pages, side);
  }
  await expect(pages.A.locator('.sb-evidence')).toHaveText(`證據 ${content.sides.length}/${content.sides.length}`);

  await chooseFinal(pages.A, 'TRUTH', { by: 'click' });
  await expect(pages.A.locator('#final .final-wait')).toContainText('等待對方');
  await chooseFinal(pages.B, 'TRUTH', { by: 'command' });

  await expectEnding(pages.A, 'truth');
  await expectEnding(pages.B, 'truth');
  for (const page of Object.values(pages)) {
    await page.screenshot({ path: `test-results/v3-shots/e2e-ending-${page === pages.A ? 'A' : 'B'}.png` });
    expect(page.errors).toEqual([]);
  }
  await Promise.all(game.contexts.map(context => context.close()));
});

const ENDINGS = [
  { id: 'comply', A: 'COMPLY', B: 'COMPLY', evidence: 0 },
  { id: 'split', A: 'COMPLY', B: 'RESIST', evidence: 1 },
  { id: 'resist', A: 'RESIST', B: 'RESIST', evidence: 2 },
  { id: 'containment', A: 'RESIST', B: 'RESIST', evidence: 0 }
];

for (const ending of ENDINGS) {
  test(`ending ${ending.id}: final choices ${ending.A}/${ending.B} with ${ending.evidence} evidence`, async ({ browser }) => {
    test.setTimeout(5 * 60 * 1000);
    const game = await startGame(browser);
    const pages = { A: game.A, B: game.B };

    // The only non-UI step: skip to chapter 6.
    await debug(pages.A, game.code, { op: 'jump', chapter: 6 });
    await waitChapter(pages.A, 6);
    await waitChapter(pages.B, 6);

    for (const side of content.sides.slice(0, ending.evidence)) await solveSide(pages, side);
    await expect(pages.A.locator('.sb-evidence')).toHaveText(`證據 ${ending.evidence}/${content.sides.length}`);

    const override = content.chapters[content.chapters.length - 1].steps.at(-1);
    await solveStep(pages, override, 'A');

    await chooseFinal(pages.A, ending.A, { by: 'click' });
    await chooseFinal(pages.B, ending.B, { by: 'command' });
    await expectEnding(pages.A, ending.id);
    await expectEnding(pages.B, ending.id);
    for (const page of Object.values(pages)) expect(page.errors).toEqual([]);
    await Promise.all(game.contexts.map(context => context.close()));
  });
}

test('a refresh mid-game restores without replaying boot or the chapter card', async ({ browser }) => {
  const game = await startGame(browser);
  const seal = content.files.find(file => file.kind === 'lock' && file.sealFor === content.chapters[0].id);
  await run(game.A, `cat ${seal.path}`);
  await game.A.reload();
  await expect(game.A.locator('#os')).toBeVisible();
  await game.A.waitForTimeout(800);
  await expect(game.A.locator('.fx-boot')).toHaveCount(0);
  await expect(game.A.locator('.fx-card')).toHaveCount(0);
  await expect(game.A.locator('#comms-log .msg').first()).toBeVisible();
  await settle(game.A);
  expect((await run(game.A, 'status')).join('\n')).toContain(seal.path);
  await Promise.all(game.contexts.map(context => context.close()));
});
