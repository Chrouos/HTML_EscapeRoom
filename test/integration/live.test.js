const test = require('node:test');
const assert = require('node:assert/strict');
const WebSocket = require('ws');
const { startTestServer } = require('../helpers/testServer');
const { CookieJar } = require('../helpers/cookieJar');

let server;
test.before(async () => { server = await startTestServer({ liveOptions: { tickMs: 50 } }); });
test.after(async () => { await server.close(); });

const url = (path) => `${server.baseUrl}${path}`;

async function startedRoom() {
  const a = new CookieJar();
  const created = await a.fetch(url('/rooms'), { method: 'POST' });
  const code = created.headers.get('location').split('/').pop();
  const b = new CookieJar();
  await b.fetch(url('/rooms/join'), {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: `roomCode=${code}`
  });
  return { a, b, code };
}

// Opens a socket and collects messages; resolves once open (or rejects with the HTTP status).
function connect(code, jar, { origin, host } = {}) {
  return new Promise((resolve, reject) => {
    const headers = { cookie: jar ? jar.header() : '' };
    if (origin) headers.origin = origin;
    if (host) headers.host = host;
    const socket = new WebSocket(`ws://127.0.0.1:${server.port}/live?room=${code}`, { headers });
    const messages = [];
    socket.on('message', (data) => messages.push(JSON.parse(String(data))));
    socket.on('open', () => resolve({ socket, messages }));
    socket.on('unexpected-response', (request, response) => reject(Object.assign(new Error('rejected'), { status: response.statusCode })));
    socket.on('error', reject);
  });
}

async function waitFor(check, timeoutMs = 2000) {
  const started = Date.now();
  while (Date.now() - started < timeoutMs) {
    if (check()) return;
    await new Promise((resolve) => setTimeout(resolve, 10));
  }
  throw new Error('timed out');
}

test('pushes the current revision on connect and new revisions on change', async () => {
  const { a, b, code } = await startedRoom();
  const live = await connect(code, b);
  await waitFor(() => live.messages.length === 1);
  const start = live.messages[0];
  assert.equal(start.type, 'revision');

  await a.fetch(url(`/api/rooms/${code}/action`), {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ type: 'chat', text: 'hello' })
  });
  await waitFor(() => live.messages.length === 2);
  assert.deepEqual(live.messages[1], { type: 'revision', revision: start.revision + 1 });

  // Reading a view does not push anything.
  await a.fetch(url(`/api/rooms/${code}/view`));
  await new Promise((resolve) => setTimeout(resolve, 100));
  assert.equal(live.messages.length, 2);
  live.socket.close();
});

test('the server tick pushes time-based events', async () => {
  const { b, code } = await startedRoom();
  const live = await connect(code, b);
  await waitFor(() => live.messages.length === 1);
  server.clock.advance(16 * 60000); // crosses the 45-minute power mark
  await waitFor(() => live.messages.length === 2);
  server.clock.advance(10000); // let queued lines become due
  const view = await (await b.fetch(url(`/api/rooms/${code}/view`))).json();
  assert.ok(view.events.some((event) => event.text.includes('45 分鐘')));
  live.socket.close();
});

test('same-host origins are accepted, whatever the host name', async () => {
  const { a, code } = await startedRoom();
  const local = await connect(code, a, { origin: `http://localhost:${server.port}`, host: `localhost:${server.port}` });
  local.socket.close();
  const loopback = await connect(code, a, { origin: `http://127.0.0.1:${server.port}` });
  loopback.socket.close();
});

test('foreign origins, missing cookies and unknown rooms are rejected', async () => {
  const { a, code } = await startedRoom();
  await assert.rejects(connect(code, a, { origin: 'http://evil.example' }), { status: 403 });
  await assert.rejects(connect(code, null), { status: 401 });
  await assert.rejects(connect('999999', a), { status: 404 });
});
