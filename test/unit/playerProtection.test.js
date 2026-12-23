// Cases found by the December 2026 break-the-game review.
const test = require('node:test');
const assert = require('node:assert/strict');
const content = require('../../game/content');
const { createTestGame } = require('../helpers/game');
const { createEngine } = require('../../game/engine');
const { createStore } = require('../../game/store');

test('inherited property names are not actions', () => {
  const game = createTestGame(content);
  for (const type of ['constructor', 'valueOf', '__proto__', 'hasOwnProperty']) {
    assert.throws(() => game.act('A', { type }), (error) => error.code === 'BAD_ACTION', type);
  }
});

function atChapter3(game) {
  game.engine.debug(game.state, { op: 'jump', chapter: 3 });
}

test('a right answer to the other open chapter 3 question is accepted, not marked wrong', () => {
  const game = createTestGame(content);
  atChapter3(game);
  const result = game.act('A', { type: 'submit', stepId: 'ch3.timeline', value: '2038年4月17日' });
  assert.equal(result.status, 'correct');
  assert.ok(game.state.solved['ch3.record']);
  assert.equal(game.state.solved['ch3.timeline'], undefined);
  assert.equal(game.state.attempts['ch3.timeline'], undefined);
});

test('a date without a year asks for the year and costs nothing', () => {
  const game = createTestGame(content);
  atChapter3(game);
  const main = game.act('A', { type: 'submit', stepId: 'ch3.record', value: '4/17' });
  const side = game.act('B', { type: 'side', sideId: 's1', value: '4月19日' });
  for (const result of [main, side]) {
    assert.equal(result.status, 'invalid');
    assert.match(result.message, /年月日/);
  }
  assert.deepEqual(game.state.attempts, {});
});

test('ECHO lines only one player gets are marked private for that player', () => {
  const game = createTestGame(content);
  game.advance(120000);
  const idle = game.view('A').events.find((event) => event.kind === 'observation');
  assert.equal(idle.private, true);
  assert.equal(game.view('A').events.find((event) => event.speaker === 'RADIO').private, false);
});

test('a player who leaves is reported once, and again when they return', () => {
  let time = 1_000_000;
  const now = () => time;
  const engine = createEngine(content, { now });
  const store = createStore({ engine, now });
  const { code } = store.createRoom();
  store.joinRoom(code);
  const leaveA = store.connect(code, 'A');
  let leaveB = store.connect(code, 'B');
  const notices = () => engine.view(store.getState(code), 'A').events.filter((event) => event.kind === 'presence');
  const present = () => engine.view(store.getState(code), 'A').partner.present;
  const pass = (ms) => {
    time += ms;
    store.transact(code);
  };

  pass(120000);
  assert.equal(present(), true, 'a quiet but connected partner is present');

  leaveB();
  pass(5000);
  leaveB = store.connect(code, 'B');
  pass(60000);
  assert.equal(notices().length, 0, 'a refresh is not a departure');

  leaveB();
  pass(21000);
  pass(21000);
  assert.equal(present(), false);
  assert.equal(notices().length, 1);

  store.connect(code, 'B');
  pass(0);
  assert.equal(present(), true);
  assert.equal(notices().length, 2);
  leaveA();
});
