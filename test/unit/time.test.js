const test = require('node:test');
const assert = require('node:assert/strict');
const content = require('../fixtures/content');
const { createTestGame, playToFinal } = require('../helpers/game');

const MINUTE = 60000;

function countText(game, role, text) {
  return game.view(role).events.filter((event) => event.text === text).length;
}

test('idle nudges at 150 s and 300 s, once each, per step', () => {
  const game = createTestGame(content);
  const first = '老許催促一：identity';
  const second = 'ECHO 催促二：identity';
  game.advance(149000);
  assert.equal(countText(game, 'A', first), 0);
  game.advance(2000);
  game.advance(10000);
  assert.equal(countText(game, 'A', first), 1);
  assert.equal(countText(game, 'B', first), 1);
  assert.equal(countText(game, 'A', second), 0);
  game.advance(150000);
  game.advance(10000);
  game.advance(200000);
  assert.equal(countText(game, 'A', first), 1);
  assert.equal(countText(game, 'A', second), 1);

  // The next step starts its own clock.
  game.act('A', { type: 'submit', stepId: 'ch1.identity', value: 'ORPHEUS-17' });
  game.advance(100000);
  assert.equal(countText(game, 'A', '老許催促一：startup'), 0);
  game.advance(60000);
  game.advance(10000);
  assert.equal(countText(game, 'A', '老許催促一：startup'), 1);
});

test('power announcements at 45/30/15/5/0 minutes remaining, once each', () => {
  const game = createTestGame(content);
  const marks = [45, 30, 15, 5];
  for (let minute = 1; minute <= 62; minute += 1) game.advance(MINUTE);
  for (const mark of marks) {
    assert.equal(countText(game, 'A', `[ORPHEUS] 備援電力剩餘 ${mark} 分鐘。`), 1, `mark ${mark}`);
    assert.equal(countText(game, 'B', `[ORPHEUS] 備援電力剩餘 ${mark} 分鐘。`), 1);
  }
  assert.equal(countText(game, 'A', '備援電力耗盡。我接管了供電。'), 1);
  const power = game.view('A').power;
  assert.equal(power.remainingMs, 0);
  assert.equal(power.depleted, true);
  assert.equal(power.endsAt, game.state.startedAt + 60 * MINUTE);
});

test('a long gap only announces the latest power mark', () => {
  const game = createTestGame(content);
  game.clock.advance(56 * MINUTE); // one jump, no ticks in between
  game.engine.tick(game.state);
  assert.equal(countText(game, 'A', '[ORPHEUS] 備援電力剩餘 45 分鐘。'), 0);
  assert.equal(countText(game, 'A', '[ORPHEUS] 備援電力剩餘 5 分鐘。'), 1);
  assert.deepEqual([...game.state.powerAnnounced].sort((a, b) => a - b), [5, 15, 30, 45]);
});

test('the game keeps going after the power runs out', () => {
  const game = createTestGame(content);
  game.advance(61 * MINUTE);
  assert.equal(game.view('A').power.depleted, true);
  assert.equal(game.act('A', { type: 'submit', stepId: 'ch1.identity', value: 'ORPHEUS-17' }).status, 'correct');
  assert.equal(game.act('B', { type: 'chat', text: '還有電嗎？' }).status, 'sent');
  assert.equal(game.act('B', { type: 'radio' }).status, 'hint');
  playToFinal(game, { evidence: 2 });
  game.act('A', { type: 'final', choice: 'RESIST' });
  game.act('B', { type: 'final', choice: 'RESIST' });
  assert.equal(game.view('A').ending.id, 'resist');
});

test('delayed lines stay hidden until due, and nextEventAt points at them', () => {
  const game = createTestGame(content);
  const startedAt = game.state.startedAt;
  const view = game.view('A');
  assert.ok(view.events.some((event) => event.text === '[ORPHEUS] 終端連線完成。'));
  assert.ok(!view.events.some((event) => event.text.startsWith('ECHO-INTRO')));
  assert.equal(view.nextEventAt, startedAt + 2000);
  assert.ok(view.events.every((event) => event.at <= view.serverNow));

  game.advance(2000);
  assert.ok(game.view('A').events.some((event) => event.text.startsWith('ECHO-INTRO')));
  game.advance(20000);
  assert.ok(game.view('B').events.some((event) => event.text.startsWith('喂？聽得到嗎？')));
  // After the scripted lines, the next wake-up is B's private idle observation.
  assert.equal(game.view('B').nextEventAt, startedAt + 60000);
});

test('events are ordered by time, then sequence', () => {
  const game = createTestGame(content);
  game.advance(30000);
  game.act('A', { type: 'submit', stepId: 'ch1.identity', value: 'ORPHEUS-17' });
  game.act('A', { type: 'submit', stepId: 'ch1.startup', value: 'AUX CORE EMERGENCY' });
  game.act('B', { type: 'submit', stepId: 'ch1.startup', value: 'AUX CORE EMERGENCY' });
  game.act('A', { type: 'submit', stepId: 'ch2.authorization', value: 'VERIFY' });
  game.act('B', { type: 'submit', stepId: 'ch2.authorization', value: 'VERIFY' });
  game.advance(60000);
  const events = game.view('A').events;
  for (let i = 1; i < events.length; i += 1) {
    const before = events[i - 1];
    const after = events[i];
    assert.ok(before.at < after.at || (before.at === after.at && before.seq < after.seq));
  }
  const order = events.filter((event) => event.kind === 'chapter').map((event) => event.ref);
  assert.deepEqual(order, ['ch1', 'ch2']);
  const onSolve = events.findIndex((event) => event.text === '啟動序列已接受。');
  const onComplete = events.findIndex((event) => event.text === '林研究員，你的杯子還在。');
  const chapter2 = events.findIndex((event) => event.ref === 'ch2' && event.kind === 'chapter');
  assert.ok(onSolve < onComplete && onComplete < chapter2, 'groups play in order');
});

test('a newly visible event always has a higher seq than everything shown before', () => {
  // Clients may keep a "last seq" cursor, so delayed lines must not appear
  // later with a lower seq than an immediate event (e.g. a chat line).
  const game = createTestGame(content);
  let lastSeq = 0;
  const check = (role) => {
    const events = game.view(role).events;
    const fresh = events.filter((event) => event.seq > lastSeq);
    const all = new Set(events.map((event) => event.id));
    assert.equal(all.size, events.length);
    for (let i = 1; i < events.length; i += 1) assert.ok(events[i - 1].seq < events[i].seq);
    if (role === 'A') lastSeq = Math.max(lastSeq, ...events.map((event) => event.seq));
    return fresh;
  };
  const seenA = new Set();
  const record = () => check('A').forEach((event) => seenA.add(event.id));
  record();
  game.act('A', { type: 'chat', text: '有人嗎' });
  record();
  game.clock.advance(2500);
  record();
  game.act('A', { type: 'submit', stepId: 'ch1.identity', value: 'ORPHEUS-17' });
  game.act('B', { type: 'chat', text: '收到' });
  record();
  for (let i = 0; i < 10; i += 1) {
    game.clock.advance(1000);
    record();
  }
  const finalIds = game.view('A').events.map((event) => event.id);
  assert.deepEqual(finalIds.filter((id) => !seenA.has(id)), [], 'every event was seen through the seq cursor');
});
