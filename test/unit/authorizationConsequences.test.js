const test = require('node:test');
const assert = require('node:assert/strict');
const content = require('../../game/content');
const { createTestGame, playToFinal } = require('../helpers/game');

for (const choice of ['FOLLOW', 'VERIFY']) {
  test(`joint ${choice} produces its own receipt without blocking the exit`, () => {
    const game = createTestGame(content);
    playToFinal(game, { authorization: choice });
    for (const role of ['A', 'B']) {
      const files = game.view(role).files;
      assert.ok(files.some(file => file.id === `main.authorization.${choice.toLowerCase()}`));
      assert.ok(!files.some(file => file.id === `main.authorization.${choice === 'FOLLOW' ? 'verify' : 'follow'}`));
      assert.equal(game.view(role).phase, 'final');
    }
  });
}

test('private ECHO decisions leave a receipt only on the deciding terminal', () => {
  const game = createTestGame(content);
  game.engine.debug(game.state, { op: 'jump', chapter: 2 });
  game.advance(120000);
  game.act('A', { type: 'temptation', id: 'a1', choice: 'accept' });
  assert.ok(game.view('A').files.some(file => file.id === 'world.log.echo_a1_accepted'));
  assert.ok(!game.view('B').files.some(file => file.id === 'world.log.echo_a1_accepted'));
});
