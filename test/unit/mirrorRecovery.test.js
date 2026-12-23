const test = require('node:test');
const assert = require('node:assert/strict');
const realContent = require('../../game/content');
const { createTestGame } = require('../helpers/game');
const { createEngine } = require('../../game/engine');

function recoveryContent() {
  // Use the real content so this test also catches a hideWhen integration
  // regression in main.a.local_mirror.
  return structuredClone(realContent);
}

function reachA2(game, choice = 'accept') {
  game.engine.debug(game.state, { op: 'jump', chapter: 4 });
  assert.equal(game.state.temptations.a2.state, 'pending');
  const expected = choice === 'accept' ? 'accepted' : 'refused';
  assert.equal(game.act('A', { type: 'temptation', id: 'a2', choice }).status, expected);
}

test('a2 deletion is real, then A can request B1 paper recovery and B confirms', () => {
  const game = createTestGame(recoveryContent());
  reachA2(game);
  assert.equal(game.view('A').mirrorRecovery.status, 'available');
  assert.equal(game.view('B').mirrorRecovery.status, 'hidden');
  assert.equal(game.view('A').files.some((file) => file.id === 'main.a.local_mirror'), false);

  const before = JSON.stringify(game.state.mirrorRecovery);
  assert.equal(game.act('B', { type: 'restoreMirror', mode: 'confirm', requestId: 'mirror-1', code: 'F41-7C2' }).status, 'stale');
  assert.equal(JSON.stringify(game.state.mirrorRecovery), before, 'B cannot probe A private choice');
  assert.equal(game.act('A', { type: 'restoreMirror', mode: 'request', code: 'WRONG' }).status, 'invalid');
  assert.equal(game.act('A', { type: 'restoreMirror', mode: 'request', code: 'F41-7C2' }).status, 'waiting');

  const requestId = game.state.mirrorRecovery.pending.requestId;
  assert.equal(requestId, 'mirror-1');
  assert.equal(game.view('B').mirrorRecovery.status, 'pending');
  assert.equal(game.view('B').mirrorRecovery.requestId, requestId);
  assert.equal(game.act('B', { type: 'restoreMirror', mode: 'confirm', requestId, code: 'BAD-CODE' }).status, 'invalid');
  assert.equal(game.state.mirrorRecovery.pending.requestId, requestId);
  assert.equal(game.act('A', { type: 'restoreMirror', mode: 'request', code: 'F41-7C2' }).status, 'waiting');
  assert.equal(game.act('B', { type: 'restoreMirror', mode: 'confirm', requestId, code: 'F41-7C2' }).status, 'restored');

  assert.equal(game.view('A').mirrorRecovery.status, 'restored');
  assert.equal(game.view('B').mirrorRecovery.status, 'restored');
  assert.equal(game.view('A').files.some((file) => file.id === 'main.a.local_mirror'), true);
  assert.equal(game.act('A', { type: 'open', fileId: 'main.a.local_mirror' }).status, 'opened');
  game.advance(60000);
  for (const role of ['A', 'B']) {
    assert.ok(game.view(role).events.some(event => event.text.includes('你們把那份拿回來了')));
  }

  game.state.ending = { id: 'comply', at: game.clock.now() };
  const debrief = game.view('B').ending.debrief.partnerSecrets.find((entry) => entry.id === 'a2');
  assert.match(debrief.text, /林澄把它刪了/);
  assert.match(debrief.text, /核對 B1 紙本核對卡/);
  assert.equal(game.act('A', { type: 'restoreMirror', mode: 'request', code: 'F41-7C2' }).status, 'stale');
});

test('recovery can be cancelled and an old request id cannot confirm a new request', () => {
  const game = createTestGame(recoveryContent());
  reachA2(game);
  assert.equal(game.act('A', { type: 'restoreMirror', mode: 'request', code: 'F41-7C2' }).status, 'waiting');
  const first = game.state.mirrorRecovery.pending.requestId;
  assert.equal(game.act('A', { type: 'restoreMirror', mode: 'cancel', requestId: first }).status, 'cancelled');
  assert.equal(game.act('A', { type: 'restoreMirror', mode: 'request', code: 'F41-7C2' }).status, 'waiting');
  const second = game.state.mirrorRecovery.pending.requestId;
  assert.notEqual(first, second);
  assert.equal(game.act('B', { type: 'restoreMirror', mode: 'confirm', requestId: first, code: 'F41-7C2' }).status, 'stale');
  assert.equal(game.state.mirrorRecovery.pending.requestId, second);
  assert.equal(game.act('B', { type: 'restoreMirror', mode: 'confirm', requestId: second, code: 'F41-7C2' }).status, 'restored');
});

test('B can decline a pending recovery, leaving A able to retry', () => {
  const game = createTestGame(recoveryContent());
  reachA2(game);
  game.act('A', { type: 'restoreMirror', mode: 'request', code: 'F41-7C2' });
  const requestId = game.state.mirrorRecovery.pending.requestId;
  assert.equal(game.act('B', { type: 'restoreMirror', mode: 'decline', requestId }).status, 'declined');
  assert.equal(game.state.mirrorRecovery.pending, null);
  assert.equal(game.state.mirrorRecovery.restored, false);
  assert.equal(game.view('A').mirrorRecovery.status, 'available');
  assert.equal(game.view('A').files.some((file) => file.id === 'main.a.local_mirror'), false);
  assert.equal(game.act('B', { type: 'restoreMirror', mode: 'decline', requestId }).status, 'stale');
});

test('reload preserves a pending recovery request', () => {
  const content = recoveryContent();
  const game = createTestGame(content);
  reachA2(game);
  game.act('A', { type: 'restoreMirror', mode: 'request', code: 'F41-7C2' });
  const reloaded = JSON.parse(JSON.stringify(game.state));
  const restarted = createEngine(content, { now: game.clock.now });
  assert.equal(restarted.view(reloaded, 'B').mirrorRecovery.status, 'pending');
  const requestId = reloaded.mirrorRecovery.pending.requestId;
  assert.equal(restarted.act(reloaded, 'B', { type: 'restoreMirror', mode: 'confirm', requestId, code: 'F41-7C2' }).status, 'restored');
});

test('refused a2 keeps the original file and does not block the mainline', () => {
  const game = createTestGame(recoveryContent());
  reachA2(game, 'refuse');
  assert.equal(game.view('A').mirrorRecovery.status, 'hidden');
  assert.equal(game.view('A').files.some((file) => file.id === 'main.a.local_mirror'), true);
  assert.equal(game.act('A', { type: 'restoreMirror', mode: 'request', code: 'F41-7C2' }).status, 'unavailable');
  assert.equal(game.view('A').step.id, 'ch4.credential');
  assert.equal(game.act('A', { type: 'submit', stepId: 'ch4.credential', value: 'LANTERN-042' }).status, 'correct');
});

