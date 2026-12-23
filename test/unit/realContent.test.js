// Plays the REAL content (game/content) to every ending, reading answers from
// the content data, so it adapts to whatever the writers produce. Fails with a
// clear message while content files are still missing.

const test = require('node:test');
const assert = require('node:assert/strict');
const { validateContent } = require('../../game/validateContent');
const { createTestGame, playEnding, ENDING_PLANS } = require('../helpers/game');
const { collectAuthoredLines, runDeliveryScripts } = require('../helpers/delivery');

function loadRealContent() {
  return require('../../game/content');
}

const otherRole = (role) => (role === 'A' ? 'B' : 'A');

function stringValues(value, out = []) {
  if (typeof value === 'string') out.push(value);
  else if (Array.isArray(value)) value.forEach((item) => stringValues(item, out));
  else if (value && typeof value === 'object') Object.values(value).forEach((item) => stringValues(item, out));
  return out;
}

function leakChecker(content, game) {
  const steps = content.chapters.flatMap((chapter) => chapter.steps).filter((step) => step.kind !== 'choice');
  const filesById = new Map(content.files.map((file) => [file.id, file]));
  const reveals = (file, stepId) => [].concat(file.revealsAnswerOf || []).includes(stepId);

  return (role, view) => {
    // Role isolation: files, temptations, final choice.
    for (const file of view.files) {
      const source = filesById.get(file.id);
      assert.ok(source.audience !== otherRole(role), `${role} sees ${otherRole(role)}-only file ${file.id}`);
    }
    if (view.temptation) {
      assert.equal(content.temptations.find((entry) => entry.id === view.temptation.id).role, role);
    }
    const ownWhispers = new Set(view.events.filter((event) => event.kind === 'temptation').map((event) => event.ref));
    for (const id of ownWhispers) {
      assert.equal(content.temptations.find((entry) => entry.id === id).role, role, `${role} got whisper ${id}`);
    }
    if (view.phase !== 'ending') assert.ok(view.final == null || !('partner' in view.final));

    // No unsolved answer anywhere, except files designed to reveal it and 老許's hints.
    for (const step of steps) {
      if (game.state.solved[step.id]) continue;
      const scrubbed = {
        ...view,
        files: view.files.map((file) => (reveals(filesById.get(file.id), step.id) ? { ...file, body: '' } : file)),
        events: view.events.filter((event) => event.speaker !== 'RADIO')
      };
      // Values only (keys like "power" are not leaks), compared as written.
      const values = stringValues(scrubbed);
      for (const answer of step.answers) {
        const hit = values.find((value) => value.includes(String(answer)));
        assert.ok(!hit, `${role} view leaks the answer of ${step.id} ("${answer}") in: ${String(hit).slice(0, 120)}`);
      }
    }
  };
}

test('real content passes validation', () => {
  const content = loadRealContent();
  const { errors } = validateContent(content);
  assert.deepEqual(errors, []);
});

for (const endingId of Object.keys(ENDING_PLANS)) {
  test(`real content: full game reaches the "${endingId}" ending without leaks`, () => {
    const content = loadRealContent();
    const game = createTestGame(content);
    game.onView = leakChecker(content, game);
    const temptations = endingId === 'split'
      ? Object.fromEntries(content.temptations.map((entry) => [entry.id, 'accept']))
      : {};
    const views = playEnding(game, endingId, { temptations });
    for (const role of ['A', 'B']) {
      assert.equal(views[role].ending.id, endingId);
      assert.ok(views[role].ending.lines.length > 0);
      for (const text of stringValues(views[role].ending)) {
        assert.doesNotMatch(text, /[a-z][A-Z]\w+/, `id-like string in ${endingId} ending: ${text}`);
      }
    }
  });
}

test('real content: every authored NPC line reaches its audience', () => {
  const content = loadRealContent();
  const seen = runDeliveryScripts(content);
  const missing = [];
  for (const line of collectAuthoredLines(content)) {
    for (const role of line.roles) {
      if (!seen[role].has(line.text)) missing.push(`${role} never saw ${line.where}: ${line.text}`);
    }
  }
  assert.deepEqual(missing, []);
});

test('ECHO changes its LUCID response after the s2 evidence is found', () => {
  const content = loadRealContent();
  const game = createTestGame(content);

  game.act('A', { type: 'chat', text: 'LUCID' });
  game.advance(10000);
  const before = game.view('A').events.map((event) => event.text);
  assert.ok(before.includes('這個詞……是誰先說的？'));
  assert.ok(!game.view('B').events.some((event) => event.text === '這個詞……是誰先說的？'));

  game.act('A', { type: 'submit', stepId: 'ch1.identity', value: 'ORPHEUS-17' });
  game.act('A', { type: 'submit', stepId: 'ch1.startup', value: 'AUX CORE EMERGENCY' });
  game.act('B', { type: 'submit', stepId: 'ch1.startup', value: 'AUX CORE EMERGENCY' });
  assert.equal(game.act('A', { type: 'side', sideId: 's2', value: 'LUCID' }).status, 'correct');

  game.act('B', { type: 'chat', text: '我們找到暗號了' });
  game.advance(10000);
  const afterB = game.view('B').events.map((event) => event.text);
  assert.ok(afterB.includes('我知道你們已經找到 LUCID 了。'));
  assert.ok(afterB.includes('那不是求救暗號，是我替你們留下的測試標記。你們把它當成警告，也會被記進紀錄。'));
  assert.equal(game.view('A').events.filter((event) => event.text === '我知道你們已經找到 LUCID 了。').length, 0);
});

test('real mainline keeps the power route and archive proof genuinely two-person', () => {
  const content = loadRealContent();
  const route = content.chapters.flatMap((chapter) => chapter.steps).find((step) => step.id === 'ch2.route');
  const proof = content.chapters.flatMap((chapter) => chapter.steps).find((step) => step.id === 'ch5.proof');
  assert.equal(route.mode, 'joint');
  assert.equal(proof.mode, 'joint');

  const game = createTestGame(content);
  game.act('A', { type: 'submit', stepId: 'ch1.identity', value: 'ORPHEUS-17' });
  game.act('A', { type: 'submit', stepId: 'ch1.startup', value: 'AUX CORE EMERGENCY' });
  game.act('B', { type: 'submit', stepId: 'ch1.startup', value: 'AUX CORE EMERGENCY' });
  game.act('A', { type: 'submit', stepId: 'ch2.decode', value: 'POWER' });
  assert.equal(game.act('A', { type: 'submit', stepId: 'ch2.route', value: 'AUX BATTERY CORE' }).status, 'waiting');
  assert.equal(game.view('A').step.joint.partner, false);
  assert.equal(game.act('B', { type: 'submit', stepId: 'ch2.route', value: 'AUX BATTERY CORE' }).status, 'correct');
});
