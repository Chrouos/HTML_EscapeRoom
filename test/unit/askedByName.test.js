// Round 3 of the blind play-tests: whoever is called by name answers.
const test = require('node:test');
const assert = require('node:assert/strict');
const content = require('../../game/content');
const { createTestGame } = require('../helpers/game');

const { chatReactions, laoxuReplies, echoReplies } = content.npc;
const FALLBACK = 'fallback';

function gameAt(chapter, { s4 = true } = {}) {
  const game = createTestGame(content);
  if (chapter > 1) game.engine.debug(game.state, { op: 'jump', chapter });
  if (chapter >= 5 && s4) game.act('B', { type: 'side', sideId: 's4', value: '許守仁' });
  game.advance(120000);
  return game;
}

// Names the reaction (or stock pool) that answered, per speaker.
function ask(game, role, text, wait = 6000) {
  const before = game.state.events.length;
  game.act(role, { type: 'chat', text });
  game.advance(wait);
  const fresh = game.state.events.slice(before).filter((event) => event.kind === 'reply' || event.kind === 'npc'
    || event.text === echoReplies.silent);
  const source = (speaker) => {
    if (speaker === 'ECHO' && fresh.some((event) => event.text === echoReplies.silent)) return 'silent';
    const lines = fresh.filter((event) => event.speaker === speaker).map((event) => event.text);
    if (lines.length === 0) return null;
    const reaction = chatReactions.find((entry) => entry.speaker === speaker && (entry.lines.includes(lines[0]) || entry.again?.includes(lines[0])));
    if (reaction) return reaction.id;
    const stock = speaker === 'ECHO' ? echoReplies : laoxuReplies;
    if ([...stock.questions, ...stock.others, ...(stock.late || [])].includes(lines[0])) return FALLBACK;
    if (stock.about?.some((entry) => entry.lines.includes(lines[0]))) return 'about';
    return `? ${lines[0]}`;
  };
  return { echo: source('ECHO'), radio: source('RADIO'), fresh };
}

// [chapter, message, ECHO's reaction, 老許's reaction]
const QUESTIONS = [
  // asked in the play-test
  [3, 'ECHO，你為什麼要我標記林澄？你自己又是誰？', 'echo-mark', null],
  [3, 'ECHO，你為什麼要冒充林澄留言給我？', 'echo-impersonate', null],
  [6, 'ECHO，你為什麼要冒充林澄留言給我？', 'echo-impersonate-late', null],
  [3, 'ECHO，你可以閉嘴五分鐘嗎？', 'echo-quiet', null],
  [3, 'ECHO，何以安是誰？你認識他嗎？', 'echo-heyian-later', null],
  [7, 'ECHO，如果我們走了，你會怎麼樣？', 'echo-if-we-leave', null],
  [3, 'ECHO，你會害怕嗎？', 'echo-fear', null],
  [3, 'ECHO，你是不是一直很寂寞？', 'echo-lonely', null],
  [7, 'ECHO，謝謝你陪我們。', 'echo-thanks', null],
  [3, 'ECHO，你在嗎', 'echo-here', null],
  [7, 'ECHO，你為什麼不敢承認是你改的？', 'echo-changed-late', null],
  [4, 'ECHO，你為什麼不敢承認是你改的？', 'echo-changed', null],
  [7, '老許，等等我們出去，那杯咖啡你還請嗎？', 'exit', 'coffee-exit'],
  [3, '老許，你都怎麼撐夜班的啊？', null, 'laoxu-nights'],
  [3, '老許，你在這裡做多久了？晚上一個人不怕嗎？', null, 'laoxu-years'],
  // paraphrases
  [3, 'echo你還在聽嗎', 'echo-here', null],
  [3, '謝啦 ECHO，剛剛那個有幫到我', 'echo-thanks', null],
  [3, 'ECHO 你有沒有害怕過什麼東西', 'echo-fear', null],
  [3, '欸 ECHO，沒人的時候你會不會覺得很孤單', 'echo-lonely', null],
  [7, 'ECHO，等我們都離開這裡，剩你自己要怎麼辦', 'echo-if-we-leave', null],
  [3, 'ECHO，拜託你先不要講話，我在算東西', 'echo-quiet', null],
  [3, '你到底想要幹嘛，ECHO', 'echo-why', null],
  [7, 'ECHO，做這些事對你有什麼好處？', FALLBACK, null],
  [6, 'ECHO，那個日期是誰改掉的，是不是你', 'echo-changed-late', null],
  [3, 'ECHO，你跟以安以前很熟嗎', 'echo-heyian-later', null],
  [1, 'ECHO，何工程師是哪位', 'echo-heyian', null],
  [3, 'ECHO：你是真人還是程式', 'echo-what', null],
  [3, 'ECHO，你怎麼知道我杯子有裂痕', 'echo-watching', null],
  [3, 'ECHO，我好怕', 'echo-player-scared', null],
  [3, 'ECHO，你喜歡什麼顏色？', FALLBACK, null],
  [3, 'ECHO，你好煩', FALLBACK, null],
  [3, 'ECHO，我要把你關掉', 'shutdown', null],
  [3, 'ECHO，你騙我', 'lie', null],
  [3, 'ECHO', 'echo', null],
  [3, 'ECHO，老許在哪裡？你有看到他嗎', FALLBACK, 'laoxu-on-echo'],
  [3, '老許，你當保全很久了喔', null, 'guard'],
  [3, '老許，夜班很無聊吧', null, 'laoxu-nights'],
  [3, '老許，你一個人待在那邊會怕嗎', null, 'laoxu-alone'],
  [3, '老許，你會怕 ECHO 嗎', 'echo', 'laoxu-on-echo'],
  [3, '老許說的咖啡是真的嗎', null, 'coffee'],
  [3, 'ECHO，你有名字以外的名字嗎', FALLBACK, null],
  [5, 'ECHO 你是不是在生我們的氣', FALLBACK, null],
  [7, 'ECHO，你想不想跟我們一起出去看看外面', 'both-leave', null],
  [4, 'ECHO，你到底站在哪一邊', FALLBACK, null],
  [3, '老許，你平常都幾點下班', null, 'laoxu-stay'],
  [3, '老許，外面有下雨嗎', null, FALLBACK],
  [3, '老許你有鑰匙嗎', null, 'door'],
  // what 老許 has said about himself
  [3, '老許，香菇泡麵有留給我們嗎', null, 'laoxu-noodles'],
  [3, '老許，你等一下不要走喔', null, 'about'],
  [3, '老許，你現在人在哪', null, 'about'],
  [3, '老許，你在哪裡', null, 'about'],
  [7, '老許，你在哪裡', null, 'about'],
  [3, '老許，我們的手機在你那邊嗎', null, 'laoxu-phones'],
  [3, '老許，你可以幫我們報警嗎', null, 'laoxu-outside'],
  [3, '老許，訪客證找到了沒', null, 'laoxu-badge'],
  [3, '老許，那個灰杯子還在嗎', 'mug', 'laoxu-mug'],
  [3, '老許，你每天都幾點蓋章', null, 'laoxu-stamp'],
  [3, '老許，燈報修了嗎', null, 'laoxu-repair'],
  [3, '老許，三杯雞好吃嗎', null, 'laoxu-menu'],
  [3, '老許，你女兒考試準備得怎樣', null, 'daughter'],
  // about ECHO, not to it
  [3, 'ECHO 叫我標記你耶', 'echo', null],
  [3, 'ECHO：「照做就好」，它剛剛這樣講', 'echo', null],
  [3, '我們把 ECHO 關掉好不好', 'shutdown', null]
];

test('whoever a message calls by name answers it, and nobody else steps in', () => {
  const wrong = [];
  for (const [chapter, text, echo, radio] of QUESTIONS) {
    const got = ask(gameAt(chapter), 'B', text);
    if (process.env.SHOW_ANSWERS) console.log(`${chapter} | ${text} | ${got.echo} / ${got.radio} | ${got.fresh.map((event) => `${event.speaker}: ${event.text}`).join(' ')}`);
    if (got.echo !== echo || got.radio !== radio) wrong.push(`ch${chapter} ${text}: ECHO ${got.echo}, 老許 ${got.radio}`);
  }
  assert.deepEqual(wrong, []);
});

test('every message to ECHO gets an answer, even the same one again', () => {
  const game = gameAt(3);
  for (const [, text, echo] of QUESTIONS.filter((entry) => /^ECHO，/.test(entry[1]))) {
    for (let i = 0; i < 3; i += 1) {
      const got = ask(game, 'B', text, 20000);
      assert.ok(got.echo && !got.echo.startsWith('?'), `${text} (${echo}) #${i + 1}: ${got.echo}`);
      assert.notEqual(got.echo, 'silent', text);
    }
  }
});

test('calling ECHO twice in a row gets a visible refusal, private to the one who asked', () => {
  const game = gameAt(3);
  assert.equal(ask(game, 'A', 'ECHO，你喜歡什麼顏色？').echo, FALLBACK);
  assert.equal(ask(game, 'A', 'ECHO，回答我').echo, 'silent');
  assert.equal(ask(game, 'B', 'ECHO，你喜歡什麼顏色？').echo, FALLBACK, 'the other player has their own cooldown');
  assert.equal(ask(game, 'A', 'ECHO，你會怕嗎').echo, 'echo-fear', 'a real answer does not wait');
  assert.ok(!game.view('B').events.some((event) => event.text === echoReplies.silent));
});

test('an answer from ECHO is marked as a reply and arrives within seconds', () => {
  const game = createTestGame(content);
  game.advance(5000); // the opening lines are still being delivered
  game.act('B', { type: 'chat', text: 'ECHO，你在嗎' });
  game.advance(1500);
  const last = game.view('B').events.at(-1);
  assert.equal(last.kind, 'reply');
  assert.deepEqual(chatReactions.find((entry) => entry.id === 'echo-here').lines, [last.text]);
});

test('told to be quiet, ECHO stays out of the talk until it is called', () => {
  const game = gameAt(3);
  assert.equal(ask(game, 'B', 'ECHO，安靜一點').echo, 'echo-quiet');
  assert.equal(ask(game, 'B', '這個實驗好奇怪').echo, null);
  assert.equal(ask(game, 'A', '這個實驗好奇怪').echo, 'experiment', 'only for the one who asked');
  const observed = () => game.state.events.filter((event) => event.kind === 'observation' && event.audience === 'B').length;
  const before = observed();
  game.advance(240000);
  assert.equal(observed(), before);
  assert.equal(ask(game, 'B', 'ECHO，何以安是誰').echo, 'echo-heyian-later');
  assert.equal(ask(game, 'B', '這個實驗好奇怪').echo, 'experiment');
});

test('ECHO admits to the changed records only after the story has', () => {
  const late = chatReactions.filter((entry) => ['echo-changed-late', 'echo-impersonate-late', 'echo-why-late'].includes(entry.id)).flatMap((entry) => entry.lines);
  for (const chapter of [1, 2, 3, 4]) {
    const game = gameAt(chapter);
    for (const text of ['ECHO，紀錄是你改的嗎', 'ECHO，你冒充林澄嗎', 'ECHO，你為什麼要這樣']) {
      const { fresh } = ask(game, 'A', text);
      assert.ok(fresh.length > 0 && fresh.every((event) => !late.includes(event.text)), text);
    }
  }
});

test('the coffee is still on him, every time someone asks', () => {
  const game = gameAt(3);
  assert.equal(ask(game, 'A', '老許有咖啡嗎').radio, 'coffee');
  assert.equal(ask(game, 'B', '老許你真的要請咖啡？').radio, 'coffee-again');
  game.engine.debug(game.state, { op: 'jump', chapter: 7 });
  game.act('B', { type: 'side', sideId: 's4', value: '許守仁' });
  game.advance(120000);
  assert.equal(ask(game, 'B', '老許，那杯咖啡你還請嗎？').radio, 'coffee-exit');
});

test('老許’s apology is marked, so the client can keep it in one piece', () => {
  const game = gameAt(5, { s4: false });
  const before = game.state.events.length;
  game.act('B', { type: 'side', sideId: 's4', value: '許守仁' });
  game.advance(20000);
  const lines = game.state.events.slice(before).filter((event) => event.kind === 'apology').map((event) => event.text);
  assert.deepEqual(lines, content.sides.find((side) => side.id === 's4').onSolve.map((line) => line.text));
});

test('the TRUTH option says how the doors open and what it costs', () => {
  const game = gameAt(7);
  const truth = game.view('A').final.options.find((option) => option.id === 'TRUTH');
  assert.match(truth.desc, /兩扇門一起開/);
  assert.match(truth.desc, /你們自己做過的事也會公開/);
});

test('a space after ECHO works like a comma', () => {
  const direct = ['我好怕', '我們走了你怎麼辦', '現在要做什麼', '答案是什麼', '何以安是誰', '為什麼要改日期', '日期是不是你改的', '不要吵',
    '誰把我們關起來的', '可以幫我們開門嗎', '幫我們開門', '再見', '不要再傳私訊了', '回答我', '到底想幹嘛'];
  for (const text of direct) {
    const game = gameAt(3);
    ask(game, 'A', 'ECHO', 20000); // spends its one-time remark
    const got = ask(game, 'A', `ECHO ${text}`);
    assert.ok(got.echo, text);
    assert.equal(got.radio, null, text);
  }
  for (const text of ['叫我標記你', '是誰啊', '可以相信嗎', '什麼時候開始講話的', '現在又在講話了', '剛剛私訊我']) {
    const game = gameAt(3);
    ask(game, 'A', 'ECHO', 20000);
    const { fresh } = ask(game, 'A', `ECHO ${text}`);
    assert.ok(!fresh.some((event) => event.kind === 'reply'), text);
  }
});

test('ECHO does not mention B’s private offer to A', () => {
  const lines = chatReactions.find((entry) => entry.id === 'echo-mark').lines;
  for (const text of ['ECHO，你很可疑', 'ECHO 你不要標記我', 'ECHO，你有叫人標記我嗎']) {
    const { fresh, echo } = ask(gameAt(3), 'A', text);
    assert.ok(echo, text);
    assert.ok(!fresh.some((event) => lines.includes(event.text)), text);
  }
});

test('plain 安靜 quiets ECHO, and saying it again does not wake it', () => {
  for (const text of ['ECHO，安靜', 'ECHO安靜', '安靜 ECHO', 'ECHO，可以不要一直講話嗎', 'ECHO，先不要傳訊息']) {
    assert.equal(ask(gameAt(3), 'A', text).echo, 'echo-quiet', text);
  }
  const game = gameAt(3);
  ask(game, 'A', 'ECHO，閉嘴');
  ask(game, 'A', 'ECHO，安靜');
  assert.equal(ask(game, 'A', '這個實驗好奇怪').echo, null);
});
