const test = require('node:test');
const assert = require('node:assert/strict');
const content = require('../../game/content');
const { createTestGame } = require('../helpers/game');

function atChapter3() {
  const game = createTestGame(content);
  game.engine.debug(game.state, { op: 'jump', chapter: 3 });
  return game;
}

test('chapter 3 exposes both investigations and accepts either order', () => {
  const game = atChapter3();
  const initial = game.view('A');
  assert.equal(initial.chapter.id, 'ch3');
  assert.equal(initial.step.id, 'ch3.timeline');
  assert.deepEqual(initial.parallelSteps.map((step) => step.id), ['ch3.timeline', 'ch3.record']);
  assert.deepEqual(Object.keys(initial.parallelSteps[0]).sort(), [
    'attempts', 'choices', 'format', 'id', 'joint', 'kind', 'mode', 'prompt', 'seal', 'switchboard', 'title'
  ]);
  assert.equal(Object.prototype.hasOwnProperty.call(initial.parallelSteps[0], 'answers'), false);

  const first = game.act('B', {
    type: 'submit', stepId: 'ch3.record', value: '2038-04-17'
  });
  assert.equal(first.status, 'correct');
  assert.equal(game.view('A').chapter.id, 'ch3');
  assert.equal(game.view('A').step.id, 'ch3.timeline');
  assert.deepEqual(game.view('A').parallelSteps.map((step) => step.id), ['ch3.timeline']);
  assert.equal(game.state.temptations.a2?.state, undefined, 'A2 waits for the timeline result');

  const second = game.act('A', {
    type: 'submit', stepId: 'ch3.timeline', value: 'BETA ALPHA GAMMA'
  });
  assert.equal(second.status, 'correct');
  game.advance(3000);
  const recordFirstLines = game.engine.view(game.state, 'A').events.map((event) => event.text);
  assert.ok(recordFirstLines.some((text) => text.includes('日期你們已經先核過')));
  assert.ok(!recordFirstLines.some((text) => text.includes('日期的話')));
  assert.equal(game.view('A').chapter.id, 'ch4');
  assert.equal(game.state.temptations.a2.state, 'pending', 'A2 triggers exactly after timeline completion');

  assert.equal(game.act('B', {
    type: 'submit', stepId: 'ch3.record', value: '2038-04-17'
  }).status, 'stale');
});

test('timeline-first keeps its original follow-up about checking the date', () => {
  const game = atChapter3();
  assert.equal(game.act('A', {
    type: 'submit', stepId: 'ch3.timeline', value: 'BETA ALPHA GAMMA'
  }).status, 'correct');
  game.advance(3000);
  const timelineFirstLines = game.engine.view(game.state, 'A').events.map((event) => event.text);
  assert.ok(timelineFirstLines.some((text) => text.includes('日期的話')));
  assert.ok(!timelineFirstLines.some((text) => text.includes('日期你們已經先核過')));
  assert.equal(game.act('B', {
    type: 'submit', stepId: 'ch3.record', value: '2038-04-17'
  }).status, 'correct');
  assert.equal(game.view('A').chapter.id, 'ch4');
});

test('a parallel action cannot skip another chapter or reopen a solved step', () => {
  const game = atChapter3();
  assert.equal(game.act('A', {
    type: 'submit', stepId: 'ch4.credential', value: 'LANTERN-042'
  }).status, 'stale');
  assert.equal(game.act('A', {
    type: 'submit', stepId: 'ch3.record', value: '2038-04-17'
  }).status, 'correct');
  assert.equal(game.act('B', {
    type: 'submit', stepId: 'ch3.record', value: '2038-04-17'
  }).status, 'stale');
  assert.equal(game.view('A').step.id, 'ch3.timeline');
});

test('radio can target either active investigation without revealing an answer', () => {
  const game = atChapter3();
  const result = game.act('A', { type: 'radio', target: 'ch3.record' });
  assert.equal(result.status, 'hint');
  game.advance(1000);
  const hints = game.view('A').events.filter(event => event.ref === 'ch3.record' && event.speaker === 'RADIO');
  assert.ok(hints.some(event => event.text.includes('/private/observation_sheet_17.txt')));
  assert.ok(hints.every(event => !event.text.includes('2038-04-17')));
  assert.equal(game.state.hintTier['ch3.timeline'] || 0, 0);
});

test('parallel idle nudges take turns and each investigation receives its own prompt', () => {
  const game = atChapter3();
  game.advance(150000);
  // Only one parallel prompt is emitted at the threshold; the next room tick
  // takes the other active investigation instead of flooding both at once.
  const firstTier = game.engine.view(game.state, 'A').events.filter((event) => event.kind === 'npc'
    && /標籤跟保存規定|紙本觀測表/.test(event.text));
  assert.equal(firstTier.length, 1);
  game.advance(5000);
  const bothFirstTier = game.engine.view(game.state, 'A').events.filter((event) => event.kind === 'npc'
    && /標籤跟保存規定|紙本觀測表/.test(event.text));
  assert.equal(bothFirstTier.length, 2);
  assert.notEqual(bothFirstTier[0].at, bothFirstTier[1].at);

  // Solving one branch restarts the shared idle clock for the remaining
  // branch, rather than immediately dumping its second-tier prompt. Its first
  // tier is retained if it was already delivered before the solve.
  game.act('A', { type: 'submit', stepId: 'ch3.timeline', value: 'BETA ALPHA GAMMA' });
  const beforeSecondTier = game.engine.view(game.state, 'A').events.filter((event) => /那張有我章的紙/.test(event.text));
  assert.equal(beforeSecondTier.length, 0);
  game.advance(300000);
  const secondTier = game.engine.view(game.state, 'A').events.filter((event) => /那張有我章的紙/.test(event.text));
  assert.equal(secondTier.length, 1);
});
