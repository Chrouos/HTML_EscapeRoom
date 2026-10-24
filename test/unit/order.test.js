// Players who solve fast must still read the story in authored order:
// chapter marker → onStart → (unlock → onSolve)* → onComplete → next marker.
const test = require('node:test');
const assert = require('node:assert/strict');
const fixture = require('../fixtures/content');
const { createTestGame, playToFinal } = require('../helpers/game');

const strip = (text) => String(text).replace(/^老許[：:]\s*/, '');
const textsOf = (lines) => (lines == null ? [] : [].concat(lines)).map((line) => strip(typeof line === 'string' ? line : line.text));

// Authored groups in order; each entry is a matcher for events of that group.
function authoredGroups(content, choice) {
  const groups = [{ name: 'join', texts: textsOf(content.npc.join) }];
  for (const chapter of content.chapters) {
    groups.push({ name: `${chapter.id} marker`, match: (event) => event.kind === 'chapter' && event.ref === chapter.id });
    groups.push({ name: `${chapter.id}.onStart`, texts: textsOf(chapter.onStart) });
    for (const step of chapter.steps) {
      groups.push({ name: `${step.id} unlock`, match: (event) => event.kind === 'unlock' && event.ref === step.id });
      groups.push({ name: `${step.id}.onSolve`, texts: [...textsOf(step.onSolve), ...textsOf(step.onSolveByChoice?.[choice])] });
    }
    groups.push({ name: `${chapter.id}.onComplete`, texts: textsOf(chapter.onComplete) });
  }
  groups.push({ name: 'finalOpen', texts: textsOf(content.npc.finalOpen) });
  groups.push({ name: 'ending', match: (event) => event.kind === 'ending' });
  return groups;
}

function groupIndexes(groups, event) {
  const text = strip(event.text);
  return groups
    .map((group, index) => ((group.match ? group.match(event) : group.texts.includes(text)) ? index : -1))
    .filter((index) => index >= 0);
}

function assertAuthoredOrder(content, events, choice, role) {
  const groups = authoredGroups(content, choice);
  let current = 0;
  for (const event of events) {
    const indexes = groupIndexes(groups, event);
    if (indexes.length === 0) continue; // nudges, whispers, file notices, chat…
    const next = indexes.find((index) => index >= current);
    assert.ok(next !== undefined,
      `${role}: "${event.text}" (${groups[indexes[0]].name}) arrived after ${groups[current].name}`);
    current = next;
  }
  assert.equal(groups[current].name, 'ending', `${role}: the log should end with the ending`);
}

function playFast(content) {
  const game = createTestGame(content);
  game.act('A', { type: 'chat', text: '你好？' });
  // stepDelayMs 0: every step (and both halves of joint steps) at the same instant.
  playToFinal(game, { evidence: 99, authorization: 'VERIFY', stepDelayMs: 0 });
  game.act('A', { type: 'final', choice: 'RESIST' });
  game.act('B', { type: 'final', choice: 'RESIST' });
  game.advance(10 * 60000);
  return game;
}

function checkGame(content) {
  const game = playFast(content);
  for (const role of ['A', 'B']) {
    const events = game.view(role).events;
    assertAuthoredOrder(content, events, 'VERIFY', role);

    // Side case lines never trail the ending.
    const endingIndex = events.findIndex((event) => event.kind === 'ending');
    const sideTexts = new Set(content.sides.flatMap((side) => textsOf(side.onSolve)));
    const late = events.slice(endingIndex + 1).filter((event) => sideTexts.has(strip(event.text)));
    assert.deepEqual(late.map((event) => event.text), [], `${role}: side lines after the ending`);

    // Seq order is time order.
    for (let i = 1; i < events.length; i += 1) assert.ok(events[i - 1].at <= events[i].at);
  }
}

test('fixture: solving everything at t+0 keeps the authored order', () => {
  checkGame(fixture);
});

test('real content: solving everything at t+0 keeps the authored order', () => {
  checkGame(require('../../game/content'));
});

test('chat sent later never appears before older story lines', () => {
  const game = createTestGame(fixture);
  game.act('A', { type: 'submit', stepId: 'ch1.identity', value: 'ORPHEUS-17' });
  game.act('B', { type: 'chat', text: 'CHAT-AFTER-SOLVE' });
  game.advance(60000);
  const texts = game.view('A').events.map((event) => event.text);
  assert.ok(texts.indexOf('身份確認完成。') < texts.indexOf('CHAT-AFTER-SOLVE'));
  assert.ok(texts.indexOf('第一章開始。') < texts.indexOf('CHAT-AFTER-SOLVE'));
});
