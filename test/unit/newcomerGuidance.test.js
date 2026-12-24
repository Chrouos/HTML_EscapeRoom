// What a first-time player is told when they do the obvious wrong thing.
const test = require('node:test');
const assert = require('node:assert/strict');
const content = require('../../game/content');
const { createTestGame, playToFinal } = require('../helpers/game');

const toRequest = (kind, role) => {
  const game = createTestGame(content);
  playToFinal(game, { evidence: 0, temptations: { a3: 'accept', b3: 'accept' } });
  assert.equal(game.act(role, { type: 'final', choice: kind }).status, 'waiting');
  return { game, requestId: game.view(role).final.pendingRoute.requestId };
};

test('talking into the answer box points to COMMS and is not a wrong answer', () => {
  const game = createTestGame(content);
  for (const text of ['你好 你那邊有什麼', '聽得到嗎？']) {
    const reply = game.act('A', { type: 'submit', stepId: 'ch1.identity', value: text });
    assert.equal(reply.status, 'invalid');
    assert.match(reply.message, /COMMS.*不算答錯/);
  }
  assert.equal(game.state.attempts['ch1.identity'], undefined);
  assert.equal(game.act('A', { type: 'submit', stepId: 'ch1.identity', value: 'ORPHEUS-99' }).status, 'wrong');
});

test("a side case's answer in the seal is recognised, except a date", () => {
  const game = createTestGame(content);
  game.engine.debug(game.state, { op: 'jump', chapter: 2 });
  const reply = game.act('A', { type: 'submit', stepId: 'ch2.decode', value: 'lucid' });
  assert.equal(reply.status, 'invalid');
  assert.match(reply.message, /支線 S2.*submit s2 lucid/);
  const date = game.act('A', { type: 'submit', stepId: 'ch2.decode', value: '2038-04-19' });
  assert.doesNotMatch(date.message, /支線/);
});

test('reading the project code out before the first seal opens is not a question about ORPHEUS', () => {
  const game = createTestGame(content);
  game.act('A', { type: 'chat', text: '我的手環上寫 計畫代號 ORPHEUS' });
  game.advance(20000);
  assert.ok(!game.view('A').events.some((event) => /一直在報數字的那個/.test(event.text)));
});

test('early on, asking about the way out does not get the answers of the last act', () => {
  const game = createTestGame(content);
  for (const text of ['我們要怎麼出去', '實驗識別碼是什麼？', '有紀錄嗎', '我們兩個都能出去嗎？']) {
    game.act('A', { type: 'chat', text });
    game.advance(20000);
  }
  assert.ok(!game.view('A').events.some((event) => /誰先走|實驗還沒停|不敢跟你保證|把前面的蓋掉/.test(event.text)));
});

test('a blocked request tells the requester what happened', () => {
  const { game, requestId } = toRequest('BACKUP', 'B');
  game.act('A', { type: 'finalRoute', requestId, decision: 'block' });
  assert.match(game.view('B').final.routeNotice, /對方攔截了你的出口請求/);
  assert.equal(game.view('A').final.routeNotice, null);
  game.act('B', { type: 'final', choice: 'RESIST' });
  assert.equal(game.view('B').final.routeNotice, null);
});

test('a withdrawn request tells the player who was asked', () => {
  const { game, requestId } = toRequest('SOLO', 'A');
  game.act('A', { type: 'finalRoute', requestId, decision: 'withdraw' });
  assert.match(game.view('B').final.routeNotice, /對方撤回了出口請求。請選一個出口/);
  assert.equal(game.view('A').final.routeNotice, null);
  game.act('B', { type: 'final', choice: 'RESIST' });
  assert.match(game.view('B').final.routeNotice, /你選的 RESIST 還在/);
});

test('老許 is audible to a player who skipped S4, running and at the exit', () => {
  const game = createTestGame(content);
  playToFinal(game, { evidence: 0 });
  game.advance(60000);
  game.act('B', { type: 'chat', text: '老許我們好緊張' });
  game.advance(5000);
  assert.ok(content.npc.radioFinal.includes(game.view('A').events.filter((event) => event.speaker === 'RADIO').at(-1).text));
});

test('老許 sends a stuck player to the button, and has no small talk once he runs', () => {
  const heard = (chapter, text, solved) => {
    const game = createTestGame(content);
    if (chapter > 1) game.engine.debug(game.state, { op: 'jump', chapter });
    game.advance(120000);
    if (solved) {
      game.act('B', { type: 'side', sideId: 's4', value: '許守仁' });
      game.advance(120000);
    }
    const before = game.state.events.length;
    game.act('A', { type: 'chat', text });
    game.advance(6000);
    return game.state.events.slice(before).filter((event) => event.speaker === 'RADIO').map((event) => event.text).join();
  };
  for (const chapter of [1, 3, 5, 6]) assert.match(heard(chapter, '老許，我們卡住了'), /呼叫老許/);
  for (const text of ['老許，等等見', '老許，門打不開', '老許，我們準備好了嗎']) {
    assert.ok(content.npc.radioRunning.includes(heard(6, text, true)), text);
    assert.ok(content.npc.radioFinal.includes(heard(7, text, true)) || text.includes('打不開'), text);
  }
  assert.match(heard(7, '老許，我們要選哪個', true), /你們兩個講好/);
});

test('ECHO, asked late who it is or told it is trusted, answers that', () => {
  const answer = (chapter, text) => {
    const game = createTestGame(content);
    if (chapter > 1) game.engine.debug(game.state, { op: 'jump', chapter });
    game.advance(120000);
    game.act('A', { type: 'chat', text });
    game.advance(6000);
    return game.view('A').events.filter((event) => event.kind === 'reply').map((event) => event.text).join();
  };
  assert.match(answer(7, 'ECHO，你到底是誰'), /那個我答不出來/);
  assert.match(answer(1, 'ECHO，我相信你'), /這句我會留著/);
});

test('from chapter 6 no reaction of 老許 is small talk unless it is marked for it', () => {
  const calm = content.npc.chatReactions.filter((entry) => entry.speaker === 'RADIO' && !entry.late);
  const lines = new Set(calm.flatMap((entry) => [...entry.lines, ...(entry.again || [])]));
  for (const chapter of [6, 7]) {
    const game = createTestGame(content);
    game.engine.debug(game.state, { op: 'jump', chapter });
    game.advance(120000);
    const before = game.state.events.length;
    for (const entry of calm) {
      game.act('A', { type: 'chat', text: `老許，${entry.keywords[0]}` });
      game.advance(40000);
    }
    const said = game.state.events.slice(before).filter((event) => event.speaker === 'RADIO').map((event) => event.text);
    assert.ok(said.length > 0);
    assert.deepEqual(said.filter((text) => lines.has(text)), []);
  }
});

test('reading a clue out loud does not set off small talk', () => {
  const read = [
    [1, 'B', '計畫代號：▒▒▒▒▒▒▒（咖啡漬，看不清楚）'], [1, 'B', '計畫代號被咖啡蓋掉了'],
    [2, 'B', '申請人寫 ORPHEUS SYSTEM，人工覆核那欄空白'], [3, 'A', '建立時間：04-17 02:11:06'],
    [4, 'A', '核對碼前半：F41']
  ];
  for (const [chapter, role, text] of read) {
    const game = createTestGame(content);
    if (chapter > 1) game.engine.debug(game.state, { op: 'jump', chapter });
    game.act(role, { type: 'chat', text });
    assert.deepEqual(game.state.firedReactions, [], text);
  }
});

test('a line heard only by whoever opens a shared file does not name one of the two', () => {
  for (const file of content.files.filter((entry) => entry.audience === 'both')) {
    for (const line of [].concat(file.onOpen || [])) {
      if (['A', 'B'].includes(line.audience) || line.audience === 'both') continue;
      assert.doesNotMatch(line.text || String(line), /林博士，你|周博士，你|林研究員，你|周研究員，你/, file.id);
    }
  }
});

test('老許 answers what he can about the place, and never dates the experiment', () => {
  const reply = (chapter, text) => {
    const game = createTestGame(content);
    if (chapter > 1) game.engine.debug(game.state, { op: 'jump', chapter });
    game.advance(120000);
    const before = game.state.events.length;
    game.act('A', { type: 'chat', text });
    game.advance(5000);
    return game.state.events.slice(before).filter((event) => event.speaker === 'RADIO').map((event) => event.text).join();
  };
  assert.match(reply(1, '老許，這裡是哪裡'), /B2/);
  assert.match(reply(1, '老許你認識我嗎'), /看不出誰是誰/);
  assert.match(reply(3, '老許你認識我嗎'), /林博士跟周博士/);
  assert.match(reply(1, '老許兩點真的會解除嗎'), /今晚兩點多/);
  assert.doesNotMatch(reply(3, '老許，原始日期是什麼'), /十九/);
  assert.match(reply(6, '老許那天晚上你在哪'), /先顧門/);
});

test('called at the exit, 老許 names the open side case before he helps with it', () => {
  const game = createTestGame(content);
  playToFinal(game, { evidence: 0 });
  const calls = [];
  for (let i = 0; i < 2; i += 1) {
    game.advance(60000);
    const before = game.state.events.length;
    game.act('A', { type: 'radio' });
    game.advance(3000);
    calls.push(game.state.events.slice(before).filter((event) => event.speaker === 'RADIO').map((event) => event.text));
  }
  const [side] = content.sides;
  assert.match(calls[0][0], new RegExp(`還有「${side.title}」沒查完`));
  assert.equal(calls[0].length, 2);
  assert.equal(calls[1].length, 1, 'said once per side case');
});

test('老許 answers the first questions a new player asks, and blames the intercom for the rest', () => {
  const ask = (chapter, text) => {
    const game = createTestGame(content);
    if (chapter > 1) game.engine.debug(game.state, { op: 'jump', chapter });
    game.advance(120000);
    const before = game.state.events.length;
    game.act('A', { type: 'chat', text });
    game.advance(5000);
    return game.state.events.slice(before).filter((event) => event.speaker === 'RADIO').map((event) => event.text).join();
  };
  for (const chapter of [1, 5]) {
    assert.match(ask(chapter, '老許，我們要怎麼出去？'), /一道一道解/);
    assert.match(ask(chapter, '老許，接下來要做什麼'), /呼叫老許/);
    assert.match(ask(chapter, '老許，發生什麼事了'), /警報一響/);
    assert.match(ask(chapter, '老許我們睡了多久'), /快三天/);
    assert.match(ask(chapter, '老許你會游泳嗎'), /沒聽清楚.*呼叫老許/, 'an unforeseen question still leads somewhere');
  }
});

test('老許 never misses a question about something he has a story about', () => {
  const unknown = new Set(content.npc.laoxuReplies.questions);
  const topics = content.npc.chatReactions.filter((reaction) => ['RADIO', '老許'].includes(reaction.speaker)
    && !reaction.greeting && !reaction.toLaoxu && !reaction.late);
  assert.ok(topics.length > 5);
  for (const chapter of [1, 3, 5]) {
    for (const reaction of topics) {
      const game = createTestGame(content);
      if (chapter > 1) game.engine.debug(game.state, { op: 'jump', chapter });
      game.advance(120000);
      for (const role of ['A', 'B']) {
        const before = game.state.events.length;
        game.act(role, { type: 'chat', text: `老許，${reaction.keywords[0]}呢？` });
        game.advance(20000);
        const denied = game.state.events.slice(before).find((event) => unknown.has(event.text));
        assert.equal(denied, undefined, `${reaction.id}, chapter ${chapter}, asked by ${role}`);
      }
    }
  }
});

test('老許 knows who he is, and what day it is', () => {
  const unknown = new Set(content.npc.laoxuReplies.questions);
  for (const text of ['老許是誰？', '老許到底是誰', '許守仁是誰？', '老許本名是什麼？', '老許，今天是幾號？', '老許，今天是星期幾？', '老許，是你把我們關起來的嗎？', '老許，兩點五分你在哪？']) {
    const game = createTestGame(content);
    game.engine.debug(game.state, { op: 'jump', chapter: 3 });
    game.advance(120000);
    const before = game.state.events.length;
    game.act('A', { type: 'chat', text });
    game.advance(5000);
    const reply = game.state.events.slice(before).filter((event) => event.speaker === 'RADIO').map((event) => event.text);
    assert.ok(reply.length && !reply.some((line) => unknown.has(line) || /兩點多就會解除/.test(line)), `${text} → ${reply}`);
  }
});

test('ECHO is patient with a quiet player early on, and no longer in chapter 6', () => {
  const idleLines = (chapter) => {
    const game = createTestGame(content);
    game.engine.debug(game.state, { op: 'jump', chapter });
    const before = game.state.events.length;
    for (let i = 0; i < 30; i += 1) game.advance(10000);
    return game.state.events.slice(before).filter((event) => event.kind === 'observation' && event.audience === 'A').map((event) => event.text).join();
  };
  assert.match(idleLines(4), /慢慢想，沒關係/);
  const late = idleLines(6);
  assert.match(late, /交給我/);
  assert.doesNotMatch(late, /慢慢想|沒有要催/);
});
