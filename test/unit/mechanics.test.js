const test = require('node:test');
const assert = require('node:assert/strict');
const content = require('../fixtures/content');
const { createTestGame } = require('../helpers/game');

function texts(game, role) {
  return game.view(role).events.map((event) => event.text);
}

function solveChapter1(game) {
  game.act('A', { type: 'submit', stepId: 'ch1.identity', value: 'ORPHEUS-17' });
  game.act('A', { type: 'submit', stepId: 'ch1.startup', value: 'AUX CORE EMERGENCY' });
  game.act('B', { type: 'submit', stepId: 'ch1.startup', value: 'aux/core/emergency' });
}

// ---------- steps ----------

test('single step: wrong, then correct, then stale', () => {
  const game = createTestGame(content);
  assert.equal(game.act('B', { type: 'submit', stepId: 'ch1.identity', value: 'ORPHEUS-71' }).status, 'wrong');
  assert.equal(game.view('A').step.attempts, 1);
  assert.equal(game.act('B', { type: 'submit', stepId: 'ch1.identity', value: 'orpheus 17' }).status, 'correct');
  assert.equal(game.view('A').step.id, 'ch1.startup');
  assert.equal(game.act('A', { type: 'submit', stepId: 'ch1.identity', value: 'ORPHEUS-17' }).status, 'stale');
  assert.throws(() => game.act('A', { type: 'submit', stepId: 'ch1.startup', value: '   ' }), { code: 'EMPTY_ANSWER' });
});

test('actions before the partner joins are refused, chat and open are fine', () => {
  const game = createTestGame(content, { autoStart: false });
  assert.equal(game.view('A').phase, 'waiting');
  assert.throws(() => game.act('A', { type: 'submit', stepId: 'ch1.identity', value: 'x' }), { code: 'NOT_STARTED' });
  assert.throws(() => game.act('A', { type: 'radio' }), { code: 'NOT_STARTED' });
  assert.equal(game.act('A', { type: 'chat', text: 'hello?' }).status, 'sent');
  assert.equal(game.act('A', { type: 'open', fileId: 'f.a.wristband' }).status, 'opened');
  assert.throws(() => game.act('A', { type: 'dance' }), { code: 'BAD_ACTION' });
});

test('joint answer step waits for both players', () => {
  const game = createTestGame(content);
  game.act('A', { type: 'submit', stepId: 'ch1.identity', value: 'ORPHEUS-17' });
  const first = game.act('A', { type: 'submit', stepId: 'ch1.startup', value: 'AUX CORE EMERGENCY' });
  assert.equal(first.status, 'waiting');
  assert.deepEqual(game.view('A').step.joint, { mine: true, partner: false });
  assert.deepEqual(game.view('B').step.joint, { mine: false, partner: true });
  assert.ok(texts(game, 'B').includes('對方已送出，等待你的覆核。'));
  assert.ok(!texts(game, 'A').includes('對方已送出，等待你的覆核。'));

  assert.equal(game.act('B', { type: 'submit', stepId: 'ch1.startup', value: 'AUX CORE STOP' }).status, 'wrong');
  assert.equal(game.act('B', { type: 'submit', stepId: 'ch1.startup', value: 'AUX, CORE, EMERGENCY' }).status, 'correct');
  assert.equal(game.view('A').chapter.id, 'ch2');
});

test('joint choice step: mismatch clears both, agreement solves with onSolveByChoice', () => {
  const game = createTestGame(content);
  solveChapter1(game);
  assert.equal(game.act('A', { type: 'submit', stepId: 'ch2.authorization', value: 'follow' }).status, 'waiting');
  assert.equal(game.act('B', { type: 'submit', stepId: 'ch2.authorization', value: 'VERIFY' }).status, 'mismatch');
  assert.deepEqual(game.view('A').step.joint, { mine: false, partner: false });
  game.advance(5000);
  assert.ok(texts(game, 'A').includes('兩端意見不一致。要不要讓我替你們決定？'));
  assert.ok(texts(game, 'B').includes('兩端意見不一致。要不要讓我替你們決定？'));

  assert.equal(game.act('A', { type: 'submit', stepId: 'ch2.authorization', value: 'MAYBE' }).status, 'invalid');
  game.act('A', { type: 'submit', stepId: 'ch2.authorization', value: 'VERIFY' });
  assert.equal(game.act('B', { type: 'submit', stepId: 'ch2.authorization', value: 'VERIFY' }).status, 'correct');
  game.advance(30000);
  assert.ok(texts(game, 'A').includes('你們選了核對，我也會把它記成合作。'));
  assert.ok(!texts(game, 'A').includes('謝謝你們相信我。'));
});

test('chapter cards, seal paths and the power-on effect', () => {
  const game = createTestGame(content);
  game.advance(10000); // real players take longer than the opening lines
  const before = game.view('A');
  assert.equal(before.chapter.sealPath, '/case/01_identity.lock');
  assert.equal(before.step.seal, '/case/01_identity.lock');
  assert.deepEqual(before.chapter.card, content.chapters[0].card);
  assert.deepEqual(before.chapters.map((chapter) => chapter.state), ['active', 'locked', 'locked']);
  assert.equal(before.effects.powerOn, false);

  solveChapter1(game);
  game.act('A', { type: 'submit', stepId: 'ch2.authorization', value: 'VERIFY' });
  game.act('B', { type: 'submit', stepId: 'ch2.authorization', value: 'VERIFY' });
  assert.equal(game.view('B').chapter.sealPath, '/case/02_power.lock');
  game.act('B', { type: 'submit', stepId: 'ch2.record', value: '20380417' });

  const after = game.view('A');
  assert.equal(after.chapter.id, 'ch3');
  assert.equal(after.step.seal, '/case/03_exit.lock');
  assert.deepEqual(after.chapters.map((chapter) => chapter.state), ['done', 'done', 'active']);
  assert.equal(after.effects.powerOn, true);
  game.advance(30000);
  const chapterEvents = game.view('A').events.filter((event) => event.kind === 'chapter').map((event) => event.ref);
  assert.deepEqual(chapterEvents, ['ch1', 'ch2', 'ch3']);
});

test('names appear from chapter 2 on, for me and for my partner', () => {
  const game = createTestGame(content);
  assert.equal(game.view('A').me.name, null);
  assert.equal(game.view('A').partner.name, null);
  solveChapter1(game);
  assert.deepEqual(game.view('A').me, { role: 'A', name: '林澄' });
  assert.deepEqual(game.view('A').partner, { present: true, name: '周岑' });
  assert.deepEqual(game.view('B').me, { role: 'B', name: '周岑' });
});

// ---------- sides ----------

test('sides: availability, case file, wrong, solve, evidence', () => {
  const game = createTestGame(content);
  const ids = () => game.view('A').sides.map((side) => side.id);
  assert.deepEqual(ids(), ['s1']);
  assert.throws(() => game.act('A', { type: 'side', sideId: 's2', value: '12' }), { code: 'SIDE_NOT_FOUND' });

  game.act('A', { type: 'open', fileId: 'f.staff.coffee' });
  assert.deepEqual(ids(), ['s1', 's2']);
  assert.deepEqual(game.view('B').sides.map((side) => side.id), ['s1'], 'opened is per role');
  assert.equal(game.view('A').sides[1].caseFile, '/evidence/s2_seconds.case');

  assert.equal(game.act('A', { type: 'side', sideId: 's1', value: 'LUCKY' }).status, 'wrong');
  assert.equal(game.act('B', { type: 'side', sideId: 's1', value: 'lucid' }).status, 'correct');
  assert.equal(game.act('A', { type: 'side', sideId: 's1', value: 'LUCID' }).status, 'stale');
  const evidence = game.view('A').evidence;
  assert.equal(evidence.count, 1);
  assert.equal(evidence.total, 4);
  assert.deepEqual(evidence.items, [{ id: 's1', title: '周岑的暗號', summary: '看到它，代表你還清醒。' }]);
  game.advance(5000);
  assert.ok(texts(game, 'A').includes('取得證據：周岑的暗號'));
});

// ---------- hints ----------

test('radio: hint broadcast to both, 45 s cooldown, then idle once hints run out', () => {
  const game = createTestGame(content);
  assert.equal(game.act('A', { type: 'radio' }).status, 'hint');
  assert.ok(texts(game, 'B').includes('老許提示一：identity 先看檔案。'), 'hints are broadcast');
  const blocked = game.act('B', { type: 'radio' });
  assert.equal(blocked.status, 'cooldown');
  assert.match(blocked.message, /等我一下/);
  assert.equal(game.view('B').radio.readyAt, game.clock.now() + 45000);

  game.advance(45000);
  assert.equal(game.act('B', { type: 'radio' }).status, 'hint');
  game.advance(45000);
  game.act('B', { type: 'radio' });
  assert.ok(texts(game, 'A').includes('老許提示三：identity 照順序念。'));

  // Main step out of hints → the radio moves on to the open side case.
  game.advance(45000);
  assert.equal(game.act('A', { type: 'radio' }).status, 'hint');
  assert.ok(texts(game, 'A').includes('老許提示一：s1 先看檔案。'));

  // A requested target wins when it is a valid candidate.
  game.act('A', { type: 'open', fileId: 'f.staff.coffee' });
  game.advance(45000);
  game.act('A', { type: 'radio', target: 's2' });
  assert.ok(texts(game, 'A').includes('老許提示一：s2 先看檔案。'));
});

test('radio idle when nothing has hints left', () => {
  const game = createTestGame(content);
  const ids = ['ch1.identity', 's1'];
  for (const id of ids) game.state.hintTier[id] = 3;
  assert.equal(game.act('A', { type: 'radio' }).status, 'idle');
  assert.ok(texts(game, 'A').includes('現在沒什麼事，我泡個茶。'), 'the 老許： prefix is stripped');
});

test('an automatic hint every 3 wrong attempts on the same step', () => {
  const game = createTestGame(content);
  const hint1 = '老許提示一：identity 先看檔案。';
  for (let i = 0; i < 2; i += 1) game.act('A', { type: 'submit', stepId: 'ch1.identity', value: `BAD${i}` });
  assert.ok(!texts(game, 'A').includes(hint1));
  game.act('B', { type: 'submit', stepId: 'ch1.identity', value: 'BAD3' });
  assert.ok(texts(game, 'A').includes(hint1));
  for (let i = 0; i < 3; i += 1) game.act('A', { type: 'submit', stepId: 'ch1.identity', value: `MORE${i}` });
  assert.ok(texts(game, 'B').includes('老許提示二：identity 兩邊對一下。'));
  assert.equal(game.view('A').radio.readyAt, 0, 'auto hints do not touch the radio cooldown');
});

test('ECHO comments on every third wrong answer, to the submitter only', () => {
  const game = createTestGame(content);
  const echo = (role) => game.view(role).events.filter((event) => event.text.startsWith('ECHO-WRONG'));
  game.act('A', { type: 'submit', stepId: 'ch1.identity', value: 'X1' });
  game.act('A', { type: 'submit', stepId: 'ch1.identity', value: 'X2' });
  game.advance(2000);
  assert.equal(echo('A').length, 1);
  assert.equal(echo('B').length, 0);
  game.act('B', { type: 'side', sideId: 's1', value: 'X3' });
  game.act('B', { type: 'side', sideId: 's1', value: 'X4' });
  game.act('B', { type: 'side', sideId: 's1', value: 'X5' });
  game.advance(2000);
  assert.equal(echo('A').length, 1);
  assert.equal(echo('B').length, 1);
  assert.notEqual(echo('A')[0].text, echo('B')[0].text, 'the pool rotates');
  assert.ok(game.view('B').events.some((event) => event.kind === 'fail' && event.from === 'A'), 'fails are visible to the partner');
});

// ---------- temptations ----------

test('temptation lifecycle: pending, accept, hide effect, reply only to target', () => {
  const game = createTestGame(content);
  solveChapter1(game);
  game.advance(20000);
  const pending = game.view('A').temptation;
  assert.equal(pending.id, 'a1');
  assert.deepEqual(pending.options, [{ id: 'accept', label: '照做' }, { id: 'refuse', label: '拒絕' }]);
  assert.ok(game.view('A').files.some((file) => file.id === 'f.a.index'));

  assert.throws(() => game.act('B', { type: 'temptation', id: 'a1', choice: 'accept' }), { code: 'TEMPTATION_NOT_FOUND' });
  assert.equal(game.act('A', { type: 'temptation', id: 'a1', choice: 'accept' }).status, 'accepted');
  assert.equal(game.act('A', { type: 'temptation', id: 'a1', choice: 'refuse' }).status, 'stale');
  assert.equal(game.view('A').temptation, null);
  assert.ok(!game.view('A').files.some((file) => file.id === 'f.a.index'), 'accepting a1 hides the index');
  game.advance(5000);
  assert.ok(texts(game, 'A').includes('REPLY-ACCEPT-A1 謝謝。'));
  assert.ok(!texts(game, 'B').includes('REPLY-ACCEPT-A1 謝謝。'));
});

test('an ignored temptation resolves as ignored when the next one for that role triggers', () => {
  const game = createTestGame(content);
  solveChapter1(game);
  assert.equal(game.state.temptations.a1.state, 'pending');
  game.act('A', { type: 'submit', stepId: 'ch2.authorization', value: 'VERIFY' });
  game.act('B', { type: 'submit', stepId: 'ch2.authorization', value: 'VERIFY' });
  assert.equal(game.state.temptations.a1.state, 'ignored');
  assert.equal(game.state.temptations.a2.state, 'pending');
  assert.equal(game.state.temptations.b1.state, 'pending', 'B is not affected by A temptations');
  game.advance(20000);
  assert.equal(game.view('A').temptation.id, 'a2');
});

test('pending temptations remain available at the final choice and expire at the ending', () => {
  const game = createTestGame(content);
  solveChapter1(game);
  game.act('A', { type: 'submit', stepId: 'ch2.authorization', value: 'VERIFY' });
  game.act('B', { type: 'submit', stepId: 'ch2.authorization', value: 'VERIFY' });
  game.act('A', { type: 'submit', stepId: 'ch2.record', value: '2038-04-17' });
  assert.equal(game.state.temptations.a3.state, 'pending');
  assert.equal(game.state.temptations.b3.state, 'pending');
  game.act('A', { type: 'submit', stepId: 'ch3.override', value: 'MANUAL OVERRIDE' });
  game.act('B', { type: 'submit', stepId: 'ch3.override', value: 'manual override' });
  assert.equal(game.view('A').phase, 'final');
  assert.equal(game.view('A').temptation.id, 'a3');
  assert.equal(game.view('B').temptation.id, 'b3');
  game.act('A', { type: 'temptation', id: 'a3', choice: 'accept' });
  assert.ok(game.view('A').final.options.some(option => option.id === 'SOLO'));
  game.act('A', { type: 'final', choice: 'COMPLY' });
  game.act('B', { type: 'final', choice: 'COMPLY' });
  assert.equal(game.state.temptations.a3.state, 'accepted');
  assert.equal(game.state.temptations.b3.state, 'ignored');
  assert.equal(game.view('B').temptation, null);
  assert.equal(game.act('B', { type: 'temptation', id: 'b3', choice: 'accept' }).status, 'stale');
});

// ---------- chat ----------

test('chat reactions fire once per sender for private replies and once per room for broadcasts', () => {
  const game = createTestGame(content);
  game.act('B', { type: 'chat', text: '你是誰' });
  game.act('A', { type: 'chat', text: 'echo 你是誰' });
  game.act('A', { type: 'chat', text: '老許在嗎' });
  game.advance(10000);
  const reactB = game.view('B').events.filter((event) => event.text.startsWith('ECHO-REACT'));
  const reactA = game.view('A').events.filter((event) => event.text.startsWith('ECHO-REACT'));
  assert.equal(reactB.length, 1);
  assert.equal(reactA.length, 1, 'sender-only reactions are independent per role');
  assert.ok(texts(game, 'B').includes('門我開不了，抱歉。'), '老許 reacts to both');
  assert.throws(() => game.act('A', { type: 'chat', text: 'x'.repeat(301) }), { code: 'MESSAGE_TOO_LONG' });
  assert.throws(() => game.act('A', { type: 'chat', text: '   ' }), { code: 'EMPTY_MESSAGE' });
});

test('one reaction per speaker per message: ECHO and 老許 can both answer', () => {
  const game = createTestGame(content);
  game.act('A', { type: 'chat', text: 'ECHO 你是誰？我可以相信你嗎？老許在嗎' });
  game.advance(10000);
  assert.ok(texts(game, 'A').includes('ECHO-REACT 我是來幫你們的。'), 'first ECHO reaction fires');
  assert.ok(!texts(game, 'A').includes('ECHO-TRUST 你們可以相信我。'), 'only one ECHO reaction per message');
  assert.ok(texts(game, 'A').includes('我在，我在。'), 'the RADIO reaction fires too');
  assert.deepEqual(game.state.firedReactions, ['who:A', 'xu']);

  // The skipped ECHO reaction can still fire later, once.
  game.act('B', { type: 'chat', text: '我不相信' });
  game.act('A', { type: 'chat', text: '相信？' });
  game.advance(10000);
  assert.equal(game.view('B').events.filter((event) => event.text === 'ECHO-TRUST 你們可以相信我。').length, 1);
});

test('temptation options appear only after the whisper lines are delivered', () => {
  const game = createTestGame(content);
  game.advance(30000);
  solveChapter1(game);
  assert.equal(game.state.temptations.a1.state, 'pending');
  const early = game.view('A');
  const whisperShown = early.events.some((event) => event.ref === 'a1' && event.kind === 'temptation');
  assert.equal(whisperShown, false, 'the whisper is still queued behind the chapter lines');
  assert.equal(early.temptation, null);
  assert.equal(game.act('A', { type: 'temptation', id: 'a1', choice: 'accept' }).status, 'stale');
  assert.equal(game.state.temptations.a1.state, 'pending');

  game.advance(30000);
  const later = game.view('A');
  assert.ok(later.events.some((event) => event.ref === 'a1' && event.kind === 'temptation'));
  assert.equal(later.temptation.id, 'a1');
  assert.equal(game.act('A', { type: 'temptation', id: 'a1', choice: 'accept' }).status, 'accepted');
});
