// Input must never be eaten or faked: terminal `say` really reaches the other
// room, chat is not held back by NPC typing, and keys typed during an effect
// land in the field the player is typing in.
const { test, expect } = require('@playwright/test');
const { content, newPlayer, createRoom, joinRoom, startGame, run } = require('./helpers');

const firstSeal = content.files.find(file => file.kind === 'lock' && file.sealFor === content.chapters[0].id);
const firstAnswer = content.chapters[0].steps[0].answers[0];

test('terminal say reaches the partner intercom quickly', async ({ browser }) => {
  const game = await startGame(browser);
  const output = await run(game.A, 'say 喂，聽得到嗎', { waitFor: line => line.includes('送出') || line.startsWith('say:') });
  expect(output.join('\n')).toContain('（已透過對講機送出）');
  await expect(game.B.locator('#comms-log')).toContainText('喂，聽得到嗎', { timeout: 3000 });
  await expect(game.A.locator('#comms-log')).toContainText('喂，聽得到嗎');

  // And the other way round, through the COMMS input.
  await game.B.locator('#chat-input').fill('收到，我是 B');
  await game.B.locator('#chat-input').press('Enter');
  await expect(game.A.locator('#comms-log')).toContainText('收到，我是 B', { timeout: 3000 });
  for (const page of [game.A, game.B]) expect(page.errors).toEqual([]);
  await Promise.all(game.contexts.map(c => c.close()));
});

for (const motion of ['reduce', 'no-preference']) {
  test(`typing right after cat <seal> keeps every key (motion: ${motion})`, async ({ browser }) => {
    const game = await startGame(browser, { reducedMotion: motion });
    const page = game.A;
    const input = page.locator('#term-input');
    await input.fill(`cat ${firstSeal.path}`);
    await input.press('Enter');
    // No settle: type while the decrypt scramble is still running.
    await page.keyboard.type(firstAnswer);
    await expect(input).toHaveValue(firstAnswer);
    await expect(page.locator('#term-prompt')).toHaveText('UNLOCK 01 ›');
    await input.press('Enter');
    await expect(page.locator('#term-out')).toContainText('✔');
    // Typing again immediately after Enter (ACCESS GRANTED on screen).
    await page.keyboard.type('status');
    await expect(input).toHaveValue('status');
    expect(page.errors).toEqual([]);
    await Promise.all(game.contexts.map(c => c.close()));
  });
}

test('keys typed during boot and the chapter card land in the command line', async ({ browser }) => {
  const a = await newPlayer(browser, { reducedMotion: 'no-preference' });
  const b = await newPlayer(browser, { reducedMotion: 'no-preference' });
  const code = await createRoom(a.page);
  await joinRoom(b.page, code);
  const page = b.page;
  await expect(page.locator('#os')).toBeVisible({ timeout: 20000 });
  await expect(page.locator('.fx-overlay').first()).toBeVisible();
  await page.locator('#term-input').focus();
  await page.keyboard.type('help');
  await expect(page.locator('#term-input')).toHaveValue('help');
  expect(page.errors).toEqual([]);
  await a.context.close();
  await b.context.close();
});
