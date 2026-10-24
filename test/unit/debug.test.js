const test = require('node:test');
const assert = require('node:assert/strict');
const content = require('../fixtures/content');
const { createTestGame } = require('../helpers/game');

test('debug jump solves earlier steps with their normal effects', () => {
  const game = createTestGame(content);
  game.engine.debug(game.state, { op: 'jump', chapter: 3 });
  const view = game.view('A');
  assert.equal(view.chapter.id, 'ch3');
  assert.equal(view.effects.powerOn, true);
  assert.equal(view.me.name, '林澄');
  assert.equal(game.state.temptations.a1.state, 'ignored');
  assert.equal(game.state.temptations.a3.state, 'pending');

  game.engine.debug(game.state, { op: 'jump', chapter: 4 });
  assert.equal(game.view('A').phase, 'final');
});

test('debug evidence and power', () => {
  const game = createTestGame(content);
  game.engine.debug(game.state, { op: 'evidence', count: 3 });
  assert.equal(game.view('A').evidence.count, 3);
  game.engine.debug(game.state, { op: 'power', remainingMs: 4 * 60000 });
  assert.equal(game.view('A').power.remainingMs, 4 * 60000);
  game.advance(10000);
  const view = game.view('A');
  assert.ok(view.events.some((event) => event.text === '[ORPHEUS] 備援電力剩餘 5 分鐘。'));
  assert.throws(() => game.engine.debug(game.state, { op: 'nope' }), { code: 'BAD_DEBUG_OP' });
});

test('debug ops are not reachable through act()', () => {
  const game = createTestGame(content);
  assert.throws(() => game.act('A', { type: 'debug', op: 'jump', chapter: 3 }), { code: 'BAD_ACTION' });
  assert.equal(game.view('A').chapter.id, 'ch1');
});

test('a debug jump delivers skipped lines at once, so the next whisper is ready', () => {
  const game = createTestGame(content);
  game.engine.debug(game.state, { op: 'jump', chapter: 3 });
  // Lines queued before the jump (the opening) may still wait; the jump's own lines may not.
  const jumpedAt = game.clock.now();
  assert.ok(game.state.scheduled.every((entry) => entry.event.kind !== 'temptation' && entry.at <= jumpedAt + 25000));
  assert.equal(game.view('A').temptation.id, 'a3');
});
