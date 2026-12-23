const test = require('node:test');
const assert = require('node:assert/strict');
const content = require('../fixtures/content');
const { createTestGame } = require('../helpers/game');

function observations(game, role) {
  return game.view(role).events.filter((event) => event.kind === 'observation');
}

test('ECHO observes each quiet terminal privately after one minute', () => {
  const game = createTestGame(content);
  game.advance(59999);
  assert.equal(observations(game, 'A').length, 0);
  assert.equal(observations(game, 'B').length, 0);

  game.advance(1);
  assert.equal(observations(game, 'A').length, 1);
  assert.equal(observations(game, 'B').length, 1);
  assert.equal(game.state.events.filter((event) => event.kind === 'observation' && event.audience === 'A').length, 1);
  assert.equal(game.state.events.filter((event) => event.kind === 'observation' && event.audience === 'B').length, 1);
});

test('a player action resets only that terminal activity timer', () => {
  const game = createTestGame(content);
  game.advance(59000);
  game.act('A', { type: 'chat', text: '你還在嗎？' });

  game.advance(2000);
  assert.equal(observations(game, 'A').length, 0, 'A acted recently');
  assert.equal(observations(game, 'B').length, 1, 'B remained idle');

  game.advance(58000);
  assert.equal(observations(game, 'A').length, 1, 'A is observed after its own quiet minute');
  assert.equal(observations(game, 'B').length, 1, 'B is still in the cooldown window');
});

test('observations respect the cooldown and two-line limit', () => {
  const game = createTestGame(content);
  game.advance(60000);
  assert.equal(observations(game, 'A').length, 1);

  game.advance(119999);
  assert.equal(observations(game, 'A').length, 1, 'cooldown suppresses repeats');
  game.advance(1);
  assert.equal(observations(game, 'A').length, 2);

  game.advance(10 * 60000);
  assert.equal(observations(game, 'A').length, 2, 'the observation budget is finite');
  assert.equal(game.state.echoObservation.A.count, 2);
});

test('observation state survives a missing field and stops at the ending', () => {
  const game = createTestGame(content);
  delete game.state.echoObservation;
  game.engine.tick(game.state);
  assert.equal(game.state.echoObservation.A.count, 0);
  assert.equal(game.state.echoObservation.B.count, 0);

  game.state.ending = { id: 'comply', at: game.clock.now() };
  game.advance(10 * 60000);
  assert.equal(observations(game, 'A').length, 0);
  assert.equal(observations(game, 'B').length, 0);
});

test('view.nextEventAt schedules a private observation without mutating the room', () => {
  const game = createTestGame(content);
  const startedAt = game.state.startedAt;
  game.clock.advance(40000);
  game.engine.tick(game.state);

  const quietA = game.engine.view(game.state, 'A');
  const quietB = game.engine.view(game.state, 'B');
  assert.equal(quietA.nextEventAt, startedAt + 60000);
  assert.equal(quietB.nextEventAt, startedAt + 60000);
  assert.equal(observations(game, 'A').length, 0, 'view does not emit the line');

  game.act('A', { type: 'chat', text: '我還在。' });
  assert.equal(game.engine.view(game.state, 'A').nextEventAt, startedAt + 100000);
  assert.equal(game.engine.view(game.state, 'B').nextEventAt, startedAt + 60000);

  game.clock.advance(20000);
  const due = game.engine.view(game.state, 'B');
  assert.equal(due.nextEventAt, game.clock.now(), 'due deadline wakes the next API request');
  assert.equal(due.events.filter((event) => event.kind === 'observation').length, 0, 'view does not emit the line');
  game.engine.tick(game.state);
  assert.equal(observations(game, 'B').length, 1);
  assert.equal(game.engine.view(game.state, 'B').nextEventAt, startedAt + 180000);
});

test('final and ending views do not schedule idle observations', () => {
  const game = createTestGame(content);
  game.state.scheduled = [];
  game.state.chapter = game.engine.model.finalChapter;
  assert.equal(game.engine.view(game.state, 'A').nextEventAt, null);
  game.state.ending = { id: 'comply', at: game.clock.now() };
  assert.equal(game.engine.view(game.state, 'B').nextEventAt, null);
});
