// COMMS pane: the intercom log (NPC lines + chat), the chat input and ECHO's
// private offers.
//
// NPC and system lines are *spoken*, one at a time, through a paced queue:
// each speaker types at its own speed, punctuation adds pauses, and a typing
// indicator fills the gap between lines. Player chat skips the queue and shows
// at once. The last line shown is remembered per room/role (sessionStorage), so
// a refresh shows old lines instantly and only queues the new ones.
import { el, now, stickToEnd, pad2, sleep, store, reducedMotion, punctuationPause } from './util.js';
import { isKeyFile } from './fs.js';
import { queue as fxQueue } from './fx.js';
import { sound } from './sound.js';

const GAME_START_MINUTES = 23 * 60 + 40; // the facility clock reads 23:40 when power fails

// ms per character by speaker
const SPEED = { ECHO: 45, RADIO: 40, REC: 40, ORPHEUS: 12, SYSTEM: 12 };
// On the first load, lines older than this are history: show them at once
// instead of speaking the whole story again. A tab that already has a marker
// was just refreshed, so it gets a longer allowance to finish its queue.
const HISTORY_NEW_TAB_MS = 20000;
const HISTORY_REFRESH_MS = 90000;
// The later it gets, the less anyone waits before speaking (see crt.js).
const URGENCY = { calm: 1, slipping: 0.75, lost: 0.55 };
const BACKLOG_FAST = 16; // more than this waiting → double speed
const BACKLOG_CALM = 3; // …until it drops to this

// Test-only switch: localStorage['orpheus.fastText'] = '1' makes lines near-instant.
const FAST_TEXT = (() => {
  try {
    return localStorage.getItem('orpheus.fastText') === '1';
  } catch {
    return false;
  }
})();

function speakerKey(event) {
  const speaker = String(event.speaker || '').toUpperCase();
  return SPEED[speaker] ? speaker : 'SYSTEM';
}

function speakerInfo(event, view) {
  const speaker = String(event.speaker || '').toUpperCase();
  if (event.kind === 'chat') {
    if (event.mine) return { cls: 'msg-me', who: '你' };
    const partnerName = view.partner && view.partner.name;
    const from = event.from || (view.me.role === 'A' ? 'B' : 'A');
    return { cls: 'msg-partner', who: partnerName || `受試者 ${from}` };
  }
  if (event.kind === 'chapter') return { cls: 'msg-chapter', who: '══' };
  if (event.kind === 'unlock') return { cls: 'msg-unlock', who: '✔' };
  if (event.kind === 'fail' || event.kind === 'switch-fault') return { cls: 'msg-fail', who: '✖' };
  if (event.kind === 'evidence') return { cls: 'msg-evidence', who: '◆ 證據' };
  if (speaker === 'ECHO') {
    const whisper = event.kind === 'temptation' || event.private || event.audience === 'me' || event.whisper;
    return { cls: `msg-echo${whisper ? ' msg-whisper' : ''}`, who: whisper ? 'ECHO·私訊' : 'ECHO' };
  }
  if (speaker === 'ORPHEUS') return { cls: 'msg-orpheus', who: '[ORPHEUS]' };
  if (speaker === 'RADIO') return { cls: 'msg-radio', who: '老許', tag: 'CH-3 ▚▚' };
  if (speaker === 'REC') return { cls: 'msg-rec', who: 'REC ●' };
  return { cls: 'msg-sys', who: 'SYS' };
}

const NEW_FILES = /^新檔案[：:]\s*/;

export function newFilePaths(event) {
  if (event.kind !== 'system' || !NEW_FILES.test(String(event.text || ''))) return null;
  const paths = String(event.text).replace(NEW_FILES, '').split(/[、,，]\s*/).map(p => p.trim()).filter(Boolean);
  // Seals and private papers first, then side cases, then everyday files.
  const rank = path => isKeyFile(path) ? 0 : path.startsWith('/evidence/') ? 1 : 2;
  return paths.sort((a, b) => rank(a) - rank(b));
}

function cleanText(event) {
  const paths = newFilePaths(event);
  if (paths) {
    return paths.length === 1
      ? `新檔案： ${paths[0]} · 可以在 TERMINAL 點開`
      : `新檔案 ×${paths.length}（${paths[0]} 等）· 清單在 TERMINAL`;
  }
  let text = String(event.text || '');
  if (String(event.speaker).toUpperCase() === 'RADIO') text = text.replace(/^老許[：:]\s*/, '');
  if (String(event.speaker).toUpperCase() === 'ECHO') text = text.replace(/^ECHO[：:]\s*/, '');
  if (String(event.speaker).toUpperCase() === 'ORPHEUS') text = text.replace(/^\[ORPHEUS\]\s*/, '');
  return text;
}

const INDICATOR = {
  ECHO: 'ECHO 正在輸入…',
  RADIO: 'CH-3 ▚▚ 收訊中…',
  REC: 'REC ● 播放中…',
  ORPHEUS: 'ORPHEUS ···',
  SYSTEM: 'SYS ···'
};

export function createComms({
  log, form, input, temptBox, liveRegion, act, getView, storageKey,
  onActivity = () => {}, onNewFiles = () => {}, onTemptationChange = () => {}, onIdle = () => {}
}) {
  let partnerName = null;
  const seen = new Set(); // event ids already on screen or queued
  const pending = []; // { event, view } waiting to be spoken
  let current = null; // the line being typed: { event, finish() }
  let running = false;
  let lastKind = null; // kind of the line last taken from the queue
  let fast = false; // backlog catch-up (double speed)
  let awaitingReply = false; // the player called 老許: hurry to his answer
  let flushAll = false; // [ 快轉 ▸▸ ]: finish the whole backlog
  let temptationId = null;
  let temptationView = null;
  let firstUpdate = true;
  let marker = storageKey ? store.get(storageKey, null) : null; // { at, seq } of the last line shown

  // Footer: typing indicator + fast-forward control.
  const indicator = el('span', { class: 'comms-typing', 'aria-hidden': 'true' });
  const skipAll = el('button', {
    type: 'button',
    class: 'btn comms-ff',
    text: '[ 快轉 ▸▸ ]',
    hidden: true,
    'aria-label': '快轉所有對話',
    onclick: () => {
      flushAll = true;
      if (current) current.finish();
    }
  });
  const newBelow = el('button', {
    type: 'button',
    class: 'btn comms-new',
    text: '[ ▼ 新訊息 ]',
    hidden: true,
    onclick: () => scrollToEnd()
  });
  const footer = el('div', { class: 'comms-status' }, indicator, newBelow, skipAll);
  form.parentNode.insertBefore(footer, form);

  function updateFooter() {
    skipAll.hidden = pending.length === 0 && !current;
  }

  function gameTime(at, view) {
    const endsAt = view.power && view.power.endsAt;
    if (!endsAt || !at) return '--:--';
    const start = endsAt - 60 * 60000;
    const minutes = (GAME_START_MINUTES + Math.max(0, Math.floor((at - start) / 60000))) % (24 * 60);
    return `${pad2(Math.floor(minutes / 60))}:${pad2(minutes % 60)}`;
  }

  function announce(who, text) {
    const line = el('div', { text: `${who}：${text}` });
    liveRegion.append(line);
    while (liveRegion.childElementCount > 6) liveRegion.firstElementChild.remove();
  }

  const { toEnd: scrollToEnd, follow } = stickToEnd(log, atEnd => {
    if (atEnd) newBelow.hidden = true;
  });
  function followOrTell() {
    if (!follow()) newBelow.hidden = false;
  }

  function row(event, view) {
    const info = speakerInfo(event, view);
    const text = cleanText(event);
    const node = el('div', { class: `msg ${info.cls}`, dataset: { seq: String(event.seq) } },
      el('span', { class: 'msg-time', 'aria-hidden': 'true', text: gameTime(event.at, view) }),
      el('span', { class: 'msg-who' }, info.who, info.tag ? el('span', { class: 'msg-tag', text: info.tag }) : null));
    const body = el('span', { class: 'msg-text' });
    node.append(body);
    return { node, body, text, info };
  }

  // Someone who keeps talking is named once, not on every line.
  const SAME_BREATH_MS = 60000;
  function appendRow(node, event, info) {
    const last = log.lastElementChild;
    node.dataset.at = String(event.at);
    if (/^msg-(echo|radio|orpheus|rec)/.test(info.cls)) {
      node.classList.add('msg-npc');
      const same = last && last.classList.contains('msg-npc')
        && last.querySelector('.msg-who').textContent === node.querySelector('.msg-who').textContent
        && event.at - Number(last.dataset.at) < SAME_BREATH_MS;
      node.classList.toggle('msg-more', Boolean(same));
    }
    log.append(node);
  }

  function isShown(event) {
    if (!marker) return false;
    return event.at < marker.at || (event.at === marker.at && event.seq <= marker.seq);
  }

  const historyMs = marker ? HISTORY_REFRESH_MS : HISTORY_NEW_TAB_MS;
  function isHistory(event, view) {
    return view.serverNow - event.at > historyMs;
  }

  function remember(event) {
    if (!storageKey || event.kind === 'chat') return;
    if (marker && !(event.at > marker.at || (event.at === marker.at && event.seq > marker.seq))) return;
    marker = { at: event.at, seq: event.seq };
    store.set(storageKey, marker);
  }

  // ------------------------------------------------------------ instant rows
  function showNow(event, view, { announceIt = false } = {}) {
    const { node, body, text, info } = row(event, view);
    const paths = newFilePaths(event);
    if (paths) node.title = paths.join('\n');
    body.textContent = text;
    appendRow(node, event, info);
    if (event.mine) scrollToEnd();
    else followOrTell();
    if (announceIt) announce(info.who, text);
    return { node, info };
  }

  function showChat(event, view, animate) {
    const { info } = showNow(event, view, { announceIt: animate });
    if (animate && !event.mine) {
      sound.blip();
      onActivity(event);
    }
    return info;
  }

  // ------------------------------------------------------------ the queue
  // A sleep that a click/Esc (finish) can cut short.
  function pausable(ms, state) {
    if (ms <= 0 || state.done) return Promise.resolve();
    return new Promise(resolve => {
      const timer = setTimeout(resolve, ms);
      state.wake = () => {
        clearTimeout(timer);
        resolve();
      };
    });
  }

  function factor() {
    if (pending.length > BACKLOG_FAST) fast = true;
    else if (pending.length <= BACKLOG_CALM) fast = false;
    return fast ? 0.5 : 1;
  }

  function gapBefore(text) {
    if (FAST_TEXT || flushAll) return FAST_TEXT ? 30 : 0;
    if (reducedMotion) return 400;
    return Math.min(2800, 700 + 20 * text.length) * factor() * URGENCY[document.body.dataset.screen || 'calm'];
  }

  // 老許's hints carry the question they are about; his story lines do not.
  function isHint(event) {
    return String(event.speaker).toUpperCase() === 'RADIO' && Boolean(event.ref);
  }

  async function speak(item) {
    // Stamp a line with the moment it is spoken, so it never looks older than
    // the chat above it.
    const event = { ...item.event, at: Math.max(item.event.at, now()) };
    const { view } = item;
    if (awaitingReply && isHint(event)) awaitingReply = false;
    const key = speakerKey(event);
    const { node, body, text, info } = row(event, view);
    const paths = newFilePaths(event);
    if (paths) node.title = paths.join('\n');

    // Gap before the line, with a "who is talking" indicator.
    const gap = event.kind === 'chapter' || awaitingReply ? 0 : gapBefore(text);
    if (gap > 0) {
      indicator.textContent = INDICATOR[key] || INDICATOR.SYSTEM;
      indicator.dataset.speaker = key;
      await sleep(gap);
    }
    indicator.textContent = '';

    const state = { done: false, wake: null };
    current = {
      event,
      finish() {
        state.done = true;
        if (state.wake) state.wake();
      }
    };
    updateFooter();

    // 老許 is preceded by a burst of static.
    if (key === 'RADIO' && !FAST_TEXT && !flushAll && !awaitingReply) {
      indicator.textContent = 'CH-3 ▚▚▚▚';
      indicator.dataset.speaker = 'RADIO';
      indicator.classList.add('static');
      sound.radio();
      await pausable(reducedMotion ? 150 : 420, state);
      indicator.classList.remove('static');
      indicator.textContent = '';
    }

    appendRow(node, event, info);
    followOrTell();
    announce(info.who, text);
    if (key === 'ECHO') sound.glitch();
    else if (key !== 'RADIO') sound.blip();
    onActivity(event);

    const instant = FAST_TEXT || flushAll || awaitingReply || reducedMotion || event.kind === 'chapter';
    if (instant) {
      body.textContent = text;
    } else {
      node.classList.add('msg-arrive');
      const perChar = SPEED[key] || SPEED.SYSTEM;
      for (let i = 0; i < text.length; i += 1) {
        if (state.done || flushAll || awaitingReply) break;
        body.textContent = text.slice(0, i + 1);
        follow(); // a new row must not stay hidden below the edge
        const f = factor();
        await pausable((perChar + punctuationPause(text, i)) * f, state);
      }
      body.textContent = text;
      node.classList.remove('msg-arrive');
    }
    follow();
    current = null;
    updateFooter();
    remember(item.event);
  }

  async function pump() {
    if (running) return;
    running = true;
    try {
      while (pending.length) {
        updateFooter();
        await fxQueue.idle(); // a boot or chapter card speaks first
        const item = pending.shift();
        lastKind = item.event.kind;
        updateFooter();
        try {
          await speak(item);
        } catch (error) {
          console.error('[comms]', error);
        }
        revealTemptation();
      }
    } finally {
      running = false;
      flushAll = false;
      awaitingReply = false;
      fast = false;
      indicator.textContent = '';
      updateFooter();
      revealTemptation();
      onIdle();
    }
  }

  function enqueue(event, view) {
    // An answer to the player's own choice goes ahead of waiting story lines;
    // later it may no longer be true. Only 老許's apology (S4), once he has
    // started it, is heard to the end first.
    const goesFirst = item => item.event.kind === 'reply' || (item.event.kind === 'apology' && lastKind === 'apology');
    const firstOther = event.kind === 'reply' ? pending.findIndex(item => !goesFirst(item)) : -1;
    if (firstOther >= 0) pending.splice(firstOther, 0, { event, view });
    else pending.push({ event, view });
    const paths = newFilePaths(event);
    if (paths) onNewFiles(paths);
    updateFooter();
    pump();
  }

  const STORY_SYSTEM = new Set(['chapter', 'ending']);
  function isNotice(event) {
    return String(event.speaker).toUpperCase() === 'SYSTEM'
      && !STORY_SYSTEM.has(event.kind);
  }

  // ------------------------------------------------------------ events
  function renderEvents(view) {
    const restore = firstUpdate;
    firstUpdate = false;
    // The view lists due events in delivery order (at, then seq).
    for (const event of view.events || []) {
      const key = event.id || `seq-${event.seq}`;
      if (seen.has(key)) continue;
      seen.add(key);
      if (event.kind === 'chat') {
        // Players never wait on NPC animation.
        showChat(event, view, !restore);
      } else if (isNotice(event)) {
        // Neither does news about what the other terminal just did.
        showNow(event, view, { announceIt: !restore });
        if (!restore) {
          onActivity(event);
          const paths = newFilePaths(event);
          if (paths) onNewFiles(paths);
        }
      } else if (restore && (isShown(event) || isHistory(event, view))) {
        showNow(event, view);
        remember(event);
      } else {
        enqueue(event, view);
      }
    }
  }

  // ------------------------------------------------------------ ECHO's offer
  // The options appear only after that offer's whisper lines have been spoken.
  function whisperDone(id) {
    const waiting = item => item.event.kind === 'temptation' && item.event.ref === id;
    if (pending.some(waiting)) return false;
    if (current && current.event.kind === 'temptation' && current.event.ref === id) return false;
    return true;
  }

  function visibleTemptation() {
    const t = temptationView;
    return t && whisperDone(t.id) ? t : null;
  }

  function renderTemptationBox(t) {
    const id = t ? t.id : null;
    if (id === temptationId) return;
    temptationId = id;
    temptBox.replaceChildren();
    temptBox.hidden = !t;
    temptBox.dataset.temptationId = id || '';
    onTemptationChange(t);
    if (!t) return;
    const buttons = el('div', { class: 'tempt-actions' });
    for (const option of t.options || []) {
      buttons.append(el('button', {
        type: 'button',
        class: `btn tempt-${option.id}`,
        text: `[ ${option.label} ]`,
        onclick: async () => {
          buttons.querySelectorAll('button').forEach(b => { b.disabled = true; });
          const response = await act({ type: 'temptation', id: t.id, choice: option.id });
          if (response.ok && !input.closest('[hidden]')) input.focus({ preventScroll: true });
          if (!response.ok) {
            buttons.querySelectorAll('button').forEach(b => { b.disabled = false; });
            log.append(el('div', { class: 'msg msg-fail' }, el('span', { class: 'msg-text', text: response.message })));
          }
        }
      }));
    }
    temptBox.append(
      el('div', { class: 'tempt-head' }, el('span', { text: 'ECHO · 私訊' }), el('span', { class: 'tempt-title', text: t.title || '' })),
      el('div', { class: 'tempt-note', text: '只有你看得到這則訊息。也可以輸入 accept / refuse。' }),
      buttons
    );
    follow();
  }

  function revealTemptation() {
    const t = visibleTemptation();
    if (t || !temptationView) renderTemptationBox(t);
  }

  // ------------------------------------------------------------ sending chat
  // The one way to send a chat line (COMMS input and the terminal `say`).
  // Success means the server answered AND the view now holds our line.
  async function send(rawText) {
    const text = String(rawText || '').trim().slice(0, 300);
    if (!text) return { ok: false, message: '訊息是空的。' };
    const before = Math.max(0, ...((getView() && getView().events) || []).map(e => e.seq || 0));
    const response = await act({ type: 'chat', text });
    if (!response.ok) return response;
    const view = response.view || getView();
    const delivered = ((view && view.events) || []).some(e => e.kind === 'chat' && e.mine && e.seq > before);
    if (!delivered) return { ok: false, message: '對講機沒有回應，訊息可能沒有送出。' };
    return response;
  }

  form.addEventListener('submit', async event => {
    event.preventDefault();
    const text = input.value.trim();
    if (!text) return;
    input.value = '';
    const response = await send(text);
    if (!response.ok) {
      log.append(el('div', { class: 'msg msg-fail' },
        el('span', { class: 'msg-who', text: '✖' }),
        el('span', { class: 'msg-text', text: input.value ? `${response.message}（沒送出的是：${text}）` : response.message })));
      scrollToEnd();
      if (!input.value) input.value = text;
    }
  });

  input.addEventListener('keydown', event => {
    if (event.key.length === 1) sound.key();
  });

  // Click a line (or Esc inside COMMS) to finish the current line; the rest
  // of the backlog keeps its pace.
  log.addEventListener('click', () => {
    if (current) current.finish();
  });
  log.parentNode.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !event.isComposing && event.keyCode !== 229 && current) current.finish();
  });

  return {
    send,
    // A hidden pane cannot scroll, so catch up when it is opened.
    reveal: scrollToEnd,
    expectReply() {
      if (!pending.some(item => isHint(item.event))) return;
      awaitingReply = true;
      if (current) current.finish();
    },
    visibleTemptation,
    get backlog() {
      return pending.length + (running ? 1 : 0);
    },
    update(view) {
      // Once the partner's name is known, relabel their earlier lines too.
      const name = view.partner && view.partner.name;
      if (name && name !== partnerName) {
        partnerName = name;
        // A shorter name makes old lines shorter, and the browser then moves
        // the log up by itself. That is not the player scrolling away.
        follow(() => log.querySelectorAll('.msg-partner .msg-who').forEach(who => {
          who.textContent = name;
        }));
      }
      renderEvents(view);
      temptationView = view.temptation || null;
      revealTemptation();
    }
  };
}
