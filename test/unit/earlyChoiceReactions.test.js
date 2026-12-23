const test = require('node:test');
const assert = require('node:assert/strict');
const content = require('../../game/content');
const { createTestGame } = require('../helpers/game');

test('ECHO reacts privately when each player inspects the result of their early choice', () => {
  const game = createTestGame(content);
  game.engine.debug(game.state, { op: 'jump', chapter: 2 });
  assert.equal(game.act('A', { type: 'temptation', id: 'a1', choice: 'accept' }).status, 'accepted');
  assert.equal(game.act('B', { type: 'temptation', id: 'b1', choice: 'accept' }).status, 'accepted');
  game.act('A', { type: 'open', fileId: 'world.log.echo_a1_accepted' });
  game.act('B', { type: 'open', fileId: 'main.b.roster_flagged' });
  game.advance(60000);

  const a = game.view('A').events.map(event => event.text).join('\n');
  const b = game.view('B').events.map(event => event.text).join('\n');
  assert.match(a, /第二簽署是空的/);
  assert.doesNotMatch(b, /第二簽署是空的/);
  assert.match(b, /那個標記是從你的終端送出的/);
  assert.doesNotMatch(a, /那個標記是從你的終端送出的/);
});
