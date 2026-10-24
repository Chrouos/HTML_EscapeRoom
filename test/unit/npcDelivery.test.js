const test = require('node:test');
const assert = require('node:assert/strict');
const content = require('../fixtures/content');
const { createEngine } = require('../../game/engine');
const { createStore } = require('../../game/store');
const { createClock } = require('../helpers/testServer');
const { createTestGame, playToFinal } = require('../helpers/game');
const { collectAuthoredLines, runDeliveryScripts } = require('../helpers/delivery');

test('every authored NPC line reaches the view of its audience', () => {
  const seen = runDeliveryScripts(content);
  const missing = [];
  const lines = collectAuthoredLines(content);
  assert.ok(lines.length > 40, `only ${lines.length} authored lines found`);
  for (const line of lines) {
    for (const role of line.roles) {
      if (!seen[role].has(line.text)) missing.push(`${role} never saw ${line.where}: ${line.text}`);
    }
  }
  assert.deepEqual(missing, []);
});

test('the join sequence (and ECHO intro) is delivered exactly once per room', () => {
  const clock = createClock();
  const engine = createEngine(content, { now: clock.now });
  const store = createStore({ engine, now: clock.now });
  const { code } = store.createRoom();
  store.joinRoom(code);
  assert.throws(() => store.joinRoom(code), { code: 'ROOM_FULL' });

  // Refreshes, re-reads, ticks and a second start() call must not repeat it.
  for (let i = 0; i < 20; i += 1) {
    clock.advance(5000);
    store.transact(code);
    engine.start(store.getState(code));
    engine.view(store.getState(code), 'A');
  }
  for (const role of ['A', 'B']) {
    const view = engine.view(store.getState(code), role);
    for (const line of content.npc.join) {
      const count = view.events.filter((event) => event.text === line.text).length;
      assert.equal(count, 1, `${role} saw "${line.text}" ${count} times`);
    }
  }
});

test('re-reading views never changes the revision', () => {
  const clock = createClock();
  const engine = createEngine(content, { now: clock.now });
  const store = createStore({ engine, now: clock.now });
  const { code } = store.createRoom();
  store.joinRoom(code);
  store.transact(code);
  const revision = store.getState(code).revision;
  for (let i = 0; i < 5; i += 1) store.transact(code);
  assert.equal(store.getState(code).revision, revision);
});

test('a game played to the end stays consistent when replayed with refuse choices', () => {
  const game = createTestGame(content);
  const temptations = Object.fromEntries(content.temptations.map((entry) => [entry.id, 'refuse']));
  playToFinal(game, { temptations, authorization: 'FOLLOW' });
  assert.equal(game.view('A').phase, 'final');
  assert.ok(Object.values(game.state.temptations).every((record) => record.state !== 'pending'));
});
