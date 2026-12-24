const test = require('node:test');
const assert = require('node:assert/strict');
const content = require('../../game/content');
const { createTestGame } = require('../helpers/game');

function reachProof(game, choice = 'FOLLOW') {
  game.engine.debug(game.state, { op: 'jump', chapter: 5, choice });
  assert.equal(game.view('A').step.id, 'ch5.fragments');
  const result = game.act('A', { type: 'submit', stepId: 'ch5.fragments', value: '2 4 1 3' });
  assert.equal(game.view('A').step.id, 'ch5.proof');
  return result;
}

function finishProof(game, value = '2038-04-18') {
  assert.equal(game.act('A', { type: 'submit', stepId: 'ch5.proof', value }).status, 'waiting');
  return game.act('B', { type: 'submit', stepId: 'ch5.proof', value });
}

test('FOLLOW supplies the date shortcut but records an auto audit without sources', () => {
  const game = createTestGame(content);
  game.engine.debug(game.state, { op: 'jump', chapter: 5, choice: 'FOLLOW' });
  game.advance(30000);
  assert.ok(!game.view('A').events.some(event => /校驗日期是 2038-04-18/.test(event.text)), 'shortcut waits until the fragments are solved');
  const result = game.act('A', { type: 'submit', stepId: 'ch5.fragments', value: '2 4 1 3' });
  assert.match(result.message, /校驗日期 ECHO 會在對講機報給你們/);
  game.advance(12000);
  assert.ok(game.view('A').events.some(event => event.text.includes('2038-04-18')));
  assert.equal(finishProof(game).status, 'correct');
  assert.deepEqual(game.view('A').authorizationAudit, {
    mode: 'FOLLOW', status: 'auto', recoveredFromAuto: false, truthReady: false
  });
  for (const role of ['A', 'B']) {
    assert.ok(game.view(role).events.some(event => /checksum_paper\.txt.*current_version_diff\.txt/.test(event.text)));
  }
  assert.equal(game.engine.model.finalOptions(game.state, 'A').find(option => option.id === 'TRUTH').available, false);
});

test('FOLLOW becomes manual if both sources were opened first', () => {
  const game = createTestGame(content);
  reachProof(game, 'FOLLOW');
  game.act('A', { type: 'open', fileId: 'main.a.checksum' });
  game.act('B', { type: 'open', fileId: 'main.b.current_version' });
  assert.equal(finishProof(game).status, 'correct');
  assert.equal(game.view('A').authorizationAudit.status, 'manual');
  assert.equal(game.view('A').authorizationAudit.recoveredFromAuto, false);
});

test('VERIFY blocks the proof until both source files have been opened', () => {
  const game = createTestGame(content);
  const result = reachProof(game, 'VERIFY');
  assert.doesNotMatch(result.message, /捷徑/);
  assert.equal(game.view('A').authorizationAudit.status, 'pending');
  const blocked = game.act('A', { type: 'submit', stepId: 'ch5.proof', value: '2038-04-18' });
  assert.equal(blocked.status, 'blocked');
  assert.match(blocked.message, /你還沒看 \/private\/checksum_paper\.txt/);
  game.act('A', { type: 'open', fileId: 'main.a.checksum' });
  assert.match(game.act('A', { type: 'submit', stepId: 'ch5.proof', value: '2038-04-18' }).message,
    /對方還沒看 \/private\/current_version_diff\.txt/);
  game.act('B', { type: 'open', fileId: 'main.b.current_version' });
  assert.ok(!game.view('A').events.some(event => /校驗日期是 2038-04-18/.test(event.text)), 'VERIFY does not receive the shortcut');
  assert.equal(game.view('A').authorizationAudit.status, 'pending');
  assert.equal(finishProof(game).status, 'correct');
  assert.equal(game.view('A').authorizationAudit.status, 'manual');
});

test('an auto audit can be repaired after proof and unlocks TRUTH', () => {
  const game = createTestGame(content);
  reachProof(game, 'FOLLOW');
  finishProof(game);
  assert.equal(game.view('A').authorizationAudit.status, 'auto');
  game.act('A', { type: 'open', fileId: 'main.a.checksum' });
  assert.equal('sources' in game.view('B').authorizationAudit, false);
  game.act('B', { type: 'open', fileId: 'main.b.current_version' });
  assert.equal(game.view('A').authorizationAudit.status, 'manual');
  assert.equal(game.view('A').authorizationAudit.recoveredFromAuto, true);
  game.engine.debug(game.state, { op: 'evidence', count: 4 });
  game.state.chapter = 7;
  assert.equal(game.engine.model.finalOptions(game.state, 'A').find(option => option.id === 'TRUTH').available, true);
});

test('old rooms without authorization audit remain compatible', () => {
  const game = createTestGame(content);
  delete game.state.authorizationAudit;
  assert.equal(game.view('A').authorizationAudit.status, 'none');
  assert.doesNotThrow(() => game.engine.debug(game.state, { op: 'jump', chapter: 6 }));
});

test('late file opens cannot rewrite the source record after the ending', () => {
  const game = createTestGame(content);
  reachProof(game, 'FOLLOW');
  finishProof(game);
  game.state.ending = { id: 'comply', at: game.clock.now() };
  game.act('A', { type: 'open', fileId: 'main.a.checksum' });
  game.act('B', { type: 'open', fileId: 'main.b.current_version' });
  assert.equal(game.view('A').ending.debrief.authorizationAudit.status, 'auto');
  assert.equal(game.view('A').ending.debrief.authorizationAudit.recoveredFromAuto, false);
});

test('debug jumps simulate the source check before crossing Chapter 5', () => {
  const game = createTestGame(content);
  game.engine.debug(game.state, { op: 'jump', chapter: 6, choice: 'FOLLOW' });
  assert.equal(game.state.authorizationAudit.status, 'manual');
  assert.equal(game.state.authorizationAudit.recoveredFromAuto, false);
  assert.ok(game.state.opened.A.includes('main.a.checksum'));
  assert.ok(game.state.opened.B.includes('main.b.current_version'));
});

test('source-audit gating is disabled when a fixture lacks either source file', () => {
  const fixture = structuredClone(content);
  fixture.files = fixture.files.filter(file => file.id !== 'main.b.current_version');
  const game = createTestGame(fixture);
  game.engine.debug(game.state, { op: 'jump', chapter: 5, choice: 'VERIFY' });
  assert.equal(game.view('A').step.id, 'ch5.fragments');
  game.act('A', { type: 'submit', stepId: 'ch5.fragments', value: '2 4 1 3' });
  assert.equal(finishProof(game).status, 'correct');
  assert.equal(game.view('A').authorizationAudit.truthReady, true);
});
