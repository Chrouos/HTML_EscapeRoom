// Page routes (design §5 "Pages"). Templates are owned by the frontend:
//   index → { error: string|null, prefillCode: string|null }
//   room  → { code, role: 'A'|'B'|null, needsJoin: boolean }

const express = require('express');
const { isRoomCode } = require('../game/store');
const { readRoomToken, setRoomToken, readJoinKey, ensureJoinKey } = require('../utils/cookies');

function renderIndex(response, status, error, prefillCode = null) {
  ensureJoinKey(response.req, response); // the player may join from this page
  response.status(status).render('index', { error, prefillCode });
}

function notFoundMessage(code) {
  return `找不到房間 ${code}。請再核對一次房號。號碼沒錯的話，請對方重新建立連線。`;
}

function createPageRoutes({ store }) {
  const router = express.Router();

  router.get('/', (request, response) => {
    const { code } = request.query;
    renderIndex(response, 200, null, isRoomCode(code) ? code : null);
  });

  router.post('/rooms', (request, response) => {
    const { code, token } = store.createRoom();
    setRoomToken(response, code, token);
    response.redirect(303, `/rooms/${code}`);
  });

  router.post('/rooms/join', (request, response) => {
    const typed = request.body?.roomCode;
    const code = (typeof typed === 'string' ? typed : '').normalize('NFKC').replace(/\s+/g, '');
    if (!isRoomCode(code)) return renderIndex(response, 400, '房號是 6 位數字。', code.slice(0, 6) || null);
    if (!store.hasRoom(code)) return renderIndex(response, 404, notFoundMessage(code), code);

    // Already holding a seat in this room (e.g. a double submit): just go in.
    if (store.roleFor(code, readRoomToken(request, code))) return response.redirect(303, `/rooms/${code}`);
    const joinKey = readJoinKey(request);
    // Without cookies this browser could never prove it holds the seat, and
    // nobody else could take it either.
    if (!joinKey) {
      return renderIndex(response, 400, '瀏覽器沒有帶上 cookie。請允許 cookie，再試一次。', code);
    }
    if (store.isFull(code) && !store.heldSeat(code, joinKey)) return renderIndex(response, 409, '房間已滿。');

    const { token } = store.joinRoom(code, joinKey);
    setRoomToken(response, code, token);
    return response.redirect(303, `/rooms/${code}`);
  });

  router.get('/rooms/:code', (request, response) => {
    const { code } = request.params;
    if (!isRoomCode(code) || !store.hasRoom(code)) return renderIndex(response, 404, notFoundMessage(code));

    let role = store.roleFor(code, readRoomToken(request, code));
    const held = role ? null : store.heldSeat(code, readJoinKey(request));
    if (held) {
      setRoomToken(response, code, held.token);
      role = held.role;
    }
    if (!role && store.isFull(code)) return renderIndex(response, 409, '房間已滿。');
    if (!role) ensureJoinKey(request, response);
    return response.render('room', { code, role, needsJoin: !role });
  });

  return router;
}

module.exports = { createPageRoutes };
