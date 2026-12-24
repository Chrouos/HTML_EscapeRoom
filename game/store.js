// In-memory rooms. Each room holds one engine state plus its subscribers.
// Every change goes through transact(), which bumps the revision and tells
// subscribers (the live socket hub) when something actually changed.

const crypto = require('node:crypto');
const { GameError } = require('./errors');

// How long a player may be without a socket or request before they count as gone.
const OFFLINE_AFTER_MS = 20000;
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
  if (typeof a !== 'string' || typeof b !== 'string') return false;
  const [left, right] = [Buffer.from(a), Buffer.from(b)];
  // Compare byte lengths: a cookie may hold multi-byte characters.
  return left.length === right.length && crypto.timingSafeEqual(left, right);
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
    if (!room) throw new GameError('ROOM_NOT_FOUND', `找不到房間 ${code}。請再核對一次房號。號碼沒錯的話，請對方重新建立連線。`, 404);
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
    rooms.set(code, {
      state, touchedAt: now(), listeners: new Set(),
      links: { A: { sockets: 0, seenAt: null }, B: { sockets: 0, seenAt: null } }
    });
    return { code, token, role: 'A' };
  }

  // Seat B again, for the browser that already took it.
  function heldSeat(code, joinKey) {
    const room = find(code);
    if (!room?.state.players.B || !sameToken(room.joinKey, joinKey)) return null;
    return { code, token: room.state.players.B.token, role: 'B' };
  }

  function joinRoom(code, joinKey = null) {
    const room = mustFind(code);
    const held = heldSeat(code, joinKey);
    if (held) return held;
    if (room.state.players.B) throw new GameError('ROOM_FULL', '房間已滿。', 409);
    const token = makeToken();
    room.state.players.B = { token };
    room.joinKey = joinKey;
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

  // Connection facts live beside the state, not in it: recording a visit must
  // not bump the revision, or two clients would wake each other forever.
  function seen(code, role) {
    mustFind(code).links[role].seenAt = now();
  }

  function connect(code, role) {
    const link = mustFind(code).links[role];
    link.sockets += 1;
    link.seenAt = now();
    return () => {
      link.sockets -= 1;
      link.seenAt = now();
    };
  }

  function isOnline({ sockets, seenAt }) {
    return sockets > 0 || seenAt == null || now() - seenAt <= OFFLINE_AFTER_MS;
  }

  // Runs fn(state) after a lazy tick. The revision only moves when the state
  // really changed, so re-reading a view never wakes the other client.
  function transact(code, fn = () => undefined) {
    const room = mustFind(code);
    room.touchedAt = now();
    const before = JSON.stringify(room.state);
    try {
      engine.tick(room.state);
      for (const role of ['A', 'B']) engine.setPresence(room.state, role, isOnline(room.links[role]));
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

  return { createRoom, joinRoom, heldSeat, hasRoom, isFull, roleFor, seen, connect, transact, getState, subscribe, sweep, rooms };
}

module.exports = { createStore, isRoomCode };
