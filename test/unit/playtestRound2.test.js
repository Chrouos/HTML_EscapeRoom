// Fixes from the second round of blind play-tests.
const test = require('node:test');
const assert = require('node:assert/strict');
const content = require('../../game/content');
const { createTestGame, playToFinal } = require('../helpers/game');

const { chatReactions, laoxuReplies } = content.npc;
const linesOf = (id) => chatReactions.find((reaction) => reaction.id === id).lines;
const texts = (game, role = 'A') => game.view(role).events.map((event) => event.text);
const fails = (game) => game.view('B').events.filter((event) => event.kind === 'fail').length;
const option = (game, role, id) => game.view(role).final.options.find((entry) => entry.id === id);

function gameAt(chapter, op = {}) {
  const game = createTestGame(content);
  if (chapter > 1) game.engine.debug(game.state, { op: 'jump', chapter, ...op });
  game.advance(120000);
  return game;
}

// What the two speakers answer to one message.
function say(game, role, text, wait = 6000) {
  const before = game.state.events.length;
  game.act(role, { type: 'chat', text });
  game.advance(wait);
  const fresh = game.state.events.slice(before).filter((event) => ['npc', 'reply'].includes(event.kind));
  return {
    radio: fresh.filter((event) => event.speaker === 'RADIO').map((event) => event.text),
    echo: fresh.filter((event) => event.speaker === 'ECHO').map((event) => event.text)
  };
}

// ---------- 老許 ----------

test('老許 stays out of what the partners say to each other', () => {
  const game = gameAt(3);
  for (const text of ['備援電力只剩 48 分鐘耶', '這個檔案打不開', '控制室好暗', '幫忙看一下第三行', '休息一下好了', '林博士你那邊呢', '保全的表上怎麼寫']) {
    assert.deepEqual(say(game, 'B', text).radio, [], text);
  }
  assert.deepEqual(say(game, 'B', '老許，電力快沒了怎麼辦').radio, linesOf('battery'));
  assert.deepEqual(say(game, 'B', '老許這裡好暗').radio, linesOf('scared'));
  assert.deepEqual(say(game, 'B', '警衛先生幫幫我們').radio, linesOf('help'));
});

test('talk about the power is not for 老許 even right after he spoke', () => {
  const game = gameAt(3);
  game.act('B', { type: 'radio' });
  game.advance(3000);
  assert.deepEqual(say(game, 'B', '備援電力只剩 48 分鐘耶').radio, []);
});

test('老許 answers about the door when asked, differently at the exit, and never backs the computer', () => {
  assert.deepEqual(say(gameAt(3), 'A', '老許你可以開門嗎').radio, linesOf('door'));
  const exit = gameAt(7);
  assert.deepEqual(say(exit, 'A', '我們要讓它開門嗎').radio, []);
  assert.deepEqual(say(exit, 'A', '老許，要讓它開門嗎').radio, linesOf('door-exit'));
  const his = [
    ...chatReactions.filter((reaction) => reaction.speaker === 'RADIO').flatMap((reaction) => reaction.lines),
    ...content.npc.radioIdle, ...content.npc.radioFinal, ...laoxuReplies.questions, ...laoxuReplies.others
  ];
  for (const text of his) assert.doesNotMatch(text, /電腦|總控/, text);
});

test('老許 answers about his daughter before the door, even once that line is used', () => {
  const exit = gameAt(7);
  exit.act('A', { type: 'side', sideId: 's2', value: 'LUCID' });
  exit.act('A', { type: 'side', sideId: 's4', value: '許守仁' });
  exit.advance(60000);
  const first = say(exit, 'A', '老許打給你女兒說鳳梨，叫她來出口開門');
  assert.deepEqual(first, { radio: linesOf('daughter-codeword'), echo: [] });
  const again = say(exit, 'B', '老許打給你女兒說鳳梨，叫她來出口開門').radio;
  assert.ok(again.length > 0);
  assert.ok(!again.includes(linesOf('door-exit')[0]));
});

test('the code word is not mentioned before S2 has revealed it', () => {
  const reply = say(gameAt(2), 'A', '老許你女兒還好嗎').radio;
  assert.deepEqual(reply, linesOf('daughter'));
  assert.ok(reply.every((text) => !text.includes('鳳梨')));
});

test('care for 老許 gets an answer, but never over his apology', () => {
  const game = gameAt(5);
  game.act('B', { type: 'side', sideId: 's4', value: '許守仁' });
  assert.deepEqual(say(game, 'A', '老許你吃飯了嗎', 1000).radio.filter((text) => linesOf('meal').includes(text)), []);
  game.advance(45000);
  assert.deepEqual(say(game, 'A', '老許你吃飯了嗎').radio, linesOf('meal'));
});

test('老許 gives his view of ECHO when asked', () => {
  assert.deepEqual(say(gameAt(3), 'A', '老許你覺得 ECHO 這個人怎樣？').radio, linesOf('laoxu-on-echo'));
});

test('naming 老許 gets a rotating stock reply with a cooldown', () => {
  const game = gameAt(3);
  assert.deepEqual(say(game, 'A', '老許？').radio, linesOf('laoxu'));
  const [first] = say(game, 'A', '老許你會游泳嗎？').radio;
  assert.ok(laoxuReplies.questions.includes(first));
  assert.deepEqual(say(game, 'B', '老許那你會唱歌嗎').radio, [], 'cooldown');
  game.advance(laoxuReplies.cooldownMs);
  const [second] = say(game, 'B', '老許那你會唱歌嗎').radio;
  assert.ok(laoxuReplies.questions.includes(second));
  assert.notEqual(second, first);
  game.advance(laoxuReplies.cooldownMs);
  assert.ok(laoxuReplies.others.includes(say(game, 'B', '老許加油').radio[0]));
  game.advance(laoxuReplies.cooldownMs);
  assert.deepEqual(say(game, 'B', '老許說白色第一個').radio, [], 'about him, not to him');
});

test('stock replies respect the pause around S4 and repeated comfort', () => {
  const game = gameAt(5);
  assert.deepEqual(say(game, 'A', '老許我們很好').radio, content.npc.radioPaused);
  game.act('B', { type: 'side', sideId: 's4', value: '許守仁' });
  game.advance(20000);
  assert.deepEqual(say(game, 'A', '老許你喜歡什麼顏色？').radio, []);
  assert.deepEqual(say(game, 'A', '老許，不是你的錯').radio, linesOf('comfort'));
  game.advance(60000);
  assert.deepEqual(say(game, 'B', '老許別自責').radio, []);
});

// ---------- ECHO ----------

test('ECHO dodges the question whether both can leave', () => {
  const game = gameAt(7);
  const reply = say(game, 'A', 'ECHO，如果我把門交給你，你會讓我們兩個都出去嗎？').echo;
  assert.deepEqual(reply, linesOf('both-leave'));
  assert.ok(!texts(game, 'B').includes(reply[0]), 'private to the one who asked');
});

test('ECHO brings up the deleted mirror once in chapter 5, to A only', () => {
  const line = content.chapters[4].onStart.find((entry) => entry.when).text;
  for (const choice of ['accept', 'refuse']) {
    const game = gameAt(4);
    game.act('A', { type: 'temptation', id: 'a2', choice });
    game.engine.debug(game.state, { op: 'jump', chapter: 5 });
    game.advance(20000);
    assert.equal(texts(game, 'A').filter((text) => text === line).length, choice === 'accept' ? 1 : 0);
    assert.ok(!texts(game, 'B').includes(line));
  }
});

// ---------- accepted offers ----------

test('the mirror pause log, the file and the release message agree', () => {
  const releases = {
    s3: (game) => game.act('B', { type: 'side', sideId: 's3', value: '12' }),
    partner: (game) => {
      game.act('A', { type: 'submit', stepId: 'ch4.credential', value: 'LANTERN-042' });
      game.act('A', { type: 'submit', stepId: 'ch4.authorization', value: 'VERIFY' });
      game.act('B', { type: 'submit', stepId: 'ch4.authorization', value: 'VERIFY' });
    }
  };
  for (const [name, release] of Object.entries(releases)) {
    const game = gameAt(4);
    const logs = () => game.view('B').files.filter((file) => file.path === '/private/echo_mirror_pause.log');
    game.act('B', { type: 'temptation', id: 'b2', choice: 'accept' });
    assert.deepEqual(logs().map((file) => file.id), ['world.log.echo_b2_accepted'], name);
    release(game);
    game.advance(10000);
    assert.deepEqual(logs().map((file) => file.id), ['world.log.echo_b2_kept'], name);
    assert.match(logs()[0].body, /B 端授權：正常[\s\S]*保管，未歸還/);
    assert.ok(!game.view('B').files.some((file) => file.path === '/private/mirror_from_A.tmp'));
    const said = texts(game, 'B').filter((text) => text.includes('A 端鏡像沒有歸還'));
    assert.equal(said.length, 1, name);
    assert.match(said[0], /授權暫停已解除/);
    assert.doesNotMatch(said[0], /來源核對完成/);
    assert.ok(!texts(game, 'A').some((text) => text.includes('沒有歸還')));
  }
});

test('the exit panel names what each player’s accepted offers cost, privately', () => {
  const game = createTestGame(content);
  playToFinal(game, { evidence: 99, temptations: { a1: 'accept', a2: 'accept', b1: 'accept', b2: 'accept' } });
  const notes = game.view('A').final.sourceNotes;
  assert.equal(notes.length, 2);
  assert.match(notes[0], /本機鏡像.*mirror.*B1 紙本/);
  assert.match(notes[1], /舊索引.*拿不回來/);
  assert.match(option(game, 'A', 'TRUTH').desc, /原始檔案有缺損/);
  assert.equal(option(game, 'A', 'TRUTH').available, true);
  assert.doesNotMatch(game.view('B').final.sourceNotes.join(), /本機鏡像|舊索引/);
  assert.equal(game.view('B').final.sourceNotes.length, 2);

  game.act('A', { type: 'restoreMirror', mode: 'request', code: 'F41-7C2' });
  game.act('B', { type: 'restoreMirror', mode: 'confirm', requestId: game.view('B').mirrorRecovery.requestId, code: 'F41-7C2' });
  assert.equal(game.view('A').final.sourceNotes.length, 1);

  const clean = createTestGame(content);
  playToFinal(clean, { evidence: 99 });
  assert.deepEqual(clean.view('A').final.sourceNotes, []);
  assert.doesNotMatch(option(clean, 'A', 'TRUTH').desc, /缺損/);
});

// ---------- ending ----------

test('the split ending accounts for TRUTH and a blocked request, and ECHO still closes it', () => {
  const { variants } = content.endings.split;
  for (const [leaver, other, key, offer] of [['A', 'B', 'aComplied', 'a3'], ['B', 'A', 'bComplied', 'b3']]) {
    const game = createTestGame(content);
    playToFinal(game, { evidence: 99, temptations: { [offer]: 'accept' } });
    game.act(leaver, { type: 'final', choice: leaver === 'A' ? 'SOLO' : 'BACKUP' });
    game.act(other, { type: 'finalRoute', requestId: game.view(other).final.pendingRoute.requestId, decision: 'block' });
    game.act(leaver, { type: 'final', choice: 'COMPLY' });
    game.act(other, { type: 'final', choice: 'TRUTH' });
    const { lines } = game.view('A').ending;
    assert.equal(lines.at(-1), variants[key].at(-1));
    for (const extra of [variants[`${key}Truth`], variants[`blocked${leaver}`], variants[`${offer}Accepted`]]) {
      assert.equal(lines.filter((line) => line === extra[0]).length, 1);
    }
    assert.ok(!lines.includes(variants[`blocked${other}`][0]));
    for (const line of [...content.endings.split.lines, ...variants[key]]) assert.ok(lines.includes(line));
  }

  const plain = createTestGame(content);
  playToFinal(plain, { evidence: 99 });
  plain.act('A', { type: 'final', choice: 'COMPLY' });
  plain.act('B', { type: 'final', choice: 'RESIST' });
  assert.deepEqual(plain.view('A').ending.lines, [...content.endings.split.lines, ...variants.aComplied]);
});

// ---------- parallel questions ----------

test('an answer the partner has just got right is late, not wrong', () => {
  const game = gameAt(3);
  game.act('A', { type: 'submit', stepId: 'ch3.timeline', value: 'BETA ALPHA GAMMA' });
  const late = game.act('B', { type: 'submit', stepId: 'ch3.record', value: 'BETA ALPHA GAMMA' });
  assert.equal(late.status, 'stale');
  assert.match(late.message, /硬碟排序.*對方已經解開/);
  assert.equal(game.state.attempts['ch3.record'] || 0, 0);
  assert.equal(fails(game), 0);

  const next = gameAt(2);
  next.act('A', { type: 'submit', stepId: 'ch2.decode', value: 'POWER' });
  assert.equal(next.act('B', { type: 'submit', stepId: 'ch2.route', value: 'POWER' }).status, 'stale');
  next.advance(61000);
  assert.equal(next.act('B', { type: 'submit', stepId: 'ch2.route', value: 'POWER' }).status, 'wrong');
});

test('the wrong kind of answer gets a format reminder and is not broadcast', () => {
  const game = gameAt(3);
  game.act('A', { type: 'submit', stepId: 'ch3.timeline', value: 'BETA ALPHA GAMMA' });
  const words = game.act('B', { type: 'submit', stepId: 'ch3.record', value: 'GAMMA ALPHA BETA' });
  assert.equal(words.status, 'invalid');
  assert.match(words.message, /YYYY-MM-DD/);
  assert.equal(fails(game), 0);
  assert.equal(game.act('B', { type: 'submit', stepId: 'ch3.record', value: '2038-04-19' }).status, 'wrong');
  assert.equal(game.state.attempts['ch3.record'], 1);
});

test('answers sent to the other open question still count, so guessing is not free', () => {
  const game = gameAt(3);
  assert.equal(game.act('B', { type: 'submit', stepId: 'ch3.timeline', value: '2038-04-19' }).status, 'wrong');
  assert.equal(game.state.attempts['ch3.record'], 1);
  assert.equal(game.act('B', { type: 'submit', stepId: 'ch3.record', value: 'GAMMA BETA ALPHA' }).status, 'wrong');
  assert.equal(game.state.attempts['ch3.timeline'], 1);
  assert.equal(fails(game), 2);
});

// ---------- final review ----------

test('老許 knows where he is and how he is, at every stage', () => {
  const about = (key) => laoxuReplies.about.filter((entry) => entry.keywords.includes(key)).flatMap((entry) => entry.lines);
  for (const chapter of [3, 5, 7]) {
    const game = gameAt(chapter);
    for (const [text, key] of [['老許你還好嗎', '還好嗎'], ['老許你在哪裡', '你在哪'], ['老許你怎麼了', '你怎麼了'],
      ['老許你叫什麼名字', '你叫什麼'], ['老許你在樓梯口嗎', '你在樓梯口'], ['老許你會等我們嗎', '等我們']]) {
      game.advance(laoxuReplies.cooldownMs);
      const { radio } = say(game, 'A', text);
      // An idle nudge may come up in the same seconds.
      assert.ok(radio.some((line) => about(key).includes(line)), `${chapter} ${text}: ${radio}`);
      assert.ok(!radio.some((line) => laoxuReplies.questions.includes(line)), `${chapter} ${text}: ${radio}`);
    }
  }
  const where = say(gameAt(7), 'B', '警衛先生你在哪裡').radio.join();
  assert.doesNotMatch(where, /一樓警衛室啦/);
});

test('plain forgiveness counts when it answers 老許 or names him', () => {
  for (const text of ['沒關係 老許', '老許，真的沒關係', '沒關係的老許', '沒關係', '老許，你沒有錯', '老許你也不是故意的', '老許別自責好嗎']) {
    const game = gameAt(5);
    game.act('B', { type: 'side', sideId: 's4', value: '許守仁' });
    game.advance(20000);
    assert.deepEqual(say(game, 'A', text).radio, linesOf('comfort'), text);
  }
});

test('puzzle talk does not use up the ECHO answer about leaving together', () => {
  const game = gameAt(7);
  for (const text of ['這兩條線都能走嗎', '我們從頭一起走一遍', '兩個都放在 C-3 嗎', '我們兩個一起出去吧', '老許你要跟我們一起離開嗎']) {
    assert.ok(!say(game, 'A', text).echo.includes(linesOf('both-leave')[0]), text);
  }
  assert.deepEqual(say(game, 'A', 'ECHO，你會讓我們都出去嗎？').echo, linesOf('both-leave'));
});

test('partner talk just after a hint is not answered by 老許', () => {
  const game = gameAt(3);
  game.act('B', { type: 'radio' });
  game.advance(5000);
  for (const text of ['這個檔案打不開', '幫忙看一下第三行', '周博士的筆記本寫什麼']) {
    assert.deepEqual(say(game, 'B', text, 2000).radio, [], text);
  }
  for (const text of ['你幫忙看一下第三行', '你那邊的檔案打不開嗎', '你那邊好暗喔', '你看周博士那份', '你怕嗎', '你一個人嗎', '你累不累', '你有吃飯嗎']) {
    assert.deepEqual(say(game, 'B', text, 2000).radio, [], text);
  }
  assert.deepEqual(say(game, 'B', '老許你可以開門嗎').radio, linesOf('door'));
});

test('a late chapter 5 answer is late under VERIFY too', () => {
  const game = createTestGame(content);
  game.engine.debug(game.state, { op: 'jump', chapter: 4 });
  game.act('A', { type: 'submit', stepId: 'ch4.credential', value: 'LANTERN-042' });
  for (const role of ['A', 'B']) game.act(role, { type: 'submit', stepId: 'ch4.authorization', value: 'VERIFY' });
  assert.equal(game.act('A', { type: 'submit', stepId: 'ch5.fragments', value: '2 4 1 3' }).status, 'correct');
  const late = game.act('B', { type: 'submit', stepId: 'ch5.proof', value: '2 4 1 3' });
  assert.equal(late.status, 'stale');
  assert.match(late.message, /對方已經解開了/);
  assert.equal(game.act('B', { type: 'submit', stepId: 'ch5.proof', value: '2038-04-18' }).status, 'blocked');
});

test('老許 gives no false alibi about that night', () => {
  const game = gameAt(5);
  for (const text of ['老許那天晚上你在哪', '老許事故那天你在哪裡', '老許你有聽到那通電話嗎', '老許 02:05 你在哪', '老許當時你在哪',
    '老許半夜兩點你在哪', '老許警報響的時候你人在哪', '老許禮拜五晚上你在哪']) {
    game.advance(laoxuReplies.cooldownMs);
    const { radio } = say(game, 'A', text); // an idle nudge may come up too
    assert.ok(radio.includes(laoxuReplies.about.find((entry) => entry.keywords.includes('那天')).lines[0]), `${text}: ${radio}`);
    assert.ok(!radio.some((line) => /警衛室啦|樓梯口啦/.test(line)), `${text}: ${radio}`);
  }
  game.act('B', { type: 'side', sideId: 's4', value: '許守仁' });
  game.advance(120000);
  assert.deepEqual(say(game, 'A', '老許那天晚上你在哪').radio, laoxuReplies.about.filter((entry) => entry.keywords.includes('那天'))[1].lines);
});

test('a question with 沒關係 in it does not use up the comfort scene', () => {
  const game = gameAt(5);
  game.act('B', { type: 'side', sideId: 's4', value: '許守仁' });
  game.advance(60000);
  for (const text of ['老許選錯沒關係嗎', '老許這題跳過沒關係吧？', '老許你沒事的話念一下', '老許沒關係嗎', '老許那不是你的錯吧？',
    '老許你是不是故意的']) {
    assert.ok(!say(game, 'A', text).radio.includes(linesOf('comfort')[0]), text);
  }
  assert.deepEqual(say(game, 'A', '老許，真的沒關係').radio, linesOf('comfort'));
});

test('a question that sounds like forgiveness still gets an answer', () => {
  for (const text of ['老許你沒錯吧？', '老許我們沒事的，你呢']) {
    const game = gameAt(5);
    game.act('B', { type: 'side', sideId: 's4', value: '許守仁' });
    game.advance(60000);
    say(game, 'A', '老許？');
    game.advance(laoxuReplies.cooldownMs);
    assert.equal(say(game, 'A', text).radio.length, 1, text);
  }
});
