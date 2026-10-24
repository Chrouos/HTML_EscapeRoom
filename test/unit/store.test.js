const test = require('node:test');
const assert = require('node:assert/strict');
const content = require('../fixtures/content');
const { createEngine } = require('../../game/engine');
const { createStore, isRoomCode } = require('../../game/store');
const { createClock } = require('../helpers/testServer');

function setup(options = {}) {
  const clock = createClock();
  const engine = createEngine(content, { now: clock.now });
  const store = createStore({ engine, now: clock.now, ...options });
  return { clock, engine, store };
}

test('create gives a 6-digit code and a token for A', () => {
  const { store } = setup();
  const room = store.createRoom();
  assert.ok(isRoomCode(room.code));
  assert.equal(room.role, 'A');
  assert.ok(room.token.length >= 24);
  assert.equal(store.roleFor(room.code, room.token), 'A');
  assert.equal(store.roleFor(room.code, 'nope'), null);
  assert.equal(store.getState(room.code).startedAt, null);
});

test('B joining starts the game; a third player gets ROOM_FULL', () => {
  const { store, clock } = setup();
  const { code } = store.createRoom();
  clock.advance(1000);
  const b = store.joinRoom(code);
  assert.equal(b.role, 'B');
  assert.equal(store.roleFor(code, b.token), 'B');
  assert.equal(store.getState(code).startedAt, clock.now());
  assert.throws(() => store.joinRoom(code), { code: 'ROOM_FULL', status: 409 });
  assert.throws(() => store.joinRoom('999999'), { code: 'ROOM_NOT_FOUND', status: 404 });
});

test('codes never collide', () => {
  const codes = ['111111', '111111', '222222'];
  const { store } = setup({ makeCode: () => codes.shift() });
  assert.equal(store.createRoom().code, '111111');
  assert.equal(store.createRoom().code, '222222');
});

test('transact bumps the revision and notifies only on change', () => {
  const { store } = setup();
  const { code } = store.createRoom();
  const seen = [];
  const unsubscribe = store.subscribe(code, (revision) => seen.push(revision));
  store.joinRoom(code);
  store.transact(code);
  store.transact(code, (state) => { state.events.length; });
  assert.deepEqual(seen, [1]);
  store.transact(code, (state) => { state.firedReactions.push('x'); });
  assert.deepEqual(seen, [1, 2]);
  unsubscribe();
  store.transact(code, (state) => { state.firedReactions.push('y'); });
  assert.deepEqual(seen, [1, 2]);
  assert.equal(store.getState(code).revision, 3);
});

test('a throwing action still commits what the lazy tick changed', () => {
  const { store, clock } = setup();
  const { code } = store.createRoom();
  store.joinRoom(code);
  const before = store.getState(code).revision;
  clock.advance(16 * 60000); // crosses the 45-minute power mark
  assert.throws(() => store.transact(code, () => { throw new Error('boom'); }), /boom/);
  assert.equal(store.getState(code).revision, before + 1);
});

test('rooms expire after 6 hours without activity', () => {
  const { store, clock } = setup();
  const { code } = store.createRoom();
  clock.advance(5 * 60 * 60 * 1000);
  assert.ok(store.hasRoom(code));
  store.transact(code);
  clock.advance(5 * 60 * 60 * 1000);
  assert.ok(store.hasRoom(code), 'activity resets the TTL');
  clock.advance(6 * 60 * 60 * 1000 + 1);
  assert.equal(store.hasRoom(code), false);
  assert.throws(() => store.transact(code), { code: 'ROOM_NOT_FOUND' });
});
