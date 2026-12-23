// 老許 listens to the same channel as the players: he should answer what is
// meant for him, and stay quiet around his own case (S4).
const test = require('node:test');
const assert = require('node:assert/strict');
const content = require('../../game/content');
const { createTestGame } = require('../helpers/game');

const linesOf = (id) => content.npc.chatReactions.find((reaction) => reaction.id === id).lines;
const heard = (game, id, role = 'A') => {
  const texts = game.view(role).events.map((event) => event.text);
  return texts.filter((text) => text === linesOf(id)[0]).length;
};
const say = (game, role, text) => {
  game.act(role, { type: 'chat', text });
  game.advance(5000);
};
function gameAt(chapter) {
  const game = createTestGame(content);
  if (chapter > 1) game.engine.debug(game.state, { op: 'jump', chapter });
  game.advance(120000);
  return game;
}

test('thanks meant for the partner is not answered by 老許', () => {
  const game = gameAt(3);
  say(game, 'B', '我這邊寫白色第一個。');
  say(game, 'A', '謝謝你講。ECHO 也私訊我…');
  say(game, 'A', '謝謝');
  assert.equal(heard(game, 'thanks'), 0);
  say(game, 'A', '老許謝謝你');
  assert.equal(heard(game, 'thanks'), 1);
});

test('thanks right after 老許 spoke is for him, even without his name', () => {
  const game = gameAt(3);
  game.act('B', { type: 'radio' });
  game.advance(3000);
  say(game, 'A', '謝謝林澄');
  assert.equal(heard(game, 'thanks'), 0);
  say(game, 'A', '謝謝');
  assert.equal(heard(game, 'thanks'), 1);
});

test('老許 makes no small talk from the moment S4 opens until his apology has played', () => {
  const game = gameAt(5);
  say(game, 'A', 'S4 就是老許');
  assert.equal(heard(game, 'laoxu'), 0);
  game.act('B', { type: 'side', sideId: 's4', value: '許守仁' });
  say(game, 'A', '老許？');
  assert.equal(heard(game, 'laoxu'), 0);
  game.advance(45000);
  say(game, 'A', '老許？');
  assert.equal(heard(game, 'laoxu'), 1);
});

test('comforting 老許 after S4 gets one reply, heard by both', () => {
  const game = gameAt(5);
  say(game, 'A', '老許，不是你的錯');
  assert.equal(heard(game, 'comfort'), 0, 'not before the case is solved');
  game.act('B', { type: 'side', sideId: 's4', value: '許守仁' });
  game.advance(20000);
  say(game, 'B', 'S4 跟老許沒關係吧');
  assert.equal(heard(game, 'comfort'), 0);
  say(game, 'A', '沒關係，不怪你');
  assert.equal(heard(game, 'comfort', 'A'), 1);
  assert.equal(heard(game, 'comfort', 'B'), 1);
  say(game, 'B', '老許別自責');
  assert.equal(heard(game, 'comfort'), 1);
});

test('沒關係 said to the partner is not taken as comfort for 老許', () => {
  const game = gameAt(5);
  game.act('B', { type: 'side', sideId: 's4', value: '許守仁' });
  game.advance(20000);
  say(game, 'B', '啊我打錯字');
  say(game, 'A', '沒關係');
  assert.equal(heard(game, 'comfort'), 0);
});

test('a bare 沒關係 or a question after a hint is not comfort for 老許', () => {
  const game = gameAt(5);
  game.act('B', { type: 'side', sideId: 's4', value: '許守仁' });
  game.advance(60000);
  game.act('A', { type: 'radio' });
  game.advance(5000);
  say(game, 'A', '沒關係，我們再對一次卡片');
  say(game, 'A', '老許，這不是你的錯嗎？');
  assert.equal(heard(game, 'comfort'), 0);
  say(game, 'A', '老許，沒關係啦');
  assert.equal(heard(game, 'comfort'), 1);
});

test('thanks typed right after a private ECHO reply is not answered by 老許', () => {
  const game = gameAt(4);
  game.act('B', { type: 'radio' });
  game.advance(5000);
  const offer = game.view('B').temptation;
  assert.ok(offer, 'ECHO has made B an offer');
  game.act('B', { type: 'temptation', id: offer.id, choice: 'accept' });
  game.advance(5000);
  say(game, 'B', '好，謝謝');
  assert.equal(heard(game, 'thanks', 'B'), 0);
});

test('calling 老許 while S4 is open and no hint is left gets no small talk', () => {
  const game = gameAt(5);
  const small = [...content.npc.radioIdle, ...content.npc.radioFinal];
  let calls = 0;
  while (!game.view('B').events.some((event) => content.npc.radioPaused.includes(event.text))) {
    assert.ok((calls += 1) < 60, 'the hints run out');
    game.act('B', { type: 'radio' });
    game.advance(120000);
  }
  assert.ok(!game.view('B').events.some((event) => small.includes(event.text)));
});
