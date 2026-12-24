const test = require('node:test');
const assert = require('node:assert/strict');
const content = require('../../game/content');
const { createTestGame } = require('../helpers/game');

function reachChapter4(game) {
  game.engine.debug(game.state, { op: 'jump', chapter: 4 });
  game.advance(12000);
}

test('repeating the previous credential explains the new authorization step even under a hold', () => {
  for (const choice of ['accept', 'refuse']) {
    const game = createTestGame(content);
    reachChapter4(game);
    game.act('B', { type: 'temptation', id: 'b2', choice });
    game.act('A', { type: 'submit', stepId: 'ch4.credential', value: 'LANTERN-042' });
    const response = game.act('B', { type: 'submit', stepId: 'ch4.authorization', value: 'lantern042' });
    assert.equal(response.status, 'stale');
    assert.match(response.message, /憑證已確認.*FOLLOW 或 VERIFY/);
    assert.equal(game.state.solved['ch4.authorization'], undefined);
    if (choice === 'accept') assert.equal(game.state.traps.B.source, 'b2');
  }
});

test('accepting b2 holds B at the joint authorization until A checks first', () => {
  const game = createTestGame(content);
  reachChapter4(game);
  assert.equal(game.act('B', { type: 'temptation', id: 'b2', choice: 'accept' }).status, 'accepted');
  game.advance(1000);
  const beforeAuthorization = game.view('B').events.filter(event => event.kind === 'trap').map(event => event.text).join('\n');
  assert.match(beforeAuthorization, /鏡像接收已暫停/);
  assert.doesNotMatch(beforeAuthorization, /授權.*暫停|S3|紙本核對/);

  const credential = game.view('A').step;
  assert.equal(credential.id, 'ch4.credential');
  assert.equal(game.act('B', { type: 'submit', stepId: credential.id, value: 'LANTERN-042' }).status, 'correct');
  assert.equal(game.view('A').step.id, 'ch4.authorization');

  const blocked = game.act('B', { type: 'submit', stepId: 'ch4.authorization', value: 'VERIFY' });
  assert.equal(blocked.status, 'blocked');
  assert.match(blocked.message, /請對方先送出|證據/);
  assert.equal(game.state.traps.B.source, 'b2');
  const partnerNotice = game.view('A').events.filter(event => event.text.includes('另一端的授權被擋住了'));
  assert.equal(partnerNotice.length, 1);
  assert.ok(!partnerNotice[0].text.includes('鏡像'));
  game.act('B', { type: 'submit', stepId: 'ch4.authorization', value: 'VERIFY' });
  assert.equal(game.view('A').events.filter(event => event.text.includes('另一端的授權被擋住了')).length, 1);

  assert.equal(game.act('A', { type: 'submit', stepId: 'ch4.authorization', value: 'VERIFY' }).status, 'waiting');
  assert.throws(() => game.act('B', { type: 'submit', stepId: 'ch4.authorization', value: ' ' }), /請輸入答案/);
  assert.equal(game.state.traps.B.source, 'b2');
  assert.equal(game.act('B', { type: 'submit', stepId: 'ch4.authorization', value: 'MAYBE' }).status, 'invalid');
  assert.equal(game.state.traps.B.source, 'b2');
  assert.equal(game.act('B', { type: 'submit', stepId: 'ch4.authorization', value: 'FOLLOW' }).status, 'mismatch');
  assert.equal(game.state.traps.B.source, 'b2');
  assert.equal(game.act('A', { type: 'submit', stepId: 'ch4.authorization', value: 'VERIFY' }).status, 'waiting');
  assert.equal(game.act('B', { type: 'submit', stepId: 'ch4.authorization', value: 'VERIFY' }).status, 'correct');
  assert.equal(game.state.traps.B, null);
  assert.ok(game.view('B').events.some((event) => event.kind === 'trap' && /解除/.test(event.text)));
});

test('a2 plus b2 requires S3 instead of letting A silently clear the hold', () => {
  const game = createTestGame(content);
  reachChapter4(game);
  game.act('A', { type: 'temptation', id: 'a2', choice: 'accept' });
  game.act('B', { type: 'temptation', id: 'b2', choice: 'accept' });
  assert.equal(game.state.traps.B.requiresMirrorEvidence, true);
  game.act('A', { type: 'submit', stepId: 'ch4.credential', value: 'LANTERN-042' });
  assert.equal(game.act('A', { type: 'submit', stepId: 'ch4.authorization', value: 'VERIFY' }).status, 'waiting');
  assert.equal(game.act('B', { type: 'submit', stepId: 'ch4.authorization', value: 'VERIFY' }).status, 'blocked');
  assert.equal(game.state.solved['ch4.authorization'], undefined);
  assert.equal(game.act('B', { type: 'side', sideId: 's3', value: '12' }).status, 'correct');
  assert.equal(game.state.traps.B, null);
  assert.equal(game.act('B', { type: 'submit', stepId: 'ch4.authorization', value: 'VERIFY' }).status, 'correct');
  assert.equal(game.state.solved['ch4.authorization'].value, 'VERIFY');
});

test('accepting b2 withdraws B’s earlier unconfirmed authorization', () => {
  const game = createTestGame(content);
  reachChapter4(game);
  game.act('A', { type: 'submit', stepId: 'ch4.credential', value: 'LANTERN-042' });
  assert.equal(game.act('B', { type: 'submit', stepId: 'ch4.authorization', value: 'VERIFY' }).status, 'waiting');
  game.act('A', { type: 'temptation', id: 'a2', choice: 'accept' });
  game.act('B', { type: 'temptation', id: 'b2', choice: 'accept' });
  assert.equal(game.state.joint['ch4.authorization'].B, null);
  game.advance(1000);
  assert.ok(game.view('A').events.some(event => /先前待覆核的授權已撤回/.test(event.text)));
  assert.equal(game.act('A', { type: 'submit', stepId: 'ch4.authorization', value: 'VERIFY' }).status, 'waiting');
  assert.equal(game.state.solved['ch4.authorization'], undefined);
  assert.equal(game.act('B', { type: 'submit', stepId: 'ch4.authorization', value: 'VERIFY' }).status, 'blocked');
  game.act('B', { type: 'side', sideId: 's3', value: '12' });
  assert.equal(game.act('B', { type: 'submit', stepId: 'ch4.authorization', value: 'VERIFY' }).status, 'correct');
});

test('paper mirror recovery clears the combined hold immediately', () => {
  const game = createTestGame(content);
  reachChapter4(game);
  game.act('A', { type: 'temptation', id: 'a2', choice: 'accept' });
  game.act('B', { type: 'temptation', id: 'b2', choice: 'accept' });
  game.act('A', { type: 'submit', stepId: 'ch4.credential', value: 'LANTERN-042' });
  assert.equal(game.state.traps.B.requiresMirrorEvidence, true);
  assert.equal(game.act('A', { type: 'restoreMirror', mode: 'request', code: 'F41-7C2' }).status, 'waiting');
  const requestId = game.state.mirrorRecovery.pending.requestId;
  assert.equal(game.act('B', { type: 'restoreMirror', mode: 'confirm', requestId, code: 'F41-7C2' }).status, 'restored');
  assert.equal(game.state.traps.B, null);
  assert.ok(game.view('B').events.some((event) => /紙本來源核對完成/.test(event.text)));
  assert.equal(game.act('B', { type: 'submit', stepId: 'ch4.authorization', value: 'VERIFY' }).status, 'waiting');
  assert.equal(game.act('A', { type: 'submit', stepId: 'ch4.authorization', value: 'VERIFY' }).status, 'correct');
});

test('accepting a2 after b2 upgrades an unresolved hold without exposing the choice', () => {
  const game = createTestGame(content);
  reachChapter4(game);
  game.act('B', { type: 'temptation', id: 'b2', choice: 'accept' });
  game.act('A', { type: 'submit', stepId: 'ch4.credential', value: 'LANTERN-042' });
  assert.equal(game.state.traps.B.requiresMirrorEvidence, false);
  game.act('A', { type: 'temptation', id: 'a2', choice: 'accept' });
  assert.equal(game.state.traps.B.requiresMirrorEvidence, true);
  game.advance(10000);
  const bEvents = game.view('B').events.map((event) => event.text).join('\n');
  assert.doesNotMatch(bEvents, /來源核對規則已更新/);
  assert.doesNotMatch(bEvents, /a2|刪除本機鏡像/);
  const blocked = game.act('B', { type: 'submit', stepId: 'ch4.authorization', value: 'VERIFY' });
  assert.equal(blocked.status, 'blocked');
  // Same wording as an ordinary hold: naming the paper route here would tell
  // B what A privately agreed to.
  assert.match(blocked.message, /請對方先送出選擇，你再試一次/);
  assert.ok(game.view('B').events.some((event) => event.kind === 'trap' && /支線 S3（按下方的「證據」打開）/.test(event.text)));
  assert.ok(!game.view('B').events.some((event) => /紙本核對/.test(event.text)));
  game.act('A', { type: 'submit', stepId: 'ch4.authorization', value: 'VERIFY' });
  const stillBlocked = game.act('B', { type: 'submit', stepId: 'ch4.authorization', value: 'VERIFY' });
  assert.equal(stillBlocked.status, 'blocked');
  assert.match(stillBlocked.message, /S3.*紙本核對/);
});

test('both players receive updated guidance if a hold strengthens after B tried it', () => {
  const game = createTestGame(content);
  reachChapter4(game);
  game.act('B', { type: 'temptation', id: 'b2', choice: 'accept' });
  game.act('A', { type: 'submit', stepId: 'ch4.credential', value: 'LANTERN-042' });
  assert.equal(game.act('B', { type: 'submit', stepId: 'ch4.authorization', value: 'VERIFY' }).status, 'blocked');
  game.act('A', { type: 'temptation', id: 'a2', choice: 'accept' });
  game.advance(1000);
  for (const role of ['A', 'B']) {
    assert.ok(game.view(role).events.some(event => /來源核對規則已更新.*S3.*紙本核對/.test(event.text)));
  }
});

test('if paper recovery is complete before b2, b2 does not create a combined hold', () => {
  const game = createTestGame(content);
  reachChapter4(game);
  game.act('A', { type: 'temptation', id: 'a2', choice: 'accept' });
  assert.equal(game.act('A', { type: 'restoreMirror', mode: 'request', code: 'F41-7C2' }).status, 'waiting');
  const requestId = game.state.mirrorRecovery.pending.requestId;
  game.act('B', { type: 'restoreMirror', mode: 'confirm', requestId, code: 'F41-7C2' });
  game.act('B', { type: 'temptation', id: 'b2', choice: 'accept' });
  assert.equal(game.state.traps.B?.requiresMirrorEvidence, false);
});

test('refusing b2 leaves both players free to submit authorization in either order', () => {
  const game = createTestGame(content);
  reachChapter4(game);
  assert.equal(game.act('B', { type: 'temptation', id: 'b2', choice: 'refuse' }).status, 'refused');
  game.act('A', { type: 'submit', stepId: 'ch4.credential', value: 'LANTERN-042' });
  assert.equal(game.act('B', { type: 'submit', stepId: 'ch4.authorization', value: 'VERIFY' }).status, 'waiting');
  assert.equal(game.act('A', { type: 'submit', stepId: 'ch4.authorization', value: 'VERIFY' }).status, 'correct');
  assert.equal(game.state.traps.B, null);
});

test('S3 evidence can clear the b2 hold before authorization', () => {
  const game = createTestGame(content);
  reachChapter4(game);
  game.act('B', { type: 'temptation', id: 'b2', choice: 'accept' });
  assert.equal(game.state.traps.B.source, 'b2');
  assert.equal(game.act('B', { type: 'side', sideId: 's3', value: '12' }).status, 'correct');
  assert.equal(game.state.traps.B, null);
  game.advance(10000);
  assert.ok(game.view('B').events.some((event) => event.kind === 'trap' && /S3 證明 ECHO.*人工覆核接管/.test(event.text)));
});

test('accepting b2 after authorization is complete does not create a new hold', () => {
  const game = createTestGame(content);
  reachChapter4(game);
  const credential = game.view('A').step;
  game.act('A', { type: 'submit', stepId: credential.id, value: 'LANTERN-042' });
  game.act('A', { type: 'submit', stepId: 'ch4.authorization', value: 'VERIFY' });
  game.act('B', { type: 'submit', stepId: 'ch4.authorization', value: 'VERIFY' });
  assert.equal(game.state.solved['ch4.authorization'].value, 'VERIFY');
  assert.equal(game.act('B', { type: 'temptation', id: 'b2', choice: 'accept' }).status, 'accepted');
  assert.equal(game.state.traps.B, null);
});
