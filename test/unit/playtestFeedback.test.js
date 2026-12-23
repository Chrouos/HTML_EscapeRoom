// Small feedback fixes from the blind play-tests.
const test = require('node:test');
const assert = require('node:assert/strict');
const content = require('../../game/content');
const { createTestGame, playToFinal } = require('../helpers/game');

const texts = (game, role) => game.view(role).events.map((event) => event.text);

test('ECHO’s manual hint is dropped once the players are at the switches', () => {
  const nudge = content.chapters[0].steps[1].nudges[0].text;
  for (const touched of [false, true]) {
    const game = createTestGame(content);
    game.act('A', { type: 'submit', stepId: 'ch1.identity', value: 'ORPHEUS-17' });
    if (touched) game.act('A', { type: 'switch', value: 'AUX' });
    game.advance(200000);
    assert.equal(texts(game, 'B').includes(nudge), !touched);
  }
});

test('evidence shows its key content to both players at once', () => {
  for (const side of content.sides) {
    const game = createTestGame(content);
    game.engine.debug(game.state, { op: 'jump', chapter: 5 });
    game.act('A', { type: 'side', sideId: side.id, value: side.answers[0] });
    for (const role of ['A', 'B']) assert.ok(texts(game, role).includes(side.evidence.summary), `${side.id} for ${role}`);
  }
});

test('a wrong side-case answer names the case and points to the main seal', () => {
  const game = createTestGame(content);
  game.engine.debug(game.state, { op: 'jump', chapter: 2 });
  const wrong = game.act('A', { type: 'side', sideId: 's2', value: 'POWER' });
  assert.equal(wrong.status, 'wrong');
  assert.match(wrong.message, /S2.*unlock/);

  game.act('B', { type: 'side', sideId: 's2', value: 'LUCID' });
  const before = { attempts: game.state.attempts.s2, fails: game.view('B').events.filter((event) => event.kind === 'fail').length };
  const late = game.act('A', { type: 'side', sideId: 's2', value: 'POWER' });
  assert.equal(late.status, 'stale');
  assert.match(late.message, /S2.*結案.*unlock/);
  assert.equal(game.state.attempts.s2, before.attempts);
  assert.equal(game.view('B').events.filter((event) => event.kind === 'fail').length, before.fails);
});

test('TRUTH stops asking for evidence once all of it is found', () => {
  const truth = (game) => game.view('A').final.options.find((option) => option.id === 'TRUTH');
  const partial = createTestGame(content);
  playToFinal(partial, { evidence: 2 });
  assert.equal(truth(partial).available, false);
  assert.match(truth(partial).desc, /需要全部證據/);
  const full = createTestGame(content);
  playToFinal(full, { evidence: 99 });
  assert.equal(truth(full).available, true);
  assert.doesNotMatch(truth(full).desc, /需要/);
});

test('calling 老許 at the exit gets an exit line from him', () => {
  const game = createTestGame(content);
  playToFinal(game, { evidence: 99 });
  game.advance(60000);
  const result = game.act('A', { type: 'radio' });
  assert.doesNotMatch(result.message, /沒有新消息/);
  assert.ok(content.npc.radioFinal.some((line) => texts(game, 'B').includes(line)));
});
