const test = require('node:test');
const assert = require('node:assert/strict');
const content = require('../fixtures/content');
const { createTestGame, playEnding, playToFinal } = require('../helpers/game');

const ENDING_IDS = ['comply', 'split', 'truth', 'resist', 'containment'];

// Only player-callable actions are used here: engine.act() with the seven
// action types. No debug ops, no state poking.
const PLAYER_ACTIONS = new Set(['submit', 'side', 'open', 'chat', 'radio', 'temptation', 'final']);

function guardActions(game) {
  const act = game.engine.act;
  game.engine.act = (state, role, action) => {
    assert.ok(PLAYER_ACTIONS.has(action.type), `non-player action ${action.type}`);
    return act(state, role, action);
  };
}

for (const id of ENDING_IDS) {
  test(`ending "${id}" is reachable with player actions only`, () => {
    const game = createTestGame(content);
    guardActions(game);
    const views = playEnding(game, id);
    for (const role of ['A', 'B']) {
      assert.equal(views[role].phase, 'ending');
      assert.equal(views[role].ending.id, id);
      assert.equal(views[role].ending.title, content.endings[id].title);
      assert.ok(views[role].ending.lines.length >= 2);
    }
  });
}

test('split ending text depends on who complied and on accepted a3', () => {
  const game = createTestGame(content);
  playToFinal(game, { evidence: 0, temptations: { a3: 'accept' } });
  game.act('A', { type: 'final', choice: 'RESIST' });
  game.act('B', { type: 'final', choice: 'COMPLY' });
  const { lines } = game.view('A').ending;
  assert.ok(lines.includes('周岑讓 ECHO 接手。'));
  assert.ok(!lines.includes('林澄讓 ECHO 接手。'));
  assert.ok(lines.includes('單人撤離路徑已經開好。'));
});

test('resolution order: TRUTH + RESIST with full evidence is resist; TRUTH needs all evidence', () => {
  const game = createTestGame(content);
  playToFinal(game, { evidence: 99 });
  game.act('A', { type: 'final', choice: 'TRUTH' });
  game.act('B', { type: 'final', choice: 'RESIST' });
  assert.equal(game.view('A').ending.id, 'resist');

  const poor = createTestGame(content);
  playToFinal(poor, { evidence: 3 });
  const truth = poor.view('A').final.options.find((option) => option.id === 'TRUTH');
  assert.equal(truth.available, false);
  assert.match(truth.reason, /3\/4/);
  const result = poor.act('A', { type: 'final', choice: 'TRUTH' });
  assert.equal(result.status, 'unavailable');
  assert.equal(poor.view('A').final.mine, null);
});

test('the partner never sees my final choice before the ending', () => {
  const game = createTestGame(content);
  playToFinal(game, { evidence: 2 });
  const result = game.act('A', { type: 'final', choice: 'COMPLY' });
  assert.equal(result.status, 'waiting');
  const viewB = game.view('B');
  assert.equal(viewB.final.partnerChosen, true);
  assert.equal(viewB.final.mine, null);
  assert.ok(!JSON.stringify(viewB.events).includes('COMPLY'));
  assert.equal(viewB.ending, null);
  // A can still change their mind before B chooses.
  game.act('A', { type: 'final', choice: 'RESIST' });
  game.act('B', { type: 'final', choice: 'RESIST' });
  assert.equal(game.view('B').ending.id, 'resist');
});

test('debrief: evidence, authorization, my choices and the partner secrets', () => {
  const game = createTestGame(content);
  playToFinal(game, { evidence: 2, authorization: 'FOLLOW', temptations: { a1: 'accept', b1: 'refuse' } });
  game.act('A', { type: 'final', choice: 'RESIST' });
  game.act('B', { type: 'final', choice: 'RESIST' });
  const debriefA = game.view('A').ending.debrief;
  const debriefB = game.view('B').ending.debrief;

  assert.equal(debriefA.evidence.length, 2);
  assert.deepEqual(debriefA.authorization, { A: 'FOLLOW', B: 'FOLLOW' });
  assert.deepEqual(debriefA.finalChoices, { A: 'RESIST', B: 'RESIST' });
  assert.ok(debriefA.durationMs > 0);

  const mine = Object.fromEntries(debriefA.myChoices.map((entry) => [entry.id, entry.outcome]));
  assert.equal(mine.a1, 'accepted');
  assert.deepEqual(debriefA.partnerSecrets.map((entry) => entry.id).sort(), ['b1', 'b3']);
  assert.equal(debriefA.partnerSecrets.find((entry) => entry.id === 'b1').text, '周岑拒絕了（b1）。');
  assert.deepEqual(debriefB.partnerSecrets, debriefA.myChoices);
});

function stringValues(value, out = []) {
  if (typeof value === 'string') out.push(value);
  else if (Array.isArray(value)) value.forEach((item) => stringValues(item, out));
  else if (value && typeof value === 'object') Object.values(value).forEach((item) => stringValues(item, out));
  return out;
}

test('ending views carry only authored text, never id-like English strings', () => {
  for (const id of ENDING_IDS) {
    const game = createTestGame(content);
    const views = playEnding(game, id, { temptations: { a1: 'accept', b3: 'refuse' } });
    for (const role of ['A', 'B']) {
      for (const text of stringValues(views[role].ending)) {
        assert.doesNotMatch(text, /[a-z][A-Z]\w+/, `id-like string in ${id} ending: ${text}`);
        assert.doesNotMatch(text, /undefined|null|\[object/, `placeholder in ${id} ending: ${text}`);
      }
    }
  }
});
