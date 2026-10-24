// JSON API (design §5 "View" and "Actions").
//   GET  /api/rooms/:code/view    → view
//   POST /api/rooms/:code/action  → { ok, result: { status, message }, view }
//   POST /api/rooms/:code/debug   → only when ORPHEUS_DEBUG=1
// Errors: { ok: false, code, message } with a 4xx status.

const express = require('express');
const { isRoomCode } = require('../game/store');
const { readRoomToken } = require('../utils/cookies');

function sendError(response, status, code, message) {
  return response.status(status).json({ ok: false, code, message });
}

function createApiRoutes({ store, engine }) {
  const router = express.Router();

  // Resolves the player from the room cookie; sets request.player = { code, role }.
  function authenticate(request, response, next) {
    const { code } = request.params;
    if (!isRoomCode(code) || !store.hasRoom(code)) {
      return sendError(response, 404, 'ROOM_NOT_FOUND', `找不到房間 ${code}，可能已過期。`);
    }
    const role = store.roleFor(code, readRoomToken(request, code));
    if (!role) return sendError(response, 401, 'UNAUTHORIZED', '這台終端沒有加入這個房間。');
    request.player = { code, role };
    return next();
  }

  function debugEnabled(request, response, next) {
    if (process.env.ORPHEUS_DEBUG !== '1') return sendError(response, 404, 'NOT_FOUND', 'Not found');
    return next();
  }

  function viewFor({ code, role }) {
    return engine.view(store.getState(code), role);
  }

  router.get('/rooms/:code/view', authenticate, (request, response) => {
    store.transact(request.player.code);
    response.set('Cache-Control', 'no-store');
    response.json(viewFor(request.player));
  });

  router.post('/rooms/:code/action', authenticate, (request, response) => {
    const { code, role } = request.player;
    const action = request.body && typeof request.body === 'object' ? request.body : {};
    const result = store.transact(code, (state) => engine.act(state, role, action));
    response.json({ ok: true, result, view: viewFor(request.player) });
  });

  router.post('/rooms/:code/debug', debugEnabled, authenticate, (request, response) => {
    const result = store.transact(request.player.code, (state) => engine.debug(state, request.body || {}));
    response.json({ ok: true, result, view: viewFor(request.player) });
  });

  return router;
}

module.exports = { createApiRoutes };
