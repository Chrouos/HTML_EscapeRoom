const test = require('node:test');
const assert = require('node:assert/strict');
const content = require('../fixtures/content');
const { createTestGame, playEnding } = require('../helpers/game');

const steps = content.chapters.flatMap((chapter) => chapter.steps);
const otherRole = (role) => (role === 'A' ? 'B' : 'A');

// Text that only `role` may ever see: private files, whispers and replies.
function privateMarkers(role) {
  const markers = content.files
    .filter((file) => file.audience === role)
    .map((file) => file.body);
  for (const temptation of content.temptations.filter((entry) => entry.role === role)) {
    markers.push(...temptation.message.map((line) => line.text));
    markers.push(temptation.options.accept.reply[0].text, temptation.options.refuse.reply[0].text);
  }
  return markers;
}

function checkView(role, view) {
  const json = JSON.stringify(view);

  // Never the other role's private files, whispers or temptations.
  for (const marker of privateMarkers(otherRole(role))) {
    assert.ok(!json.includes(marker), `${role} view leaks "${marker}"`);
  }
  for (const file of view.files) {
    assert.ok(file.audience === undefined, 'files must not expose their audience');
    const source = content.files.find((entry) => entry.id === file.id);
    assert.ok(source.audience === 'both' || source.audience === role, `${role} sees ${file.id}`);
  }
  if (view.temptation) {
    assert.equal(content.temptations.find((entry) => entry.id === view.temptation.id).role, role);
  }

  // Never an unsolved step's answer (choice steps excluded: their answers are the choices).
  const solved = new Set(view.chapters.filter((chapter) => chapter.state === 'done')
    .flatMap((chapter) => content.chapters[chapter.number - 1].steps.map((step) => step.id)));
  if (view.step) {
    const chapter = content.chapters.find((entry) => entry.steps.some((step) => step.id === view.step.id));
    for (const step of chapter.steps) {
      if (step.id === view.step.id) break;
      solved.add(step.id);
    }
  }
  if (view.phase === 'final' || view.phase === 'ending') steps.forEach((step) => solved.add(step.id));
  for (const step of steps) {
    if (step.kind === 'choice' || solved.has(step.id)) continue;
    for (const answer of step.answers) assert.ok(!json.includes(answer), `${role} view leaks answer of ${step.id}`);
  }

  // Never the content's hidden fields.
  for (const forbidden of ['"answers"', '"hints"', '"nudges"', '"onOpen"', '"revealsAnswerOf"', '"token"', '"debrief":{"accepted"']) {
    assert.ok(!json.includes(forbidden), `${role} view contains ${forbidden}`);
  }

  // Never the partner's final choice before the ending.
  if (view.phase === 'final') {
    assert.ok(!('partnerChoice' in view.final));
    assert.equal(view.ending, null);
  }
}

test('every view of a full scripted game stays inside its role', () => {
  for (const endingId of ['split', 'truth', 'comply']) {
    const game = createTestGame(content);
    let checked = 0;
    game.onView = (role, view) => {
      checkView(role, view);
      checked += 1;
    };
    // Accept every temptation so hide/whisper/reply paths are all exercised.
    const temptations = Object.fromEntries(content.temptations.map((entry) => [entry.id, 'accept']));
    // Wrong answers + radio produce hints, which are a deliberate broadcast.
    game.act('A', { type: 'submit', stepId: 'ch1.identity', value: 'NOPE' });
    game.act('A', { type: 'radio' });
    game.act('B', { type: 'chat', text: '你是誰？' });
    playEnding(game, endingId, { temptations });
    assert.ok(checked > 50, `only ${checked} views checked`);
  }
});

test('whispers reach only their target', () => {
  const game = createTestGame(content);
  game.act('A', { type: 'submit', stepId: 'ch1.identity', value: 'ORPHEUS-17' });
  game.act('A', { type: 'submit', stepId: 'ch1.startup', value: 'AUX CORE EMERGENCY' });
  game.act('B', { type: 'submit', stepId: 'ch1.startup', value: 'AUX CORE EMERGENCY' });
  game.advance(30000);
  const textsA = game.view('A').events.map((event) => event.text).join('\n');
  const textsB = game.view('B').events.map((event) => event.text).join('\n');
  assert.match(textsA, /ECHO-WHISPER-A1/);
  assert.doesNotMatch(textsA, /ECHO-WHISPER-B1/);
  assert.match(textsB, /ECHO-WHISPER-B1/);
  assert.doesNotMatch(textsB, /ECHO-WHISPER-A1/);
  assert.equal(game.view('A').temptation.id, 'a1');
  assert.equal(game.view('B').temptation.id, 'b1');
});

test('chat and radio hints are the only broadcasts of one player\'s action', () => {
  const game = createTestGame(content);
  game.act('A', { type: 'chat', text: '我這邊有手環' });
  game.act('A', { type: 'radio' });
  game.advance(5000);
  const viewB = game.view('B');
  const chat = viewB.events.find((event) => event.kind === 'chat');
  assert.equal(chat.text, '我這邊有手環');
  assert.equal(chat.mine, false);
  assert.equal(chat.from, 'A');
  assert.ok(viewB.events.some((event) => event.speaker === 'RADIO' && event.text.includes('identity 先看檔案')));
});

test('locked files are listed without body; isNew follows opening', () => {
  const game = createTestGame(content);
  const locked = game.view('A').files.find((file) => file.id === 'f.case.ch2');
  assert.equal(locked.locked, true);
  assert.equal(locked.body, null);
  assert.equal(locked.isNew, false);
  assert.throws(() => game.act('A', { type: 'open', fileId: 'f.case.ch2' }), { code: 'FILE_LOCKED' });
  assert.throws(() => game.act('A', { type: 'open', fileId: 'f.b.secret' }), { code: 'FILE_NOT_FOUND' });
  assert.ok(!game.view('A').files.some((file) => file.id === 'f.a.rule'), 'unlisted locked files stay hidden');

  const wristband = game.view('A').files.find((file) => file.id === 'f.a.wristband');
  assert.equal(wristband.isNew, true);
  game.act('A', { type: 'open', fileId: 'f.a.wristband' });
  const after = game.view('A').files.find((file) => file.id === 'f.a.wristband');
  assert.equal(after.isNew, false);
  assert.equal(after.opened, true);
});
