const test = require('node:test');
const assert = require('node:assert/strict');
const content = require('../../game/content');
const { createTestGame } = require('../helpers/game');

const STEP = 'ch1.startup';
const testContent = structuredClone(content);
testContent.chapters[0].steps[1].switchboard = true;

function actSwitch(game, role, value) {
  return game.act(role, { type: 'switch', stepId: STEP, value });
}

function startStartup(game) {
  game.act('A', { type: 'submit', stepId: 'ch1.identity', value: 'ORPHEUS-17' });
}

function solveSwitchboard(game) {
  const values = ['AUX', 'CORE', 'EMERGENCY'].slice(game.state.switchboard.slot);
  for (const value of values) {
    assert.equal(actSwitch(game, 'A', value).status, 'waiting');
    const result = actSwitch(game, 'B', value);
    if (value === 'EMERGENCY') assert.equal(result.status, 'correct');
    else assert.equal(result.status, 'waiting');
  }
}

test('switchboard exposes role-safe progress and advances one slot at a time', () => {
  const game = createTestGame(testContent);
  startStartup(game);
  assert.deepEqual(game.view('A').step.switchboard, {
    slot: 0, total: 3, mine: false, partner: false, fault: null,
    resetMine: false, resetPartner: false, outcome: null
  });
  assert.equal(actSwitch(game, 'A', 'AUX').status, 'waiting');
  assert.deepEqual(game.view('A').step.switchboard, {
    slot: 0, total: 3, mine: true, partner: false, fault: null,
    resetMine: false, resetPartner: false, outcome: null
  });
  assert.deepEqual(game.view('B').step.switchboard, {
    slot: 0, total: 3, mine: false, partner: true, fault: null,
    resetMine: false, resetPartner: false, outcome: null
  });
  assert.equal(actSwitch(game, 'B', 'AUX').status, 'waiting');
  assert.equal(game.view('A').step.switchboard.slot, 1);
  assert.deepEqual(game.view('A').step.switchboard.outcome, { id: 1, ok: true, text: 'AUX 已由兩端確認（1/3）。' });
  solveSwitchboard(game);
  assert.equal(game.view('A').chapter.id, 'ch2');
});

test('mismatched switches reset only the current slot', () => {
  const game = createTestGame(testContent);
  startStartup(game);
  assert.equal(actSwitch(game, 'A', 'AUX').status, 'waiting');
  assert.equal(actSwitch(game, 'B', 'CORE').status, 'mismatch');
  assert.deepEqual(game.state.switchboard.pending, { A: null, B: null });
  assert.equal(game.state.switchboard.slot, 0);
  assert.equal(game.state.switchboard.fault, null);
});

test('a matching but out-of-order switch is rejected without advancing', () => {
  const game = createTestGame(testContent);
  startStartup(game);
  assert.equal(actSwitch(game, 'A', 'CORE').status, 'waiting');
  assert.equal(actSwitch(game, 'B', 'CORE').status, 'wrong');
  assert.equal(game.state.switchboard.slot, 0);
  assert.equal(actSwitch(game, 'A', 'AUX').status, 'waiting');
  assert.equal(actSwitch(game, 'B', 'AUX').status, 'waiting');
  assert.equal(game.state.switchboard.slot, 1);
});

test('early EMERGENCY faults the board and requires both resets', () => {
  const game = createTestGame(testContent);
  startStartup(game);
  assert.equal(actSwitch(game, 'A', 'EMERGENCY').status, 'waiting');
  assert.equal(actSwitch(game, 'B', 'EMERGENCY').status, 'fault');
  assert.equal(game.state.switchboard.fault, 'emergency-premature');
  assert.equal(game.view('A').step.switchboard.fault, 'emergency-premature');
  assert.equal(actSwitch(game, 'A', 'AUX').status, 'blocked');
  assert.equal(game.act('A', { type: 'submit', stepId: STEP, value: 'AUX CORE EMERGENCY' }).status, 'blocked');
  assert.equal(game.act('A', { type: 'resetSwitchboard' }).status, 'waiting');
  assert.equal(game.view('A').step.switchboard.resetMine, true);
  assert.equal(game.act('B', { type: 'resetSwitchboard' }).status, 'reset');
  assert.equal(game.state.switchboard.fault, null);
  solveSwitchboard(game);
  assert.equal(game.view('A').chapter.id, 'ch2');
});

test('legacy full sequence remains joint but cannot accept another order', () => {
  const game = createTestGame(testContent);
  startStartup(game);
  assert.equal(game.act('A', { type: 'submit', stepId: STEP, value: 'AUX CORE STOP' }).status, 'wrong');
  assert.match(game.act('A', { type: 'submit', stepId: STEP, value: 'AUX CORE STOP' }).message, /一個一個按/);

  const waiting = game.act('A', { type: 'submit', stepId: STEP, value: 'AUX CORE EMERGENCY' });
  assert.equal(waiting.status, 'waiting');
  assert.equal(game.view('B').step.joint.partner, true);
  assert.equal(game.act('B', { type: 'submit', stepId: STEP, value: 'AUX CORE EMERGENCY' }).status, 'correct');
  assert.equal(game.view('A').chapter.id, 'ch2');
});

test('reset outside a fault is harmless and switch is scoped to startup', () => {
  const game = createTestGame(testContent);
  assert.equal(game.act('A', { type: 'resetSwitchboard' }).status, 'stale');
  game.act('A', { type: 'submit', stepId: 'ch1.identity', value: 'ORPHEUS-17' });
  solveSwitchboard(game);
  assert.equal(game.act('A', { type: 'switch', value: 'AUX' }).status, 'stale');
});

test('mixed full and switch input has a two-person cancellation path', () => {
  const game = createTestGame(testContent);
  startStartup(game);
  assert.equal(game.act('A', { type: 'submit', stepId: STEP, value: 'AUX CORE EMERGENCY' }).status, 'waiting');
  assert.equal(actSwitch(game, 'B', 'AUX').status, 'blocked');
  assert.equal(game.act('A', { type: 'resetSwitchboard' }).status, 'waiting');
  assert.equal(actSwitch(game, 'B', 'AUX').status, 'blocked');
  assert.equal(game.act('B', { type: 'resetSwitchboard' }).status, 'reset');
  assert.ok(game.view('B').events.some((event) => event.kind === 'switch-reset-request'));
  solveSwitchboard(game);
  assert.equal(game.view('A').chapter.id, 'ch2');
});

test('a partial switch sequence can be jointly cancelled and restarted', () => {
  const game = createTestGame(testContent);
  startStartup(game);
  assert.equal(actSwitch(game, 'A', 'AUX').status, 'waiting');
  assert.equal(actSwitch(game, 'B', 'AUX').status, 'waiting');
  assert.equal(game.state.switchboard.slot, 1);
  assert.equal(game.act('A', { type: 'resetSwitchboard' }).status, 'waiting');
  assert.equal(game.act('B', { type: 'resetSwitchboard' }).status, 'reset');
  assert.equal(game.state.switchboard.slot, 0);
  solveSwitchboard(game);
  assert.equal(game.view('A').chapter.id, 'ch2');
});
