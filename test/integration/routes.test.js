const test = require('node:test');
const assert = require('node:assert/strict');
const { startTestServer } = require('../helpers/testServer');
const { CookieJar } = require('../helpers/cookieJar');

let server;
test.before(async () => { server = await startTestServer(); });
test.after(async () => { await server.close(); });

const url = (path) => `${server.baseUrl}${path}`;

function form(fields) {
  return {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams(fields).toString()
  };
}

function json(body) {
  return { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) };
}

async function createRoom() {
  const a = new CookieJar();
  const response = await a.fetch(url('/rooms'), { method: 'POST' });
  assert.equal(response.status, 303);
  const code = response.headers.get('location').split('/').pop();
  return { a, code, response };
}

async function createStartedRoom() {
  const { a, code } = await createRoom();
  const b = new CookieJar();
  const joined = await b.fetch(url('/rooms/join'), form({ roomCode: code }));
  assert.equal(joined.status, 303);
  return { a, b, code };
}

function dataOf(html, name) {
  const match = html.match(new RegExp(`data-${name}="([^"]*)"`));
  return match ? match[1] : null;
}

test('GET / renders the index with empty locals and a prefilled code', async () => {
  const html = await (await fetch(url('/'))).text();
  assert.equal(dataOf(html, 'error'), '');
  assert.equal(dataOf(html, 'prefill'), '');
  const prefilled = await (await fetch(url('/?code=123456'))).text();
  assert.equal(dataOf(prefilled, 'prefill'), '123456');
});

test('POST /rooms creates a room with an HttpOnly SameSite=Lax cookie', async () => {
  const { a, code, response } = await createRoom();
  assert.match(code, /^\d{6}$/);
  assert.equal(response.headers.get('location'), `/rooms/${code}`);
  const cookie = response.lastSetCookies.join('\n');
  assert.match(cookie, new RegExp(`orpheus_${code}=`));
  assert.match(cookie, /HttpOnly/);
  assert.match(cookie, /SameSite=Lax/);

  const html = await (await a.fetch(url(`/rooms/${code}`))).text();
  assert.equal(dataOf(html, 'code'), code);
  assert.equal(dataOf(html, 'role'), 'A');
  assert.equal(dataOf(html, 'needs-join'), 'false');
});

test('a visitor without a cookie gets a join prompt, then joins as B', async () => {
  const { code } = await createRoom();
  const visitor = new CookieJar();
  const prompt = await (await visitor.fetch(url(`/rooms/${code}`))).text();
  assert.equal(dataOf(prompt, 'role'), '');
  assert.equal(dataOf(prompt, 'needs-join'), 'true');

  const joined = await visitor.fetch(url('/rooms/join'), form({ roomCode: code }));
  assert.equal(joined.status, 303);
  const html = await (await visitor.fetch(url(`/rooms/${code}`))).text();
  assert.equal(dataOf(html, 'role'), 'B');

  // Joining again with the same cookie just goes back in.
  const again = await visitor.fetch(url('/rooms/join'), form({ roomCode: code }));
  assert.equal(again.status, 303);
});

test('room full, unknown room and bad code errors', async () => {
  const { code } = await createStartedRoom();
  const third = new CookieJar();
  const full = await third.fetch(url('/rooms/join'), form({ roomCode: code }));
  assert.equal(full.status, 409);
  assert.equal(dataOf(await full.text(), 'error'), '房間已滿。');
  const fullPage = await third.fetch(url(`/rooms/${code}`));
  assert.equal(dataOf(await fullPage.text(), 'error'), '房間已滿。');

  const missing = await fetch(url('/rooms/000001'));
  assert.equal(missing.status, 404);
  assert.equal(dataOf(await missing.text(), 'error'), '找不到房間 000001，可能已過期。');
  const missingJoin = await fetch(url('/rooms/join'), form({ roomCode: '000001' }));
  assert.equal(dataOf(await missingJoin.text(), 'error'), '找不到房間 000001，可能已過期。');

  const bad = await fetch(url('/rooms/join'), form({ roomCode: 'abc' }));
  assert.equal(bad.status, 400);
  assert.match(dataOf(await bad.text(), 'error'), /6 位數字/);
});

test('view: auth required, role-specific, never leaking', async () => {
  const { a, b, code } = await createStartedRoom();
  const anonymous = await fetch(url(`/api/rooms/${code}/view`));
  assert.equal(anonymous.status, 401);
  assert.deepEqual(Object.keys(await anonymous.json()).sort(), ['code', 'message', 'ok']);
  assert.equal((await fetch(url('/api/rooms/999999/view'))).status, 404);

  const viewA = await (await a.fetch(url(`/api/rooms/${code}/view`))).json();
  const viewB = await (await b.fetch(url(`/api/rooms/${code}/view`))).json();
  assert.equal(viewA.me.role, 'A');
  assert.equal(viewB.me.role, 'B');
  assert.equal(viewA.phase, 'playing');
  assert.ok(viewA.files.some((file) => file.id === 'f.a.secret'));
  assert.ok(!JSON.stringify(viewA).includes('B-ONLY-SECRET'));
  assert.ok(!JSON.stringify(viewB).includes('A-ONLY-SECRET'));
  assert.ok(!JSON.stringify(viewA).includes('ORPHEUS-17'));
  assert.ok(!JSON.stringify(viewA).includes('token'));
});

test('actions: submit, open, chat, radio, errors', async () => {
  const { a, b, code } = await createStartedRoom();
  const action = (jar, body) => jar.fetch(url(`/api/rooms/${code}/action`), json(body));

  const wrong = await (await action(a, { type: 'submit', stepId: 'ch1.identity', value: 'NOPE' })).json();
  assert.equal(wrong.ok, true);
  assert.equal(wrong.result.status, 'wrong');
  assert.equal(wrong.view.step.attempts, 1);

  const right = await (await action(b, { type: 'submit', stepId: 'ch1.identity', value: 'orpheus 17' })).json();
  assert.equal(right.result.status, 'correct');
  assert.equal(right.view.step.id, 'ch1.startup');

  const opened = await (await action(a, { type: 'open', fileId: 'f.a.wristband' })).json();
  assert.equal(opened.view.files.find((file) => file.id === 'f.a.wristband').opened, true);

  const hidden = await action(a, { type: 'open', fileId: 'f.b.secret' });
  assert.equal(hidden.status, 404);
  assert.deepEqual(await hidden.json(), { ok: false, code: 'FILE_NOT_FOUND', message: '找不到這個檔案。' });

  const chat = await (await action(a, { type: 'chat', text: '我這邊有手環' })).json();
  assert.equal(chat.result.status, 'sent');
  const longChat = await action(a, { type: 'chat', text: 'x'.repeat(301) });
  assert.equal(longChat.status, 400);

  const radio = await (await action(b, { type: 'radio' })).json();
  assert.equal(radio.result.status, 'hint');
  const cooldown = await (await action(a, { type: 'radio' })).json();
  assert.equal(cooldown.result.status, 'cooldown');

  const unknown = await action(a, { type: 'teleport' });
  assert.equal(unknown.status, 400);
  assert.equal((await unknown.json()).code, 'BAD_ACTION');

  const badJson = await a.fetch(url(`/api/rooms/${code}/action`), {
    method: 'POST', headers: { 'content-type': 'application/json' }, body: '{nope'
  });
  assert.equal(badJson.status, 400);
  assert.equal((await badJson.json()).code, 'BAD_JSON');

  const unauthorized = await fetch(url(`/api/rooms/${code}/action`), json({ type: 'chat', text: 'hi' }));
  assert.equal(unauthorized.status, 401);
});

test('actions before B joins are refused with 409', async () => {
  const { a, code } = await createRoom();
  const response = await a.fetch(url(`/api/rooms/${code}/action`), json({ type: 'radio' }));
  assert.equal(response.status, 409);
  assert.equal((await response.json()).code, 'NOT_STARTED');
  const view = await (await a.fetch(url(`/api/rooms/${code}/view`))).json();
  assert.equal(view.phase, 'waiting');
  assert.equal(view.partner.present, false);
});

test('the debug endpoint is 404 unless ORPHEUS_DEBUG=1', async () => {
  const { a, code } = await createStartedRoom();
  const previous = process.env.ORPHEUS_DEBUG;
  try {
    delete process.env.ORPHEUS_DEBUG;
    const off = await a.fetch(url(`/api/rooms/${code}/debug`), json({ op: 'jump', chapter: 3 }));
    assert.equal(off.status, 404);
    process.env.ORPHEUS_DEBUG = '0';
    assert.equal((await a.fetch(url(`/api/rooms/${code}/debug`), json({ op: 'jump', chapter: 3 }))).status, 404);
    const view = await (await a.fetch(url(`/api/rooms/${code}/view`))).json();
    assert.equal(view.chapter.id, 'ch1');

    process.env.ORPHEUS_DEBUG = '1';
    const on = await (await a.fetch(url(`/api/rooms/${code}/debug`), json({ op: 'jump', chapter: 3 }))).json();
    assert.equal(on.ok, true);
    assert.equal(on.view.chapter.id, 'ch3');
    const anonymous = await fetch(url(`/api/rooms/${code}/debug`), json({ op: 'evidence', count: 4 }));
    assert.equal(anonymous.status, 401);
  } finally {
    if (previous === undefined) delete process.env.ORPHEUS_DEBUG;
    else process.env.ORPHEUS_DEBUG = previous;
  }
});

test('unknown API paths are JSON 404, unknown pages render the index', async () => {
  const api = await fetch(url('/api/nothing'));
  assert.equal(api.status, 404);
  assert.deepEqual(await api.json(), { ok: false, code: 'NOT_FOUND', message: 'Not found' });
  const page = await fetch(url('/nowhere'));
  assert.equal(page.status, 404);
  assert.equal(dataOf(await page.text(), 'error'), '找不到這個頁面。');
});

test('static files are served from /public', async () => {
  const response = await fetch(url('/public/audio/emergency-morse.wav'));
  assert.equal(response.status, 200);
  await response.arrayBuffer();
});
