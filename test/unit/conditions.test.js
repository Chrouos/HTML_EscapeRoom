const test = require('node:test');
const assert = require('node:assert/strict');
const { evaluate, checkCondition } = require('../../game/conditions');

function makeState(overrides = {}) {
  return {
    chapter: 2,
    solved: { 'ch1.identity': { by: 'A' } },
    sides: { s2: { solved: true } },
    opened: { A: ['f.one'], B: [] },
    temptations: { a1: { state: 'accepted' }, b1: { state: 'pending' }, a2: { state: 'ignored' } },
    ...overrides
  };
}

test('basic conditions', () => {
  const ctx = { state: makeState(), role: 'A' };
  assert.equal(evaluate(undefined, ctx), true);
  assert.equal(evaluate({ always: true }, ctx), true);
  assert.equal(evaluate({ chapter: 2 }, ctx), true);
  assert.equal(evaluate({ chapter: 3 }, ctx), false);
  assert.equal(evaluate({ solved: 'ch1.identity' }, ctx), true);
  assert.equal(evaluate({ solved: 'ch1.startup' }, ctx), false);
  assert.equal(evaluate({ sideSolved: 's2' }, ctx), true);
  assert.equal(evaluate({ sideSolved: 's1' }, ctx), false);
});

test('opened is per role', () => {
  const state = makeState();
  assert.equal(evaluate({ opened: 'f.one' }, { state, role: 'A' }), true);
  assert.equal(evaluate({ opened: 'f.one' }, { state, role: 'B' }), false);
  assert.equal(evaluate({ opened: 'f.one' }, { state }), false);
});

test('temptation outcomes, including resolved', () => {
  const ctx = { state: makeState(), role: 'A' };
  assert.equal(evaluate({ temptation: 'a1', outcome: 'accepted' }, ctx), true);
  assert.equal(evaluate({ temptation: 'a1', outcome: 'refused' }, ctx), false);
  assert.equal(evaluate({ temptation: 'a1', outcome: 'resolved' }, ctx), true);
  assert.equal(evaluate({ temptation: 'a2', outcome: 'resolved' }, ctx), true);
  assert.equal(evaluate({ temptation: 'b1', outcome: 'resolved' }, ctx), false);
  assert.equal(evaluate({ temptation: 'b3', outcome: 'resolved' }, ctx), false);
});

test('all / any / not', () => {
  const ctx = { state: makeState(), role: 'A' };
  assert.equal(evaluate({ all: [{ chapter: 1 }, { sideSolved: 's2' }] }, ctx), true);
  assert.equal(evaluate({ all: [{ chapter: 1 }, { sideSolved: 's1' }] }, ctx), false);
  assert.equal(evaluate({ any: [{ chapter: 5 }, { sideSolved: 's2' }] }, ctx), true);
  assert.equal(evaluate({ not: { chapter: 5 } }, ctx), true);
  assert.throws(() => evaluate({ weird: 1 }, ctx), /Unknown condition/);
});

test('mirrorRestored tracks the persisted recovery state', () => {
  const state = makeState({ mirrorRecovery: { restored: false } });
  assert.equal(evaluate({ mirrorRestored: false }, { state }), true);
  assert.equal(evaluate({ mirrorRestored: true }, { state }), false);
  state.mirrorRecovery.restored = true;
  assert.equal(evaluate({ mirrorRestored: true }, { state }), true);
  const errors = [];
  checkCondition({ mirrorRestored: 'yes' }, { steps: new Set(), sides: new Set(), files: new Set(), temptations: new Set(), maxChapter: 7 }, 'mirror', errors);
  assert.deepEqual(errors, ['mirror: mirrorRestored must be a boolean']);
});

test('checkCondition reports unknown references', () => {
  const refs = { steps: new Set(['ch1.identity']), sides: new Set(['s1']), files: new Set(['f']), temptations: new Set(['a1']), maxChapter: 7 };
  const errors = [];
  checkCondition({ all: [{ solved: 'nope' }, { sideSolved: 's9' }, { opened: 'x' }, { temptation: 'a1', outcome: 'maybe' }, { chapter: 9 }] }, refs, 'here', errors);
  assert.equal(errors.length, 5);
  const clean = [];
  checkCondition({ any: [{ solved: 'ch1.identity' }, { not: { opened: 'f' } }] }, refs, 'here', clean);
  assert.deepEqual(clean, []);
});
