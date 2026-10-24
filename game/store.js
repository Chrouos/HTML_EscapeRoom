// In-memory rooms. Each room holds one engine state plus its subscribers.
// Every change goes through transact(), which bumps the revision and tells
// subscribers (the live socket hub) when something actually changed.

const crypto = require('node:crypto');
const { GameError } = require('./errors');

const SIX_HOURS = 6 * 60 * 60 * 1000;
const ROOM_CODE = /^\d{6}$/;

function isRoomCode(code) {
  return typeof code === 'string' && ROOM_CODE.test(code);
}

function randomCode() {
  return String(crypto.randomInt(100000, 1000000));
}

function randomToken() {
  return crypto.randomBytes(24).toString('base64url');
}

function sameToken(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false;
  return crypto.timingSafeEqual(Buffer.from(a), Buffer.from(b));
}

function createStore({ engine, now = Date.now, ttlMs = SIX_HOURS, makeCode = randomCode, makeToken = randomToken }) {
  const rooms = new Map();

  function sweep() {
    const cutoff = now() - ttlMs;
    for (const [code, room] of rooms) {
      if (room.touchedAt < cutoff) rooms.delete(code);
    }
  }

  function find(code) {
    const room = rooms.get(code);
    if (!room) return null;
    if (room.touchedAt < now() - ttlMs) {
      rooms.delete(code);
      return null;
    }
    return room;
  }

  function mustFind(code) {
    const room = find(code);
    if (!room) throw new GameError('ROOM_NOT_FOUND', `找不到房間 ${code}，可能已過期。`, 404);
    return room;
  }

  function bump(room) {
    room.state.revision += 1;
    for (const listener of room.listeners) listener(room.state.revision);
  }

  function createRoom() {
    sweep();
    let code = makeCode();
    while (rooms.has(code)) code = makeCode();
    const token = makeToken();
    const state = engine.createGame(code);
    state.players.A = { token };
    rooms.set(code, { state, touchedAt: now(), listeners: new Set() });
    return { code, token, role: 'A' };
  }

  function joinRoom(code) {
    const room = mustFind(code);
    if (room.state.players.B) throw new GameError('ROOM_FULL', '房間已滿。', 409);
    const token = makeToken();
    room.state.players.B = { token };
    room.touchedAt = now();
    engine.start(room.state);
    bump(room);
    return { code, token, role: 'B' };
  }

  function hasRoom(code) {
    return Boolean(find(code));
  }

  function isFull(code) {
    return Boolean(find(code)?.state.players.B);
  }

  function roleFor(code, token) {
    const room = find(code);
    if (!room || !token) return null;
    for (const role of ['A', 'B']) {
      if (sameToken(room.state.players[role]?.token, token)) return role;
    }
    return null;
  }

  // Runs fn(state) after a lazy tick. The revision only moves when the state
  // really changed, so re-reading a view never wakes the other client.
  function transact(code, fn = () => undefined) {
    const room = mustFind(code);
    room.touchedAt = now();
    const before = JSON.stringify(room.state);
    try {
      engine.tick(room.state);
      return fn(room.state);
    } finally {
      if (JSON.stringify(room.state) !== before) bump(room);
    }
  }

  function getState(code) {
    return mustFind(code).state;
  }

  function subscribe(code, listener) {
    const room = mustFind(code);
    room.listeners.add(listener);
    return () => room.listeners.delete(listener);
  }

  return { createRoom, joinRoom, hasRoom, isFull, roleFor, transact, getState, subscribe, sweep, rooms };
}

module.exports = { createStore, isRoomCode };
