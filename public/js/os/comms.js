// COMMS pane: the intercom log (NPC lines + chat), the chat input and ECHO's
// private offers. Events render incrementally by seq; only new ones animate.
import { el, pad2 } from './util.js';
import { typewrite, queue as fxQueue } from './fx.js';
import { sound } from './sound.js';

const GAME_START_MINUTES = 23 * 60 + 40; // the facility clock reads 23:40 when power fails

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
  if (event.kind === 'fail') return { cls: 'msg-fail', who: '✖' };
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
  return String(event.text).replace(NEW_FILES, '').split(/[、,，]\s*/).map(p => p.trim()).filter(Boolean);
}

function cleanText(event) {
  const paths = newFilePaths(event);
  if (paths) {
    return paths.length === 1
      ? `新檔案：${paths[0]} · 輸入 ls 查看`
      : `新檔案 ×${paths.length}（${paths[0]} 等）· 輸入 ls 查看`;
  }
  let text = String(event.text || '');
  if (String(event.speaker).toUpperCase() === 'RADIO') text = text.replace(/^老許[：:]\s*/, '');
  if (String(event.speaker).toUpperCase() === 'ECHO') text = text.replace(/^ECHO[：:]\s*/, '');
  if (String(event.speaker).toUpperCase() === 'ORPHEUS') text = text.replace(/^\[ORPHEUS\]\s*/, '');
  return text;
}

export function createComms({ log, form, input, temptBox, liveRegion, act, getView, onActivity, onNewFiles = () => {} }) {
  let partnerName = null;
  const seen = new Set(); // event ids already on screen (delayed lines can arrive with a lower seq)
  let typingQueue = Promise.resolve();
  let queued = 0;
  let flushAll = false;
  let temptationId = null;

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

  function scrollToEnd() {
    log.scrollTop = log.scrollHeight;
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

  function playSound(event) {
    const speaker = String(event.speaker || '').toUpperCase();
    if (speaker === 'ECHO') sound.glitch();
    else if (speaker === 'RADIO') sound.radio();
    else sound.blip();
  }

  function addEvent(event, view, animate) {
    const { node, body, text, info } = row(event, view);
    const paths = newFilePaths(event);
    if (paths) node.title = paths.join('\n');
    if (paths && animate) onNewFiles(paths);
    if (!animate) {
      body.textContent = text;
      log.append(node);
      scrollToEnd();
      return;
    }
    // Player chat never waits for NPC animation: finish whatever is typing,
    // fast-forward the backlog, and show the chat line right now.
    if (event.kind === 'chat') {
      if (queued > 0) {
        flushAll = true;
        log.querySelectorAll('.msg-arrive .msg-text').forEach(n => {
          n.dataset.skip = '1';
        });
      }
      body.textContent = text;
      log.append(node);
      scrollToEnd();
      announce(info.who, text);
      if (!event.mine) {
        sound.blip();
        onActivity(event);
      }
      return;
    }
    // NPC lines go through one queue so they keep their order.
    queued += 1;
    typingQueue = typingQueue.then(async () => {
      if (!event.mine) await fxQueue.idle(); // let a chapter card or boot finish first
      log.append(node);
      scrollToEnd();
      announce(info.who, text);
      const instant = event.mine || event.kind === 'chapter' || flushAll || queued > 8;
      if (!event.mine) {
        playSound(event);
        onActivity(event);
      }
      if (instant) {
        body.textContent = text;
      } else {
        node.classList.add('msg-arrive');
        // Catch up when lines pile up: faster typing for a long backlog.
        const speed = event.kind === 'chat' ? 8 : queued > 3 ? 7 : 18;
        await typewrite(body, text, { speed, onChar: n => { if (n % 12 === 0) scrollToEnd(); } });
        node.classList.remove('msg-arrive');
      }
      scrollToEnd();
    }).catch(() => {}).finally(() => {
      queued -= 1;
      if (queued === 0) flushAll = false;
    });
  }

  function renderEvents(view, { initial }) {
    // The view lists due events in delivery order (at, then seq).
    for (const event of view.events || []) {
      const key = event.id || `seq-${event.seq}`;
      if (seen.has(key)) continue;
      seen.add(key);
      addEvent(event, view, !initial);
    }
  }

  function renderTemptation(view) {
    const t = view.temptation;
    const id = t ? t.id : null;
    if (id === temptationId) return;
    temptationId = id;
    temptBox.replaceChildren();
    temptBox.hidden = !t;
    temptBox.dataset.temptationId = id || '';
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
  }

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
        el('span', { class: 'msg-who', text: '✖' }), el('span', { class: 'msg-text', text: response.message })));
      scrollToEnd();
      input.value = text;
    }
  });

  input.addEventListener('keydown', event => {
    if (event.key.length === 1) sound.key();
  });

  // Click the log to finish any typing instantly.
  log.addEventListener('click', () => {
    flushAll = true;
    log.querySelectorAll('.msg-arrive .msg-text').forEach(node => {
      node.dataset.skip = '1';
    });
  });

  return {
    send,
    update(view, { initial = false } = {}) {
      // Once the partner's name is known, relabel their earlier lines too.
      const name = view.partner && view.partner.name;
      if (name && name !== partnerName) {
        partnerName = name;
        log.querySelectorAll('.msg-partner .msg-who').forEach(who => {
          who.textContent = name;
        });
      }
      renderEvents(view, { initial });
      renderTemptation(view);
    }
  };
}
