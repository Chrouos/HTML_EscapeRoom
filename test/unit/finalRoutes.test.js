const test = require('node:test');
const assert = require('node:assert/strict');
const content = require('../fixtures/content');
const realContent = require('../../game/content');
const { createTestGame, playToFinal } = require('../helpers/game');

function toFinal(temptations = {}) {
  const game = createTestGame(content);
  playToFinal(game, { temptations });
  return game;
}

test('accepted a3 exposes SOLO only to A and asks B for an explicit route decision', () => {
  const game = toFinal({ a3: 'accept' });
  assert.ok(game.view('A').final.options.some((option) => option.id === 'SOLO'));
  assert.ok(!game.view('B').final.options.some((option) => option.id === 'SOLO'));

  assert.equal(game.act('A', { type: 'final', choice: 'SOLO' }).status, 'waiting');
  assert.deepEqual(game.view('A').final.pendingRoute, {
    requestId: 'route-1', initiator: 'A', kind: 'single', evidenceFound: false
  });
  assert.deepEqual(game.view('B').final.pendingRoute, {
    requestId: 'route-1', initiator: 'A', kind: 'single', evidenceFound: false
  });
  assert.ok(!JSON.stringify(game.view('B')).includes('a3'));
  assert.equal(game.act('A', { type: 'finalRoute', decision: 'allow' }).status, 'stale');
  assert.equal(game.act('A', { type: 'finalRoute', decision: 'block' }).status, 'stale');
  assert.equal(game.act('B', { type: 'final', choice: 'COMPLY' }).status, 'route_pending');
  assert.equal(game.state.final.B, null);
});

test('route decisions require the current request id and reject stale or missing actions', () => {
  const game = toFinal({ a3: 'accept' });
  game.act('A', { type: 'final', choice: 'SOLO' });
  const firstId = game.view('B').final.pendingRoute.requestId;
  assert.equal(game.act('A', { type: 'finalRoute', requestId: firstId, decision: 'allow' }).status, 'stale');
  assert.equal(game.act('B', { type: 'finalRoute', decision: 'block' }).status, 'stale');
  assert.equal(game.view('B').final.pendingRoute.requestId, firstId);

  assert.equal(game.act('A', { type: 'finalRoute', requestId: firstId, decision: 'withdraw' }).status, 'route_withdrawn');
  game.act('A', { type: 'final', choice: 'SOLO' });
  const secondId = game.view('B').final.pendingRoute.requestId;
  assert.notEqual(secondId, firstId);
  assert.equal(game.act('B', { type: 'finalRoute', requestId: firstId, decision: 'allow' }).status, 'stale');
  assert.equal(game.view('B').final.pendingRoute.requestId, secondId);
  assert.equal(game.act('B', { type: 'finalRoute', requestId: secondId, decision: 'allow' }).status, 'ending');
});

test('an unaccepted offer cannot be used from either terminal', () => {
  const game = toFinal({ a3: 'refuse', b3: 'refuse' });
  assert.ok(!game.view('A').final.options.some(option => option.id === 'SOLO'));
  assert.ok(!game.view('B').final.options.some(option => option.id === 'BACKUP'));
  assert.throws(() => game.act('A', { type: 'final', choice: 'SOLO' }), { code: 'BAD_CHOICE' });
  assert.throws(() => game.act('B', { type: 'final', choice: 'BACKUP' }), { code: 'BAD_CHOICE' });
});

test('allowing SOLO produces a real A-side split and records route decisions separately', () => {
  const game = toFinal({ a3: 'accept' });
  game.act('A', { type: 'final', choice: 'SOLO' });
  const requestId = game.view('B').final.pendingRoute.requestId;
  assert.equal(game.act('B', { type: 'finalRoute', requestId, decision: 'allow' }).status, 'ending');
  assert.equal(game.view('A').ending.id, 'split');
  assert.deepEqual(game.view('A').ending.debrief.finalChoices, { A: 'SOLO', B: 'ALLOW' });
  assert.deepEqual(game.view('A').ending.debrief.routeHistory, [
    { initiator: 'A', kind: 'single', status: 'allowed' }
  ]);
});

test('blocking SOLO is recoverable, disables only that special route, and keeps ordinary COMPLY intact', () => {
  const game = toFinal({ a3: 'accept' });
  game.act('A', { type: 'final', choice: 'SOLO' });
  const requestId = game.view('B').final.pendingRoute.requestId;
  assert.equal(game.act('B', { type: 'finalRoute', requestId, decision: 'block' }).status, 'route_blocked');
  assert.equal(game.state.final.A, null);
  assert.equal(game.state.finalRoute.roles.A.blocked, true);
  assert.ok(!game.view('A').final.options.some((option) => option.id === 'SOLO'));

  game.act('A', { type: 'final', choice: 'COMPLY' });
  assert.equal(game.act('B', { type: 'final', choice: 'COMPLY' }).status, 'ending');
  assert.equal(game.view('A').ending.id, 'comply');
  assert.deepEqual(game.view('A').ending.debrief.routeHistory, [
    { initiator: 'A', kind: 'single', status: 'blocked' }
  ]);
});

test('only the requester can withdraw, and withdrawal returns both terminals to normal choices', () => {
  const game = toFinal({ a3: 'accept' });
  game.act('A', { type: 'final', choice: 'SOLO' });
  assert.equal(game.act('B', { type: 'finalRoute', decision: 'withdraw' }).status, 'stale');
  const requestId = game.view('A').final.pendingRoute.requestId;
  assert.equal(game.act('A', { type: 'finalRoute', requestId, decision: 'withdraw' }).status, 'route_withdrawn');
  assert.equal(game.state.finalRoute.pending, null);
  assert.equal(game.state.final.A, null);
  assert.equal(game.act('B', { type: 'finalRoute', decision: 'allow' }).status, 'stale');
  assert.equal(game.view('B').phase, 'final');
  assert.ok(game.view('A').final.options.some((option) => option.id === 'SOLO'));
  assert.ok(game.view('B').final.options.some((option) => option.id === 'COMPLY'));
});

test('both accepted routes can be handled in sequence without overwriting a choice', () => {
  const game = toFinal({ a3: 'accept', b3: 'accept' });
  game.act('A', { type: 'final', choice: 'SOLO' });
  let requestId = game.view('B').final.pendingRoute.requestId;
  assert.equal(game.act('B', { type: 'finalRoute', requestId, decision: 'block' }).status, 'route_blocked');
  assert.equal(game.state.final.A, null);

  assert.ok(game.view('B').final.options.some((option) => option.id === 'BACKUP'));
  game.act('B', { type: 'final', choice: 'BACKUP' });
  assert.deepEqual(game.view('A').final.pendingRoute, {
    requestId: 'route-2', initiator: 'B', kind: 'backup', evidenceFound: false
  });
  requestId = game.view('A').final.pendingRoute.requestId;
  assert.equal(game.act('A', { type: 'finalRoute', requestId, decision: 'allow' }).status, 'ending');
  assert.equal(game.view('A').ending.id, 'split');
  assert.deepEqual(game.view('A').ending.debrief.routeHistory, [
    { initiator: 'A', kind: 'single', status: 'blocked' },
    { initiator: 'B', kind: 'backup', status: 'allowed' }
  ]);
});

test('a special route can ask after the partner chose, without revealing or overwriting it', () => {
  const game = toFinal({ a3: 'accept' });
  assert.equal(game.act('B', { type: 'final', choice: 'COMPLY' }).status, 'waiting');
  const route = game.view('A').final.options.find((option) => option.id === 'SOLO');
  assert.equal(route.available, true);
  assert.equal(game.act('A', { type: 'final', choice: 'SOLO' }).status, 'waiting');
  assert.equal(game.state.final.B, 'COMPLY');
  assert.equal(game.state.final.A, 'SOLO');
  assert.equal(game.view('A').final.partnerChosen, true);
  assert.equal(game.view('A').ending, null);
  assert.ok(!game.view('A').events.some((event) => event.text.includes('COMPLY')));
});

test('allowing a late SOLO request replaces only the responder slot with ALLOW', () => {
  const game = toFinal({ a3: 'accept' });
  game.act('B', { type: 'final', choice: 'RESIST' });
  game.act('A', { type: 'final', choice: 'SOLO' });
  const requestId = game.view('B').final.pendingRoute.requestId;
  assert.equal(game.act('B', { type: 'finalRoute', requestId, decision: 'allow' }).status, 'ending');
  assert.deepEqual(game.view('A').ending.debrief.finalChoices, { A: 'SOLO', B: 'ALLOW' });
  assert.equal(game.view('A').ending.id, 'split');
});

test('blocking or withdrawing a late SOLO request preserves the partner choice', () => {
  const blocked = toFinal({ a3: 'accept' });
  blocked.act('B', { type: 'final', choice: 'COMPLY' });
  blocked.act('A', { type: 'final', choice: 'SOLO' });
  let requestId = blocked.view('B').final.pendingRoute.requestId;
  assert.equal(blocked.act('B', { type: 'finalRoute', requestId, decision: 'block' }).status, 'route_blocked');
  assert.equal(blocked.state.final.B, 'COMPLY');
  assert.equal(blocked.state.final.A, null);
  assert.equal(blocked.view('A').phase, 'final');

  const withdrawn = createTestGame(content);
  playToFinal(withdrawn, { evidence: 4, temptations: { a3: 'accept' } });
  withdrawn.act('B', { type: 'final', choice: 'TRUTH' });
  withdrawn.act('A', { type: 'final', choice: 'SOLO' });
  requestId = withdrawn.view('A').final.pendingRoute.requestId;
  assert.equal(withdrawn.act('A', { type: 'finalRoute', requestId, decision: 'withdraw' }).status, 'route_withdrawn');
  assert.equal(withdrawn.state.final.B, 'TRUTH');
  assert.equal(withdrawn.state.final.A, null);
  assert.equal(withdrawn.view('B').phase, 'final');
});

test('B can request BACKUP after A submitted an ordinary choice', () => {
  const game = toFinal({ b3: 'accept' });
  game.act('A', { type: 'final', choice: 'RESIST' });
  assert.ok(game.view('B').final.options.find((option) => option.id === 'BACKUP').available);
  assert.equal(game.act('B', { type: 'final', choice: 'BACKUP' }).status, 'waiting');
  assert.equal(game.state.final.A, 'RESIST');
  const requestId = game.view('A').final.pendingRoute.requestId;
  assert.equal(game.act('A', { type: 'finalRoute', requestId, decision: 'block' }).status, 'route_blocked');
  assert.equal(game.state.final.A, 'RESIST');
  assert.equal(game.state.final.B, null);
  assert.equal(game.act('B', { type: 'final', choice: 'COMPLY' }).status, 'ending');
  assert.equal(game.view('A').ending.id, 'split');
});

test('two ordinary final choices still resolve immediately and cannot be reopened', () => {
  const game = toFinal({ a3: 'accept', b3: 'accept' });
  game.act('A', { type: 'final', choice: 'RESIST' });
  assert.equal(game.act('B', { type: 'final', choice: 'RESIST' }).status, 'ending');
  assert.equal(game.view('A').ending.id, 'containment');
  assert.equal(game.act('A', { type: 'final', choice: 'SOLO' }).status, 'stale');
  assert.equal(game.act('B', { type: 'final', choice: 'BACKUP' }).status, 'stale');
});

test('S3 evidence is exposed as route context but does not force block or allow', () => {
  const game = createTestGame(content);
  playToFinal(game, { evidence: 4, temptations: { a3: 'accept' } });
  assert.equal(game.view('A').evidence.count, 4);
  game.act('A', { type: 'final', choice: 'SOLO' });
  assert.equal(game.view('B').final.pendingRoute.evidenceFound, true);
  const requestId = game.view('B').final.pendingRoute.requestId;
  assert.equal(game.act('B', { type: 'finalRoute', requestId, decision: 'allow' }).status, 'ending');
  assert.equal(game.view('B').ending.debrief.routeHistory[0].status, 'allowed');
});

test('real route ending describes the actual review and the correct departing room', () => {
  const game = createTestGame(realContent);
  playToFinal(game, { temptations: { a3: 'accept' } });
  assert.ok(!game.view('B').final.options.some(option => option.id === 'SOLO'));
  assert.equal(game.view('B').final.pendingRoute, null);
  game.act('A', { type: 'final', choice: 'SOLO' });
  game.act('B', { type: 'finalRoute', requestId: game.view('B').final.pendingRoute.requestId, decision: 'allow' });
  const ending = game.view('A').ending;
  assert.ok(ending.lines.some(line => line.includes('另一端確認放行')));
  assert.ok(ending.lines.some(line => line.includes('觀測室 A 的門鎖彈開')));
  assert.ok(!ending.lines.some(line => line.includes('人工覆核欄跳回空白')));
  assert.deepEqual(ending.debrief.finalChoices, { A: 'SOLO', B: 'ALLOW' });
});

test('a blocked route does not change which door opens in a later ordinary split', () => {
  const game = createTestGame(realContent);
  playToFinal(game, { temptations: { a3: 'accept' } });
  game.act('A', { type: 'final', choice: 'SOLO' });
  game.act('B', { type: 'finalRoute', requestId: game.view('B').final.pendingRoute.requestId, decision: 'block' });
  game.act('A', { type: 'final', choice: 'RESIST' });
  game.act('B', { type: 'final', choice: 'COMPLY' });
  const lines = game.view('A').ending.lines;
  assert.ok(lines.some(line => line.includes('觀測室 B 的門鎖彈開')));
  assert.ok(!lines.some(line => line.includes('觀測室 A 的門鎖彈開')));
});

test('the real B backup route opens B’s door after A allows it', () => {
  const game = createTestGame(realContent);
  playToFinal(game, { temptations: { b3: 'accept' } });
  game.act('B', { type: 'final', choice: 'BACKUP' });
  game.act('A', { type: 'finalRoute', requestId: game.view('A').final.pendingRoute.requestId, decision: 'allow' });
  const ending = game.view('B').ending;
  assert.ok(ending.lines.some(line => line.includes('觀測室 B 的門鎖彈開')));
  assert.deepEqual(ending.debrief.finalChoices, { A: 'ALLOW', B: 'BACKUP' });
});
