// Live revision push over WebSocket (design §5 "Live").
//
//   ws://host/live?room=CODE   (cookie orpheus_<CODE> required)
//   server → client: { type: 'revision', revision }
//
// The client refetches the view whenever the revision changes. A 5 s interval
// ticks rooms that have sockets, so time-based events (nudges, power) are
// pushed even when nobody acts.

const { WebSocketServer } = require('ws');
const { isRoomCode } = require('../game/store');
const { parseCookieHeader, roomTokenCookieName } = require('../utils/cookies');

const LIVE_PATH = '/live';

function configuredOrigins() {
  return String(process.env.LIVE_ALLOWED_ORIGINS || '')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);
}

// Same-host requests are always fine (localhost vs 127.0.0.1 vs a LAN IP all
// work because we compare against the request's own Host header).
function originAllowed(request, extraOrigins) {
  const origin = request.headers.origin;
  if (!origin) return true; // non-browser clients; the cookie still gates access
  if (extraOrigins.includes(origin)) return true;
  try {
    return new URL(origin).host === request.headers.host;
  } catch {
    return false;
  }
}

function reject(socket, status, reason) {
  socket.on('error', () => {}); // the caller may already be gone
  socket.write(`HTTP/1.1 ${status} ${reason}\r\nConnection: close\r\nContent-Length: 0\r\n\r\n`);
  socket.destroy();
}

function attachLive({ server, store, allowedOrigins = configuredOrigins(), tickMs = 5000, pingMs = 25000 }) {
  const wss = new WebSocketServer({ noServer: true });
  const rooms = new Map(); // code → { sockets: Set, unsubscribe }

  function send(socket, revision) {
    if (socket.readyState === socket.OPEN) socket.send(JSON.stringify({ type: 'revision', revision }));
  }

  function join(code, socket) {
    let room = rooms.get(code);
    if (!room) {
      room = { sockets: new Set(), unsubscribe: null };
      room.unsubscribe = store.subscribe(code, (revision) => {
        for (const client of room.sockets) send(client, revision);
      });
      rooms.set(code, room);
    }
    room.sockets.add(socket);
  }

  function leave(code, socket) {
    const room = rooms.get(code);
    if (!room) return;
    room.sockets.delete(socket);
    if (room.sockets.size === 0) {
      room.unsubscribe();
      rooms.delete(code);
    }
  }

  // Outside Express nothing else catches a throw, and one uncaught error would
  // end the process and every room in it. Anyone can send an upgrade request.
  function onUpgrade(request, socket, head) {
    try {
      acceptUpgrade(request, socket, head);
    } catch {
      reject(socket, 400, 'Bad Request');
    }
  }

  function acceptUpgrade(request, socket, head) {
    const url = new URL(request.url, 'http://placeholder');
    if (url.pathname !== LIVE_PATH) return reject(socket, 404, 'Not Found');

    if (!originAllowed(request, allowedOrigins)) return reject(socket, 403, 'Forbidden');
    const code = url.searchParams.get('room') || '';
    if (!isRoomCode(code) || !store.hasRoom(code)) return reject(socket, 404, 'Not Found');
    const token = parseCookieHeader(request.headers.cookie)[roomTokenCookieName(code)];
    const role = store.roleFor(code, token);
    if (!role) return reject(socket, 401, 'Unauthorized');

    return wss.handleUpgrade(request, socket, head, (ws) => {
      ws.isAlive = true;
      ws.on('pong', () => { ws.isAlive = true; });
      ws.on('message', () => {}); // clients only listen
      const disconnect = store.connect(code, role);
      ws.on('close', () => {
        disconnect();
        leave(code, ws);
      });
      ws.on('error', () => leave(code, ws)); // 'close' always follows
      join(code, ws);
      send(ws, store.getState(code).revision); // hello: current revision
    });
  }

  server.on('upgrade', onUpgrade);

  const ticker = setInterval(() => {
    for (const [code] of rooms) {
      try {
        store.transact(code); // pushes through the subscription if anything fired
      } catch {
        // room expired; its sockets will close on their own
      }
    }
  }, tickMs);

  const pinger = setInterval(() => {
    for (const ws of wss.clients) {
      if (!ws.isAlive) {
        ws.terminate();
        continue;
      }
      ws.isAlive = false;
      ws.ping();
    }
  }, pingMs);

  ticker.unref();
  pinger.unref();

  async function close() {
    clearInterval(ticker);
    clearInterval(pinger);
    server.off('upgrade', onUpgrade);
    for (const ws of wss.clients) ws.terminate();
    for (const room of rooms.values()) room.unsubscribe();
    rooms.clear();
    await new Promise((resolve) => wss.close(() => resolve()));
  }

  return { close, rooms };
}

module.exports = { attachLive, originAllowed };
